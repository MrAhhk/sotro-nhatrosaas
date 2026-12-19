"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Building2, LogIn, Shield, User } from "lucide-react";
import { useAuth } from "@/lib/auth-context";
import { ThemeToggle } from "@/components/ThemeToggle";

export default function LoginPage() {
  const router = useRouter();
  const { login } = useAuth();
  const [email, setEmail] = useState("chutro@nhatrosaas.vn");
  const [password, setPassword] = useState("Demo@123456");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const user = await login(email, password);
      if (user.role === "admin") router.push("/admin");
      else if (user.role === "tenant") router.push("/tenant");
      else router.push("/dashboard");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Đăng nhập thất bại.");
    } finally {
      setLoading(false);
    }
  };

  const quickFill = (roleEmail: string) => {
    setEmail(roleEmail);
    setPassword("Demo@123456");
  };

  return (
    <div className="min-h-screen bg-[var(--bg-canvas)] text-[var(--ink-primary)] flex items-center justify-center p-5 relative transition-colors">
      <div className="absolute top-5 right-5">
        <ThemeToggle />
      </div>

      <div className="w-full max-w-[420px] surface-card p-7 space-y-6">
        <div className="text-center space-y-1.5">
          <Link
            href="/"
            className="inline-block text-[24px] font-bold tracking-[-0.04em] text-[var(--ink-primary)]"
          >
            SổTrọ<span className="text-[#8AD046]">.</span>
          </Link>
          <p className="text-[13px] text-[var(--ink-secondary)]">
            Đăng nhập vào không gian quản lý nhà trọ
          </p>
        </div>

        <div className="grid grid-cols-3 gap-2">
          {[
            { label: "Chủ trọ", email: "chutro@nhatrosaas.vn", icon: Building2 },
            { label: "Người thuê", email: "nguoithue1@nhatrosaas.vn", icon: User },
            { label: "Quản trị", email: "admin@nhatrosaas.vn", icon: Shield },
          ].map((role) => {
            const Icon = role.icon;
            const active = email === role.email;
            return (
              <button
                key={role.email}
                type="button"
                onClick={() => quickFill(role.email)}
                className={`flex flex-col items-center gap-1.5 py-2.5 px-2 rounded-xl border text-[12px] font-medium transition-colors ${
                  active
                    ? "bg-[var(--accent-lime-soft)] border-[#8AD046]/50 text-[var(--ink-primary)] font-semibold"
                    : "bg-[var(--bg-subtle)] border-[var(--border-hairline)] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{role.label}</span>
              </button>
            );
          })}
        </div>

        {error && (
          <div className="p-3 rounded-xl bg-rose-500/12 border border-rose-500/25 text-rose-700 dark:text-rose-300 text-[12.5px]">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-3.5">
          <div>
            <label className="text-[12px] font-medium text-[var(--ink-secondary)] block mb-1.5">
              Email
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full h-10 px-3.5 text-[13.5px] input-field"
            />
          </div>
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-[12px] font-medium text-[var(--ink-secondary)]">
                Mật khẩu
              </label>
              <Link
                href="/forgot-password"
                className="text-[12px] font-medium text-[var(--accent-lime-ink)] hover:underline"
              >
                Quên mật khẩu?
              </Link>
            </div>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full h-10 px-3.5 text-[13.5px] input-field"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="w-full h-10 btn-primary text-[13.5px] inline-flex items-center justify-center gap-2 disabled:opacity-50"
          >
            <LogIn className="w-4 h-4" />
            <span>{loading ? "Đang đăng nhập..." : "Đăng nhập"}</span>
          </button>
        </form>

        <div className="flex items-center justify-between text-[12.5px] text-[var(--ink-secondary)] pt-1">
          <Link href="/register" className="font-medium text-[var(--ink-primary)] hover:underline">
            Tạo tài khoản mới
          </Link>
          <Link href="/listings" className="hover:text-[var(--ink-primary)] transition-colors">
            Xem phòng trống →
          </Link>
        </div>
      </div>
    </div>
  );
}
