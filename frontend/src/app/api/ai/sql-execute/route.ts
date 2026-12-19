import { requireLandlord } from "@/lib/server/auth";
import { jsonError, query } from "@/lib/server/db";
import { validateAndSanitizeSql } from "@/lib/server/engines";

export async function POST(req: Request) {
  const user = await requireLandlord(req);
  if (user instanceof Response) return user;
  try {
    const { sql } = await req.json();
    const sanitized = validateAndSanitizeSql(String(sql || ""));
    const { rows } = await query(sanitized);
    const columns = rows.length > 0 ? Object.keys(rows[0]) : [];
    return Response.json({
      sanitized_sql: sanitized,
      columns,
      rows,
      row_count: rows.length,
    });
  } catch (err) {
    return jsonError(err instanceof Error ? err.message : "Truy vấn SQL không hợp lệ", 422, "UNSAFE_SQL");
  }
}
