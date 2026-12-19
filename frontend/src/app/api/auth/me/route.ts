import { requireAuth } from "@/lib/server/auth";
import { jsonError, query } from "@/lib/server/db";

export async function GET(req: Request) {
  const user = await requireAuth(req);
  if (user instanceof Response) return user;
  const { rows } = await query(
    "SELECT id, email, full_name, phone, role, avatar_url, is_active, created_at FROM users WHERE id = $1",
    [user.userId]
  );
  if (!rows[0]) return jsonError("Tài khoản không tồn tại", 404);
  return Response.json(rows[0]);
}
