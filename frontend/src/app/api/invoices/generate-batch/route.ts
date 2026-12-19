import { requireLandlord } from "@/lib/server/auth";
import { query } from "@/lib/server/db";

export async function POST(req: Request) {
  const user = await requireLandlord(req);
  if (user instanceof Response) return user;
  const body = await req.json();
  const billing_month = String(body.billing_month || "").trim();
  if (!/^\d{4}-\d{2}$/.test(billing_month)) {
    return Response.json(
      { error: "INVALID_MONTH", message: "Kỳ hóa đơn phải theo định dạng YYYY-MM" },
      { status: 400 }
    );
  }
  const due = body.due_date || `${billing_month}-05`;
  const sendReminders = body.send_reminders !== false;
  const recalculateUnpaid = Boolean(body.recalculate_unpaid);

  const [contracts, activeServices] = await Promise.all([
    query<{
      id: string;
      room_id: string;
      tenant_id: string;
      tenant_user_id: string | null;
      tenant_name: string;
      monthly_rent: string;
      room_code: string;
    }>(
      `SELECT c.id, c.room_id, c.tenant_id, t.user_id AS tenant_user_id, t.full_name AS tenant_name,
              c.monthly_rent, r.room_code
       FROM contracts c
       JOIN rooms r ON r.id = c.room_id
       JOIN tenants t ON t.id = c.tenant_id
       WHERE ($1 OR c.landlord_id = $2) AND c.status IN ('active','expiring_soon')`,
      [user.role === "admin", user.userId]
    ),
    query<{ name: string; unit_price: string }>(
      `SELECT name, unit_price FROM services
       WHERE ($1 OR landlord_id = $2) AND is_active = TRUE AND pricing_type = 'fixed'
       ORDER BY name ASC`,
      [user.role === "admin", user.userId]
    ),
  ]);

  const serviceItems =
    activeServices.rows.length > 0
      ? activeServices.rows.map((s) => ({ name: s.name, amount: Number(s.unit_price) }))
      : [
          { name: "Internet Wifi", amount: 100000 },
          { name: "Giữ xe", amount: 100000 },
          { name: "Rác & vệ sinh", amount: 50000 },
        ];
  const serviceTotal = serviceItems.reduce((acc, s) => acc + s.amount, 0);

  let createdCount = 0;
  let updatedCount = 0;
  let skippedCount = 0;
  let remindersSent = 0;
  const remindedRooms: string[] = [];

  for (const c of contracts.rows) {
    const [elec, water] = await Promise.all([
      query<{ s: string }>(
        "SELECT COALESCE(SUM(total_amount),0) AS s FROM meter_readings WHERE room_id=$1 AND meter_type='electric' AND billing_month=$2",
        [c.room_id, billing_month]
      ),
      query<{ s: string }>(
        "SELECT COALESCE(SUM(total_amount),0) AS s FROM meter_readings WHERE room_id=$1 AND meter_type='water' AND billing_month=$2",
        [c.room_id, billing_month]
      ),
    ]);

    const rent = Number(c.monthly_rent);
    const eFee = Number(elec.rows[0]?.s ?? 0);
    const wFee = Number(water.rows[0]?.s ?? 0);
    const total = rent + eFee + wFee + serviceTotal;
    const code = `INV-${billing_month}-${c.room_code}`;

    const ins = await query<{ id: string }>(
      `INSERT INTO invoices (landlord_id, contract_id, room_id, tenant_id, invoice_code, billing_month,
                             room_fee, electric_fee, water_fee, service_fees_json, total_amount, paid_amount, debt_amount, status, due_date)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10::jsonb,$11,0,$11,'unpaid',$12)
       ON CONFLICT (room_id, billing_month) DO NOTHING RETURNING id`,
      [
        user.userId,
        c.id,
        c.room_id,
        c.tenant_id,
        code,
        billing_month,
        rent,
        eFee,
        wFee,
        JSON.stringify(serviceItems),
        total,
        due,
      ]
    );

    let shouldNotify = false;
    let notifyAmount = total;

    if (ins.rows.length > 0) {
      createdCount++;
      shouldNotify = sendReminders;
    } else if (recalculateUnpaid) {
      const upd = await query<{ id: string; debt_amount: string }>(
        `UPDATE invoices
         SET room_fee = $3,
             electric_fee = $4,
             water_fee = $5,
             service_fees_json = $6::jsonb,
             total_amount = $7,
             debt_amount = GREATEST(0, $7 - paid_amount),
             due_date = $8,
             updated_at = NOW()
         WHERE room_id = $1 AND billing_month = $2 AND status IN ('unpaid', 'partial', 'overdue')
         RETURNING id, debt_amount`,
        [c.room_id, billing_month, rent, eFee, wFee, JSON.stringify(serviceItems), total, due]
      );
      if (upd.rows.length > 0) {
        updatedCount++;
        notifyAmount = Number(upd.rows[0].debt_amount);
        shouldNotify = sendReminders && notifyAmount > 0;
      } else {
        skippedCount++;
      }
    } else {
      skippedCount++;
    }

    if (shouldNotify) {
      const formattedAmt = new Intl.NumberFormat("vi-VN").format(Math.round(notifyAmount)) + " đ";
      await query(
        `INSERT INTO notifications (user_id, landlord_id, category, title, body, link_url)
         VALUES ($1, $2, 'invoice', $3, $4, '/tenant')`,
        [
          c.tenant_user_id,
          user.userId,
          `Thông báo hóa đơn kỳ ${billing_month} · Phòng ${c.room_code}`,
          `Kính gửi ${c.tenant_name}, hóa đơn ${code} kỳ ${billing_month} có số tiền cần thanh toán là ${formattedAmt} (hạn đóng ${due}).`,
        ]
      );
      remindersSent++;
      remindedRooms.push(c.room_code);
    }
  }

  return Response.json({
    billing_month,
    total_contracts: contracts.rows.length,
    created_count: createdCount,
    updated_count: updatedCount,
    skipped_count: skippedCount,
    reminders_sent: remindersSent,
    reminded_rooms: remindedRooms,
  });
}
