import { requireLandlord } from "@/lib/server/auth";
import { query } from "@/lib/server/db";
import { buildRevenueExcel } from "@/lib/server/engines";

export async function GET(req: Request) {
  const user = await requireLandlord(req);
  if (user instanceof Response) return user;
  const cf = await query<{ m: string; income: string; expense: string }>(
    `SELECT to_char(transaction_date, 'YYYY-MM') AS m,
            COALESCE(SUM(CASE WHEN tx_type='income' THEN amount ELSE 0 END),0) AS income,
            COALESCE(SUM(CASE WHEN tx_type='expense' THEN amount ELSE 0 END),0) AS expense
     FROM cashflow_transactions WHERE ($1 OR landlord_id = $2) GROUP BY m ORDER BY m ASC LIMIT 12`,
    [user.role === "admin", user.userId]
  );
  const rows = cf.rows.map((r) => ({
    month: r.m,
    income: Number(r.income),
    expense: Number(r.expense),
    profit: Number(r.income) - Number(r.expense),
    debt: 0,
  }));
  const buf = await buildRevenueExcel(rows);
  return new Response(new Uint8Array(buf), {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": 'attachment; filename="bao-cao-nhatrosaas.xlsx"',
    },
  });
}
