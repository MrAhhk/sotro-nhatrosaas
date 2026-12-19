import { requireLandlord } from "@/lib/server/auth";
import { jsonError, query } from "@/lib/server/db";

export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await requireLandlord(req);
  if (user instanceof Response) return user;
  const { id } = await params;

  const tRes = await query(
    "SELECT * FROM tenants WHERE id = $1 AND ($2 OR landlord_id = $3)",
    [id, user.role === "admin", user.userId]
  );
  const tenant = tRes.rows[0];
  if (!tenant) return jsonError("Không tìm thấy hồ sơ người thuê", 404);

  const [contractsRes, invoicesRes] = await Promise.all([
    query(
      `SELECT c.id, c.contract_code, c.start_date, c.end_date, c.monthly_rent, c.deposit_amount, c.status,
              r.room_code, p.name AS property_name
       FROM contracts c
       JOIN rooms r ON r.id = c.room_id
       JOIN properties p ON p.id = r.property_id
       WHERE c.tenant_id = $1
       ORDER BY c.start_date DESC`,
      [id]
    ),
    query(
      `SELECT i.id, i.invoice_code, i.billing_month, i.total_amount, i.paid_amount, i.debt_amount, i.status, i.due_date,
              r.room_code
       FROM invoices i
       JOIN rooms r ON r.id = i.room_id
       WHERE i.tenant_id = $1
       ORDER BY i.billing_month DESC
       LIMIT 12`,
      [id]
    ),
  ]);

  return Response.json({
    tenant,
    contracts: contractsRes.rows,
    invoices: invoicesRes.rows,
  });
}

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await requireLandlord(req);
  if (user instanceof Response) return user;
  const { id } = await params;
  const b = await req.json();

  const { rows } = await query(
    `UPDATE tenants
     SET full_name = COALESCE($2, full_name),
         phone = COALESCE($3, phone),
         email = COALESCE($4, email),
         cccd_number = COALESCE($5, cccd_number),
         hometown = COALESCE($6, hometown),
         occupation = COALESCE($7, occupation),
         notes = COALESCE($8, notes),
         updated_at = NOW()
     WHERE id = $1 AND ($9 OR landlord_id = $10)
     RETURNING *`,
    [
      id,
      b.full_name != null ? String(b.full_name).trim() : null,
      b.phone != null ? String(b.phone).trim() : null,
      b.email ?? null,
      b.cccd_number != null ? String(b.cccd_number).trim() : null,
      b.hometown ?? null,
      b.occupation ?? null,
      b.notes ?? null,
      user.role === "admin",
      user.userId,
    ]
  );
  if (!rows[0]) return jsonError("Không tìm thấy người thuê", 404);
  return Response.json(rows[0]);
}

export async function DELETE(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await requireLandlord(req);
  if (user instanceof Response) return user;
  const { id } = await params;
  try {
    const res = await query(
      "DELETE FROM tenants WHERE id = $1 AND ($2 OR landlord_id = $3) RETURNING id",
      [id, user.role === "admin", user.userId]
    );
    if (!res.rows[0]) return jsonError("Không tìm thấy người thuê", 404);
    return Response.json({ deleted: true });
  } catch {
    return jsonError("Không thể xóa người thuê đang có hợp đồng hoặc hóa đơn lưu trữ.", 400);
  }
}
