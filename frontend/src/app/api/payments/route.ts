import { requireLandlord } from "@/lib/server/auth";
import { jsonError, query } from "@/lib/server/db";

export async function POST(req: Request) {
  const user = await requireLandlord(req);
  if (user instanceof Response) return user;
  const b = await req.json();
  const amount = Number(b.amount);
  if (!amount || amount <= 0) return jsonError("Số tiền thanh toán phải lớn hơn 0", 400);

  const invRes = await query<{ total_amount: string; paid_amount: string; invoice_code: string }>(
    "SELECT total_amount, paid_amount, invoice_code FROM invoices WHERE id = $1",
    [b.invoice_id]
  );
  const inv = invRes.rows[0];
  if (!inv) return jsonError("Không tìm thấy hóa đơn", 404);

  const newPaid = Number(inv.paid_amount) + amount;
  const newDebt = Math.max(0, Number(inv.total_amount) - newPaid);
  const newStatus = newDebt === 0 ? "paid" : "partial";

  await query(
    "UPDATE invoices SET paid_amount = $2, debt_amount = $3, status = $4, updated_at = NOW() WHERE id = $1",
    [b.invoice_id, newPaid, newDebt, newStatus]
  );
  const payRes = await query<{ id: string }>(
    `INSERT INTO payments (landlord_id, invoice_id, amount, method, reference_code, notes)
     VALUES ($1,$2,$3,$4,$5,$6) RETURNING *`,
    [user.userId, b.invoice_id, amount, b.method || "vietqr", b.reference_code || null, b.notes || null]
  );
  await query(
    `INSERT INTO cashflow_transactions (landlord_id, tx_type, category, amount, description, reference_id)
     VALUES ($1, 'income', 'Thanh toán hóa đơn', $2, $3, $4)`,
    [user.userId, amount, `Thu tiền hóa đơn ${inv.invoice_code}`, payRes.rows[0].id]
  );
  return Response.json(payRes.rows[0]);
}
