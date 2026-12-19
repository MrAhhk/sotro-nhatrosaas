"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth-context";
import { ThemeToggle } from "@/components/ThemeToggle";

export default function RegisterPage() {
  const router = useRouter();
  const { register } = useAuth();
  const [form, setForm] = useState({
    full_name: "",
    email: "",
    phone: "",
    password: "",
    role: "landlord" as "landlord" | "tenant",
  });
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const user = await register(form);
      router.push(user.role === "tenant" ? "/tenant" : "/dashboard");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Đăng ký thất bại.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[var(--bg-canvas)] text-[var(--ink-primary)] flex items-center justify-center p-5 relative transition-colors">
      <div className="absolute top-5 right-5">
        <ThemeToggle />
      </div>

      <div className="w-full max-w-[420px] surface-card p-7 space-y-5">
        <div className="text-center space-y-1.5">
          <Link
            href="/"
            className="inline-block text-[24px] font-bold tracking-[-0.04em] text-[var(--ink-primary)]"
          >
            SổTrọ<span className="text-[#8AD046]">.</span>
          </Link>
          <p className="text-[13px] text-[var(--ink-secondary)]">
            Tạo tài khoản chủ nhà hoặc người thuê mới
          </p>
        </div>

        {error && (
          <div className="p-3 rounded-xl bg-rose-500/12 border border-rose-500/25 text-rose-700 dark:text-rose-300 text-[12.5px]">
            {error}
          </div>
        )}

        <form onSubmit={onSubmit} className="space-y-3">
          <input
            required
            placeholder="Họ và tên"
            value={form.full_name}
            onChange={(e) => setForm({ ...form, full_name: e.target.value })}
            className="w-full h-10 px-3.5 text-[13.5px] input-field"
          />
          <input
            type="email"
            required
            placeholder="Email"
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
            className="w-full h-10 px-3.5 text-[13.5px] input-field"
          />
          <input
            placeholder="Số điện thoại"
            value={form.phone}
            onChange={(e) => setForm({ ...form, phone: e.target.value })}
            className="w-full h-10 px-3.5 text-[13.5px] input-field tabular-nums"
          />
          <input
            type="password"
            required
            minLength={6}
            placeholder="Mật khẩu (tối thiểu 6 ký tự)"
            value={form.password}
            onChange={(e) => setForm({ ...form, password: e.target.value })}
            className="w-full h-10 px-3.5 text-[13.5px] input-field"
          />
          <select
            value={form.role}
            onChange={(e) => setForm({ ...form, role: e.target.value as "landlord" | "tenant" })}
            className="w-full h-10 px-3.5 text-[13.5px] input-field"
          >
            <option value="landlord">Chủ nhà trọ</option>
            <option value="tenant">Người thuê trọ</option>
          </select>
          <button
            type="submit"
            disabled={loading}
            className="w-full h-10 btn-primary text-[13.5px] disabled:opacity-50"
          >
            {loading ? "Đang tạo tài khoản..." : "Đăng ký tài khoản"}
          </button>
        </form>

        <p className="text-center text-[12.5px] text-[var(--ink-secondary)]">
          Đã có tài khoản?{" "}
          <Link href="/login" className="font-medium text-[var(--ink-primary)] hover:underline">
            Đăng nhập
          </Link>
        </p>
      </div>
    </div>
  );
}
