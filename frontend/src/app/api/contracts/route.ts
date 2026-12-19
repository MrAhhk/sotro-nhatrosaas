import { requireAuth, requireLandlord } from "@/lib/server/auth";
import { jsonError, query } from "@/lib/server/db";

export async function GET(req: Request) {
  const user = await requireAuth(req);
  if (user instanceof Response) return user;
  if (user.role === "tenant") {
    const { rows } = await query(
      `SELECT c.*, r.room_code, t.full_name AS tenant_name, p.name AS property_name
       FROM contracts c
       JOIN rooms r ON r.id = c.room_id
       JOIN tenants t ON t.id = c.tenant_id
       JOIN properties p ON p.id = r.property_id
       WHERE t.user_id = $1 ORDER BY c.end_date ASC`,
      [user.userId]
    );
    return Response.json(rows);
  }
  const { rows } = await query(
    `SELECT c.*, r.room_code, t.full_name AS tenant_name, p.name AS property_name
     FROM contracts c
     JOIN rooms r ON r.id = c.room_id
     JOIN tenants t ON t.id = c.tenant_id
     JOIN properties p ON p.id = r.property_id
     WHERE ($1 OR c.landlord_id = $2) ORDER BY c.end_date ASC`,
    [user.role === "admin", user.userId]
  );
  return Response.json(rows);
}

export async function POST(req: Request) {
  const user = await requireLandlord(req);
  if (user instanceof Response) return user;
  const b = await req.json();

  if (!b.room_id || !b.tenant_id || !b.start_date || !b.end_date) {
    return jsonError("Vui lòng chọn phòng, khách thuê và thời hạn hợp đồng", 400);
  }
  if (new Date(b.end_date) <= new Date(b.start_date)) {
    return jsonError("Ngày kết thúc hợp đồng phải sau ngày bắt đầu", 400);
  }
  const monthlyRent = Number(b.monthly_rent);
  if (!Number.isFinite(monthlyRent) || monthlyRent <= 0) {
    return jsonError("Giá thuê hàng tháng phải lớn hơn 0", 400);
  }

  // Verify room ownership and prevent double-booking occupied rooms
  const roomCheck = await query<{ id: string; status: string; room_code: string }>(
    `SELECT r.id, r.status, r.room_code
     FROM rooms r
     JOIN properties p ON p.id = r.property_id
     WHERE r.id = $1 AND ($2 OR p.landlord_id = $3)`,
    [b.room_id, user.role === "admin", user.userId]
  );
  const room = roomCheck.rows[0];
  if (!room) return jsonError("Không tìm thấy phòng hợp lệ", 404);
  if (room.status === "occupied") {
    return jsonError(`Phòng ${room.room_code} hiện đang có hợp đồng thuê hiệu lực`, 400);
  }

  const code = `HD-${new Date().getFullYear()}-${room.room_code}-${Math.random()
    .toString(36)
    .slice(2, 6)
    .toUpperCase()}`;

  const { rows } = await query<{ id: string }>(
    `INSERT INTO contracts (landlord_id, room_id, tenant_id, contract_code, start_date, end_date,
                            monthly_rent, deposit_amount, billing_day, num_occupants, terms_text, status)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,'active') RETURNING id`,
    [
      user.userId,
      b.room_id,
      b.tenant_id,
      code,
      b.start_date,
      b.end_date,
      monthlyRent,
      Math.max(0, Number(b.deposit_amount || 0)),
      Math.min(28, Math.max(1, Number(b.billing_day || 5))),
      Math.max(1, Number(b.num_occupants || 1)),
      b.terms_text || null,
    ]
  );
  await query("UPDATE rooms SET status = 'occupied', is_listed_public = FALSE, updated_at = NOW() WHERE id = $1", [
    b.room_id,
  ]);
  return Response.json({ id: rows[0].id, contract_code: code });
}
