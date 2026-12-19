import { signToken, verifyPassword } from "@/lib/server/auth";
import { jsonError, query } from "@/lib/server/db";

export async function POST(req: Request) {
  try {
    const { email, password } = await req.json();
    if (!email || !password) return jsonError("Thiếu email hoặc mật khẩu", 400);
    const { rows } = await query<{
      id: string;
      email: string;
      password_hash: string;
      full_name: string;
      phone: string | null;
      role: "admin" | "landlord" | "tenant";
      is_active: boolean;
      created_at: string;
    }>(
      "SELECT id, email, password_hash, full_name, phone, role, is_active, created_at FROM users WHERE email = $1",
      [String(email).trim().toLowerCase()]
    );
    const user = rows[0];
    if (!user) return jsonError("Email hoặc mật khẩu không đúng", 401, "UNAUTHORIZED");
    if (!user.is_active) return jsonError("Tài khoản đã bị tạm khóa", 403, "FORBIDDEN");
    const ok = await verifyPassword(String(password), user.password_hash);
    if (!ok) return jsonError("Email hoặc mật khẩu không đúng", 401, "UNAUTHORIZED");

    const token = await signToken({
      userId: user.id,
      email: user.email,
      fullName: user.full_name,
      role: user.role,
    });
    return Response.json({
      token,
      user: {
        id: user.id,
        email: user.email,
        full_name: user.full_name,
        phone: user.phone,
        role: user.role,
        is_active: user.is_active,
        created_at: user.created_at,
      },
    });
  } catch (err) {
    return jsonError(err instanceof Error ? err.message : "Lỗi đăng nhập", 500);
  }
}
