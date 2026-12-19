import { requireLandlord } from "@/lib/server/auth";
import { jsonError, query } from "@/lib/server/db";

export async function GET(req: Request) {
  const user = await requireLandlord(req);
  if (user instanceof Response) return user;
  const { rows } =
    user.role === "admin"
      ? await query("SELECT * FROM properties ORDER BY created_at DESC")
      : await query("SELECT * FROM properties WHERE landlord_id = $1 ORDER BY created_at DESC", [
          user.userId,
        ]);
  return Response.json(rows);
}

export async function POST(req: Request) {
  const user = await requireLandlord(req);
  if (user instanceof Response) return user;
  try {
    const body = await req.json();
    const totalFloors = Math.max(1, Number(body.total_floors || 1));
    const { rows } = await query<{ id: string }>(
      `INSERT INTO properties (landlord_id, name, address, district, city, description, rules_text, total_floors)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8) RETURNING *`,
      [
        user.userId,
        String(body.name || "").trim(),
        String(body.address || "").trim(),
        body.district || null,
        body.city || "TP. Hồ Chí Minh",
        body.description || null,
        body.rules_text || null,
        totalFloors,
      ]
    );
    const prop = rows[0];
    for (let f = 1; f <= totalFloors; f++) {
      await query(
        "INSERT INTO floors (property_id, floor_number, name) VALUES ($1,$2,$3) ON CONFLICT DO NOTHING",
        [prop.id, f, `Tầng ${f}`]
      );
    }
    return Response.json(prop);
  } catch (err) {
    return jsonError(err instanceof Error ? err.message : "Lỗi tạo khu trọ", 500);
  }
}
