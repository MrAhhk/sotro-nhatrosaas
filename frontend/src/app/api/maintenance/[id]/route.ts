import { requireLandlord } from "@/lib/server/auth";
import { query } from "@/lib/server/db";

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await requireLandlord(req);
  if (user instanceof Response) return user;
  const { id } = await params;
  const b = await req.json();
  const resolved = b.status === "resolved" || b.status === "closed";
  await query(
    `UPDATE maintenance_requests
     SET status = COALESCE($2, status), actual_cost = COALESCE($3, actual_cost),
         resolved_at = CASE WHEN $4 THEN NOW() ELSE resolved_at END, updated_at = NOW()
     WHERE id = $1`,
    [id, b.status ?? null, b.actual_cost ?? null, resolved]
  );
  return Response.json({ updated: true });
}
