import { requireLandlord } from "@/lib/server/auth";
import { query } from "@/lib/server/db";

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await requireLandlord(req);
  if (user instanceof Response) return user;
  const { id } = await params;
  const b = await req.json();
  const { rows } = await query<{ room_id: string }>(
    `UPDATE contracts
     SET status = 'terminated', deposit_status = COALESCE($2, 'refunded'), settlement_note = $3,
         terminated_at = NOW(), updated_at = NOW()
     WHERE id = $1 RETURNING room_id`,
    [id, b.deposit_status ?? "refunded", b.settlement_note ?? null]
  );
  if (rows[0]?.room_id) {
    await query("UPDATE rooms SET status = 'available', updated_at = NOW() WHERE id = $1", [rows[0].room_id]);
  }
  return Response.json({ terminated: true });
}
