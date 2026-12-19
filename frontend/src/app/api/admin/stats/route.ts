import { requireAdmin } from "@/lib/server/auth";
import { query } from "@/lib/server/db";

export async function GET(req: Request) {
  const user = await requireAdmin(req);
  if (user instanceof Response) return user;
  const [u, p, r, c] = await Promise.all([
    query<{ cnt: string }>("SELECT COUNT(*) AS cnt FROM users"),
    query<{ cnt: string }>("SELECT COUNT(*) AS cnt FROM properties"),
    query<{ cnt: string }>("SELECT COUNT(*) AS cnt FROM rooms"),
    query<{ cnt: string }>("SELECT COUNT(*) AS cnt FROM contracts WHERE status IN ('active','expiring_soon')"),
  ]);
  return Response.json({
    users: Number(u.rows[0]?.cnt ?? 0),
    properties: Number(p.rows[0]?.cnt ?? 0),
    rooms: Number(r.rows[0]?.cnt ?? 0),
    active_contracts: Number(c.rows[0]?.cnt ?? 0),
  });
}
