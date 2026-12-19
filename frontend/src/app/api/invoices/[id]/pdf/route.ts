import { requireAuth } from "@/lib/server/auth";
import { jsonError, query } from "@/lib/server/db";
import { buildInvoicePdf } from "@/lib/server/engines";

export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await requireAuth(req);
  if (user instanceof Response) return user;
  const { id } = await params;
  const { rows } = await query<{
    invoice_code: string;
    billing_month: string;
    room_code: string;
    tenant_name: string;
    room_fee: string;
    electric_fee: string;
    water_fee: string;
    service_fees_json: { amount?: number }[];
    total_amount: string;
    paid_amount: string;
    debt_amount: string;
    status: string;
    due_date: string;
  }>(
    `SELECT i.*, r.room_code, t.full_name AS tenant_name
     FROM invoices i JOIN rooms r ON r.id = i.room_id JOIN tenants t ON t.id = i.tenant_id
     WHERE i.id = $1`,
    [id]
  );
  const inv = rows[0];
  if (!inv) return jsonError("Không tìm thấy hóa đơn", 404);
  const serviceTotal = Array.isArray(inv.service_fees_json)
    ? inv.service_fees_json.reduce((acc, s) => acc + Number(s.amount || 0), 0)
    : 0;
  const bytes = await buildInvoicePdf({
    invoice_code: inv.invoice_code,
    billing_month: inv.billing_month,
    room_code: inv.room_code,
    tenant_name: inv.tenant_name,
    room_fee: Number(inv.room_fee),
    electric_fee: Number(inv.electric_fee),
    water_fee: Number(inv.water_fee),
    service_total: serviceTotal,
    total_amount: Number(inv.total_amount),
    paid_amount: Number(inv.paid_amount),
    debt_amount: Number(inv.debt_amount),
    status: inv.status,
    due_date: String(inv.due_date).slice(0, 10),
  });

  return new Response(Buffer.from(bytes), {
    status: 200,
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${inv.invoice_code}.pdf"`,
    },
  });
}
