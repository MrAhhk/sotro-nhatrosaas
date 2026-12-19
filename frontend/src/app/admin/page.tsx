"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Shield } from "lucide-react";
import { apiFetch } from "@/lib/api";

interface UserRow {
  id: string;
  email: string;
  full_name: string;
  role: string;
  is_active: boolean;
}

export default function AdminPage() {
  const [users, setUsers] = useState<UserRow[]>([]);
  const [stats, setStats] = useState<Record<string, number> | null>(null);

  const load = () => {
    apiFetch<UserRow[]>("/api/admin/users").then(setUsers).catch(() => {});
    apiFetch<Record<string, number>>("/api/admin/stats").then(setStats).catch(() => {});
  };
  useEffect(() => { load(); }, []);

  const toggleActive = async (u: UserRow) => {
    await apiFetch(`/api/admin/users/${u.id}`, {
      method: "PATCH",
      body: JSON.stringify({ is_active: !u.is_active }),
    });
    load();
  };

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="bg-slate-900 text-white px-6 h-16 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <Shield className="w-5 h-5 text-amber-400" />
          <span className="font-bold">Quản trị hệ thống — NhaTroSaaS</span>
        </div>
        <Link href="/dashboard" className="text-xs text-slate-300 hover:text-white">← Về Dashboard</Link>
      </header>
      <main className="max-w-6xl mx-auto p-6 space-y-6">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[
            ["Người dùng", stats?.users ?? 0],
            ["Khu trọ", stats?.properties ?? 0],
            ["Tổng phòng", stats?.rooms ?? 0],
            ["HĐ hiệu lực", stats?.active_contracts ?? 0],
          ].map(([label, val]) => (
            <div key={String(label)} className="bg-white p-5 rounded-2xl border border-slate-200">
              <p className="text-xs text-slate-500">{label}</p>
              <p className="text-2xl font-bold text-slate-900 mt-1">{val}</p>
            </div>
          ))}
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3 text-left">Họ tên</th>
                <th className="px-4 py-3 text-left">Email</th>
                <th className="px-4 py-3 text-left">Vai trò</th>
                <th className="px-4 py-3 text-center">Trạng thái</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {users.map((u) => (
                <tr key={u.id}>
                  <td className="px-4 py-3 font-bold">{u.full_name}</td>
                  <td className="px-4 py-3">{u.email}</td>
                  <td className="px-4 py-3 uppercase text-xs font-semibold text-indigo-700">{u.role}</td>
                  <td className="px-4 py-3 text-center">
                    <button onClick={() => toggleActive(u)} className={`text-xs px-3 py-1 rounded-full font-semibold ${u.is_active ? "bg-emerald-100 text-emerald-800" : "bg-rose-100 text-rose-800"}`}>
                      {u.is_active ? "Hoạt động" : "Đã khóa"}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </main>
    </div>
  );
}
