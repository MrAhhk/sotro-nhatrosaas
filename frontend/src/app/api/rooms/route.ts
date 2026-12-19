import { requireLandlord } from "@/lib/server/auth";
import { query } from "@/lib/server/db";

export async function GET(req: Request) {
  const user = await requireLandlord(req);
  if (user instanceof Response) return user;
  const url = new URL(req.url);
  const propertyId = url.searchParams.get("property_id") || null;
  const floorId = url.searchParams.get("floor_id") || null;
  const status = url.searchParams.get("status") || null;
  const q = url.searchParams.get("q");
  const search = q ? `%${q.trim()}%` : null;

  const { rows } = await query(
    `SELECT r.* FROM rooms r
     JOIN properties p ON p.id = r.property_id
     WHERE ($1 OR p.landlord_id = $2)
       AND ($3::uuid IS NULL OR r.property_id = $3)
       AND ($4::uuid IS NULL OR r.floor_id = $4)
       AND ($5::text IS NULL OR r.status = $5)
       AND ($6::text IS NULL OR r.room_code ILIKE $6 OR COALESCE(r.listing_title,'') ILIKE $6)
     ORDER BY r.room_code ASC`,
    [user.role === "admin", user.userId, propertyId, floorId, status, search]
  );
  return Response.json(rows);
}

export async function POST(req: Request) {
  const user = await requireLandlord(req);
  if (user instanceof Response) return user;
  const b = await req.json();
  const { rows } = await query(
    `INSERT INTO rooms (property_id, floor_id, room_code, area_sqm, base_price, max_occupants, status,
                        pos_x, pos_y, width, height, is_listed_public, listing_title, listing_description, amenities_json)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15::jsonb) RETURNING *`,
    [
      b.property_id, b.floor_id, String(b.room_code).trim(), b.area_sqm ?? 25, b.base_price ?? 3500000,
      b.max_occupants ?? 2, b.status ?? "available", b.pos_x ?? 60, b.pos_y ?? 60, b.width ?? 230, b.height ?? 150,
      b.is_listed_public ?? true, b.listing_title ?? null, b.listing_description ?? null,
      JSON.stringify(b.amenities_json ?? []),
    ]
  );
  return Response.json(rows[0]);
}
