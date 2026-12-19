import { neon } from "@neondatabase/serverless";

export async function query<T extends Record<string, unknown> = Record<string, unknown>>(
  text: string,
  params: unknown[] = []
): Promise<{ rows: T[]; rowCount: number }> {
  const connectionString = process.env.DATABASE_URL || process.env.POSTGRES_URL;
  if (!connectionString) {
    throw new Error("DATABASE_URL is not configured");
  }
  const sql = neon(connectionString);
  const rows = (await sql.query(text, params)) as T[];
  return { rows, rowCount: rows.length };
}

export function jsonError(message: string, status = 400, code = "ERROR") {
  return Response.json({ error: code, message }, { status });
}
