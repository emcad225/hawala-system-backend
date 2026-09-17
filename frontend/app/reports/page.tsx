"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";

type UserRole = "ADMIN" | "MANAGER" | "AGENT" | "ACCOUNTANT";

type Transfer = {
  id: string;
  reference: string;
  amount: string | number;
  fee: string | number;
  currency: string;
  status: "PENDING" | "IN_TRANSIT" | "ARRIVED_AT_OFFICE" | "COMPLETED" | "CANCELLED";
  createdAt: string;
  sender?: { fullName: string; phone: string } | null;
  receiver?: { fullName: string; phone: string } | null;
  deliveryOffice?: {
    name: string;
    city?: { name: string; country?: { name: string } | null } | null;
  } | null;
};

type BalanceTransaction = {
  id: string;
  amount: string | number;
  type: string;
  currency?: string | null;
  note?: string | null;
  createdAt: string;
  user?: { fullName: string; role?: UserRole } | null;
};

export default function ReportsPage() {
  const router = useRouter();
  const [darkMode, setDarkMode] = useState(false);
  const [role, setRole] = useState<UserRole | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [transfers, setTransfers] = useState<Transfer[]>([]);
  const [history, setHistory] = useState<BalanceTransaction[]>([]);

  useEffect(() => {
    const stored = localStorage.getItem("user");
    const token = localStorage.getItem("token");
    if (!stored || !token) {
      router.replace("/");
      return;
    }
    try {
      const user = JSON.parse(stored) as { role?: UserRole };
      if (
        user.role !== "ADMIN" &&
        user.role !== "MANAGER" &&
        user.role !== "ACCOUNTANT"
      ) {
        router.replace("/dashboard");
        return;
      }
      setRole(user.role ?? null);
    } catch {
      router.replace("/");
    }
  }, [router]);

  useEffect(() => {
    function updateTheme() {
      const hour = new Date().getHours();
      const night = hour >= 18 || hour < 6;
      setDarkMode(night);
    }
    updateTheme();
    const timer = setInterval(updateTheme, 60000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    if (!role) return;

    async function loadReports() {
      try {
        setLoading(true);
        setError("");
        const token = localStorage.getItem("token");
        if (!token) throw new Error("يجب تسجيل الدخول أولاً");

        const [transfersResponse, historyResponse] = await Promise.all([
          fetch("http://localhost:5000/api/transfers", {
            headers: { Authorization: `Bearer ${token}` },
          }),
          fetch("http://localhost:5000/api/balances/history", {
            headers: { Authorization: `Bearer ${token}` },
          }),
        ]);

        const transfersResult = await transfersResponse.json();
        const historyResult = await historyResponse.json();

        if (!transfersResponse.ok) {
          throw new Error(
            transfersResult?.message || "فشل جلب الحوالات"
          );
        }
        if (!historyResponse.ok) {
          throw new Error(
            historyResult?.message || "فشل جلب الحركات المالية"
          );
        }

        setTransfers(
          Array.isArray(transfersResult?.data) ? transfersResult.data : []
        );
        setHistory(
          Array.isArray(historyResult?.data) ? historyResult.data : []
        );
      } catch (err) {
        setError(err instanceof Error ? err.message : "فشل تحميل التقارير");
      } finally {
        setLoading(false);
      }
    }

    loadReports();
  }, [role]);

  const stats = useMemo(() => {
    const completed = transfers.filter((t) => t.status === "COMPLETED");
    const cancelled = transfers.filter((t) => t.status === "CANCELLED");
    const active = transfers.filter((t) => t.status !== "CANCELLED");
    const commission = completed.reduce(
      (sum, t) => sum + (Number(t.fee) || 0),
      0
    );
    return {
      total: transfers.length,
      active: active.length,
      completed: completed.length,
      cancelled: cancelled.length,
      commission,
      history: history.length,
    };
  }, [transfers, history]);

  function statusLabel(status: Transfer["status"]) {
    return {
      PENDING: "معلقة",
      IN_TRANSIT: "في الطريق",
      ARRIVED_AT_OFFICE: "وصلت للمكتب",
      COMPLETED: "مكتملة",
      CANCELLED: "ملغاة",
    }[status];
  }

  function transactionLabel(type: string) {
    return {
      DEPOSIT: "إضافة رصيد",
      WITHDRAW: "سحب رصيد",
      TRANSFER: "حوالة",
      REFUND: "استرجاع",
    }[type] || type;
  }

  return (
    <main
      dir="rtl"
      className={`min-h-screen ${
        darkMode ? "bg-[#080d18] text-white" : "bg-[#f5f7fb] text-slate-900"
      }`}
    >
      <header
        className={`sticky top-0 z-50 border-b backdrop-blur ${
          darkMode
            ? "border-slate-800 bg-[#0b1220]/95"
            : "border-slate-200 bg-white/95"
        }`}
      >
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-4 sm:px-6 lg:px-8">
          <div>
            <h1 className="text-xl font-bold">التقارير المالية والتشغيلية</h1>
            <p className="mt-1 text-xs text-slate-400">محاسب — عرض وتحليل البيانات</p>
          </div>
          <button
            type="button"
            onClick={() => router.push("/dashboard")}
            className={`rounded-xl border px-4 py-2 text-sm font-semibold ${
              darkMode
                ? "border-slate-700 bg-slate-800 text-slate-200"
                : "border-slate-200 bg-white text-slate-700"
            }`}
          >
            العودة
          </button>
        </div>
      </header>

      <div className="mx-auto max-w-7xl px-4 py-7 sm:px-6 lg:px-8">
        <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[
            ["إجمالي الحوالات", stats.total, ""],
            ["الحوالات النشطة", stats.active, ""],
            ["الحوالات المكتملة", stats.completed, ""],
            ["الحوالات الملغاة", stats.cancelled, ""],
            ["إجمالي العمولات المكتملة", stats.commission.toFixed(2), ""],
            ["حركات الأرصدة", stats.history, ""],
          ].map(([label, value], index) => (
            <div
              key={index}
              className={`rounded-2xl border p-5 shadow-sm ${
                darkMode
                  ? "border-slate-800 bg-[#111827]"
                  : "border-slate-200 bg-white"
              }`}
            >
              <p className="text-sm text-slate-400">{label}</p>
              <p className="mt-3 text-2xl font-bold">{value}</p>
            </div>
          ))}
        </section>

        {error && (
          <div className="mt-6 rounded-xl border border-red-200 bg-red-50 p-4 text-sm font-semibold text-red-600">
            {error}
          </div>
        )}

        <section
          className={`mt-6 overflow-hidden rounded-3xl border ${
            darkMode
              ? "border-slate-800 bg-[#111827]"
              : "border-slate-200 bg-white"
          }`}
        >
          <div className="border-b p-5">
            <h2 className="text-lg font-bold">آخر الحوالات</h2>
            <p className="mt-1 text-sm text-slate-400">
              مراجعة مالية وتشغيلية للحوالات
            </p>
          </div>

          {loading ? (
            <div className="p-10 text-center text-sm text-slate-400">
              جاري تحميل التقارير...
            </div>
          ) : transfers.length === 0 ? (
            <div className="p-10 text-center text-sm text-slate-400">
              لا توجد حوالات
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full text-right text-sm">
                <thead className={darkMode ? "bg-slate-800" : "bg-slate-50"}>
                  <tr>
                    <th className="px-4 py-3">الرقم</th>
                    <th className="px-4 py-3">المرسل</th>
                    <th className="px-4 py-3">المستلم</th>
                    <th className="px-4 py-3">المبلغ</th>
                    <th className="px-4 py-3">العمولة</th>
                    <th className="px-4 py-3">الحالة</th>
                    <th className="px-4 py-3">مكتب التسليم</th>
                  </tr>
                </thead>
                <tbody>
                  {transfers.slice(0, 50).map((t) => (
                    <tr
                      key={t.id}
                      className={`border-t ${
                        darkMode ? "border-slate-800" : "border-slate-100"
                      }`}
                    >
                      <td className="px-4 py-3 font-semibold">{t.reference}</td>
                      <td className="px-4 py-3">{t.sender?.fullName || "-"}</td>
                      <td className="px-4 py-3">{t.receiver?.fullName || "-"}</td>
                      <td className="px-4 py-3 font-semibold">
                        {Number(t.amount).toFixed(2)} {t.currency}
                      </td>
                      <td className="px-4 py-3">
                        {Number(t.fee).toFixed(2)} {t.currency}
                      </td>
                      <td className="px-4 py-3">{statusLabel(t.status)}</td>
                      <td className="px-4 py-3">
                        {t.deliveryOffice?.name || "-"}
                        {t.deliveryOffice?.city?.name
                          ? ` — ${t.deliveryOffice.city.name}`
                          : ""}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <section
          className={`mt-6 overflow-hidden rounded-3xl border ${
            darkMode
              ? "border-slate-800 bg-[#111827]"
              : "border-slate-200 bg-white"
          }`}
        >
          <div className="border-b p-5">
            <h2 className="text-lg font-bold">آخر الحركات المالية</h2>
            <p className="mt-1 text-sm text-slate-400">
              الإضافات والسحوبات والحوالات والاسترجاعات
            </p>
          </div>

          {history.length === 0 ? (
            <div className="p-10 text-center text-sm text-slate-400">
              لا توجد حركات مالية
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full text-right text-sm">
                <thead className={darkMode ? "bg-slate-800" : "bg-slate-50"}>
                  <tr>
                    <th className="px-4 py-3">المستخدم</th>
                    <th className="px-4 py-3">نوع الحركة</th>
                    <th className="px-4 py-3">المبلغ</th>
                    <th className="px-4 py-3">العملة</th>
                    <th className="px-4 py-3">الملاحظة</th>
                    <th className="px-4 py-3">التاريخ</th>
                  </tr>
                </thead>
                <tbody>
                  {history.slice(0, 50).map((h) => (
                    <tr
                      key={h.id}
                      className={`border-t ${
                        darkMode ? "border-slate-800" : "border-slate-100"
                      }`}
                    >
                      <td className="px-4 py-3">
                        {h.user?.fullName || "غير معروف"}
                      </td>
                      <td className="px-4 py-3">{transactionLabel(h.type)}</td>
                      <td className="px-4 py-3 font-semibold">
                        {String(h.amount)}
                      </td>
                      <td className="px-4 py-3">{h.currency || "-"}</td>
                      <td className="px-4 py-3 text-slate-400">{h.note || "-"}</td>
                      <td className="px-4 py-3 text-slate-400">
                        {new Date(h.createdAt).toLocaleString("ar-SY")}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>

      <footer
        className={`border-t px-4 py-6 text-center text-xs ${
          darkMode
            ? "border-slate-800 text-slate-500"
            : "border-slate-200 text-slate-400"
        }`}
      >
        نظام إدارة الحوالات © 2026
      </footer>
    </main>
  );
}
