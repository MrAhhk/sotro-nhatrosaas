import { hashPassword, verifyResetToken } from "@/lib/server/auth";
import { jsonError, query } from "@/lib/server/db";

export async function POST(req: Request) {
  try {
    const { token, new_password } = await req.json();
    if (!token || typeof token !== "string") {
      return jsonError("Thiếu mã khôi phục mật khẩu", 400);
    }
    const pwd = String(new_password || "");
    if (pwd.length < 6) {
      return jsonError("Mật khẩu mới cần tối thiểu 6 ký tự", 400);
    }

    const verified = await verifyResetToken(token.trim());
    if (!verified) {
      return jsonError("Mã khôi phục không hợp lệ hoặc đã hết hạn", 400);
    }

    const { rows } = await query<{ id: string; password_hash: string }>(
      "SELECT id, password_hash FROM users WHERE id = $1",
      [verified.userId]
    );
    const user = rows[0];
    if (!user || user.password_hash.slice(0, 12) !== verified.ph) {
      return jsonError("Mã khôi phục đã được sử dụng hoặc không còn hiệu lực", 400);
    }

    const nextHash = await hashPassword(pwd);
    await query("UPDATE users SET password_hash = $1, updated_at = NOW() WHERE id = $2", [
      nextHash,
      user.id,
    ]);

    return Response.json({
      ok: true,
      message: "Đặt lại mật khẩu thành công. Bạn có thể đăng nhập ngay bằng mật khẩu mới.",
    });
  } catch (err) {
    return jsonError(err instanceof Error ? err.message : "Lỗi đặt lại mật khẩu", 500);
  }
}
