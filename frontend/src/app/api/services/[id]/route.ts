import { requireLandlord } from "@/lib/server/auth";
import { jsonError, query } from "@/lib/server/db";

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await requireLandlord(req);
  if (user instanceof Response) return user;
  const { id } = await params;
  const b = await req.json();

  if (b.unit_price != null && (Number.isNaN(Number(b.unit_price)) || Number(b.unit_price) < 0)) {
    return jsonError("Đơn giá không hợp lệ", 400);
  }

  const { rows } = await query(
    `UPDATE services
     SET name = COALESCE($2, name),
         service_type = COALESCE($3, service_type),
         pricing_type = COALESCE($4, pricing_type),
         unit_price = COALESCE($5, unit_price),
         unit_label = COALESCE($6, unit_label),
         is_active = COALESCE($7, is_active)
     WHERE id = $1 AND ($8 OR landlord_id = $9)
     RETURNING *`,
    [
      id,
      b.name != null ? String(b.name).trim() : null,
      b.service_type ?? null,
      b.pricing_type ?? null,
      b.unit_price != null ? Number(b.unit_price) : null,
      b.unit_label != null ? String(b.unit_label).trim() : null,
      b.is_active ?? null,
      user.role === "admin",
      user.userId,
    ]
  );
  if (!rows[0]) return jsonError("Không tìm thấy dịch vụ", 404);
  return Response.json(rows[0]);
}

export async function DELETE(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await requireLandlord(req);
  if (user instanceof Response) return user;
  const { id } = await params;
  const res = await query(
    "DELETE FROM services WHERE id = $1 AND ($2 OR landlord_id = $3) RETURNING id",
    [id, user.role === "admin", user.userId]
  );
  if (!res.rows[0]) return jsonError("Không tìm thấy dịch vụ", 404);
  return Response.json({ deleted: true });
}
