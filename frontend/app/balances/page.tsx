"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";

type UserRole =
  | "ADMIN"
  | "MANAGER"
  | "AGENT"
  | "ACCOUNTANT";

type SystemUser = {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  role: UserRole;
  isActive: boolean;
  balance: string | number;
};

type BalanceTransaction = {
  id: string;
  amount: string | number;
  type: string;
  note: string | null;
  createdAt: string;
  user?: {
    id: string;
    fullName: string;
    email?: string;
    role?: UserRole;
  };
};

export default function BalancesPage() {
  const router = useRouter();

  const [darkMode, setDarkMode] = useState(false);

  const [currentUserRole, setCurrentUserRole] =
    useState<UserRole | null>(null);
  const [authReady, setAuthReady] = useState(false);

  const [users, setUsers] = useState<SystemUser[]>([]);
  const [history, setHistory] = useState<BalanceTransaction[]>(
    []
  );

  const [selectedUserId, setSelectedUserId] = useState("");
  const [amount, setAmount] = useState("");
  const [note, setNote] = useState("");

  const [loadingUsers, setLoadingUsers] = useState(true);
  const [loadingHistory, setLoadingHistory] =
    useState(true);
  const [saving, setSaving] = useState(false);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // =========================
  // THEME
  // =========================

  useEffect(() => {
    function updateTheme() {
      const hour = new Date().getHours();
      const isNight = hour >= 18 || hour < 6;

      setDarkMode(isNight);

      if (isNight) {
        document.documentElement.classList.add("dark");
      } else {
        document.documentElement.classList.remove("dark");
      }
    }

    updateTheme();

    const interval = setInterval(
      updateTheme,
      60 * 1000
    );

    return () => clearInterval(interval);
  }, []);

  // =========================
  // ADMIN CHECK
  // =========================

  useEffect(() => {
    try {
      const token = localStorage.getItem("token");
      const storedUser = localStorage.getItem("user");

      if (!token || !storedUser) {
        router.replace("/");
        return;
      }

      const user: Partial<SystemUser> = JSON.parse(storedUser);

      const userRole = user.role || null;
      setCurrentUserRole(userRole);

      if (userRole !== "ADMIN" && userRole !== "ACCOUNTANT") {
        router.replace("/dashboard");
        return;
      }
    } catch (error) {
      console.error("Admin check error:", error);

      localStorage.removeItem("token");
      localStorage.removeItem("user");

      router.replace("/");
      return;
    } finally {
      setAuthReady(true);
    }
  }, [router]);

  // =========================
  // LOAD USERS
  // =========================

  async function loadUsers() {
    try {
      setLoadingUsers(true);
      setError("");

      const token = localStorage.getItem("token");

      if (!token) {
        throw new Error("يجب تسجيل الدخول أولاً");
      }

      const response = await fetch(
        "http://localhost:5000/api/users",
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(
          result.message || "فشل جلب المستخدمين"
        );
      }

      const data = Array.isArray(result.data)
        ? result.data
        : [];

      const activeUsers = data.filter(
        (user: SystemUser) => user.isActive
      );

      setUsers(activeUsers);
    } catch (err) {
      console.error("Load Users Error:", err);

      setError(
        err instanceof Error
          ? err.message
          : "فشل جلب المستخدمين"
      );
    } finally {
      setLoadingUsers(false);
    }
  }

  // =========================
  // LOAD HISTORY
  // =========================

  async function loadHistory() {
    try {
      setLoadingHistory(true);

      const token = localStorage.getItem("token");

      if (!token) {
        throw new Error("يجب تسجيل الدخول أولاً");
      }

      const response = await fetch(
        "http://localhost:5000/api/balances/history",
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(
          result.message || "فشل جلب حركات الرصيد"
        );
      }

      const data = Array.isArray(result.data)
        ? result.data
        : [];

      setHistory(data);
    } catch (err) {
      console.error(
        "Load Balance History Error:",
        err
      );

      setError(
        err instanceof Error
          ? err.message
          : "فشل جلب حركات الرصيد"
      );
    } finally {
      setLoadingHistory(false);
    }
  }

  // =========================
  // INITIAL LOAD
  // =========================

  useEffect(() => {
    if (currentUserRole === "ADMIN") {
      loadUsers();
      loadHistory();
    }

    if (currentUserRole === "ACCOUNTANT") {
      loadHistory();
    }
  }, [currentUserRole]);

  // =========================
  // SELECTED USER
  // =========================

  const selectedUser = useMemo(() => {
    return users.find(
      (user) => user.id === selectedUserId
    );
  }, [users, selectedUserId]);

  // =========================
  // ROLE NAME
  // =========================

  function getRoleName(role: UserRole) {
    switch (role) {
      case "ADMIN":
        return "مسؤول النظام";

      case "MANAGER":
        return "مدير فرع";

      case "ACCOUNTANT":
        return "محاسب";

      default:
        return "موظف حوالات";
    }
  }

  // =========================
  // TYPE NAME
  // =========================

  function getTransactionType(type: string) {
    switch (type) {
      case "DEPOSIT":
        return "إضافة رصيد";

      case "WITHDRAW":
        return "سحب رصيد";

      case "TRANSFER":
        return "حوالة";

      case "REFUND":
        return "استرجاع";

      default:
        return type;
    }
  }

  // =========================
  // FORMAT DATE
  // =========================

  function formatDate(date: string) {
    return new Date(date).toLocaleString("ar-SY", {
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
    });
  }

  // =========================
  // DEPOSIT
  // =========================

  async function handleDeposit(
    event: FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    setSaving(true);
    setError("");
    setSuccess("");

    try {
      const token = localStorage.getItem("token");

      if (!token) {
        throw new Error("يجب تسجيل الدخول أولاً");
      }

      if (!selectedUserId) {
        throw new Error("يرجى اختيار المستخدم");
      }

      const numericAmount = Number(amount);

      if (
        !Number.isFinite(numericAmount) ||
        numericAmount <= 0
      ) {
        throw new Error(
          "يجب أن يكون المبلغ أكبر من صفر"
        );
      }

      const response = await fetch(
        "http://localhost:5000/api/balances/deposit",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            userId: selectedUserId,
            amount: numericAmount,
            note: note.trim() || undefined,
          }),
        }
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(
          result.message || "فشل إضافة الرصيد"
        );
      }

      setSuccess(
        `تمت إضافة ${numericAmount.toFixed(
          2
        )} بنجاح إلى حساب ${selectedUser?.fullName || ""}`
      );

      setAmount("");
      setNote("");

      await Promise.all([
        loadUsers(),
        loadHistory(),
      ]);
    } catch (err) {
      console.error("Deposit Error:", err);

      setError(
        err instanceof Error
          ? err.message
          : "فشل إضافة الرصيد"
      );
    } finally {
      setSaving(false);
    }
  }

  // =========================
  // ACCESS GUARD / LOADING
  // =========================

  if (!authReady) {
    return (
      <main
        dir="rtl"
        className={`flex min-h-screen items-center justify-center px-4 ${
          darkMode
            ? "bg-[#080d18] text-white"
            : "bg-[#f5f7fb] text-slate-900"
        }`}
      >
        <div className={`w-full max-w-md rounded-3xl border p-8 text-center shadow-sm ${
          darkMode
            ? "border-slate-800 bg-[#111827]"
            : "border-slate-200 bg-white"
        }`}>
          <div className="text-4xl">💰</div>
          <h1 className="mt-4 text-xl font-bold">
            الأرصدة والحركات
          </h1>
          <p className="mt-2 text-sm text-slate-400">
            جاري التحقق من صلاحيات الحساب...
          </p>
        </div>
      </main>
    );
  }

  if (currentUserRole !== "ADMIN" && currentUserRole !== "ACCOUNTANT") {
    return (
      <main
        dir="rtl"
        className={`flex min-h-screen items-center justify-center px-4 ${
          darkMode
            ? "bg-[#080d18] text-white"
            : "bg-[#f5f7fb] text-slate-900"
        }`}
      >
        <div className={`w-full max-w-md rounded-3xl border p-8 text-center shadow-sm ${
          darkMode
            ? "border-slate-800 bg-[#111827]"
            : "border-slate-200 bg-white"
        }`}>
          <div className="text-4xl">🔒</div>
          <h1 className="mt-4 text-xl font-bold">
            لا تملك صلاحية الوصول
          </h1>
          <p className="mt-2 text-sm text-slate-400">
            هذه الصفحة مخصصة لمسؤول النظام والمحاسب.
          </p>
          <button
            type="button"
            onClick={() => router.replace("/dashboard")}
            className="mt-6 rounded-xl bg-[#26364F] px-6 py-3 font-semibold text-white hover:bg-[#314563]"
          >
            العودة إلى لوحة التحكم
          </button>
        </div>
      </main>
    );
  }

  const inputClass = darkMode
    ? "border-slate-700 bg-slate-800 text-white placeholder:text-slate-500"
    : "border-slate-200 bg-white text-slate-900";

  return (
    <main
      dir="rtl"
      className={`min-h-screen transition-colors duration-300 ${
        darkMode
          ? "bg-[#080d18] text-white"
          : "bg-[#f5f7fb] text-slate-900"
      }`}
    >
      {/* HEADER */}
      <header
        className={`sticky top-0 z-50 border-b backdrop-blur ${
          darkMode
            ? "border-slate-800 bg-[#0b1220]/95"
            : "border-slate-200 bg-white/95"
        }`}
      >
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <div
              className={`flex h-11 w-11 items-center justify-center rounded-xl text-xl font-bold ${
                darkMode
                  ? "bg-white text-slate-900"
                  : "bg-slate-900 text-white"
              }`}
            >
              ح
            </div>

            <div>
              <h1 className="text-lg font-bold">
                نظام الحوالات
              </h1>

              <p
                className={`text-xs ${
                  darkMode
                    ? "text-slate-400"
                    : "text-slate-500"
                }`}
              >
                الأرصدة والحركات
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() =>
              router.push("/dashboard")
            }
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

      {/* MAIN */}
      <div className="mx-auto max-w-7xl px-4 py-7 sm:px-6 lg:px-8">
        {/* TITLE */}
        <section className="mb-7">
          <div
            className={`rounded-3xl p-6 shadow-lg sm:p-8 ${
              darkMode
                ? "bg-gradient-to-l from-[#172033] to-[#0f172a]"
                : "bg-gradient-to-l from-slate-900 to-slate-700"
            }`}
          >
            <p className="text-sm text-slate-300">
              💰 إدارة مالية
            </p>

            <h2 className="mt-2 text-2xl font-bold text-white sm:text-3xl">
              إدارة الأرصدة
            </h2>

            <p className="mt-2 text-sm text-slate-300">
              مراجعة الأرصدة والحركات المالية. إضافة الرصيد متاحة لمسؤول النظام فقط.
            </p>
          </div>
        </section>

        {/* DEPOSIT FORM - ADMIN ONLY */}
        {currentUserRole === "ADMIN" && (

        <section
          className={`mb-7 rounded-3xl border p-6 shadow-sm sm:p-8 ${
            darkMode
              ? "border-slate-800 bg-[#111827]"
              : "border-slate-200 bg-white"
          }`}
        >
          <div className="mb-6">
            <h3 className="text-xl font-bold">
              إضافة رصيد
            </h3>

            <p className="mt-1 text-sm text-slate-400">
              اختر الحساب الذي تريد شحن رصيده.
            </p>
          </div>

          <form
            onSubmit={handleDeposit}
            className="grid gap-5 md:grid-cols-2"
          >
            {/* USER */}
            <div className="md:col-span-2">
              <label className="mb-2 block text-sm font-semibold">
                المستخدم
              </label>

              <select
                value={selectedUserId}
                onChange={(event) =>
                  setSelectedUserId(
                    event.target.value
                  )
                }
                disabled={loadingUsers}
                required
                className={`w-full rounded-xl border px-4 py-3 outline-none disabled:cursor-not-allowed disabled:opacity-50 ${inputClass}`}
              >
                <option value="">
                  {loadingUsers
                    ? "جاري تحميل المستخدمين..."
                    : "اختر المستخدم"}
                </option>

                {users.map((user) => (
                  <option
                    key={user.id}
                    value={user.id}
                  >
                    {user.fullName} —{" "}
                    {getRoleName(user.role)} — رصيد:{" "}
                    {String(user.balance)}
                  </option>
                ))}
              </select>
            </div>

            {/* SELECTED USER INFO */}
            {selectedUser && (
              <div
                className={`rounded-2xl border p-5 md:col-span-2 ${
                  darkMode
                    ? "border-slate-700 bg-slate-800/60"
                    : "border-slate-200 bg-slate-50"
                }`}
              >
                <div className="grid gap-4 sm:grid-cols-3">
                  <div>
                    <p className="text-xs text-slate-400">
                      المستخدم
                    </p>

                    <p className="mt-1 font-bold">
                      {selectedUser.fullName}
                    </p>
                  </div>

                  <div>
                    <p className="text-xs text-slate-400">
                      الدور
                    </p>

                    <p className="mt-1 font-bold">
                      {getRoleName(
                        selectedUser.role
                      )}
                    </p>
                  </div>

                  <div>
                    <p className="text-xs text-slate-400">
                      الرصيد الحالي
                    </p>

                    <p className="mt-1 text-xl font-bold text-green-600">
                      {String(selectedUser.balance)}
                    </p>
                  </div>
                </div>
              </div>
            )}

            {/* AMOUNT */}
            <div>
              <label className="mb-2 block text-sm font-semibold">
                المبلغ
              </label>

              <input
                type="number"
                min="0.01"
                step="0.01"
                value={amount}
                onChange={(event) =>
                  setAmount(event.target.value)
                }
                required
                placeholder="مثال: 500"
                className={`w-full rounded-xl border px-4 py-3 outline-none ${inputClass}`}
              />
            </div>

            {/* NOTE */}
            <div>
              <label className="mb-2 block text-sm font-semibold">
                الملاحظة
              </label>

              <input
                value={note}
                onChange={(event) =>
                  setNote(event.target.value)
                }
                placeholder="مثال: تمويل فرع Elazığ"
                className={`w-full rounded-xl border px-4 py-3 outline-none ${inputClass}`}
              />
            </div>

            {/* SUBMIT */}
            <div className="md:col-span-2">
              <button
                type="submit"
                disabled={saving}
                className={`w-full rounded-xl px-6 py-3.5 font-semibold text-white sm:w-auto ${
                  saving
                    ? "cursor-not-allowed bg-slate-500"
                    : "bg-[#26364F] hover:bg-[#314563]"
                }`}
              >
                {saving
                  ? "جاري إضافة الرصيد..."
                  : "إضافة الرصيد"}
              </button>
            </div>
          </form>

          {/* MESSAGES */}
          {error && (
            <div className="mt-5 rounded-xl border border-red-200 bg-red-50 p-4 text-sm font-semibold text-red-600">
              {error}
            </div>
          )}

          {success && (
            <div className="mt-5 rounded-xl border border-green-200 bg-green-50 p-4 text-sm font-semibold text-green-600">
              {success}
            </div>
          )}
        </section>

        )}

        {/* HISTORY */}
        <section
          className={`overflow-hidden rounded-3xl border shadow-sm ${
            darkMode
              ? "border-slate-800 bg-[#111827]"
              : "border-slate-200 bg-white"
          }`}
        >
          <div className="flex items-center justify-between p-5 sm:p-6">
            <div>
              <h3 className="text-xl font-bold">
                حركات الرصيد
              </h3>

              <p className="mt-1 text-sm text-slate-400">
                سجل العمليات المالية المسجلة في النظام
              </p>
            </div>

            <div
              className={`rounded-xl px-3 py-2 text-sm font-bold ${
                darkMode
                  ? "bg-slate-800 text-slate-200"
                  : "bg-slate-100 text-slate-700"
              }`}
            >
              {history.length} حركة
            </div>
          </div>

          {loadingHistory ? (
            <div className="p-12 text-center text-sm text-slate-400">
              جاري تحميل الحركات...
            </div>
          ) : history.length === 0 ? (
            <div className="p-12 text-center">
              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-slate-100 text-3xl">
                📋
              </div>

              <p className="mt-4 font-semibold">
                لا توجد حركات رصيد حتى الآن
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full text-right">
                <thead
                  className={
                    darkMode
                      ? "bg-slate-800/70"
                      : "bg-slate-50"
                  }
                >
                  <tr>
                    <th className="px-5 py-4 text-sm font-bold">
                      المستخدم
                    </th>

                    <th className="px-5 py-4 text-sm font-bold">
                      نوع الحركة
                    </th>

                    <th className="px-5 py-4 text-sm font-bold">
                      المبلغ
                    </th>

                    <th className="px-5 py-4 text-sm font-bold">
                      الملاحظة
                    </th>

                    <th className="px-5 py-4 text-sm font-bold">
                      التاريخ
                    </th>
                  </tr>
                </thead>

                <tbody>
                  {history.map((item) => (
                    <tr
                      key={item.id}
                      className={`border-t ${
                        darkMode
                          ? "border-slate-800"
                          : "border-slate-100"
                      }`}
                    >
                      <td className="px-5 py-4">
                        <div>
                          <p className="font-semibold">
                            {item.user?.fullName ||
                              "غير معروف"}
                          </p>

                          {item.user?.role && (
                            <p className="mt-1 text-xs text-slate-400">
                              {getRoleName(
                                item.user.role
                              )}
                            </p>
                          )}
                        </div>
                      </td>

                      <td className="px-5 py-4">
                        <span
                          className={`inline-flex rounded-full px-3 py-1 text-xs font-bold ${
                            item.type === "DEPOSIT"
                              ? "bg-green-50 text-green-700"
                              : item.type ===
                                "WITHDRAW"
                              ? "bg-red-50 text-red-700"
                              : "bg-blue-50 text-blue-700"
                          }`}
                        >
                          {getTransactionType(
                            item.type
                          )}
                        </span>
                      </td>

                      <td
                        className={`px-5 py-4 font-bold ${
                          item.type === "DEPOSIT"
                            ? "text-green-600"
                            : item.type ===
                              "WITHDRAW"
                            ? "text-red-600"
                            : ""
                        }`}
                      >
                        {String(item.amount)}
                      </td>

                      <td className="max-w-xs px-5 py-4 text-sm text-slate-400">
                        {item.note || "-"}
                      </td>

                      <td className="px-5 py-4 text-sm text-slate-400">
                        {formatDate(
                          item.createdAt
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>

      {/* FOOTER */}
      <footer
        className={`mt-8 border-t px-4 py-6 text-center text-xs ${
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