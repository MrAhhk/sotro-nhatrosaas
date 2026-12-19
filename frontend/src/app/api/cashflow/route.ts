import { requireLandlord } from "@/lib/server/auth";
import { query } from "@/lib/server/db";

export async function GET(req: Request) {
  const user = await requireLandlord(req);
  if (user instanceof Response) return user;
  const { rows } = await query(
    `SELECT * FROM cashflow_transactions WHERE ($1 OR landlord_id = $2)
     ORDER BY transaction_date DESC, created_at DESC LIMIT 200`,
    [user.role === "admin", user.userId]
  );
  return Response.json(rows);
}

export async function POST(req: Request) {
  const user = await requireLandlord(req);
  if (user instanceof Response) return user;
  const b = await req.json();
  const { rows } = await query(
    `INSERT INTO cashflow_transactions (landlord_id, property_id, tx_type, category, amount, description, transaction_date)
     VALUES ($1,$2,$3,$4,$5,$6,COALESCE($7, CURRENT_DATE)) RETURNING *`,
    [user.userId, b.property_id || null, b.tx_type, String(b.category).trim(), Number(b.amount), String(b.description).trim(), b.transaction_date || null]
  );
  return Response.json(rows[0]);
}
