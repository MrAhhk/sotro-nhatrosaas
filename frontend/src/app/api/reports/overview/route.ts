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

  const [
    props,
    totalR,
    occR,
    availR,
    expC,
    openM,
    pendB,
    debtR,
    series,
    propBreakdown,
    latestBilling,
    invoiceMix,
    recentInv,
  ] = await Promise.all([
    query<{ cnt: string }>("SELECT COUNT(*) AS cnt FROM properties WHERE ($1 OR landlord_id=$2)", [isAdmin, lid]),
    query<{ cnt: string }>(
      "SELECT COUNT(*) AS cnt FROM rooms r JOIN properties p ON p.id=r.property_id WHERE ($1 OR p.landlord_id=$2)",
      [isAdmin, lid]
    ),
    query<{ cnt: string }>(
      "SELECT COUNT(*) AS cnt FROM rooms r JOIN properties p ON p.id=r.property_id WHERE ($1 OR p.landlord_id=$2) AND r.status='occupied'",
      [isAdmin, lid]
    ),
    query<{ cnt: string }>(
      "SELECT COUNT(*) AS cnt FROM rooms r JOIN properties p ON p.id=r.property_id WHERE ($1 OR p.landlord_id=$2) AND r.status='available'",
      [isAdmin, lid]
    ),
    query<{ cnt: string }>(
      "SELECT COUNT(*) AS cnt FROM contracts WHERE ($1 OR landlord_id=$2) AND status IN ('active','expiring_soon') AND end_date <= CURRENT_DATE + INTERVAL '30 days'",
      [isAdmin, lid]
    ),
    query<{ cnt: string }>(
      "SELECT COUNT(*) AS cnt FROM maintenance_requests WHERE ($1 OR landlord_id=$2) AND status IN ('open','in_progress')",
      [isAdmin, lid]
    ),
    query<{ cnt: string }>(
      "SELECT COUNT(*) AS cnt FROM viewing_bookings WHERE ($1 OR landlord_id=$2) AND status='pending'",
      [isAdmin, lid]
    ),
    query<{ s: string }>(
      "SELECT COALESCE(SUM(debt_amount),0) AS s FROM invoices WHERE ($1 OR landlord_id=$2) AND status IN ('unpaid','partial','overdue')",
      [isAdmin, lid]
    ),
    loadMonthlySeries(isAdmin, lid),
    query<{ id: string; name: string; total_rooms: string; occupied_rooms: string }>(
      `SELECT p.id, p.name,
              COUNT(r.id) AS total_rooms,
              COUNT(r.id) FILTER (WHERE r.status = 'occupied') AS occupied_rooms
       FROM properties p
       LEFT JOIN rooms r ON r.property_id = p.id
       WHERE ($1 OR p.landlord_id = $2)
       GROUP BY p.id, p.name
       ORDER BY p.name ASC`,
      [isAdmin, lid]
    ),
    query<{ billing_month: string; billed: string; collected: string; debt: string; unpaid_count: string }>(
      `SELECT billing_month,
              COALESCE(SUM(total_amount),0) AS billed,
              COALESCE(SUM(paid_amount),0) AS collected,
              COALESCE(SUM(debt_amount),0) AS debt,
              COUNT(*) FILTER (WHERE status IN ('unpaid','partial','overdue')) AS unpaid_count
       FROM invoices
       WHERE ($1 OR landlord_id = $2)
       GROUP BY billing_month
       ORDER BY billing_month DESC
       LIMIT 1`,
      [isAdmin, lid]
    ),
    query<{ room_fee: string; electric_fee: string; water_fee: string; total_amount: string }>(
      `SELECT COALESCE(SUM(room_fee),0) AS room_fee,
              COALESCE(SUM(electric_fee),0) AS electric_fee,
              COALESCE(SUM(water_fee),0) AS water_fee,
              COALESCE(SUM(total_amount),0) AS total_amount
       FROM invoices
       WHERE ($1 OR landlord_id = $2)`,
      [isAdmin, lid]
    ),
    query<{
      id: string;
      room_code: string;
      tenant_name: string;
      billing_month: string;
      total_amount: string;
      paid_amount: string;
      debt_amount: string;
      status: string;
      due_date: string;
    }>(
      `SELECT i.id, r.room_code, t.full_name AS tenant_name, i.billing_month,
              i.total_amount, i.paid_amount, i.debt_amount, i.status, i.due_date::text
       FROM invoices i
       JOIN rooms r ON r.id = i.room_id
       JOIN tenants t ON t.id = i.tenant_id
       WHERE ($1 OR i.landlord_id = $2)
       ORDER BY
         CASE WHEN i.status IN ('overdue','unpaid','partial') THEN 0 ELSE 1 END,
         i.billing_month DESC,
         r.room_code ASC
       LIMIT 7`,
      [isAdmin, lid]
    ),
  ]);

  const totalRooms = Number(totalR.rows[0]?.cnt ?? 0);
  const occupied = Number(occR.rows[0]?.cnt ?? 0);
  const income6m = series.reduce((a, b) => a + b.income, 0);
  const expense6m = series.reduce((a, b) => a + b.expense, 0);

  const cur = latestBilling.rows[0];
  const mix = invoiceMix.rows[0];
  const roomFeeTotal = Number(mix?.room_fee ?? 0);
  const electricFeeTotal = Number(mix?.electric_fee ?? 0);
  const waterFeeTotal = Number(mix?.water_fee ?? 0);
  const invoiceGrandTotal = Number(mix?.total_amount ?? 0);
  const otherFeeTotal = Math.max(0, invoiceGrandTotal - roomFeeTotal - electricFeeTotal - waterFeeTotal);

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
    property_breakdown: propBreakdown.rows.map((p) => ({
      id: p.id,
      name: p.name,
      total_rooms: Number(p.total_rooms),
      occupied_rooms: Number(p.occupied_rooms),
    })),
    current_month_billing: cur
      ? {
          month: cur.billing_month,
          billed: Number(cur.billed),
          collected: Number(cur.collected),
          debt: Number(cur.debt),
          unpaid_count: Number(cur.unpaid_count),
        }
      : null,
    revenue_mix: {
      total: invoiceGrandTotal,
      room_fee: roomFeeTotal,
      electric_fee: electricFeeTotal,
      water_fee: waterFeeTotal,
      other_fee: otherFeeTotal,
    },
    recent_invoices: recentInv.rows.map((r) => ({
      id: r.id,
      room_code: r.room_code,
      tenant_name: r.tenant_name,
      billing_month: r.billing_month,
      total_amount: Number(r.total_amount),
      paid_amount: Number(r.paid_amount),
      debt_amount: Number(r.debt_amount),
      status: r.status,
      due_date: r.due_date,
    })),
  });
}
