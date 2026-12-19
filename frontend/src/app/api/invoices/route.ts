import { requireAuth } from "@/lib/server/auth";
import { query } from "@/lib/server/db";

export async function GET(req: Request) {
  const user = await requireAuth(req);
  if (user instanceof Response) return user;
  const url = new URL(req.url);
  const month = url.searchParams.get("billing_month") || null;
  const status = url.searchParams.get("status") || null;

  if (user.role === "tenant") {
    const { rows } = await query(
      `SELECT i.*, r.room_code, t.full_name AS tenant_name
       FROM invoices i
       JOIN rooms r ON r.id = i.room_id
       JOIN tenants t ON t.id = i.tenant_id
       WHERE t.user_id = $1 ORDER BY i.billing_month DESC`,
      [user.userId]
    );
    return Response.json(rows);
  }
  const { rows } = await query(
    `SELECT i.*, r.room_code, t.full_name AS tenant_name
     FROM invoices i
     JOIN rooms r ON r.id = i.room_id
     JOIN tenants t ON t.id = i.tenant_id
     WHERE ($1 OR i.landlord_id = $2)
       AND ($3::text IS NULL OR i.billing_month = $3)
       AND ($4::text IS NULL OR i.status = $4)
     ORDER BY i.billing_month DESC, r.room_code ASC`,
    [user.role === "admin", user.userId, month, status]
  );
  return Response.json(rows);
}
