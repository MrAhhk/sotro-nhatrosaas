import { query } from "@/lib/server/db";

export async function GET() {
  const [props, avail, services] = await Promise.all([
    query("SELECT name, address, rules_text AS rules FROM properties ORDER BY name ASC"),
    query(
      `SELECT p.name AS property, r.room_code, r.area_sqm, r.base_price AS price, r.listing_title AS title
       FROM rooms r JOIN properties p ON p.id = r.property_id
       WHERE r.status = 'available' AND r.is_listed_public = TRUE ORDER BY r.base_price ASC`
    ),
    query("SELECT DISTINCT name, unit_price AS price, unit_label AS unit FROM services WHERE is_active = TRUE LIMIT 12"),
  ]);
  return Response.json({
    properties: props.rows,
    available_rooms: avail.rows,
    services: services.rows,
  });
}
