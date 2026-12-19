import { hashPassword, signToken } from "@/lib/server/auth";
import { jsonError, query } from "@/lib/server/db";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const email = String(body.email || "").trim().toLowerCase();
    const password = String(body.password || "");
    const fullName = String(body.full_name || "").trim();
    const phone = body.phone ? String(body.phone).trim() : null;
    const role: "landlord" | "tenant" = body.role === "tenant" ? "tenant" : "landlord";

    if (!email || !fullName || password.length < 6) {
      return jsonError("Thông tin không hợp lệ (mật khẩu tối thiểu 6 ký tự)", 400);
    }
    const hash = await hashPassword(password);
    const { rows } = await query<{
      id: string;
      email: string;
      full_name: string;
      phone: string | null;
      role: "landlord" | "tenant";
      is_active: boolean;
      created_at: string;
    }>(
      `INSERT INTO users (email, password_hash, full_name, phone, role)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING id, email, full_name, phone, role, is_active, created_at`,
      [email, hash, fullName, phone, role]
    );
    const user = rows[0];
    const token = await signToken({
      userId: user.id,
      email: user.email,
      fullName: user.full_name,
      role: user.role,
    });
    return Response.json({ token, user });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Lỗi đăng ký";
    if (msg.includes("duplicate")) return jsonError("Email này đã được đăng ký", 409, "CONFLICT");
    return jsonError(msg, 500);
  }
}
