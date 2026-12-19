import { query } from "@/lib/server/db";

export async function GET(req: Request) {
  const url = new URL(req.url);
  const q = url.searchParams.get("q");
  const district = url.searchParams.get("district") || null;
  const search = q ? `%${q.trim()}%` : null;

  const { rows } = await query(
    `SELECT r.id, r.property_id, p.name AS property_name, p.address, p.district,
            r.room_code, r.area_sqm, r.base_price, r.max_occupants, r.status,
            r.listing_title, r.listing_description, r.amenities_json
     FROM rooms r JOIN properties p ON p.id = r.property_id
     WHERE r.is_listed_public = TRUE AND r.status = 'available'
       AND ($1::text IS NULL OR COALESCE(r.listing_title,'') ILIKE $1 OR r.room_code ILIKE $1 OR p.name ILIKE $1)
       AND ($2::text IS NULL OR p.district = $2)
     ORDER BY r.base_price ASC`,
    [search, district]
  );
  return Response.json(rows);
}
