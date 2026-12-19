import { requireLandlord } from "@/lib/server/auth";
import { jsonError, query } from "@/lib/server/db";

const VALID_TYPES = new Set(["electric", "water", "internet", "parking", "trash", "cleaning", "other"]);
const VALID_PRICING = new Set(["fixed", "tiered_electric", "per_unit", "per_person"]);

export async function GET(req: Request) {
  const user = await requireLandlord(req);
  if (user instanceof Response) return user;
  const { rows } = await query(
    "SELECT * FROM services WHERE ($1 OR landlord_id = $2) ORDER BY name ASC",
    [user.role === "admin", user.userId]
  );
  return Response.json(rows);
}

export async function POST(req: Request) {
  const user = await requireLandlord(req);
  if (user instanceof Response) return user;
  const b = await req.json();

  const name = String(b.name || "").trim();
  if (!name) return jsonError("Vui lòng nhập tên dịch vụ", 400);
  const serviceType = VALID_TYPES.has(b.service_type) ? b.service_type : "other";
  const pricingType = VALID_PRICING.has(b.pricing_type) ? b.pricing_type : "fixed";
  const unitPrice = Number(b.unit_price ?? 0);
  if (!Number.isFinite(unitPrice) || unitPrice < 0) {
    return jsonError("Đơn giá dịch vụ không hợp lệ", 400);
  }
  const unitLabel = String(b.unit_label || "tháng").trim() || "tháng";

  const { rows } = await query(
    `INSERT INTO services (landlord_id, property_id, name, service_type, pricing_type, unit_price, unit_label, is_active)
     VALUES ($1,$2,$3,$4,$5,$6,$7,TRUE) RETURNING *`,
    [user.userId, b.property_id || null, name, serviceType, pricingType, unitPrice, unitLabel]
  );
  return Response.json(rows[0]);
}
