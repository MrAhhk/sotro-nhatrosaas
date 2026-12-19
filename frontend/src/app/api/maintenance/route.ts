import { requireAuth } from "@/lib/server/auth";
import { jsonError, query } from "@/lib/server/db";

export async function GET(req: Request) {
  const user = await requireAuth(req);
  if (user instanceof Response) return user;
  if (user.role === "tenant") {
    const { rows } = await query(
      `SELECT m.*, r.room_code, t.full_name AS tenant_name
       FROM maintenance_requests m JOIN rooms r ON r.id = m.room_id LEFT JOIN tenants t ON t.id = m.tenant_id
       WHERE t.user_id = $1 ORDER BY m.created_at DESC`,
      [user.userId]
    );
    return Response.json(rows);
  }
  const { rows } = await query(
    `SELECT m.*, r.room_code, t.full_name AS tenant_name
     FROM maintenance_requests m JOIN rooms r ON r.id = m.room_id LEFT JOIN tenants t ON t.id = m.tenant_id
     WHERE ($1 OR m.landlord_id = $2) ORDER BY m.created_at DESC`,
    [user.role === "admin", user.userId]
  );
  return Response.json(rows);
}

export async function POST(req: Request) {
  const user = await requireAuth(req);
  if (user instanceof Response) return user;
  const b = await req.json();
  const prop = await query<{ landlord_id: string; room_code: string }>(
    "SELECT p.landlord_id, r.room_code FROM rooms r JOIN properties p ON p.id = r.property_id WHERE r.id = $1",
    [b.room_id]
  );
  if (!prop.rows[0]) return jsonError("Không tìm thấy phòng", 404);
  const t = await query<{ id: string }>("SELECT id FROM tenants WHERE user_id = $1 LIMIT 1", [user.userId]);
  const { rows } = await query<{ id: string }>(
    `INSERT INTO maintenance_requests (landlord_id, room_id, tenant_id, title, description, priority, estimated_cost)
     VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING id`,
    [prop.rows[0].landlord_id, b.room_id, t.rows[0]?.id || null, String(b.title).trim(), String(b.description).trim(), b.priority || "medium", Number(b.estimated_cost || 0)]
  );
  await query(
    `INSERT INTO notifications (user_id, landlord_id, category, title, body, link_url)
     VALUES ($1,$1,'maintenance',$2,$3,'/dashboard/maintenance')`,
    [prop.rows[0].landlord_id, `Yêu cầu sửa chữa phòng ${prop.rows[0].room_code}`, String(b.title)]
  );
  return Response.json({ id: rows[0].id });
}
