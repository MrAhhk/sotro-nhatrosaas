import { requireLandlord } from "@/lib/server/auth";
import { query } from "@/lib/server/db";

export async function POST(req: Request) {
  const user = await requireLandlord(req);
  if (user instanceof Response) return user;
  const { billing_month, due_date } = await req.json();
  const due = due_date || `${billing_month}-05`;

  const contracts = await query<{ id: string; room_id: string; tenant_id: string; monthly_rent: string; room_code: string }>(
    `SELECT c.id, c.room_id, c.tenant_id, c.monthly_rent, r.room_code
     FROM contracts c JOIN rooms r ON r.id = c.room_id
     WHERE ($1 OR c.landlord_id = $2) AND c.status IN ('active','expiring_soon')`,
    [user.role === "admin", user.userId]
  );

  let createdCount = 0;
  for (const c of contracts.rows) {
    const elec = await query<{ s: string }>(
      "SELECT COALESCE(SUM(total_amount),0) AS s FROM meter_readings WHERE room_id=$1 AND meter_type='electric' AND billing_month=$2",
      [c.room_id, billing_month]
    );
    const water = await query<{ s: string }>(
      "SELECT COALESCE(SUM(total_amount),0) AS s FROM meter_readings WHERE room_id=$1 AND meter_type='water' AND billing_month=$2",
      [c.room_id, billing_month]
    );
    const rent = Number(c.monthly_rent);
    const eFee = Number(elec.rows[0]?.s ?? 0);
    const wFee = Number(water.rows[0]?.s ?? 0);
    const services = [{ name: "Internet Wifi", amount: 100000 }, { name: "Giữ xe", amount: 100000 }, { name: "Rác & vệ sinh", amount: 50000 }];
    const total = rent + eFee + wFee + 250000;
    const code = `INV-${billing_month}-${c.room_code}`;

    const ins = await query(
      `INSERT INTO invoices (landlord_id, contract_id, room_id, tenant_id, invoice_code, billing_month,
                             room_fee, electric_fee, water_fee, service_fees_json, total_amount, paid_amount, debt_amount, status, due_date)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10::jsonb,$11,0,$11,'unpaid',$12)
       ON CONFLICT (room_id, billing_month) DO NOTHING RETURNING id`,
      [user.userId, c.id, c.room_id, c.tenant_id, code, billing_month, rent, eFee, wFee, JSON.stringify(services), total, due]
    );
    if (ins.rows.length > 0) createdCount++;
  }
  return Response.json({ billing_month, created_count: createdCount });
}
