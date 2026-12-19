import { requireLandlord } from "@/lib/server/auth";
import { jsonError, query } from "@/lib/server/db";

export async function POST(req: Request) {
  const user = await requireLandlord(req);
  if (user instanceof Response) return user;
  const body = await req.json().catch(() => ({}));
  const invoiceId = body.invoice_id || null;
  const billingMonth = body.billing_month || null;

  const { rows } = await query<{
    id: string;
    invoice_code: string;
    billing_month: string;
    room_code: string;
    tenant_name: string;
    tenant_user_id: string | null;
    debt_amount: string;
    due_date: string;
  }>(
    `SELECT i.id, i.invoice_code, i.billing_month, r.room_code,
            t.full_name AS tenant_name, t.user_id AS tenant_user_id,
            i.debt_amount, i.due_date::text
     FROM invoices i
     JOIN rooms r ON r.id = i.room_id
     JOIN tenants t ON t.id = i.tenant_id
     WHERE ($1 OR i.landlord_id = $2)
       AND i.status IN ('unpaid', 'partial', 'overdue')
       AND i.debt_amount > 0
       AND ($3::uuid IS NULL OR i.id = $3)
       AND ($4::text IS NULL OR i.billing_month = $4)
     ORDER BY r.room_code ASC`,
    [user.role === "admin", user.userId, invoiceId, billingMonth]
  );

  if (rows.length === 0) {
    return jsonError("Không có hóa đơn nào còn công nợ để gửi nhắc thanh toán.", 404);
  }

  const rooms: string[] = [];
  for (const inv of rows) {
    const debtFmt = new Intl.NumberFormat("vi-VN").format(Math.round(Number(inv.debt_amount))) + " đ";
    const dueFmt = String(inv.due_date).slice(0, 10);
    await query(
      `INSERT INTO notifications (user_id, landlord_id, category, title, body, link_url)
       VALUES ($1, $2, 'invoice', $3, $4, '/tenant')`,
      [
        inv.tenant_user_id,
        user.userId,
        `Nhắc thanh toán tiền phòng · Phòng ${inv.room_code}`,
        `Kính gửi ${inv.tenant_name}, hóa đơn ${inv.invoice_code} (kỳ ${inv.billing_month}) còn nợ ${debtFmt}, hạn thanh toán ${dueFmt}. Vui lòng hoàn tất sớm.`,
      ]
    );
    rooms.push(inv.room_code);
  }

  return Response.json({
    ok: true,
    reminded_count: rows.length,
    rooms,
    message: `Đã gửi thông báo nhắc đóng tiền tới ${rows.length} phòng: ${rooms.join(", ")}.`,
  });
}
