import { requireAdmin } from "@/lib/server/auth";
import { query } from "@/lib/server/db";

export async function GET(req: Request) {
  const user = await requireAdmin(req);
  if (user instanceof Response) return user;
  const { rows } = await query(
    "SELECT id, email, full_name, phone, role, avatar_url, is_active, created_at FROM users ORDER BY created_at DESC"
  );
  return Response.json(rows);
}
