import { requireAdmin } from "@/lib/server/auth";
import { jsonError, query } from "@/lib/server/db";

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await requireAdmin(req);
  if (user instanceof Response) return user;
  const { id } = await params;
  const body = await req.json();
  const { rows } = await query(
    `UPDATE users SET role = COALESCE($2, role), is_active = COALESCE($3, is_active), updated_at = NOW()
     WHERE id = $1
     RETURNING id, email, full_name, phone, role, avatar_url, is_active, created_at`,
    [id, body.role ?? null, body.is_active ?? null]
  );
  if (!rows[0]) return jsonError("Không tìm thấy tài khoản", 404);
  return Response.json(rows[0]);
}
