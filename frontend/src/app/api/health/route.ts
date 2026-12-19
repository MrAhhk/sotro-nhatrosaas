import { query } from "@/lib/server/db";

export async function GET() {
  try {
    await query("SELECT 1");
    return Response.json({
      status: "ok",
      service: "nhatrosaas-vercel",
      database: "neon-postgres-connected",
    });
  } catch (err) {
    return Response.json(
      { status: "error", message: err instanceof Error ? err.message : "DB error" },
      { status: 500 }
    );
  }
}
