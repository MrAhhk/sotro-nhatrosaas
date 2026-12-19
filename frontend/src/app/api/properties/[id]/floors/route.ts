import { requireLandlord } from "@/lib/server/auth";
import { query } from "@/lib/server/db";

export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await requireLandlord(req);
  if (user instanceof Response) return user;
  const { id } = await params;
  const { rows } = await query(
    "SELECT * FROM floors WHERE property_id = $1 ORDER BY floor_number ASC",
    [id]
  );
  return Response.json(rows);
}

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await requireLandlord(req);
  if (user instanceof Response) return user;
  const { id } = await params;
  const body = await req.json();
  const { rows } = await query(
    `INSERT INTO floors (property_id, floor_number, name, layout_width, layout_height)
     VALUES ($1,$2,$3,$4,$5) RETURNING *`,
    [id, Number(body.floor_number || 1), body.name || "Tầng mới", body.layout_width || 900, body.layout_height || 420]
  );
  return Response.json(rows[0]);
}
