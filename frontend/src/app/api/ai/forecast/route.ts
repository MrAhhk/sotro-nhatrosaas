import { requireLandlord } from "@/lib/server/auth";
import { query } from "@/lib/server/db";
import { forecastRevenueAndOccupancy } from "@/lib/server/engines";

export async function GET(req: Request) {
  const user = await requireLandlord(req);
  if (user instanceof Response) return user;
  const isAdmin = user.role === "admin";
  const lid = user.userId;

  const [seriesRes, totalR, occR, expC] = await Promise.all([
    query<{ m: string; rev: string }>(
      `SELECT to_char(transaction_date, 'YYYY-MM') AS m, COALESCE(SUM(amount),0) AS rev
       FROM cashflow_transactions WHERE ($1 OR landlord_id=$2) AND tx_type='income'
       GROUP BY m ORDER BY m ASC LIMIT 12`,
      [isAdmin, lid]
    ),
    query<{ cnt: string }>(
      "SELECT COUNT(*) AS cnt FROM rooms r JOIN properties p ON p.id=r.property_id WHERE ($1 OR p.landlord_id=$2)",
      [isAdmin, lid]
    ),
    query<{ cnt: string }>(
      "SELECT COUNT(*) AS cnt FROM rooms r JOIN properties p ON p.id=r.property_id WHERE ($1 OR p.landlord_id=$2) AND r.status='occupied'",
      [isAdmin, lid]
    ),
    query<{ cnt: string }>(
      "SELECT COUNT(*) AS cnt FROM contracts WHERE ($1 OR landlord_id=$2) AND status IN ('active','expiring_soon') AND end_date <= CURRENT_DATE + INTERVAL '30 days'",
      [isAdmin, lid]
    ),
  ]);

  const months = seriesRes.rows.map((r) => r.m);
  const revs = seriesRes.rows.map((r) => Number(r.rev));
  const totalRooms = Number(totalR.rows[0]?.cnt ?? 0);
  const occPct = totalRooms > 0 ? (Number(occR.rows[0]?.cnt ?? 0) / totalRooms) * 100 : 0;

  return Response.json(
    forecastRevenueAndOccupancy(months, revs, occPct, totalRooms, Number(expC.rows[0]?.cnt ?? 0), 3)
  );
}
