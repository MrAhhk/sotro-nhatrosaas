import { requireLandlord } from "@/lib/server/auth";
import { query } from "@/lib/server/db";

export async function GET(req: Request) {
  const user = await requireLandlord(req);
  if (user instanceof Response) return user;
  const { rows } = await query(
    `SELECT b.*, r.room_code, p.name AS property_name
     FROM viewing_bookings b
     JOIN rooms r ON r.id = b.room_id
     JOIN properties p ON p.id = r.property_id
     WHERE ($1 OR b.landlord_id = $2) ORDER BY b.created_at DESC`,
    [user.role === "admin", user.userId]
  );
  return Response.json(rows);
}
