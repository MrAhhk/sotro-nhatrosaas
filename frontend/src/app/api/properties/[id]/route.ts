import { requireLandlord } from "@/lib/server/auth";
import { jsonError, query } from "@/lib/server/db";

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await requireLandlord(req);
  if (user instanceof Response) return user;
  const { id } = await params;
  const b = await req.json();

  const { rows } = await query(
    `UPDATE properties
     SET name = COALESCE($2, name),
         address = COALESCE($3, address),
         district = COALESCE($4, district),
         city = COALESCE($5, city),
         total_floors = COALESCE($6, total_floors),
         rules_text = COALESCE($7, rules_text),
         updated_at = NOW()
     WHERE id = $1 AND ($8 OR landlord_id = $9)
     RETURNING *`,
    [
      id,
      b.name != null ? String(b.name).trim() : null,
      b.address != null ? String(b.address).trim() : null,
      b.district ?? null,
      b.city ?? null,
      b.total_floors != null ? Math.max(1, Number(b.total_floors)) : null,
      b.rules_text ?? null,
      user.role === "admin",
      user.userId,
    ]
  );
  if (!rows[0]) return jsonError("Không tìm thấy khu trọ hoặc không có quyền sửa", 404);
  return Response.json(rows[0]);
}

export async function DELETE(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await requireLandlord(req);
  if (user instanceof Response) return user;
  const { id } = await params;
  try {
    const res = await query(
      "DELETE FROM properties WHERE id = $1 AND ($2 OR landlord_id = $3) RETURNING id",
      [id, user.role === "admin", user.userId]
    );
    if (!res.rows[0]) return jsonError("Không tìm thấy khu trọ", 404);
    return Response.json({ deleted: true });
  } catch {
    return jsonError("Không thể xóa khu trọ đang có phòng gắn hợp đồng hoặc hóa đơn.", 400);
  }
}
