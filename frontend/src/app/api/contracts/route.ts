import { requireAuth, requireLandlord } from "@/lib/server/auth";
import { query } from "@/lib/server/db";

export async function GET(req: Request) {
  const user = await requireAuth(req);
  if (user instanceof Response) return user;
  if (user.role === "tenant") {
    const { rows } = await query(
      `SELECT c.*, r.room_code, t.full_name AS tenant_name, p.name AS property_name
       FROM contracts c
       JOIN rooms r ON r.id = c.room_id
       JOIN tenants t ON t.id = c.tenant_id
       JOIN properties p ON p.id = r.property_id
       WHERE t.user_id = $1 ORDER BY c.end_date ASC`,
      [user.userId]
    );
    return Response.json(rows);
  }
  const { rows } = await query(
    `SELECT c.*, r.room_code, t.full_name AS tenant_name, p.name AS property_name
     FROM contracts c
     JOIN rooms r ON r.id = c.room_id
     JOIN tenants t ON t.id = c.tenant_id
     JOIN properties p ON p.id = r.property_id
     WHERE ($1 OR c.landlord_id = $2) ORDER BY c.end_date ASC`,
    [user.role === "admin", user.userId]
  );
  return Response.json(rows);
}

export async function POST(req: Request) {
  const user = await requireLandlord(req);
  if (user instanceof Response) return user;
  const b = await req.json();
  const code = `HD-${Math.random().toString(36).slice(2, 10).toUpperCase()}`;
  const { rows } = await query<{ id: string }>(
    `INSERT INTO contracts (landlord_id, room_id, tenant_id, contract_code, start_date, end_date,
                            monthly_rent, deposit_amount, billing_day, num_occupants, terms_text, status)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,'active') RETURNING id`,
    [
      user.userId, b.room_id, b.tenant_id, code, b.start_date, b.end_date,
      Number(b.monthly_rent), Number(b.deposit_amount || 0), Number(b.billing_day || 5),
      Number(b.num_occupants || 1), b.terms_text || null,
    ]
  );
  await query("UPDATE rooms SET status = 'occupied', is_listed_public = FALSE WHERE id = $1", [b.room_id]);
  return Response.json({ id: rows[0].id, contract_code: code });
}
