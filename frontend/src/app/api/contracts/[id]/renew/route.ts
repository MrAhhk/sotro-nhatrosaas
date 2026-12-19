import { requireLandlord } from "@/lib/server/auth";
import { query } from "@/lib/server/db";

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await requireLandlord(req);
  if (user instanceof Response) return user;
  const { id } = await params;
  const b = await req.json();
  await query(
    "UPDATE contracts SET end_date = $2, monthly_rent = COALESCE($3, monthly_rent), status = 'active', updated_at = NOW() WHERE id = $1",
    [id, b.new_end_date, b.new_monthly_rent ?? null]
  );
  return Response.json({ renewed: true });
}
