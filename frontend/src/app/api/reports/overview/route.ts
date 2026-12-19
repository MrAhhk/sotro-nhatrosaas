import { requireLandlord } from "@/lib/server/auth";
import { query } from "@/lib/server/db";
import type { ReportRow } from "@/lib/server/engines";

async function loadMonthlySeries(isAdmin: boolean, landlordId: string): Promise<ReportRow[]> {
  const cf = await query<{ m: string; income: string; expense: string }>(
    `SELECT to_char(transaction_date, 'YYYY-MM') AS m,
            COALESCE(SUM(CASE WHEN tx_type='income' THEN amount ELSE 0 END),0) AS income,
            COALESCE(SUM(CASE WHEN tx_type='expense' THEN amount ELSE 0 END),0) AS expense
     FROM cashflow_transactions WHERE ($1 OR landlord_id = $2)
     GROUP BY m ORDER BY m ASC LIMIT 12`,
    [isAdmin, landlordId]
  );
  const debts = await query<{ billing_month: string; debt: string }>(
    `SELECT billing_month, COALESCE(SUM(debt_amount),0) AS debt
     FROM invoices WHERE ($1 OR landlord_id = $2) GROUP BY billing_month`,
    [isAdmin, landlordId]
  );
  const debtMap = new Map(debts.rows.map((d) => [d.billing_month, Number(d.debt)]));
  return cf.rows.map((r) => {
    const income = Number(r.income);
    const expense = Number(r.expense);
    return { month: r.m, income, expense, profit: income - expense, debt: debtMap.get(r.m) ?? 0 };
  });
}

export async function GET(req: Request) {
  const user = await requireLandlord(req);
  if (user instanceof Response) return user;
  const isAdmin = user.role === "admin";
  const lid = user.userId;

  const [props, totalR, occR, availR, expC, openM, pendB, debtR, series] = await Promise.all([
    query<{ cnt: string }>("SELECT COUNT(*) AS cnt FROM properties WHERE ($1 OR landlord_id=$2)", [isAdmin, lid]),
    query<{ cnt: string }>("SELECT COUNT(*) AS cnt FROM rooms r JOIN properties p ON p.id=r.property_id WHERE ($1 OR p.landlord_id=$2)", [isAdmin, lid]),
    query<{ cnt: string }>("SELECT COUNT(*) AS cnt FROM rooms r JOIN properties p ON p.id=r.property_id WHERE ($1 OR p.landlord_id=$2) AND r.status='occupied'", [isAdmin, lid]),
    query<{ cnt: string }>("SELECT COUNT(*) AS cnt FROM rooms r JOIN properties p ON p.id=r.property_id WHERE ($1 OR p.landlord_id=$2) AND r.status='available'", [isAdmin, lid]),
    query<{ cnt: string }>("SELECT COUNT(*) AS cnt FROM contracts WHERE ($1 OR landlord_id=$2) AND status IN ('active','expiring_soon') AND end_date <= CURRENT_DATE + INTERVAL '30 days'", [isAdmin, lid]),
    query<{ cnt: string }>("SELECT COUNT(*) AS cnt FROM maintenance_requests WHERE ($1 OR landlord_id=$2) AND status IN ('open','in_progress')", [isAdmin, lid]),
    query<{ cnt: string }>("SELECT COUNT(*) AS cnt FROM viewing_bookings WHERE ($1 OR landlord_id=$2) AND status='pending'", [isAdmin, lid]),
    query<{ s: string }>("SELECT COALESCE(SUM(debt_amount),0) AS s FROM invoices WHERE ($1 OR landlord_id=$2) AND status IN ('unpaid','partial','overdue')", [isAdmin, lid]),
    loadMonthlySeries(isAdmin, lid),
  ]);

  const totalRooms = Number(totalR.rows[0]?.cnt ?? 0);
  const occupied = Number(occR.rows[0]?.cnt ?? 0);
  const income6m = series.reduce((a, b) => a + b.income, 0);
  const expense6m = series.reduce((a, b) => a + b.expense, 0);

  return Response.json({
    total_properties: Number(props.rows[0]?.cnt ?? 0),
    total_rooms: totalRooms,
    occupied_rooms: occupied,
    available_rooms: Number(availR.rows[0]?.cnt ?? 0),
    occupancy_rate: totalRooms > 0 ? Math.round((occupied / totalRooms) * 1000) / 10 : 0,
    expiring_contracts_30d: Number(expC.rows[0]?.cnt ?? 0),
    open_maintenance: Number(openM.rows[0]?.cnt ?? 0),
    pending_bookings: Number(pendB.rows[0]?.cnt ?? 0),
    total_debt: Number(debtR.rows[0]?.s ?? 0),
    total_income_6m: income6m,
    total_expense_6m: expense6m,
    total_profit_6m: income6m - expense6m,
    monthly_series: series,
  });
}
