"use client";

import { FormEvent, useEffect, useState } from "react";
import { useRouter } from "next/navigation";

type Country = {
  id: string;
  code: string;
  name: string;
};

type City = {
  id: string;
  name: string;
  countryId: string;
};

type DeliveryOffice = {
  id: string;
  name: string;
  address: string | null;
  phone: string | null;
  cityId: string;
};

export default function CreateTransferPage() {
  const router = useRouter();

  const [darkMode, setDarkMode] = useState(false);

  // =========================
  // SENDER / RECEIVER
  // =========================

  const [senderName, setSenderName] = useState("");
  const [senderPhone, setSenderPhone] = useState("");

  const [receiverName, setReceiverName] = useState("");
  const [receiverPhone, setReceiverPhone] = useState("");

  // =========================
  // LOCATION
  // =========================

  const [countries, setCountries] = useState<Country[]>([]);
  const [cities, setCities] = useState<City[]>([]);
  const [offices, setOffices] = useState<DeliveryOffice[]>([]);

  const [countryId, setCountryId] = useState("");
  const [cityId, setCityId] = useState("");
  const [officeId, setOfficeId] = useState("");

  const [deliveryMethod, setDeliveryMethod] = useState<"CASH" | "VODAFONE_CASH">("CASH");
  const [walletPhone, setWalletPhone] = useState("");

  // =========================
  // TRANSFER
  // =========================

  const [amount, setAmount] = useState("");
  const [fee, setFee] = useState("");
  const [exchangeRate, setExchangeRate] = useState("1");
  const [currency, setCurrency] = useState("USD");
  const [notes, setNotes] = useState("");

  const [loading, setLoading] = useState(false);
  const [loadingCities, setLoadingCities] = useState(false);
  const [loadingOffices, setLoadingOffices] = useState(false);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [transferNotification, setTransferNotification] =
    useState<{
      reference: string;
      senderName: string;
      senderPhone: string;
      receiverName: string;
      receiverPhone: string;
      officeName: string;
      officeAddress: string | null;
      officePhone: string | null;
      amount: number;
      currency: string;
    } | null>(null);

  // =========================
  // DARK / LIGHT MODE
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

    const interval = setInterval(updateTheme, 60 * 1000);

    return () => clearInterval(interval);
  }, []);

  // =========================
  // LOAD COUNTRIES
  // =========================

  useEffect(() => {
    async function loadCountries() {
      try {
        const token = localStorage.getItem("token");

        if (!token) {
          throw new Error("يجب تسجيل الدخول أولاً");
        }

        const response = await fetch(
          "http://localhost:5000/api/countries",
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }
        );

        const result = await response.json();

        if (!response.ok) {
          throw new Error(
            result.message || "فشل جلب الدول"
          );
        }

        setCountries(result.data || []);
      } catch (err) {
        console.error("Countries Error:", err);

        setError(
          err instanceof Error
            ? err.message
            : "فشل جلب الدول"
        );
      }
    }

    loadCountries();
  }, []);

  // =========================
  // COUNTRY CHANGE
  // =========================

  async function handleCountryChange(
    selectedCountryId: string
  ) {
    setCountryId(selectedCountryId);

    setCityId("");
    setOfficeId("");
    setDeliveryMethod("CASH");
    setWalletPhone("");

    setCities([]);
    setOffices([]);

    if (!selectedCountryId) {
      return;
    }

    setLoadingCities(true);
    setError("");
    setSuccess("");

    try {
      const token = localStorage.getItem("token");

      if (!token) {
        throw new Error("يجب تسجيل الدخول أولاً");
      }

      const response = await fetch(
        `http://localhost:5000/api/cities/country/${selectedCountryId}`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(
          result.message || "فشل جلب المدن"
        );
      }

      setCities(result.data || []);
    } catch (err) {
      console.error("Cities Error:", err);

      setError(
        err instanceof Error
          ? err.message
          : "فشل جلب المدن"
      );
    } finally {
      setLoadingCities(false);
    }
  }// =========================
// CITY CHANGE
// =========================

async function loadOffices(selectedCityId: string) {
  setLoadingOffices(true);
  setError("");
  setOffices([]);

  try {
    const token = localStorage.getItem("token");

    if (!token) {
      throw new Error("يجب تسجيل الدخول أولاً");
    }

    const response = await fetch(
      `http://localhost:5000/api/delivery-offices/city/${selectedCityId}`,
      {
        method: "GET",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      }
    );

    const result = await response.json();

    if (!response.ok) {
      throw new Error(
        result?.message || "فشل جلب مكاتب التسليم"
      );
    }

    const officesData = Array.isArray(result?.data)
      ? result.data
      : [];

    setOffices(officesData);
  } catch (err) {
    console.error("Delivery Offices Error:", err);

    setOffices([]);

    setError(
      err instanceof Error
        ? err.message
        : "فشل جلب مكاتب التسليم"
    );
  } finally {
    setLoadingOffices(false);
  }
}

  async function handleCityChange(
    selectedCityId: string
  ) {
    setCityId(selectedCityId);
    setOfficeId("");
    setOffices([]);

    if (!selectedCityId) {
      return;
    }

    await loadOffices(selectedCityId);
  }

  // =========================
  // SUBMIT TRANSFER
  // =========================

  async function handleSubmit(
    event: FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    setLoading(true);
    setError("");
    setSuccess("");

    try {
      const token = localStorage.getItem("token");

      if (!token) {
        throw new Error("يجب تسجيل الدخول أولاً");
      }

      // Sender
      if (!senderName.trim()) {
        throw new Error("يرجى إدخال اسم المرسل");
      }

      if (!senderPhone.trim()) {
        throw new Error("يرجى إدخال هاتف المرسل");
      }

      // Receiver
      if (deliveryMethod !== "VODAFONE_CASH" && !receiverName.trim()) {
        throw new Error("يرجى إدخال اسم المستلم");
      }

      if (
        deliveryMethod !== "VODAFONE_CASH" &&
        !receiverPhone.trim()
      ) {
        throw new Error("يرجى إدخال هاتف المستلم");
      }

      // Prevent same person
      if (
        receiverName.trim() &&
        receiverPhone.trim() &&
        senderPhone.trim() === receiverPhone.trim() &&
        senderName.trim() === receiverName.trim()
      ) {
        throw new Error(
          "لا يمكن أن يكون المرسل والمستلم نفس الشخص"
        );
      }

      // Location
      if (!countryId) {
        throw new Error("يرجى اختيار الدولة");
      }

      if (!cityId) {
        throw new Error("يرجى اختيار المدينة");
      }

      if (!officeId) {
        throw new Error("يرجى اختيار مكتب التسليم");
      }

      if (deliveryMethod === "VODAFONE_CASH") {
        const cleanWalletPhone = walletPhone.trim().replace(/\D/g, "");

        if (!cleanWalletPhone) {
          throw new Error("يرجى إدخال رقم محفظة Vodafone Cash");
        }

        if (!/^01\d{9}$/.test(cleanWalletPhone)) {
          throw new Error("رقم Vodafone Cash يجب أن يبدأ بـ 01 ويتكون من 11 رقمًا");
        }
      }

      // Amount
      if (!amount || Number(amount) <= 0) {
        throw new Error("يرجى إدخال مبلغ صحيح");
      }

      // Fee
      if (fee === "" || Number(fee) < 0) {
        throw new Error("يرجى إدخال عمولة صحيحة");
      }

      // Exchange rate
      if (
        exchangeRate === "" ||
        Number(exchangeRate) <= 0
      ) {
        throw new Error("يرجى إدخال سعر صرف صحيح");
      }

      const response = await fetch(
        "http://localhost:5000/api/transfers",
        {
          method: "POST",

          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },

          body: JSON.stringify({
            senderName: senderName.trim(),
            senderPhone: senderPhone.trim(),

            receiverName:
              deliveryMethod === "VODAFONE_CASH"
                ? receiverName.trim() || undefined
                : receiverName.trim(),
            receiverPhone: receiverPhone.trim(),

            amount: Number(amount),
            fee: Number(fee),
            exchangeRate: Number(exchangeRate),

            currency,

            notes: notes.trim() || undefined,

            deliveryOfficeId: officeId,
            deliveryMethod,
            walletPhone:
              deliveryMethod === "VODAFONE_CASH"
                ? walletPhone.trim().replace(/\D/g, "")
                : null,
          }),
        }
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(
          result.message || "فشل إنشاء الحوالة"
        );
      }

      const transferId = result?.data?.id;
      const reference =
        result?.data?.reference || "غير متوفر";

      // إنشاء الحوالة يبدأ بحالة PENDING في النظام،
      // لكن إنشاء الحوالة من مكتب الإرسال يعني أن الحوالة
      // أصبحت جاهزة للشحن مباشرة، لذلك نرسلها تلقائياً.
      if (!transferId) {
        throw new Error(
          "تم إنشاء الحوالة لكن لم يتم إرجاع معرف الحوالة لإرسالها"
        );
      }

      const dispatchResponse = await fetch(
        `http://localhost:5000/api/transfers/${transferId}/dispatch`,
        {
          method: "PATCH",
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      const dispatchResult = await dispatchResponse.json();

      if (!dispatchResponse.ok) {
        throw new Error(
          dispatchResult?.message ||
            "تم إنشاء الحوالة لكن فشل إرسالها إلى الطريق"
        );
      }

      setSuccess(
        `تم إنشاء وإرسال الحوالة بنجاح. رقم المرجع: ${reference}`
      );

      setTransferNotification({
        reference,
        senderName: senderName.trim(),
        senderPhone: senderPhone.trim(),
        receiverName: receiverName.trim(),
        receiverPhone: receiverPhone.trim(),
        officeName: selectedOffice?.name || "غير محدد",
        officeAddress: selectedOffice?.address || null,
        officePhone: selectedOffice?.phone || null,
        amount: Number(amount),
        currency,
      });

      // Reset
      setSenderName("");
      setSenderPhone("");

      setReceiverName("");
      setReceiverPhone("");

      setCountryId("");
      setCityId("");
      setOfficeId("");

      setCities([]);
      setOffices([]);

      setAmount("");
      setFee("");
      setExchangeRate("1");
      setCurrency("USD");
      setNotes("");
      setDeliveryMethod("CASH");
      setWalletPhone("");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "حدث خطأ غير معروف"
      );
    } finally {
      setLoading(false);
    }
  }

  const total =
    (Number(amount) || 0) +
    (Number(fee) || 0);

  const selectedCountry = countries.find(
    (country) => country.id === countryId
  );

 const isEgypt =
  selectedCountry?.code?.toUpperCase() === "EG" ||
  selectedCountry?.name?.trim() === "مصر" ||
  selectedCountry?.name?.trim().toLowerCase() === "egypt";

  const selectedOffice = offices.find(
    (office) => office.id === officeId
  );

  const inputClass = darkMode
    ? "border-slate-700 bg-slate-800 text-white placeholder:text-slate-500"
    : "border-slate-200 bg-white text-slate-900";

  const labelClass = darkMode
    ? "text-slate-200"
    : "text-slate-700";

  return (
    <main
      dir="rtl"
      className={`min-h-screen transition-colors duration-300 ${
        darkMode
          ? "bg-[#080d18] text-white"
          : "bg-[#f5f7fb] text-slate-900"
      }`}
    >
      {transferNotification && (
        <div className="fixed inset-x-4 top-4 z-[100] flex justify-center pointer-events-none sm:inset-x-auto sm:right-4 sm:left-auto sm:w-[430px]">
          <div
            className={`pointer-events-auto w-full rounded-3xl border p-5 shadow-2xl backdrop-blur-xl ${
              darkMode
                ? "border-slate-700 bg-[#111827]/95 text-white"
                : "border-slate-200 bg-white/95 text-slate-900"
            }`}
          >
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-start gap-3">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-green-500/15 text-2xl">
                  ✅
                </div>

                <div>
                  <p className="font-bold">تم إرسال الحوالة بنجاح</p>
                  <p className={`mt-1 text-xs ${darkMode ? "text-slate-400" : "text-slate-500"}`}>
                    رقم الحوالة: {transferNotification.reference}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setTransferNotification(null)}
                className={`rounded-lg px-2 py-1 text-lg ${darkMode ? "text-slate-400 hover:bg-slate-800" : "text-slate-500 hover:bg-slate-100"}`}
                aria-label="إغلاق الإشعار"
              >
                ✖
              </button>
            </div>

            <div className={`mt-4 rounded-2xl p-4 text-sm ${darkMode ? "bg-slate-800/70" : "bg-slate-50"}`}>
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <p className="text-xs text-slate-400">المرسل</p>
                  <p className="mt-1 font-semibold">{transferNotification.senderName}</p>
                  <p className="mt-1 text-xs text-slate-400">{transferNotification.senderPhone}</p>
                </div>

                <div>
                  <p className="text-xs text-slate-400">المستلم</p>
                  <p className="mt-1 font-semibold">{transferNotification.receiverName}</p>
                  <p className="mt-1 text-xs text-slate-400">{transferNotification.receiverPhone}</p>
                </div>
              </div>

              <div className={`my-3 border-t ${darkMode ? "border-slate-700" : "border-slate-200"}`} />

              <div>
                <p className="text-xs text-slate-400">مكتب التسليم</p>
                <p className="mt-1 font-semibold">🏢 {transferNotification.officeName}</p>
                {transferNotification.officeAddress && (
                  <p className="mt-1 text-xs text-slate-400">📍 {transferNotification.officeAddress}</p>
                )}
                {transferNotification.officePhone && (
                  <p className="mt-1 text-xs text-slate-400">📞 {transferNotification.officePhone}</p>
                )}
              </div>

              <div className={`my-3 border-t ${darkMode ? "border-slate-700" : "border-slate-200"}`} />

              <div className="flex items-center justify-between gap-3">
                <span className="text-xs text-slate-400">المبلغ المرسل</span>
                <span className="font-bold">{transferNotification.amount.toFixed(2)} {transferNotification.currency}</span>
              </div>
            </div>

            <button
              type="button"
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(transferNotification.reference);
                  setSuccess("تم نسخ رقم الحوالة");
                } catch {
                  setSuccess(transferNotification.reference);
                }
              }}
              className="mt-4 w-full rounded-xl bg-[#26364F] px-4 py-3 text-sm font-semibold text-white transition hover:bg-[#314563]"
            >
              📋 نسخ رقم الحوالة
            </button>
          </div>
        </div>
      )}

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
              className={`flex h-11 w-11 items-center justify-center rounded-xl text-xl font-bold shadow-sm ${
                darkMode
                  ? "bg-white text-slate-900"
                  : "bg-slate-900 text-white"
              }`}
            >
              ح
            </div>

            <div>
              <h1
                className={`text-lg font-bold ${
                  darkMode
                    ? "text-white"
                    : "text-slate-900"
                }`}
              >
                نظام الحوالات
              </h1>

              <p
                className={`text-xs ${
                  darkMode
                    ? "text-slate-400"
                    : "text-slate-500"
                }`}
              >
                إرسال حوالة
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div
              className={`flex h-11 items-center gap-2 rounded-xl border px-4 text-sm font-medium ${
                darkMode
                  ? "border-slate-700 bg-slate-800 text-slate-200"
                  : "border-slate-200 bg-white text-slate-700"
              }`}
            >
              <span>
                {darkMode ? "🌙" : "☀️"}
              </span>

              <span className="hidden sm:inline">
                {darkMode
                  ? "الوضع الليلي"
                  : "الوضع النهاري"}
              </span>
            </div>

            <button
              type="button"
              onClick={() => router.push("/dashboard")}
              className={`rounded-xl border px-4 py-2 text-sm font-semibold transition ${
                darkMode
                  ? "border-slate-700 bg-slate-800 text-slate-200 hover:bg-slate-700"
                  : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
              }`}
            >
              العودة
            </button>
          </div>
        </div>
      </header>

      {/* MAIN */}
      <div className="mx-auto max-w-5xl px-4 py-7 sm:px-6 lg:px-8">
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
              💸 عملية مالية جديدة
            </p>

            <h2 className="mt-2 text-2xl font-bold text-white sm:text-3xl">
              إرسال حوالة
            </h2>

            <p className="mt-2 text-sm leading-6 text-slate-300">
              أدخل بيانات المرسل والمستلم واختر مكان التسليم.
            </p>
          </div>
        </section>

        {/* FORM */}
        <form
          onSubmit={handleSubmit}
          className={`rounded-3xl border p-6 shadow-sm sm:p-8 ${
            darkMode
              ? "border-slate-800 bg-[#111827]"
              : "border-slate-200 bg-white"
          }`}
        >
          {/* SENDER / RECEIVER */}
          <div className="mb-8">
            <h3
              className={`mb-5 text-lg font-bold ${
                darkMode
                  ? "text-white"
                  : "text-slate-900"
              }`}
            >
              بيانات المرسل والمستلم
            </h3>

            <div className="grid gap-5 sm:grid-cols-2">
              {/* SENDER NAME */}
              <div>
                <label
                  className={`mb-2 block text-sm font-semibold ${labelClass}`}
                >
                  اسم المرسل
                </label>

                <input
                  value={senderName}
                  onChange={(event) =>
                    setSenderName(event.target.value)
                  }
                  required
                  placeholder="أدخل اسم المرسل"
                  className={`w-full rounded-xl border px-4 py-3 outline-none ${inputClass}`}
                />
              </div>

              {/* SENDER PHONE */}
              <div>
                <label
                  className={`mb-2 block text-sm font-semibold ${labelClass}`}
                >
                  هاتف المرسل
                </label>

                <input
                  type="tel"
                  value={senderPhone}
                  onChange={(event) =>
                    setSenderPhone(event.target.value)
                  }
                  required
                  placeholder="05xxxxxxxx"
                  className={`w-full rounded-xl border px-4 py-3 outline-none ${inputClass}`}
                />
              </div>

              {/* RECEIVER NAME */}
              <div>
                <label
                  className={`mb-2 block text-sm font-semibold ${labelClass}`}
                >
                  اسم المستلم
                </label>

                <input
                  value={receiverName}
                  onChange={(event) =>
                    setReceiverName(event.target.value)
                  }
                  required={deliveryMethod !== "VODAFONE_CASH"}
                  placeholder={
                    deliveryMethod === "VODAFONE_CASH"
                      ? "اختياري مع Vodafone Cash"
                      : "أدخل اسم المستلم"
                  }
                  className={`w-full rounded-xl border px-4 py-3 outline-none ${inputClass}`}
                />
              </div>

              {/* RECEIVER PHONE */}
              <div>
                <label
                  className={`mb-2 block text-sm font-semibold ${labelClass}`}
                >
                  هاتف المستلم
                </label>

                <input
                  type="tel"
                  value={receiverPhone}
                  onChange={(event) =>
                    setReceiverPhone(event.target.value)
                  }
                  required
                  placeholder="05xxxxxxxx"
                  className={`w-full rounded-xl border px-4 py-3 outline-none ${inputClass}`}
                />
              </div>
            </div>
          </div>

          {/* LOCATION */}
          <div className="mb-8">
            <h3
              className={`mb-5 text-lg font-bold ${
                darkMode
                  ? "text-white"
                  : "text-slate-900"
              }`}
            >
              مكان التسليم
            </h3>

            <div className="grid gap-5 sm:grid-cols-3">
              {/* COUNTRY */}
              <div>
                <label
                  className={`mb-2 block text-sm font-semibold ${labelClass}`}
                >
                  الدولة
                </label>

                <select
                  value={countryId}
                  onChange={(event) =>
                    handleCountryChange(
                      event.target.value
                    )
                  }
                  required
                  className={`w-full rounded-xl border px-4 py-3 outline-none ${inputClass}`}
                >
                  <option value="">
                    اختر الدولة
                  </option>

                  {countries.map((country) => (
                    <option
                      key={country.id}
                      value={country.id}
                    >
                      {country.name}
                    </option>
                  ))}
                </select>
              </div>

              {/* CITY */}
              <div>
                <label
                  className={`mb-2 block text-sm font-semibold ${labelClass}`}
                >
                  المدينة / المنطقة
                </label>

                <select
                  value={cityId}
                  onChange={(event) =>
                    handleCityChange(
                      event.target.value
                    )
                  }
                  disabled={
                    !countryId || loadingCities
                  }
                  required
                  className={`w-full rounded-xl border px-4 py-3 outline-none disabled:cursor-not-allowed disabled:opacity-50 ${inputClass}`}
                >
                  <option value="">
                    {loadingCities
                      ? "جاري تحميل المدن..."
                      : "اختر المدينة"}
                  </option>

                  {cities.map((city) => (
                    <option
                      key={city.id}
                      value={city.id}
                    >
                      {city.name}
                    </option>
                  ))}
                </select>
              </div>

              {/* OFFICE */}
              <div>
                <div className="mb-2 flex items-center justify-between gap-3">
                  <label
                    className={`block text-sm font-semibold ${labelClass}`}
                  >
                    مكتب التسليم
                  </label>

                  {cityId && (
                    <button
                      type="button"
                      onClick={() => loadOffices(cityId)}
                      disabled={loadingOffices}
                      className={`text-xs font-semibold transition ${
                        loadingOffices
                          ? "cursor-not-allowed text-slate-400"
                          : darkMode
                          ? "text-blue-400 hover:text-blue-300"
                          : "text-blue-600 hover:text-blue-700"
                      }`}
                    >
                      {loadingOffices
                        ? "جاري التحديث..."
                        : "🔄 تحديث المكاتب"}
                    </button>
                  )}
                </div>

                <select
                  value={officeId}
                  onChange={(event) =>
                    setOfficeId(event.target.value)
                  }
                  disabled={
                    !cityId || loadingOffices
                  }
                  required
                  className={`w-full rounded-xl border px-4 py-3 outline-none disabled:cursor-not-allowed disabled:opacity-50 ${inputClass}`}
                >
                  <option value="">
                    {loadingOffices
                      ? "جاري تحميل المكاتب..."
                      : offices.length === 0
                      ? "لا توجد مكاتب لهذه المدينة"
                      : "اختر مكتب التسليم"}
                  </option>

                  {offices.map((office) => (
                    <option
                      key={office.id}
                      value={office.id}
                    >
                      {office.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* DELIVERY METHOD */}
            {isEgypt && (
              <div
                className={`mt-6 rounded-2xl border p-5 ${
                  darkMode
                    ? "border-slate-800 bg-slate-800/50"
                    : "border-slate-200 bg-slate-50"
                }`}
              >
                <h4
                  className={`mb-4 text-base font-bold ${
                    darkMode ? "text-white" : "text-slate-900"
                  }`}
                >
                  طريقة الاستلام
                </h4>

                <div className="grid gap-3 sm:grid-cols-2">
                  <label
                    className={`flex cursor-pointer items-center gap-3 rounded-xl border p-4 transition ${
                      deliveryMethod === "CASH"
                        ? darkMode
                          ? "border-blue-500 bg-blue-500/10"
                          : "border-blue-500 bg-blue-50"
                        : darkMode
                          ? "border-slate-700 bg-slate-900/30"
                          : "border-slate-200 bg-white"
                    }`}
                  >
                    <input
                      type="radio"
                      name="deliveryMethod"
                      value="CASH"
                      checked={deliveryMethod === "CASH"}
                      onChange={() => {
                        setDeliveryMethod("CASH");
                        setWalletPhone("");
                      }}
                    />
                    <span className="font-semibold">💵 استلام نقدي</span>
                  </label>

                  <label
                    className={`flex cursor-pointer items-center gap-3 rounded-xl border p-4 transition ${
                      deliveryMethod === "VODAFONE_CASH"
                        ? darkMode
                          ? "border-red-500 bg-red-500/10"
                          : "border-red-500 bg-red-50"
                        : darkMode
                          ? "border-slate-700 bg-slate-900/30"
                          : "border-slate-200 bg-white"
                    }`}
                  >
                    <input
                      type="radio"
                      name="deliveryMethod"
                      value="VODAFONE_CASH"
                      checked={deliveryMethod === "VODAFONE_CASH"}
                      onChange={() => setDeliveryMethod("VODAFONE_CASH")}
                    />
                    <span className="font-semibold">📱 Vodafone Cash</span>
                  </label>
                </div>

                {deliveryMethod === "VODAFONE_CASH" && (
                  <div className="mt-4">
                    <label
                      className={`mb-2 block text-sm font-semibold ${labelClass}`}
                    >
                      رقم محفظة Vodafone Cash
                    </label>

                    <input
                      type="tel"
                      inputMode="numeric"
                      maxLength={11}
                      value={walletPhone}
                      onChange={(event) =>
                        setWalletPhone(
                          event.target.value
                            .replace(/[^0-9]/g, "")
                            .slice(0, 11)
                        )
                      }
                      required
                      placeholder="01XXXXXXXXX"
                      className={`w-full rounded-xl border px-4 py-3 outline-none ${inputClass}`}
                    />

                    <p className="mt-2 text-xs text-slate-400">
                      يجب أن يبدأ الرقم بـ 01 ويتكون من 11 رقمًا.
                    </p>
                  </div>
                )}
              </div>
            )}

            {/* OFFICE INFO */}
            {selectedOffice && (
              <div
                className={`mt-5 rounded-2xl border p-4 ${
                  darkMode
                    ? "border-slate-800 bg-slate-800/70"
                    : "border-slate-200 bg-slate-50"
                }`}
              >
                <p
                  className={`font-bold ${
                    darkMode
                      ? "text-white"
                      : "text-slate-900"
                  }`}
                >
                  {selectedOffice.name}
                </p>

                {selectedOffice.address && (
                  <p
                    className={`mt-1 text-sm ${
                      darkMode
                        ? "text-slate-400"
                        : "text-slate-500"
                    }`}
                  >
                    📍 {selectedOffice.address}
                  </p>
                )}

                {selectedOffice.phone && (
                  <p
                    className={`mt-1 text-sm ${
                      darkMode
                        ? "text-slate-400"
                        : "text-slate-500"
                    }`}
                  >
                    📞 {selectedOffice.phone}
                  </p>
                )}
              </div>
            )}
          </div>

          {/* MONEY */}
          <div>
            <h3
              className={`mb-5 text-lg font-bold ${
                darkMode
                  ? "text-white"
                  : "text-slate-900"
              }`}
            >
              المبلغ والعملة
            </h3>

            <div className="grid gap-5 sm:grid-cols-2">
              {/* AMOUNT */}
              <div>
                <label
                  className={`mb-2 block text-sm font-semibold ${labelClass}`}
                >
                  المبلغ
                </label>

                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={amount}
                  onChange={(event) =>
                    setAmount(event.target.value)
                  }
                  required
                  placeholder="100"
                  className={`w-full rounded-xl border px-4 py-3 outline-none ${inputClass}`}
                />
              </div>

              {/* FEE */}
              <div>
                <label
                  className={`mb-2 block text-sm font-semibold ${labelClass}`}
                >
                  العمولة
                </label>

                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={fee}
                  onChange={(event) =>
                    setFee(event.target.value)
                  }
                  required
                  placeholder="5"
                  className={`w-full rounded-xl border px-4 py-3 outline-none ${inputClass}`}
                />
              </div>

              {/* EXCHANGE RATE */}
              <div>
                <label
                  className={`mb-2 block text-sm font-semibold ${labelClass}`}
                >
                  سعر الصرف
                </label>

                <input
                  type="number"
                  min="0"
                  step="0.000001"
                  value={exchangeRate}
                  onChange={(event) =>
                    setExchangeRate(
                      event.target.value
                    )
                  }
                  required
                  className={`w-full rounded-xl border px-4 py-3 outline-none ${inputClass}`}
                />
              </div>

              {/* CURRENCY */}
              <div>
                <label
                  className={`mb-2 block text-sm font-semibold ${labelClass}`}
                >
                  العملة
                </label>

                <select
                  value={currency}
                  onChange={(event) =>
                    setCurrency(event.target.value)
                  }
                  className={`w-full rounded-xl border px-4 py-3 outline-none ${inputClass}`}
                >
                  <option value="USD">
                    USD - دولار
                  </option>

                  <option value="EUR">
                    EUR - يورو
                  </option>

                  <option value="TRY">
                    TRY - ليرة تركية
                  </option>

                  <option value="SYP">
                    SYP - ليرة سورية
                  </option>
                </select>
              </div>

              {/* NOTES */}
              <div className="sm:col-span-2">
                <label
                  className={`mb-2 block text-sm font-semibold ${labelClass}`}
                >
                  ملاحظات
                </label>

                <textarea
                  value={notes}
                  onChange={(event) =>
                    setNotes(event.target.value)
                  }
                  rows={4}
                  placeholder="ملاحظات اختيارية..."
                  className={`w-full resize-none rounded-xl border px-4 py-3 outline-none ${inputClass}`}
                />
              </div>
            </div>
          </div>

          {/* TOTAL */}
          <div
            className={`mt-6 rounded-2xl border p-5 ${
              darkMode
                ? "border-slate-800 bg-slate-800/70"
                : "border-slate-100 bg-slate-50"
            }`}
          >
            <div className="flex items-center justify-between">
              <span
                className={`text-sm ${
                  darkMode
                    ? "text-slate-400"
                    : "text-slate-500"
                }`}
              >
                الإجمالي
              </span>

              <span
                className={`text-2xl font-bold ${
                  darkMode
                    ? "text-white"
                    : "text-slate-900"
                }`}
              >
                {total.toFixed(2)} {currency}
              </span>
            </div>

            <div
              className={`mt-2 text-xs ${
                darkMode
                  ? "text-slate-500"
                  : "text-slate-400"
              }`}
            >
              المبلغ + العمولة
            </div>
          </div>

          {/* ERROR */}
          {error && (
            <div className="mt-5 rounded-xl border border-red-200 bg-red-50 p-4 text-sm font-medium text-red-600">
              {error}
            </div>
          )}

          {/* SUCCESS */}
          {success && (
            <div className="mt-5 rounded-xl border border-green-200 bg-green-50 p-4 text-sm font-medium text-green-600">
              {success}
            </div>
          )}

          {/* SUBMIT */}
          <button
            type="submit"
            disabled={loading}
            className={`mt-6 w-full rounded-xl px-5 py-3.5 font-semibold text-white transition ${
              loading
                ? "cursor-not-allowed bg-slate-500 opacity-70"
                : "bg-[#26364F] hover:bg-[#314563]"
            }`}
          >
            {loading
              ? "جاري إنشاء الحوالة..."
              : "إرسال الحوالة"}
          </button>
        </form>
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