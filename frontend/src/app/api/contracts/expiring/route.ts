import { requireLandlord } from "@/lib/server/auth";
import { query } from "@/lib/server/db";

export async function GET(req: Request) {
  const user = await requireLandlord(req);
  if (user instanceof Response) return user;
  const days = Math.max(1, Number(new URL(req.url).searchParams.get("days") || 30));
  const { rows } = await query(
    `SELECT c.*, r.room_code, t.full_name AS tenant_name, p.name AS property_name
     FROM contracts c
     JOIN rooms r ON r.id = c.room_id
     JOIN tenants t ON t.id = c.tenant_id
     JOIN properties p ON p.id = r.property_id
     WHERE ($1 OR c.landlord_id = $2)
       AND c.status IN ('active', 'expiring_soon')
       AND c.end_date <= (CURRENT_DATE + ($3 || ' days')::interval)::date
     ORDER BY c.end_date ASC`,
    [user.role === "admin", user.userId, days]
  );
  return Response.json(rows);
}
