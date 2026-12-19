import { requireLandlord } from "@/lib/server/auth";
import { jsonError, query } from "@/lib/server/db";

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await requireLandlord(req);
  if (user instanceof Response) return user;
  const { id } = await params;
  const b = await req.json();

  const { rows } = await query(
    `UPDATE assets
     SET room_id = CASE WHEN $2::boolean THEN $3::uuid ELSE room_id END,
         name = COALESCE($4, name),
         category = COALESCE($5, category),
         serial_number = COALESCE($6, serial_number),
         purchase_price = COALESCE($7, purchase_price),
         condition = COALESCE($8, condition),
         handover_status = COALESCE($9, handover_status),
         notes = COALESCE($10, notes)
     WHERE id = $1 AND ($11 OR landlord_id = $12)
     RETURNING *`,
    [
      id,
      "room_id" in b,
      b.room_id || null,
      b.name != null ? String(b.name).trim() : null,
      b.category != null ? String(b.category).trim() : null,
      b.serial_number ?? null,
      b.purchase_price != null ? Math.max(0, Number(b.purchase_price)) : null,
      b.condition ?? null,
      b.handover_status ?? null,
      b.notes ?? null,
      user.role === "admin",
      user.userId,
    ]
  );
  if (!rows[0]) return jsonError("Không tìm thấy tài sản", 404);
  return Response.json(rows[0]);
}

export async function DELETE(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await requireLandlord(req);
  if (user instanceof Response) return user;
  const { id } = await params;
  const res = await query(
    "DELETE FROM assets WHERE id = $1 AND ($2 OR landlord_id = $3) RETURNING id",
    [id, user.role === "admin", user.userId]
  );
  if (!res.rows[0]) return jsonError("Không tìm thấy tài sản", 404);
  return Response.json({ deleted: true });
}
