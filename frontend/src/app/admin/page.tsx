"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Shield } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { ThemeToggle } from "@/components/ThemeToggle";

interface UserRow {
  id: string;
  email: string;
  full_name: string;
  role: string;
  is_active: boolean;
}

const ROLE_LABELS: Record<string, string> = {
  admin: "Quản trị viên",
  landlord: "Chủ nhà trọ",
  tenant: "Người thuê",
};

export default function AdminPage() {
  const [users, setUsers] = useState<UserRow[]>([]);
  const [stats, setStats] = useState<Record<string, number> | null>(null);

  const load = () => {
    apiFetch<UserRow[]>("/api/admin/users").then(setUsers).catch(() => {});
    apiFetch<Record<string, number>>("/api/admin/stats").then(setStats).catch(() => {});
  };
  useEffect(() => {
    load();
  }, []);

  const toggleActive = async (u: UserRow) => {
    await apiFetch(`/api/admin/users/${u.id}`, {
      method: "PATCH",
      body: JSON.stringify({ is_active: !u.is_active }),
    });
    load();
  };

  return (
    <div className="min-h-screen bg-[var(--bg-canvas)] text-[var(--ink-primary)] transition-colors">
      <header className="sticky top-0 z-20 bg-[var(--bg-canvas)]/90 backdrop-blur-md border-b border-[var(--border-hairline)]">
        <div className="max-w-6xl mx-auto px-5 h-[68px] flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <Shield className="w-5 h-5 text-[#8AD046]" />
            <span className="text-[16px] font-semibold">Quản trị hệ thống · SổTrọ</span>
          </div>
          <div className="flex items-center gap-2.5">
            <ThemeToggle />
            <Link
              href="/dashboard"
              className="h-9 px-3.5 btn-secondary text-[13px] inline-flex items-center gap-1.5"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Về bảng điều khiển</span>
            </Link>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-5 py-7 space-y-5">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[
            ["Tài khoản", stats?.users ?? 0],
            ["Khu trọ", stats?.properties ?? 0],
            ["Tổng số phòng", stats?.rooms ?? 0],
            ["Hợp đồng hiệu lực", stats?.active_contracts ?? 0],
          ].map(([label, val]) => (
            <div key={String(label)} className="surface-card p-5">
              <p className="text-[12px] text-[var(--ink-muted)]">{label}</p>
              <p className="text-[26px] font-bold text-[var(--ink-primary)] tabular-nums mt-1">
                {val}
              </p>
            </div>
          ))}
        </div>

        <div className="surface-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-[13px] border-collapse">
              <thead className="bg-[var(--bg-subtle)] text-[var(--ink-secondary)]">
                <tr className="h-[40px] border-b border-[var(--border-hairline)]">
                  <th className="px-4 text-left font-semibold">Họ và tên</th>
                  <th className="px-4 text-left font-semibold">Email</th>
                  <th className="px-4 text-left font-semibold">Vai trò</th>
                  <th className="px-4 text-center font-semibold">Trạng thái</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-hairline)]">
                {users.map((u) => (
                  <tr key={u.id} className="hover:bg-[var(--bg-subtle)] transition-colors">
                    <td className="px-4 py-3 font-semibold text-[var(--ink-primary)]">
                      {u.full_name}
                    </td>
                    <td className="px-4 py-3 text-[var(--ink-secondary)]">{u.email}</td>
                    <td className="px-4 py-3">
                      <span className="text-[11.5px] font-medium px-2.5 py-0.5 rounded-full bg-[var(--bg-subtle)] text-[var(--ink-primary)]">
                        {ROLE_LABELS[u.role] || u.role}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-center">
                      <button
                        onClick={() => toggleActive(u)}
                        className={`text-[12px] px-3 py-1 rounded-full font-medium transition-colors ${
                          u.is_active
                            ? "bg-[var(--accent-lime-soft)] text-[var(--accent-lime-ink)]"
                            : "bg-rose-500/12 text-rose-700 dark:text-rose-300"
                        }`}
                      >
                        {u.is_active ? "Đang hoạt động" : "Đã khóa"}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </main>
    </div>
  );
}
