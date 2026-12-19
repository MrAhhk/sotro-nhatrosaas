"use client";

import React, { useEffect, useState } from "react";
import { Plus, X } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { formatDate, formatVND } from "@/lib/format";

interface ContractRow {
  id: string;
  contract_code: string;
  room_code?: string;
  tenant_name?: string;
  property_name?: string;
  start_date: string;
  end_date: string;
  monthly_rent: number;
  deposit_amount: number;
  deposit_status: string;
  status: string;
}

interface RoomOption {
  id: string;
  room_code: string;
  base_price: number;
  status: string;
}

interface TenantOption {
  id: string;
  full_name: string;
  phone: string;
}

export default function ContractsPage() {
  const [contracts, setContracts] = useState<ContractRow[]>([]);
  const [rooms, setRooms] = useState<RoomOption[]>([]);
  const [tenants, setTenants] = useState<TenantOption[]>([]);
  const [errMsg, setErrMsg] = useState<string | null>(null);
  const [okMsg, setOkMsg] = useState<string | null>(null);

  // Create Contract Modal
  const [createOpen, setCreateOpen] = useState(false);
  const [creating, setCreating] = useState(false);
  const today = new Date().toISOString().slice(0, 10);
  const nextYear = new Date(Date.now() + 365 * 86_400_000).toISOString().slice(0, 10);
  const [form, setForm] = useState({
    room_id: "",
    tenant_id: "",
    start_date: today,
    end_date: nextYear,
    monthly_rent: "",
    deposit_amount: "",
    billing_day: "5",
    num_occupants: "1",
    terms_text: "",
  });

  // Renew Modal
  const [renewTarget, setRenewTarget] = useState<ContractRow | null>(null);
  const [renewDate, setRenewDate] = useState("2027-12-31");

  const load = () => {
    apiFetch<ContractRow[]>("/api/contracts").then(setContracts).catch(() => {});
    apiFetch<RoomOption[]>("/api/rooms").then(setRooms).catch(() => {});
    apiFetch<TenantOption[]>("/api/tenants").then(setTenants).catch(() => {});
  };

  useEffect(() => {
    load();
  }, []);

  const availableRooms = rooms.filter((r) => r.status !== "occupied");

  const openCreate = () => {
    setErrMsg(null);
    const firstRoom = availableRooms[0];
    setForm({
      room_id: firstRoom?.id || "",
      tenant_id: tenants[0]?.id || "",
      start_date: today,
      end_date: nextYear,
      monthly_rent: firstRoom ? String(firstRoom.base_price) : "4000000",
      deposit_amount: firstRoom ? String(firstRoom.base_price) : "4000000",
      billing_day: "5",
      num_occupants: "1",
      terms_text: "",
    });
    setCreateOpen(true);
  };

  const handleRoomPick = (roomId: string) => {
    const picked = rooms.find((r) => r.id === roomId);
    setForm((f) => ({
      ...f,
      room_id: roomId,
      monthly_rent: picked ? String(picked.base_price) : f.monthly_rent,
      deposit_amount: picked ? String(picked.base_price) : f.deposit_amount,
    }));
  };

  const submitCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreating(true);
    setErrMsg(null);
    try {
      const res = await apiFetch<{ contract_code: string }>("/api/contracts", {
        method: "POST",
        body: JSON.stringify({
          ...form,
          monthly_rent: Number(form.monthly_rent),
          deposit_amount: Number(form.deposit_amount),
          billing_day: Number(form.billing_day),
          num_occupants: Number(form.num_occupants),
        }),
      });
      setCreateOpen(false);
      setOkMsg(`Đã lập hợp đồng ${res.contract_code} và chuyển phòng sang trạng thái Đang thuê.`);
      setTimeout(() => setOkMsg(null), 4000);
      load();
    } catch (err) {
      setErrMsg(err instanceof Error ? err.message : "Không thể lập hợp đồng.");
    } finally {
      setCreating(false);
    }
  };

  const submitRenew = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!renewTarget) return;
    await apiFetch(`/api/contracts/${renewTarget.id}/renew`, {
      method: "POST",
      body: JSON.stringify({ new_end_date: renewDate }),
    });
    setRenewTarget(null);
    setOkMsg(`Đã gia hạn hợp đồng ${renewTarget.contract_code} đến ${formatDate(renewDate)}.`);
    setTimeout(() => setOkMsg(null), 3500);
    load();
  };

  const terminate = async (c: ContractRow) => {
    if (!confirm(`Thanh lý hợp đồng ${c.contract_code} (Phòng ${c.room_code}) và hoàn trả tiền cọc?`))
      return;
    await apiFetch(`/api/contracts/${c.id}/terminate`, {
      method: "POST",
      body: JSON.stringify({
        deposit_status: "refunded",
        settlement_note: "Đã thanh lý và hoàn cọc",
      }),
    });
    setOkMsg(`Đã thanh lý hợp đồng ${c.contract_code} và mở lại phòng ${c.room_code}.`);
    setTimeout(() => setOkMsg(null), 3500);
    load();
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="text-[24px] leading-[30px] font-semibold tracking-[-0.02em] text-[var(--ink-primary)]">
            Hợp đồng & Tiền cọc
          </h1>
          <p className="text-[13px] text-[var(--ink-secondary)] mt-1">
            Lập hợp đồng thuê mới, theo dõi thời hạn, gia hạn và thanh lý hoàn cọc.
          </p>
        </div>
        <button
          onClick={openCreate}
          className="h-10 px-4 btn-primary text-[13px] inline-flex items-center gap-1.5 self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>Lập hợp đồng mới</span>
        </button>
      </div>

      {okMsg && (
        <div className="px-4 py-2.5 rounded-xl bg-[var(--accent-lime-soft)] border border-[#8AD046]/30 text-[var(--accent-lime-ink)] text-[13px] font-medium">
          {okMsg}
        </div>
      )}

      {errMsg && (
        <div className="px-4 py-2.5 rounded-xl bg-rose-500/12 border border-rose-500/25 text-rose-700 dark:text-rose-300 text-[13px]">
          {errMsg}
        </div>
      )}

      <div className="surface-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-[13px] border-collapse">
            <thead className="bg-[var(--bg-subtle)] text-[var(--ink-secondary)]">
              <tr className="h-[40px] border-b border-[var(--border-hairline)]">
                <th className="px-4 text-left font-semibold">Mã hợp đồng</th>
                <th className="px-4 text-left font-semibold">Phòng & Khách thuê</th>
                <th className="px-4 text-left font-semibold">Thời hạn</th>
                <th className="px-4 text-right font-semibold">Giá thuê</th>
                <th className="px-4 text-right font-semibold">Tiền cọc</th>
                <th className="px-4 text-left font-semibold">Trạng thái</th>
                <th className="px-4 text-right font-semibold">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-hairline)]">
              {contracts.map((c) => (
                <tr
                  key={c.id}
                  className={
                    c.status === "expiring_soon"
                      ? "bg-amber-500/[0.06] hover:bg-amber-500/[0.1] transition-colors"
                      : "hover:bg-[var(--bg-subtle)] transition-colors"
                  }
                >
                  <td className="px-4 py-3 font-mono text-[12px] font-semibold text-[var(--ink-primary)]">
                    {c.contract_code}
                  </td>
                  <td className="px-4 py-3">
                    <p className="font-semibold text-[var(--ink-primary)]">Phòng {c.room_code}</p>
                    <p className="text-[12px] text-[var(--ink-secondary)]">{c.tenant_name}</p>
                  </td>
                  <td className="px-4 py-3 text-[12px] tabular-nums text-[var(--ink-secondary)]">
                    {formatDate(c.start_date)} → {formatDate(c.end_date)}
                  </td>
                  <td className="px-4 py-3 text-right font-semibold tabular-nums text-[var(--ink-primary)]">
                    {formatVND(c.monthly_rent)}
                  </td>
                  <td className="px-4 py-3 text-right tabular-nums text-[var(--ink-secondary)]">
                    {formatVND(c.deposit_amount)}
                  </td>
                  <td className="px-4 py-3">
                    {c.status === "expiring_soon" ? (
                      <span className="inline-flex items-center gap-1.5 text-[11.5px] font-medium px-2.5 py-0.5 rounded-full bg-amber-500/15 text-amber-700 dark:text-amber-300">
                        <span className="w-1.5 h-1.5 rounded-full bg-[#F5A446]" />
                        Sắp hết hạn
                      </span>
                    ) : c.status === "active" ? (
                      <span className="inline-flex items-center gap-1.5 text-[11.5px] font-medium px-2.5 py-0.5 rounded-full bg-[var(--accent-lime-soft)] text-[var(--accent-lime-ink)]">
                        <span className="w-1.5 h-1.5 rounded-full bg-[#7BC539]" />
                        Đang hiệu lực
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 text-[11.5px] font-medium px-2.5 py-0.5 rounded-full bg-[var(--bg-subtle)] text-[var(--ink-muted)]">
                        Đã thanh lý
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-right whitespace-nowrap space-x-1.5">
                    {c.status !== "terminated" && (
                      <>
                        <button
                          onClick={() => {
                            setRenewTarget(c);
                            setRenewDate("2027-12-31");
                          }}
                          className="h-7 px-2.5 rounded-lg bg-[var(--bg-subtle)] hover:bg-[var(--bg-hover)] text-[var(--ink-primary)] text-[12px] font-medium transition-colors"
                        >
                          Gia hạn
                        </button>
                        <button
                          onClick={() => terminate(c)}
                          className="h-7 px-2.5 rounded-lg bg-rose-500/12 hover:bg-rose-500/20 text-rose-600 dark:text-rose-400 text-[12px] font-medium transition-colors"
                        >
                          Thanh lý
                        </button>
                      </>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Create Contract Modal */}
      {createOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          style={{ backgroundColor: "var(--scrim)" }}
        >
          <form
            onSubmit={submitCreate}
            className="surface-card w-full max-w-lg p-6 shadow-2xl space-y-4"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-[16px] font-semibold text-[var(--ink-primary)]">
                Lập hợp đồng thuê phòng mới
              </h2>
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                className="p-1 text-[var(--ink-muted)] hover:text-[var(--ink-primary)]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {availableRooms.length === 0 ? (
              <p className="text-[13px] text-[var(--ink-secondary)]">
                Hiện tất cả các phòng đều đang có hợp đồng hiệu lực. Hãy thêm phòng mới hoặc thanh
                lý hợp đồng cũ trước.
              </p>
            ) : (
              <>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[12px] font-medium text-[var(--ink-secondary)] mb-1">
                      Chọn phòng trống
                    </label>
                    <select
                      required
                      value={form.room_id}
                      onChange={(e) => handleRoomPick(e.target.value)}
                      className="w-full h-10 px-3 text-[13px] input-field"
                    >
                      {availableRooms.map((r) => (
                        <option key={r.id} value={r.id}>
                          Phòng {r.room_code} · {formatVND(r.base_price)}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[12px] font-medium text-[var(--ink-secondary)] mb-1">
                      Khách thuê
                    </label>
                    <select
                      required
                      value={form.tenant_id}
                      onChange={(e) => setForm({ ...form, tenant_id: e.target.value })}
                      className="w-full h-10 px-3 text-[13px] input-field"
                    >
                      {tenants.map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.full_name} ({t.phone})
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[12px] font-medium text-[var(--ink-secondary)] mb-1">
                      Ngày bắt đầu
                    </label>
                    <input
                      type="date"
                      required
                      value={form.start_date}
                      onChange={(e) => setForm({ ...form, start_date: e.target.value })}
                      className="w-full h-10 px-3 text-[13px] input-field tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block text-[12px] font-medium text-[var(--ink-secondary)] mb-1">
                      Ngày kết thúc
                    </label>
                    <input
                      type="date"
                      required
                      value={form.end_date}
                      onChange={(e) => setForm({ ...form, end_date: e.target.value })}
                      className="w-full h-10 px-3 text-[13px] input-field tabular-nums"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[12px] font-medium text-[var(--ink-secondary)] mb-1">
                      Giá thuê / tháng (đ)
                    </label>
                    <input
                      type="number"
                      required
                      min={100000}
                      value={form.monthly_rent}
                      onChange={(e) => setForm({ ...form, monthly_rent: e.target.value })}
                      className="w-full h-10 px-3 text-[13px] input-field tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block text-[12px] font-medium text-[var(--ink-secondary)] mb-1">
                      Tiền cọc (đ)
                    </label>
                    <input
                      type="number"
                      required
                      min={0}
                      value={form.deposit_amount}
                      onChange={(e) => setForm({ ...form, deposit_amount: e.target.value })}
                      className="w-full h-10 px-3 text-[13px] input-field tabular-nums"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[12px] font-medium text-[var(--ink-secondary)] mb-1">
                      Ngày chốt hóa đơn hàng tháng
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={28}
                      value={form.billing_day}
                      onChange={(e) => setForm({ ...form, billing_day: e.target.value })}
                      className="w-full h-10 px-3 text-[13px] input-field tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block text-[12px] font-medium text-[var(--ink-secondary)] mb-1">
                      Số người ở
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={10}
                      value={form.num_occupants}
                      onChange={(e) => setForm({ ...form, num_occupants: e.target.value })}
                      className="w-full h-10 px-3 text-[13px] input-field tabular-nums"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[12px] font-medium text-[var(--ink-secondary)] mb-1">
                    Điều khoản bổ sung (tùy chọn)
                  </label>
                  <textarea
                    rows={2}
                    value={form.terms_text}
                    onChange={(e) => setForm({ ...form, terms_text: e.target.value })}
                    placeholder="Báo trước 30 ngày khi trả phòng, giữ gìn vệ sinh chung..."
                    className="w-full p-3 text-[13px] input-field resize-none"
                  />
                </div>

                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setCreateOpen(false)}
                    className="h-9 px-4 btn-secondary text-[13px]"
                  >
                    Hủy
                  </button>
                  <button
                    type="submit"
                    disabled={creating}
                    className="h-9 px-5 btn-primary text-[13px] disabled:opacity-50"
                  >
                    {creating ? "Đang lập..." : "Ký & Lưu hợp đồng"}
                  </button>
                </div>
              </>
            )}
          </form>
        </div>
      )}

      {/* Clean Renew Modal */}
      {renewTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          style={{ backgroundColor: "var(--scrim)" }}
        >
          <form
            onSubmit={submitRenew}
            className="surface-card w-full max-w-sm p-6 shadow-2xl space-y-4"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-[16px] font-semibold text-[var(--ink-primary)]">
                Gia hạn {renewTarget.contract_code}
              </h2>
              <button
                type="button"
                onClick={() => setRenewTarget(null)}
                className="p-1 text-[var(--ink-muted)] hover:text-[var(--ink-primary)]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div>
              <label className="block text-[12px] font-medium text-[var(--ink-secondary)] mb-1.5">
                Ngày hết hạn mới
              </label>
              <input
                type="date"
                required
                value={renewDate}
                onChange={(e) => setRenewDate(e.target.value)}
                className="w-full h-10 px-3 text-[13px] input-field tabular-nums"
              />
            </div>
            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setRenewTarget(null)}
                className="h-9 px-3.5 btn-secondary text-[13px]"
              >
                Hủy
              </button>
              <button type="submit" className="h-9 px-4 btn-primary text-[13px]">
                Xác nhận gia hạn
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
