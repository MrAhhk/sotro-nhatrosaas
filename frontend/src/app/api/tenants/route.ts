import { requireLandlord } from "@/lib/server/auth";
import { query } from "@/lib/server/db";

export async function GET(req: Request) {
  const user = await requireLandlord(req);
  if (user instanceof Response) return user;
  const { rows } =
    user.role === "admin"
      ? await query("SELECT * FROM tenants ORDER BY created_at DESC")
      : await query("SELECT * FROM tenants WHERE landlord_id = $1 ORDER BY created_at DESC", [user.userId]);
  return Response.json(rows);
}

export async function POST(req: Request) {
  const user = await requireLandlord(req);
  if (user instanceof Response) return user;
  const b = await req.json();
  const { rows } = await query(
    `INSERT INTO tenants (landlord_id, full_name, phone, email, cccd_number, hometown, occupation, emergency_contact, notes)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9) RETURNING *`,
    [
      user.userId, String(b.full_name).trim(), String(b.phone).trim(), b.email || null,
      String(b.cccd_number).trim(), b.hometown || null, b.occupation || null, b.emergency_contact || null, b.notes || null,
    ]
  );
  return Response.json(rows[0]);
}
