import { requireAuth, requireLandlord } from "@/lib/server/auth";
import { query } from "@/lib/server/db";

export async function GET(req: Request) {
  const user = await requireAuth(req);
  if (user instanceof Response) return user;
  const isLandlord = user.role === "landlord" || user.role === "admin";
  const { rows } = await query(
    `SELECT * FROM notifications
     WHERE user_id = $1 OR ($2 AND landlord_id = $1) OR user_id IS NULL
     ORDER BY created_at DESC LIMIT 50`,
    [user.userId, isLandlord]
  );
  return Response.json(rows);
}

export async function POST(req: Request) {
  const user = await requireLandlord(req);
  if (user instanceof Response) return user;
  const b = await req.json();
  const { rows } = await query(
    `INSERT INTO notifications (user_id, landlord_id, category, title, body, link_url)
     VALUES (NULL, $1, $2, $3, $4, $5) RETURNING *`,
    [user.userId, b.category || "rule", String(b.title).trim(), String(b.body).trim(), b.link_url || null]
  );
  return Response.json(rows[0]);
}
