import { requireLandlord } from "@/lib/server/auth";
import { query } from "@/lib/server/db";

export async function GET(req: Request) {
  const user = await requireLandlord(req);
  if (user instanceof Response) return user;
  const { rows } = await query(
    `SELECT a.*, r.room_code FROM assets a
     LEFT JOIN rooms r ON r.id = a.room_id
     WHERE ($1 OR a.landlord_id = $2) ORDER BY a.created_at DESC`,
    [user.role === "admin", user.userId]
  );
  return Response.json(rows);
}
