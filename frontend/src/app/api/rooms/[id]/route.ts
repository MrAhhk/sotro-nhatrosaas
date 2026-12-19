import { requireLandlord } from "@/lib/server/auth";
import { jsonError, query } from "@/lib/server/db";

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await requireLandlord(req);
  if (user instanceof Response) return user;
  const { id } = await params;
  const b = await req.json();

  const { rows } = await query(
    `UPDATE rooms r
     SET room_code = COALESCE($2, r.room_code),
         area_sqm = COALESCE($3, r.area_sqm),
         base_price = COALESCE($4, r.base_price),
         max_occupants = COALESCE($5, r.max_occupants),
         status = COALESCE($6, r.status),
         is_listed_public = COALESCE($7, r.is_listed_public),
         listing_title = COALESCE($8, r.listing_title),
         listing_description = COALESCE($9, r.listing_description),
         updated_at = NOW()
     FROM properties p
     WHERE r.id = $1 AND p.id = r.property_id AND ($10 OR p.landlord_id = $11)
     RETURNING r.*`,
    [
      id,
      b.room_code != null ? String(b.room_code).trim() : null,
      b.area_sqm != null ? Number(b.area_sqm) : null,
      b.base_price != null ? Number(b.base_price) : null,
      b.max_occupants != null ? Number(b.max_occupants) : null,
      b.status ?? null,
      b.is_listed_public ?? null,
      b.listing_title ?? null,
      b.listing_description ?? null,
      user.role === "admin",
      user.userId,
    ]
  );
  if (!rows[0]) return jsonError("Không tìm thấy phòng hoặc không có quyền chỉnh sửa", 404);
  return Response.json(rows[0]);
}

export async function DELETE(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await requireLandlord(req);
  if (user instanceof Response) return user;
  const { id } = await params;
  try {
    const res = await query(
      `DELETE FROM rooms
       WHERE id = $1
         AND property_id IN (SELECT id FROM properties WHERE $2 OR landlord_id = $3)
       RETURNING id`,
      [id, user.role === "admin", user.userId]
    );
    if (!res.rows[0]) return jsonError("Không tìm thấy phòng", 404);
    return Response.json({ deleted: true });
  } catch {
    return jsonError(
      "Không thể xóa phòng đang có hợp đồng hoặc hóa đơn. Hãy thanh lý hợp đồng trước.",
      400
    );
  }
}
