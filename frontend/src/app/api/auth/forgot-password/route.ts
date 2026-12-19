import { signResetToken } from "@/lib/server/auth";
import { jsonError, query } from "@/lib/server/db";

export async function POST(req: Request) {
  try {
    const { email } = await req.json();
    const normalized = String(email || "").trim().toLowerCase();
    if (!normalized || !normalized.includes("@")) {
      return jsonError("Vui lòng nhập địa chỉ email hợp lệ", 400);
    }

    const { rows } = await query<{
      id: string;
      email: string;
      password_hash: string;
      is_active: boolean;
    }>("SELECT id, email, password_hash, is_active FROM users WHERE email = $1", [normalized]);

    const user = rows[0];
    if (!user) {
      return jsonError("Không tìm thấy tài khoản gắn với email này", 404);
    }
    if (!user.is_active) {
      return jsonError("Tài khoản đang bị tạm khóa, vui lòng liên hệ quản trị viên", 403);
    }

    const resetToken = await signResetToken(user.id, user.email, user.password_hash.slice(0, 12));
    return Response.json({
      ok: true,
      message: "Đã tạo mã khôi phục mật khẩu (hiệu lực 15 phút, sử dụng 1 lần).",
      reset_token: resetToken,
    });
  } catch (err) {
    return jsonError(err instanceof Error ? err.message : "Lỗi tạo mã khôi phục", 500);
  }
}
