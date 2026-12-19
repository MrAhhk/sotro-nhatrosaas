import { jsonError, query } from "@/lib/server/db";

export async function POST(req: Request) {
  const b = await req.json();
  const info = await query<{ landlord_id: string; room_code: string }>(
    "SELECT p.landlord_id, r.room_code FROM rooms r JOIN properties p ON p.id = r.property_id WHERE r.id = $1",
    [b.room_id]
  );
  if (!info.rows[0]) return jsonError("Không tìm thấy phòng", 404);
  const { landlord_id, room_code } = info.rows[0];
  const { rows } = await query<{ id: string }>(
    `INSERT INTO viewing_bookings (room_id, landlord_id, visitor_name, visitor_phone, visitor_email, preferred_time, message)
     VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING id`,
    [b.room_id, landlord_id, String(b.visitor_name).trim(), String(b.visitor_phone).trim(), b.visitor_email || null, b.preferred_time, b.message || null]
  );
  await query(
    `INSERT INTO notifications (user_id, landlord_id, category, title, body, link_url)
     VALUES ($1,$1,'booking',$2,$3,'/dashboard/bookings')`,
    [landlord_id, `Lịch xem phòng mới: ${room_code}`, `${b.visitor_name} (${b.visitor_phone}) muốn hẹn xem phòng.`]
  );
  return Response.json({ id: rows[0].id, message: "Đặt lịch xem phòng thành công!" });
}
