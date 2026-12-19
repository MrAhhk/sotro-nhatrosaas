import { requireLandlord } from "@/lib/server/auth";
import { query } from "@/lib/server/db";

export async function GET(req: Request) {
  const user = await requireLandlord(req);
  if (user instanceof Response) return user;
  const { rows } = await query(
    "SELECT * FROM services WHERE ($1 OR landlord_id = $2) ORDER BY name ASC",
    [user.role === "admin", user.userId]
  );
  return Response.json(rows);
}
