import { requireLandlord } from "@/lib/server/auth";
import { jsonError, query } from "@/lib/server/db";

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await requireLandlord(req);
  if (user instanceof Response) return user;
  const { id } = await params;
  const b = await req.json();
  const { rows } = await query(
    `UPDATE rooms
     SET room_code = COALESCE($2, room_code),
         area_sqm = COALESCE($3, area_sqm),
         base_price = COALESCE($4, base_price),
         max_occupants = COALESCE($5, max_occupants),
         status = COALESCE($6, status),
         is_listed_public = COALESCE($7, is_listed_public),
         listing_title = COALESCE($8, listing_title),
         listing_description = COALESCE($9, listing_description),
         updated_at = NOW()
     WHERE id = $1 RETURNING *`,
    [
      id, b.room_code ?? null, b.area_sqm ?? null, b.base_price ?? null, b.max_occupants ?? null,
      b.status ?? null, b.is_listed_public ?? null, b.listing_title ?? null, b.listing_description ?? null,
    ]
  );
  if (!rows[0]) return jsonError("Không tìm thấy phòng", 404);
  return Response.json(rows[0]);
}

export async function DELETE(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await requireLandlord(req);
  if (user instanceof Response) return user;
  const { id } = await params;
  await query("DELETE FROM rooms WHERE id = $1", [id]);
  return Response.json({ deleted: true });
}
