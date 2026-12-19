import { requireLandlord } from "@/lib/server/auth";
import { query } from "@/lib/server/db";

export async function DELETE(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await requireLandlord(req);
  if (user instanceof Response) return user;
  const { id } = await params;
  await query("DELETE FROM properties WHERE id = $1 AND ($2 OR landlord_id = $3)", [
    id,
    user.role === "admin",
    user.userId,
  ]);
  return Response.json({ deleted: true });
}
