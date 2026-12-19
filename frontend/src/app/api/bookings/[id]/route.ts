import { requireLandlord } from "@/lib/server/auth";
import { query } from "@/lib/server/db";

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await requireLandlord(req);
  if (user instanceof Response) return user;
  const { id } = await params;
  const b = await req.json();
  await query("UPDATE viewing_bookings SET status = $2 WHERE id = $1", [id, b.status]);
  return Response.json({ updated: true });
}
