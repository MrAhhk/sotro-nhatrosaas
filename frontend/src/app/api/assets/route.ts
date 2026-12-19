import { requireLandlord } from "@/lib/server/auth";
import { jsonError, query } from "@/lib/server/db";

const VALID_CONDITIONS = new Set(["new", "good", "fair", "damaged"]);
const VALID_HANDOVER = new Set(["in_room", "in_storage", "repairing"]);

export async function GET(req: Request) {
  const user = await requireLandlord(req);
  if (user instanceof Response) return user;
  const { rows } = await query(
    `SELECT a.*, r.room_code FROM assets a
     LEFT JOIN rooms r ON r.id = a.room_id
     WHERE ($1 OR a.landlord_id = $2) ORDER BY a.created_at DESC`,
    [user.role === "admin", user.userId]
  );
  return Response.json(rows);
}

export async function POST(req: Request) {
  const user = await requireLandlord(req);
  if (user instanceof Response) return user;
  const b = await req.json();

  const name = String(b.name || "").trim();
  const category = String(b.category || "Nội thất").trim();
  if (!name) return jsonError("Vui lòng nhập tên thiết bị / tài sản", 400);

  const condition = VALID_CONDITIONS.has(b.condition) ? b.condition : "good";
  const handoverStatus = VALID_HANDOVER.has(b.handover_status) ? b.handover_status : "in_room";
  const purchasePrice = Math.max(0, Number(b.purchase_price || 0));

  const { rows } = await query(
    `INSERT INTO assets (landlord_id, room_id, name, category, serial_number, purchase_price, condition, handover_status, handover_date, notes)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,CURRENT_DATE,$9) RETURNING *`,
    [
      user.userId,
      b.room_id || null,
      name,
      category,
      b.serial_number ? String(b.serial_number).trim() : null,
      purchasePrice,
      condition,
      handoverStatus,
      b.notes || null,
    ]
  );
  return Response.json(rows[0]);
}
