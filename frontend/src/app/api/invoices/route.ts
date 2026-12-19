import { requireAuth, requireLandlord } from "@/lib/server/auth";
import { jsonError, query } from "@/lib/server/db";

export async function GET(req: Request) {
  const user = await requireAuth(req);
  if (user instanceof Response) return user;
  const url = new URL(req.url);
  const month = url.searchParams.get("billing_month") || null;
  const status = url.searchParams.get("status") || null;

  if (user.role === "tenant") {
    const { rows } = await query(
      `SELECT i.*, r.room_code, t.full_name AS tenant_name
       FROM invoices i
       JOIN rooms r ON r.id = i.room_id
       JOIN tenants t ON t.id = i.tenant_id
       WHERE t.user_id = $1 ORDER BY i.billing_month DESC`,
      [user.userId]
    );
    return Response.json(rows);
  }
  const { rows } = await query(
    `SELECT i.*, r.room_code, t.full_name AS tenant_name
     FROM invoices i
     JOIN rooms r ON r.id = i.room_id
     JOIN tenants t ON t.id = i.tenant_id
     WHERE ($1 OR i.landlord_id = $2)
       AND ($3::text IS NULL OR i.billing_month = $3)
       AND ($4::text IS NULL OR i.status = $4)
     ORDER BY i.billing_month DESC, r.room_code ASC`,
    [user.role === "admin", user.userId, month, status]
  );
  return Response.json(rows);
}

export async function POST(req: Request) {
  const user = await requireLandlord(req);
  if (user instanceof Response) return user;
  const b = await req.json();

  if (!b.contract_id || !b.billing_month) {
    return jsonError("Vui lòng chọn hợp đồng và kỳ hóa đơn", 400);
  }
  const cRes = await query<{
    id: string;
    room_id: string;
    tenant_id: string;
    room_code: string;
    tenant_name: string;
    tenant_user_id: string | null;
    monthly_rent: string;
  }>(
    `SELECT c.id, c.room_id, c.tenant_id, r.room_code, t.full_name AS tenant_name,
            t.user_id AS tenant_user_id, c.monthly_rent
     FROM contracts c
     JOIN rooms r ON r.id = c.room_id
     JOIN tenants t ON t.id = c.tenant_id
     WHERE c.id = $1 AND ($2 OR c.landlord_id = $3)`,
    [b.contract_id, user.role === "admin", user.userId]
  );
  const c = cRes.rows[0];
  if (!c) return jsonError("Không tìm thấy hợp đồng hợp lệ", 404);

  const billingMonth = String(b.billing_month).trim();
  const roomFee = Number(b.room_fee ?? c.monthly_rent);
  const electricFee = Math.max(0, Number(b.electric_fee ?? 0));
  const waterFee = Math.max(0, Number(b.water_fee ?? 0));
  const serviceFee = Math.max(0, Number(b.service_fee ?? 0));
  const discount = Math.max(0, Number(b.discount_amount ?? 0));
  const total = Math.max(0, roomFee + electricFee + waterFee + serviceFee - discount);
  const dueDate = b.due_date || `${billingMonth}-05`;
  const code = `INV-${billingMonth}-${c.room_code}`;
  const servicesJson = serviceFee > 0 ? [{ name: "Phí dịch vụ", amount: serviceFee }] : [];

  const { rows } = await query<{ id: string }>(
    `INSERT INTO invoices (landlord_id, contract_id, room_id, tenant_id, invoice_code, billing_month,
                           room_fee, electric_fee, water_fee, service_fees_json, discount_amount,
                           total_amount, paid_amount, debt_amount, status, due_date, notes)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10::jsonb,$11,$12,0,$12,'unpaid',$13,$14)
     ON CONFLICT (room_id, billing_month) DO UPDATE SET
       room_fee = EXCLUDED.room_fee,
       electric_fee = EXCLUDED.electric_fee,
       water_fee = EXCLUDED.water_fee,
       service_fees_json = EXCLUDED.service_fees_json,
       discount_amount = EXCLUDED.discount_amount,
       total_amount = EXCLUDED.total_amount,
       debt_amount = GREATEST(0, EXCLUDED.total_amount - invoices.paid_amount),
       due_date = EXCLUDED.due_date,
       notes = EXCLUDED.notes,
       updated_at = NOW()
     RETURNING *`,
    [
      user.userId,
      c.id,
      c.room_id,
      c.tenant_id,
      code,
      billingMonth,
      roomFee,
      electricFee,
      waterFee,
      JSON.stringify(servicesJson),
      discount,
      total,
      dueDate,
      b.notes || null,
    ]
  );

  if (b.send_reminder !== false) {
    const amtFmt = new Intl.NumberFormat("vi-VN").format(Math.round(total)) + " đ";
    await query(
      `INSERT INTO notifications (user_id, landlord_id, category, title, body, link_url)
       VALUES ($1, $2, 'invoice', $3, $4, '/tenant')`,
      [
        c.tenant_user_id,
        user.userId,
        `Hóa đơn mới kỳ ${billingMonth} · Phòng ${c.room_code}`,
        `Kính gửi ${c.tenant_name}, hóa đơn ${code} có tổng tiền ${amtFmt}, hạn thanh toán ${dueDate}.`,
      ]
    );
  }

  return Response.json(rows[0]);
}
