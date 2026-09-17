"use client";

import {
  useEffect,
  useMemo,
  useState,
} from "react";
import { useRouter } from "next/navigation";

type UserRole =
  | "ADMIN"
  | "MANAGER"
  | "AGENT"
  | "ACCOUNTANT";

type TransferStatus =
  | "PENDING"
  | "IN_TRANSIT"
  | "ARRIVED_AT_OFFICE"
  | "COMPLETED"
  | "CANCELLED";

type Transfer = {
  id: string;
  reference: string;

  amount: string | number;
  fee: string | number;
  exchangeRate: string | number;
  totalAmount: string | number;
  currency: string;
  notes?: string | null;

  status: TransferStatus;

  createdAt: string;

  sender: {
    id: string;
    fullName: string;
    phone: string;
  };

  receiver: {
    id: string;
    fullName: string;
    phone: string;
  };

  deliveryOffice: {
    id: string;
    name: string;
    address?: string | null;

    city: {
      id: string;
      name: string;

      country: {
        id: string;
        name: string;
      };
    };
  };
};

type CurrentUser = {
  id?: string;
  fullName?: string;
  role?: UserRole;
};

type DeliveryOffice = {
  id: string;
  name: string;
};

export default function SentTransfersPage() {
  const router = useRouter();

  const [darkMode, setDarkMode] =
    useState(false);

  const [user, setUser] =
    useState<CurrentUser | null>(null);

  const [transfers, setTransfers] =
    useState<Transfer[]>([]);

  const [loading, setLoading] =
    useState(true);

  const [error, setError] =
    useState("");

  const [search, setSearch] =
    useState("");

  const [selectedOffice, setSelectedOffice] =
    useState("ALL");

  const [selectedTransfer, setSelectedTransfer] =
    useState<Transfer | null>(null);

  const [editOpen, setEditOpen] =
    useState(false);

  const [saving, setSaving] =
    useState(false);

  const [deletingId, setDeletingId] =
    useState<string | null>(null);

  const [success, setSuccess] =
    useState("");

  const [editSenderName, setEditSenderName] = useState("");
  const [editSenderPhone, setEditSenderPhone] = useState("");
  const [editReceiverName, setEditReceiverName] = useState("");
  const [editReceiverPhone, setEditReceiverPhone] = useState("");
  const [editAmount, setEditAmount] = useState("");
  const [editFee, setEditFee] = useState("");
  const [editExchangeRate, setEditExchangeRate] = useState("");
  const [editCurrency, setEditCurrency] = useState("");
  const [editNotes, setEditNotes] = useState("");
  const [editDeliveryOfficeId, setEditDeliveryOfficeId] = useState("");
  const [editOffices, setEditOffices] = useState<DeliveryOffice[]>([]);
  const [editOfficesLoading, setEditOfficesLoading] = useState(false);

  

  const isAdmin =
    user?.role === "ADMIN";

  // =========================
  // THEME
  // =========================

  useEffect(() => {
    function updateTheme() {
      const hour =
        new Date().getHours();

      const night =
        hour >= 18 || hour < 6;

      setDarkMode(night);

      if (night) {
        document.documentElement.classList.add(
          "dark"
        );
      } else {
        document.documentElement.classList.remove(
          "dark"
        );
      }
    }

    updateTheme();

    const interval = setInterval(
      updateTheme,
      60 * 1000
    );

    return () =>
      clearInterval(interval);
  }, []);

  // =========================
  // LOAD USER
  // =========================

  useEffect(() => {
    try {
      const stored =
        localStorage.getItem("user");

      if (!stored) {
        router.push("/");
        return;
      }

      const parsed: CurrentUser =
        JSON.parse(stored);

      setUser(parsed);
    } catch (err) {
      console.error(
        "User load error:",
        err
      );

      localStorage.removeItem("token");
      localStorage.removeItem("user");

      router.push("/");
    }
  }, [router]);

  // =========================
  // LOAD TRANSFERS
  // =========================

  async function loadTransfers() {
    try {
      setLoading(true);
      setError("");
      setSuccess("");

      const token =
        localStorage.getItem("token");

      if (!token) {
        throw new Error(
          "يجب تسجيل الدخول أولاً"
        );
      }

      const response = await fetch(
        "http://localhost:5000/api/transfers",
        {
          headers: {
            Authorization:
              `Bearer ${token}`,
          },
        }
      );

      const result =
        await response.json();

      if (!response.ok) {
        throw new Error(
          result.message ||
            "فشل جلب الحوالات"
        );
      }

      const data = Array.isArray(result.data)
        ? result.data.filter(
            (transfer: Transfer) =>
              transfer.status !== "CANCELLED"
          )
        : [];

      setTransfers(data);
    } catch (err) {
      console.error(
        "Sent Transfers Error:",
        err
      );

      setError(
        err instanceof Error
          ? err.message
          : "فشل جلب الحوالات"
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadTransfers();
  }, []);

  // =========================
  // LOAD EDIT OFFICES
  // =========================

  useEffect(() => {
    if (!isAdmin) {
      return;
    }

    async function loadEditOffices() {
      try {
        setEditOfficesLoading(true);

        const token = localStorage.getItem("token");

        if (!token) {
          throw new Error("يجب تسجيل الدخول أولاً");
        }

        const response = await fetch(
          "http://localhost:5000/api/delivery-offices",
          {
            method: "GET",
            headers: {
              Authorization: `Bearer ${token}`,
            },
            cache: "no-store",
          }
        );

        const result = await response.json();

        if (!response.ok) {
          throw new Error(
            result.message || "فشل جلب مكاتب التسليم"
          );
        }

        setEditOffices(
          Array.isArray(result.data) ? result.data : []
        );
      } catch (err) {
        console.error("Edit Delivery Offices Error:", err);
        setEditOffices([]);
        setError(
          err instanceof Error
            ? err.message
            : "فشل جلب مكاتب التسليم"
        );
      } finally {
        setEditOfficesLoading(false);
      }
    }

    void loadEditOffices();
  }, [isAdmin]);

  // =========================
  // OFFICES
  // =========================

  const offices = useMemo(() => {
    const map = new Map<
      string,
      string
    >();

    for (const transfer of transfers) {
      map.set(
        transfer.deliveryOffice.id,
        transfer.deliveryOffice.name
      );
    }

    return Array.from(
      map.entries()
    ).map(([id, name]) => ({
      id,
      name,
    }));
  }, [transfers]);

  // =========================
  // FILTER
  // =========================

  const filteredTransfers =
    useMemo(() => {
      const query =
        search.trim().toLowerCase();

      return transfers.filter(
        (transfer) => {
          const matchesOffice =
            selectedOffice === "ALL" ||
            transfer.deliveryOffice.id ===
              selectedOffice;

          if (!matchesOffice) {
            return false;
          }

          if (!query) {
            return true;
          }

          return (
            transfer.reference
              .toLowerCase()
              .includes(query) ||
            transfer.sender.fullName
              .toLowerCase()
              .includes(query) ||
            transfer.sender.phone
              .toLowerCase()
              .includes(query) ||
            transfer.receiver.fullName
              .toLowerCase()
              .includes(query) ||
            transfer.receiver.phone
              .toLowerCase()
              .includes(query) ||
            transfer.deliveryOffice.name
              .toLowerCase()
              .includes(query)
          );
        }
      );
    }, [
      transfers,
      search,
      selectedOffice,
    ]);

  // =========================
  // GROUP BY OFFICE
  // =========================

  const groupedTransfers =
    useMemo(() => {
      const groups = new Map<
        string,
        {
          officeName: string;
          officeAddress?: string | null;
          transfers: Transfer[];
        }
      >();

      for (const transfer of filteredTransfers) {
        const office =
          transfer.deliveryOffice;

        if (!groups.has(office.id)) {
          groups.set(office.id, {
            officeName:
              office.name,
            officeAddress:
              office.address,
            transfers: [],
          });
        }

        groups
          .get(office.id)!
          .transfers.push(
            transfer
          );
      }

      return Array.from(
        groups.values()
      );
    }, [filteredTransfers]);

  // =========================
  // STATUS NAME
  // =========================

  function getStatusName(
    status: TransferStatus
  ) {
    switch (status) {
      case "PENDING":
        return "معلقة";

      case "IN_TRANSIT":
        return "في الطريق";

      case "ARRIVED_AT_OFFICE":
        return "وصلت للمكتب";

      case "COMPLETED":
        return "مكتملة";

      case "CANCELLED":
        return "ملغاة";

      default:
        return status;
    }
  }

  function getStatusClass(
    status: TransferStatus
  ) {
    switch (status) {
      case "PENDING":
        return "bg-yellow-100 text-yellow-700";

      case "IN_TRANSIT":
        return "bg-blue-100 text-blue-700";

      case "ARRIVED_AT_OFFICE":
        return "bg-purple-100 text-purple-700";

      case "COMPLETED":
        return "bg-green-100 text-green-700";

      case "CANCELLED":
        return "bg-red-100 text-red-700";

      default:
        return "bg-slate-100 text-slate-700";
    }
  }

  // =========================
  // EDIT
  // =========================

  function handleEdit(
    transfer: Transfer
  ) {
    if (!isAdmin) {
      return;
    }

    setSelectedTransfer(transfer);

    setEditSenderName(transfer.sender.fullName);
    setEditSenderPhone(transfer.sender.phone);
    setEditReceiverName(transfer.receiver.fullName);
    setEditReceiverPhone(transfer.receiver.phone);
    setEditAmount(String(transfer.amount));
    setEditFee(String(transfer.fee));
    setEditExchangeRate(String(transfer.exchangeRate));
    setEditCurrency(transfer.currency);
    setEditNotes(transfer.notes || "");
    setEditDeliveryOfficeId(transfer.deliveryOffice.id);

    setEditOpen(true);
    setSuccess("");
    setError("");
  }

  // =========================
  // SAVE EDIT
  // =========================

  async function handleSaveEdit(
    event: React.FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    if (!isAdmin || !selectedTransfer) {
      return;
    }

    try {
      setSaving(true);
      setError("");
      setSuccess("");

      const token =
        localStorage.getItem("token");

      if (!token) {
        throw new Error(
          "يجب تسجيل الدخول أولاً"
        );
      }

      const form =
        new FormData(
          event.currentTarget
        );

      const body = {
        senderName:
          String(
            form.get("senderName") || ""
          ).trim(),

        senderPhone:
          String(
            form.get("senderPhone") || ""
          ).trim(),

        receiverName:
          String(
            form.get("receiverName") || ""
          ).trim(),

        receiverPhone:
          String(
            form.get("receiverPhone") || ""
          ).trim(),

        amount: Number(
          form.get("amount")
        ),

        fee: Number(
          form.get("fee")
        ),

        exchangeRate: Number(
          form.get(
            "exchangeRate"
          )
        ),

        currency:
          String(
            form.get("currency") || ""
          ).trim(),

        notes:
          String(
            form.get("notes") || ""
          ).trim(),

        deliveryOfficeId:
          String(
            form.get(
              "deliveryOfficeId"
            ) || editDeliveryOfficeId
          ).trim(),
      };

      const response = await fetch(
        `http://localhost:5000/api/transfers/${selectedTransfer.id}/admin`,
        {
          method: "PUT",

          headers: {
            "Content-Type":
              "application/json",

            Authorization:
              `Bearer ${token}`,
          },

          body: JSON.stringify(body),
        }
      );

      const result =
        await response.json();

      if (!response.ok) {
        throw new Error(
          result.message ||
            "فشل تعديل الحوالة"
        );
      }

      setEditOpen(false);
      setSelectedTransfer(null);

      setSuccess(
        "تم تعديل الحوالة بنجاح"
      );

      await loadTransfers();
    } catch (err) {
      console.error(
        "Edit Transfer Error:",
        err
      );

      setError(
        err instanceof Error
          ? err.message
          : "فشل تعديل الحوالة"
      );
    } finally {
      setSaving(false);
    }
  }
  async function handleDeleteTransfer(
    transfer: Transfer
  ) {
    if (!isAdmin) {
      return;
    }

    if (
      transfer.status === "COMPLETED" ||
      transfer.status === "CANCELLED"
    ) {
      setError(
        "لا يمكن حذف حوالة مكتملة أو ملغاة"
      );
      return;
    }

    const confirmed = window.confirm(
      `هل أنت متأكد من حذف الحوالة ${transfer.reference}؟\nسيتم إلغاؤها وإرجاع مبلغها إلى رصيد الموظف، مع الاحتفاظ بسجل العملية.`
    );

    if (!confirmed) {
      return;
    }

    try {
      setDeletingId(transfer.id);
      setError("");
      setSuccess("");

      const token =
        localStorage.getItem("token");

      if (!token) {
        throw new Error(
          "يجب تسجيل الدخول أولاً"
        );
      }

      const response = await fetch(
        `http://localhost:5000/api/transfers/${transfer.id}/status`,
        {
          method: "PATCH",
          headers: {
            "Content-Type":
              "application/json",
            Authorization:
              `Bearer ${token}`,
          },
          body: JSON.stringify({
            status: "CANCELLED",
          }),
        }
      );

      const result =
        await response.json();

      if (!response.ok) {
        throw new Error(
          result.message ||
            "فشل حذف الحوالة"
        );
      }

      setTransfers((current) =>
        current.filter(
          (item) =>
            item.id !== transfer.id
        )
      );

      if (
        selectedTransfer?.id ===
        transfer.id
      ) {
        setSelectedTransfer(null);
        setEditOpen(false);
      }

      setSuccess(
        "تم حذف الحوالة وإرجاع المبلغ إلى الرصيد بنجاح"
      );
    } catch (err) {
      console.error(
        "Delete Transfer Error:",
        err
      );

      setError(
        err instanceof Error
          ? err.message
          : "فشل حذف الحوالة"
      );
    } finally {
      setDeletingId(null);
    }
  }


  return (
    <main
      dir="rtl"
      className={`min-h-screen transition-colors duration-300 ${
        darkMode
          ? "bg-[#080d18] text-white"
          : "bg-[#f5f7fb] text-slate-900"
      }`}
    >
      {/* =========================
          HEADER
      ========================= */}

      <header
        className={`sticky top-0 z-50 border-b backdrop-blur ${
          darkMode
            ? "border-slate-800 bg-[#0b1220]/95"
            : "border-slate-200 bg-white/95"
        }`}
      >
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-4 sm:px-6 lg:px-8">
          <div>
            <h1 className="text-xl font-bold">
              الحوالات المرسلة
            </h1>

            <p className="mt-1 text-xs text-slate-400">
              سجل الحوالات المرسلة ومكاتب التسليم
            </p>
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

      {/* =========================
          CONTENT
      ========================= */}

      <div className="mx-auto max-w-7xl px-4 py-7 sm:px-6 lg:px-8">
        {/* SUMMARY */}

        <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <div
            className={`rounded-2xl border p-5 ${
              darkMode
                ? "border-slate-800 bg-[#111827]"
                : "border-slate-200 bg-white"
            }`}
          >
            <p className="text-sm text-slate-400">
              إجمالي الحوالات
            </p>

            <p className="mt-3 text-3xl font-bold">
              {transfers.length}
            </p>
          </div>

          <div
            className={`rounded-2xl border p-5 ${
              darkMode
                ? "border-slate-800 bg-[#111827]"
                : "border-slate-200 bg-white"
            }`}
          >
            <p className="text-sm text-slate-400">
              الحوالات المكتملة
            </p>

            <p className="mt-3 text-3xl font-bold text-green-600">
              {
                transfers.filter(
                  (item) =>
                    item.status ===
                    "COMPLETED"
                ).length
              }
            </p>
          </div>

          <div
            className={`rounded-2xl border p-5 ${
              darkMode
                ? "border-slate-800 bg-[#111827]"
                : "border-slate-200 bg-white"
            }`}
          >
            <p className="text-sm text-slate-400">
              إجمالي العمولات
            </p>

            <p className="mt-3 text-3xl font-bold text-blue-600">
              {transfers
                .filter(
                  (item) =>
                    item.status ===
                    "COMPLETED"
                )
                .reduce(
                  (sum, item) =>
                    sum +
                    Number(item.fee),
                  0
                )
                .toFixed(2)}
            </p>
          </div>
        </section>

        {/* SEARCH */}

        <section
          className={`mt-6 rounded-2xl border p-5 ${
            darkMode
              ? "border-slate-800 bg-[#111827]"
              : "border-slate-200 bg-white"
          }`}
        >
          <div className="grid gap-4 md:grid-cols-[1fr_260px]">
            <div>
              <label className="mb-2 block text-sm font-semibold">
                البحث
              </label>

              <input
                value={search}
                onChange={(event) =>
                  setSearch(
                    event.target.value
                  )
                }
                placeholder="رقم الحوالة، اسم، هاتف، مكتب..."
                className={`w-full rounded-xl border px-4 py-3 outline-none ${
                  darkMode
                    ? "border-slate-700 bg-slate-800 text-white"
                    : "border-slate-200 bg-white text-slate-900"
                }`}
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-semibold">
                المكتب
              </label>

              <select
                value={selectedOffice}
                onChange={(event) =>
                  setSelectedOffice(
                    event.target.value
                  )
                }
                className={`w-full rounded-xl border px-4 py-3 outline-none ${
                  darkMode
                    ? "border-slate-700 bg-slate-800 text-white"
                    : "border-slate-200 bg-white text-slate-900"
                }`}
                style={{
                  colorScheme: darkMode ? "dark" : "light",
                }}
              >
                <option value="ALL">
                  جميع المكاتب
                </option>

                {offices.map(
                  (office) => (
                    <option
                      key={office.id}
                      value={office.id}
                    >
                      {office.name}
                    </option>
                  )
                )}
              </select>
            </div>
          </div>
        </section>

        {error && (
          <div className="mt-5 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-600">
            {error}
          </div>
        )}

        {success && (
          <div className="mt-5 rounded-xl border border-green-200 bg-green-50 p-4 text-sm text-green-600">
            {success}
          </div>
        )}

        {/* LIST */}

        {loading ? (
          <div className="py-16 text-center text-slate-400">
            جاري تحميل الحوالات...
          </div>
        ) : groupedTransfers.length ===
          0 ? (
          <div
            className={`mt-6 rounded-2xl border p-12 text-center ${
              darkMode
                ? "border-slate-800 bg-[#111827]"
                : "border-slate-200 bg-white"
            }`}
          >
            لا توجد حوالات مطابقة
          </div>
        ) : (
          <div className="mt-6 space-y-6">
            {groupedTransfers.map(
              (group) => (
                <section
                  key={
                    group.officeName
                  }
                  className={`rounded-2xl border overflow-hidden ${
                    darkMode
                      ? "border-slate-800 bg-[#111827]"
                      : "border-slate-200 bg-white"
                  }`}
                >
                  <div className="border-b p-5">
                    <h2 className="text-lg font-bold">
                      🏢{" "}
                      {group.officeName}
                    </h2>

                    {group.officeAddress && (
                      <p className="mt-1 text-sm text-slate-400">
                        {group.officeAddress}
                      </p>
                    )}

                    <p className="mt-2 text-xs text-slate-400">
                      عدد الحوالات:{" "}
                      {
                        group
                          .transfers
                          .length
                      }
                    </p>
                  </div>

                  <div className="overflow-x-auto">
                    <table className="min-w-full text-sm">
                      <thead
                        className={
                          darkMode
                            ? "bg-slate-800"
                            : "bg-slate-50"
                        }
                      >
                        <tr>
                          <th className="px-5 py-4 text-right">
                            الرقم
                          </th>

                          <th className="px-5 py-4 text-right">
                            المرسل
                          </th>

                          <th className="px-5 py-4 text-right">
                            المستلم
                          </th>

                          <th className="px-5 py-4 text-right">
                            المبلغ
                          </th>

                          <th className="px-5 py-4 text-right">
                            العمولة
                          </th>

                          <th className="px-5 py-4 text-right">
                            الحالة
                          </th>

                          {isAdmin && (
                            <th className="px-5 py-4 text-right">
                              الإجراء
                            </th>
                          )}
                        </tr>
                      </thead>

                      <tbody>
                        {group.transfers.map(
                          (transfer) => (
                            <tr
                              key={
                                transfer.id
                              }
                              className={`border-t ${
                                darkMode
                                  ? "border-slate-800"
                                  : "border-slate-100"
                              }`}
                            >
                              <td className="px-5 py-4 font-semibold">
                                {
                                  transfer.reference
                                }
                              </td>

                              <td className="px-5 py-4">
                                <div>
                                  {
                                    transfer
                                      .sender
                                      .fullName
                                  }
                                </div>

                                <div className="text-xs text-slate-400">
                                  {
                                    transfer
                                      .sender
                                      .phone
                                  }
                                </div>
                              </td>

                              <td className="px-5 py-4">
                                <div>
                                  {
                                    transfer
                                      .receiver
                                      .fullName
                                  }
                                </div>

                                <div className="text-xs text-slate-400">
                                  {
                                    transfer
                                      .receiver
                                      .phone
                                  }
                                </div>
                              </td>

                              <td className="px-5 py-4 font-semibold">
                                {Number(
                                  transfer.amount
                                ).toFixed(2)}{" "}
                                {
                                  transfer.currency
                                }
                              </td>

                              <td className="px-5 py-4">
                                {Number(
                                  transfer.fee
                                ).toFixed(2)}{" "}
                                {
                                  transfer.currency
                                }
                              </td>

                              <td className="px-5 py-4">
                                <span
                                  className={`inline-flex rounded-full px-3 py-1 text-xs font-bold ${getStatusClass(
                                    transfer.status
                                  )}`}
                                >
                                  {getStatusName(
                                    transfer.status
                                  )}
                                </span>
                              </td>

                              {isAdmin && (
                                <td className="px-5 py-4">
                                  <div className="flex flex-wrap gap-2">
                                    <button
                                      type="button"
                                      onClick={() =>
                                        handleEdit(
                                          transfer
                                        )
                                      }
                                      disabled={
                                        transfer.status ===
                                          "COMPLETED" ||
                                        transfer.status ===
                                          "CANCELLED" ||
                                        deletingId ===
                                          transfer.id
                                      }
                                      className={`rounded-lg px-3 py-2 text-xs font-semibold ${
                                        transfer.status ===
                                          "COMPLETED" ||
                                        transfer.status ===
                                          "CANCELLED" ||
                                        deletingId ===
                                          transfer.id
                                          ? "cursor-not-allowed bg-slate-200 text-slate-400"
                                          : "bg-blue-600 text-white hover:bg-blue-700"
                                      }`}
                                    >
                                      تعديل
                                    </button>

                                    <button
                                      type="button"
                                      onClick={() =>
                                        handleDeleteTransfer(
                                          transfer
                                        )
                                      }
                                      disabled={
                                        transfer.status ===
                                          "COMPLETED" ||
                                        transfer.status ===
                                          "CANCELLED" ||
                                        deletingId ===
                                          transfer.id
                                      }
                                      className={`rounded-lg px-3 py-2 text-xs font-semibold ${
                                        transfer.status ===
                                          "COMPLETED" ||
                                        transfer.status ===
                                          "CANCELLED" ||
                                        deletingId ===
                                          transfer.id
                                          ? "cursor-not-allowed bg-slate-200 text-slate-400"
                                          : "bg-red-600 text-white hover:bg-red-700"
                                      }`}
                                    >
                                      {deletingId ===
                                      transfer.id
                                        ? "جاري الحذف..."
                                        : "حذف"}
                                    </button>
                                  </div>
                                </td>
                              )}
                            </tr>
                          )
                        )}
                      </tbody>
                    </table>
                  </div>
                </section>
              )
            )}
          </div>
        )}
      </div>

      {/* =========================
          EDIT MODAL
      ========================= */}

      {editOpen &&
        selectedTransfer &&
        isAdmin && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 p-4">
            <div
              className={`max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-3xl p-6 ${
                darkMode
                  ? "bg-[#111827] text-white"
                  : "bg-white text-slate-900"
              }`}
            >
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-xl font-bold">
                    تعديل الحوالة
                  </h2>

                  <p className="mt-1 text-sm text-slate-400">
                    {
                      selectedTransfer.reference
                    }
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setEditOpen(
                      false
                    );
                    setSelectedTransfer(
                      null
                    );
                  }}
                  className="rounded-xl px-3 py-2 text-lg"
                >
                  ✕
                </button>
              </div>

              <form
                onSubmit={
                  handleSaveEdit
                }
                className="mt-6 space-y-5"
              >
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-2 block text-sm font-semibold">
                      اسم المرسل
                    </label>

                    <input
                      name="senderName"
                      value={editSenderName}
                      onChange={(event) =>
                        setEditSenderName(event.target.value)
                      }
                      autoComplete="off"
                      style={{ WebkitTextFillColor: darkMode ? "#ffffff" : "#0f172a" }}
                      className={`w-full rounded-xl border px-4 py-3 outline-none ${
                        darkMode
                          ? "border-slate-600 bg-slate-900 text-white placeholder:text-slate-500"
                          : "border-slate-300 bg-white text-slate-900 placeholder:text-slate-400"
                      }`}
                    />
                  </div>

                  <div>
                    <label className="mb-2 block text-sm font-semibold">
                      هاتف المرسل
                    </label>

                    <input
                      name="senderPhone"
                      value={editSenderPhone}
                      onChange={(event) =>
                        setEditSenderPhone(event.target.value)
                      }
                      autoComplete="off"
                      style={{ WebkitTextFillColor: darkMode ? "#ffffff" : "#0f172a" }}
                      className={`w-full rounded-xl border px-4 py-3 outline-none ${
                        darkMode
                          ? "border-slate-600 bg-slate-900 text-white placeholder:text-slate-500"
                          : "border-slate-300 bg-white text-slate-900 placeholder:text-slate-400"
                      }`}
                    />
                  </div>

                  <div>
                    <label className="mb-2 block text-sm font-semibold">
                      اسم المستلم
                    </label>

                    <input
                      name="receiverName"
                      value={editReceiverName}
                      onChange={(event) =>
                        setEditReceiverName(event.target.value)
                      }
                      autoComplete="off"
                      style={{ WebkitTextFillColor: darkMode ? "#ffffff" : "#0f172a" }}
                      className={`w-full rounded-xl border px-4 py-3 outline-none ${
                        darkMode
                          ? "border-slate-600 bg-slate-900 text-white placeholder:text-slate-500"
                          : "border-slate-300 bg-white text-slate-900 placeholder:text-slate-400"
                      }`}
                    />
                  </div>

                  <div>
                    <label className="mb-2 block text-sm font-semibold">
                      هاتف المستلم
                    </label>

                    <input
                      name="receiverPhone"
                      value={editReceiverPhone}
                      onChange={(event) =>
                        setEditReceiverPhone(event.target.value)
                      }
                      autoComplete="off"
                      style={{ WebkitTextFillColor: darkMode ? "#ffffff" : "#0f172a" }}
                      className={`w-full rounded-xl border px-4 py-3 outline-none ${
                        darkMode
                          ? "border-slate-600 bg-slate-900 text-white placeholder:text-slate-500"
                          : "border-slate-300 bg-white text-slate-900 placeholder:text-slate-400"
                      }`}
                    />
                  </div>

                  <div>
                    <label className="mb-2 block text-sm font-semibold">
                      المبلغ
                    </label>

                    <input
                      name="amount"
                      type="number"
                      step="0.01"
                      value={editAmount}
                      onChange={(event) =>
                        setEditAmount(event.target.value)
                      }
                      autoComplete="off"
                      style={{ WebkitTextFillColor: darkMode ? "#ffffff" : "#0f172a" }}
                      className={`w-full rounded-xl border px-4 py-3 outline-none ${
                        darkMode
                          ? "border-slate-600 bg-slate-900 text-white placeholder:text-slate-500"
                          : "border-slate-300 bg-white text-slate-900 placeholder:text-slate-400"
                      }`}
                    />
                  </div>

                  <div>
                    <label className="mb-2 block text-sm font-semibold">
                      العمولة
                    </label>

                    <input
                      name="fee"
                      type="number"
                      step="0.01"
                      value={editFee}
                      onChange={(event) =>
                        setEditFee(event.target.value)
                      }
                      autoComplete="off"
                      style={{ WebkitTextFillColor: darkMode ? "#ffffff" : "#0f172a" }}
                      className={`w-full rounded-xl border px-4 py-3 outline-none ${
                        darkMode
                          ? "border-slate-600 bg-slate-900 text-white placeholder:text-slate-500"
                          : "border-slate-300 bg-white text-slate-900 placeholder:text-slate-400"
                      }`}
                    />
                  </div>

                  <div>
                    <label className="mb-2 block text-sm font-semibold">
                      سعر الصرف
                    </label>

                    <input
                      name="exchangeRate"
                      type="number"
                      step="0.000001"
                      value={editExchangeRate}
                      onChange={(event) =>
                        setEditExchangeRate(event.target.value)
                      }
                      autoComplete="off"
                      style={{ WebkitTextFillColor: darkMode ? "#ffffff" : "#0f172a" }}
                      className={`w-full rounded-xl border px-4 py-3 outline-none ${
                        darkMode
                          ? "border-slate-600 bg-slate-900 text-white placeholder:text-slate-500"
                          : "border-slate-300 bg-white text-slate-900 placeholder:text-slate-400"
                      }`}
                    />
                  </div>

                  <div>
                    <label className="mb-2 block text-sm font-semibold">
                      العملة
                    </label>

                    <input
                      name="currency"
                      value={editCurrency}
                      onChange={(event) =>
                        setEditCurrency(event.target.value)
                      }
                      autoComplete="off"
                      style={{ WebkitTextFillColor: darkMode ? "#ffffff" : "#0f172a" }}
                      className={`w-full rounded-xl border px-4 py-3 outline-none ${
                        darkMode
                          ? "border-slate-600 bg-slate-900 text-white placeholder:text-slate-500"
                          : "border-slate-300 bg-white text-slate-900 placeholder:text-slate-400"
                      }`}
                    />
                  </div>
                </div>

                {/* DELIVERY OFFICE */}
                <div>
                  <label className="mb-2 block text-sm font-semibold">
                    مكتب التسليم
                  </label>

                  <select
                    name="deliveryOfficeId"
                    value={editDeliveryOfficeId}
                    onChange={(event) =>
                      setEditDeliveryOfficeId(event.target.value)
                    }
                    required
                    disabled={editOfficesLoading}
                    className={`w-full rounded-xl border px-4 py-3 outline-none ${
                      darkMode
                        ? "border-slate-600 bg-slate-900 text-white"
                        : "border-slate-300 bg-white text-slate-900"
                    } ${
                      editOfficesLoading
                        ? "cursor-not-allowed opacity-60"
                        : ""
                    }`}
                    style={{
                      colorScheme: darkMode ? "dark" : "light",
                    }}
                  >
                    <option value="">
                      {editOfficesLoading
                        ? "جاري تحميل المكاتب..."
                        : "اختر مكتب التسليم"}
                    </option>

                    {editOffices.map((office) => (
                      <option key={office.id} value={office.id}>
                        {office.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-2 block text-sm font-semibold">
                    ملاحظات
                  </label>

                  <textarea
                    name="notes"
                    rows={4}
                    value={editNotes}
                    onChange={(event) =>
                      setEditNotes(event.target.value)
                    }
                    style={{ WebkitTextFillColor: darkMode ? "#ffffff" : "#0f172a" }}
                    className={`w-full rounded-xl border px-4 py-3 outline-none ${
                        darkMode
                          ? "border-slate-600 bg-slate-900 text-white placeholder:text-slate-500"
                          : "border-slate-300 bg-white text-slate-900 placeholder:text-slate-400"
                      }`}
                  />
                </div>

                <div className="flex gap-3">
                  <button
                    type="submit"
                    disabled={saving}
                    className="flex-1 rounded-xl bg-blue-600 px-5 py-3 font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
                  >
                    {saving
                      ? "جاري الحفظ..."
                      : "حفظ التعديلات"}
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setEditOpen(
                        false
                      );
                      setSelectedTransfer(
                        null
                      );
                    }}
                    className="rounded-xl border border-slate-200 px-5 py-3 font-semibold"
                  >
                    إلغاء
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
    </main>
  );
}