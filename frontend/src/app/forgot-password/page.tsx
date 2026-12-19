"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ArrowLeft, CheckCircle2, KeyRound, Mail } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { ThemeToggle } from "@/components/ThemeToggle";

export default function ForgotPasswordPage() {
  const [step, setStep] = useState<"request" | "reset" | "done">("request");
  const [email, setEmail] = useState("chutro@nhatrosaas.vn");
  const [resetToken, setResetToken] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  const handleRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await apiFetch<{ ok: boolean; message: string; reset_token: string }>(
        "/api/auth/forgot-password",
        {
          method: "POST",
          body: JSON.stringify({ email }),
        }
      );
      setResetToken(res.reset_token);
      setInfo(res.message);
      setStep("reset");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Không thể gửi yêu cầu khôi phục.");
    } finally {
      setLoading(false);
    }
  };

  const handleReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (newPassword.length < 6) {
      setError("Mật khẩu mới cần tối thiểu 6 ký tự.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setError("Mật khẩu xác nhận không khớp.");
      return;
    }
    setLoading(true);
    try {
      await apiFetch("/api/auth/reset-password", {
        method: "POST",
        body: JSON.stringify({ token: resetToken, new_password: newPassword }),
      });
      setStep("done");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Không thể đặt lại mật khẩu.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[var(--bg-canvas)] text-[var(--ink-primary)] flex items-center justify-center p-5 relative transition-colors">
      <div className="absolute top-5 right-5">
        <ThemeToggle />
      </div>

      <div className="w-full max-w-[430px] surface-card p-7 space-y-5">
        <div className="space-y-1.5">
          <Link
            href="/login"
            className="inline-flex items-center gap-1.5 text-[12.5px] font-medium text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Quay lại đăng nhập</span>
          </Link>
          <h1 className="text-[22px] font-semibold tracking-[-0.02em] text-[var(--ink-primary)] pt-1">
            Khôi phục mật khẩu
          </h1>
          <p className="text-[13px] text-[var(--ink-secondary)]">
            {step === "request"
              ? "Nhập email tài khoản để nhận mã xác thực đặt lại mật khẩu."
              : step === "reset"
              ? "Nhập mật khẩu mới cho tài khoản của bạn."
              : "Mật khẩu đã được cập nhật thành công."}
          </p>
        </div>

        {error && (
          <div className="p-3 rounded-xl bg-rose-500/12 border border-rose-500/25 text-rose-700 dark:text-rose-300 text-[12.5px]">
            {error}
          </div>
        )}

        {step === "request" && (
          <form onSubmit={handleRequest} className="space-y-3.5">
            <div>
              <label className="text-[12px] font-medium text-[var(--ink-secondary)] block mb-1.5">
                Email đăng ký
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="email@nhatrosaas.vn"
                className="w-full h-10 px-3.5 text-[13.5px] input-field"
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="w-full h-10 btn-primary text-[13.5px] inline-flex items-center justify-center gap-2 disabled:opacity-50"
            >
              <Mail className="w-4 h-4" />
              <span>{loading ? "Đang tạo mã khôi phục..." : "Nhận mã khôi phục"}</span>
            </button>
          </form>
        )}

        {step === "reset" && (
          <form onSubmit={handleReset} className="space-y-3.5">
            {info && (
              <div className="p-3 rounded-xl bg-[var(--accent-lime-soft)] border border-[#8AD046]/30 text-[var(--accent-lime-ink)] text-[12px]">
                {info}
              </div>
            )}
            <div>
              <label className="text-[12px] font-medium text-[var(--ink-secondary)] block mb-1.5">
                Mã xác thực (hiệu lực 15 phút)
              </label>
              <input
                required
                value={resetToken}
                onChange={(e) => setResetToken(e.target.value)}
                className="w-full h-10 px-3 text-[12px] font-mono input-field"
              />
            </div>
            <div>
              <label className="text-[12px] font-medium text-[var(--ink-secondary)] block mb-1.5">
                Mật khẩu mới
              </label>
              <input
                type="password"
                required
                minLength={6}
                placeholder="Tối thiểu 6 ký tự"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="w-full h-10 px-3.5 text-[13.5px] input-field"
              />
            </div>
            <div>
              <label className="text-[12px] font-medium text-[var(--ink-secondary)] block mb-1.5">
                Xác nhận mật khẩu mới
              </label>
              <input
                type="password"
                required
                minLength={6}
                placeholder="Nhập lại mật khẩu mới"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="w-full h-10 px-3.5 text-[13.5px] input-field"
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="w-full h-10 btn-primary text-[13.5px] inline-flex items-center justify-center gap-2 disabled:opacity-50"
            >
              <KeyRound className="w-4 h-4" />
              <span>{loading ? "Đang cập nhật..." : "Đặt lại mật khẩu"}</span>
            </button>
          </form>
        )}

        {step === "done" && (
          <div className="space-y-4">
            <div className="p-4 rounded-2xl bg-[var(--accent-lime-soft)] border border-[#8AD046]/30 flex items-start gap-3">
              <CheckCircle2 className="w-5 h-5 text-[#69B82F] shrink-0 mt-0.5" />
              <div className="text-[13px] text-[var(--ink-primary)]">
                <p className="font-semibold">Đặt lại mật khẩu thành công</p>
                <p className="text-[12px] text-[var(--ink-secondary)] mt-0.5">
                  Tài khoản <strong>{email}</strong> đã sẵn sàng đăng nhập bằng mật khẩu mới.
                </p>
              </div>
            </div>
            <Link
              href="/login"
              className="w-full h-10 btn-primary text-[13.5px] inline-flex items-center justify-center"
            >
              Về trang đăng nhập
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}
