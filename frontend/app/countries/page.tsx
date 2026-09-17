 "use client";

import { FormEvent, useEffect, useState } from "react";
import { useRouter } from "next/navigation";

type City = {
  id: string;
  name: string;
  countryId: string;
  isActive: boolean;
};

type Country = {
  id: string;
  code: string;
  name: string;
  isActive: boolean;
  cities: City[];
};

type JwtPayload = {
  role?: "ADMIN" | "MANAGER" | "AGENT" | "ACCOUNTANT";
};

export default function CountriesPage() {
  const router = useRouter();

  const [darkMode, setDarkMode] = useState(false);
  const [countries, setCountries] = useState<Country[]>([]);
  const [loading, setLoading] = useState(true);
  const [savingCountry, setSavingCountry] = useState(false);
  const [savingCity, setSavingCity] = useState(false);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [role, setRole] = useState<JwtPayload["role"]>();

  const [editingCountryId, setEditingCountryId] = useState<string | null>(null);
  const [countryName, setCountryName] = useState("");
  const [countryCode, setCountryCode] = useState("");

  const [editingCityId, setEditingCityId] = useState<string | null>(null);
  const [cityName, setCityName] = useState("");
  const [cityCountryId, setCityCountryId] = useState("");

  const canManage = role === "ADMIN" || role === "MANAGER";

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
useEffect(() => {
  try {
    const token = localStorage.getItem("token");
    const storedUser = localStorage.getItem("user");

    if (!token || !storedUser) {
      router.push("/");
      return;
    }

    const parsedUser = JSON.parse(storedUser) as JwtPayload;

    if (
      parsedUser.role === "ADMIN" ||
      parsedUser.role === "MANAGER" ||
      parsedUser.role === "AGENT" ||
      parsedUser.role === "ACCOUNTANT"
    ) {
      setRole(parsedUser.role);
    } else {
      setRole("AGENT");
    }
  } catch {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    router.push("/");
  }
}, [router]);

  async function loadCountries() {
    try {
      const token = localStorage.getItem("token");

      if (!token) {
        throw new Error("يجب تسجيل الدخول أولاً");
      }

      const response = await fetch("http://localhost:5000/api/countries", {
        headers: {
          Authorization: `Bearer ${token}`,
        },
        cache: "no-store",
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || "فشل جلب الدول");
      }

      setCountries(Array.isArray(result.data) ? result.data : []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "فشل جلب الدول");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadCountries();
  }, []);

  function clearMessages() {
    setError("");
    setSuccess("");
  }

  function resetCountryForm() {
    setEditingCountryId(null);
    setCountryName("");
    setCountryCode("");
  }

  function resetCityForm() {
    setEditingCityId(null);
    setCityName("");
    setCityCountryId("");
  }

  function resetAllForms() {
    resetCountryForm();
    resetCityForm();
  }

  function startEditCountry(country: Country) {
    clearMessages();
    setEditingCountryId(country.id);
    setCountryName(country.name);
    setCountryCode(country.code);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function startEditCity(city: City) {
    clearMessages();
    setEditingCityId(city.id);
    setCityName(city.name);
    setCityCountryId(city.countryId);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function saveCountry(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!canManage) return;

    setSavingCountry(true);
    clearMessages();

    try {
      const token = localStorage.getItem("token");

      if (!token) {
        throw new Error("يجب تسجيل الدخول أولاً");
      }

      const cleanName = countryName.trim();
      const cleanCode = countryCode.trim().toUpperCase();

      if (!cleanName) {
        throw new Error("يرجى إدخال اسم الدولة");
      }

      if (!cleanCode) {
        throw new Error("يرجى إدخال رمز الدولة");
      }

      const url = editingCountryId
        ? `http://localhost:5000/api/countries/${editingCountryId}`
        : "http://localhost:5000/api/countries";

      const method = editingCountryId ? "PUT" : "POST";

      const response = await fetch(url, {
        method,
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          name: cleanName,
          code: cleanCode,
          ...(editingCountryId ? {} : {}),
        }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(
          result.message ||
            (editingCountryId ? "فشل تعديل الدولة" : "فشل إضافة الدولة"),
        );
      }

      setSuccess(
        editingCountryId
          ? "تم تعديل الدولة بنجاح"
          : "تم إضافة الدولة بنجاح",
      );

      resetCountryForm();
      await loadCountries();
    } catch (err) {
      setError(err instanceof Error ? err.message : "حدث خطأ غير معروف");
    } finally {
      setSavingCountry(false);
    }
  }

  async function saveCity(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!canManage) return;

    setSavingCity(true);
    clearMessages();

    try {
      const token = localStorage.getItem("token");

      if (!token) {
        throw new Error("يجب تسجيل الدخول أولاً");
      }

      const cleanName = cityName.trim();

      if (!cleanName) {
        throw new Error("يرجى إدخال اسم المدينة");
      }

      if (!cityCountryId) {
        throw new Error("يرجى اختيار الدولة");
      }

      const url = editingCityId
        ? `http://localhost:5000/api/cities/${editingCityId}`
        : "http://localhost:5000/api/cities";

      const method = editingCityId ? "PUT" : "POST";

      const response = await fetch(url, {
        method,
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          name: cleanName,
          countryId: cityCountryId,
        }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(
          result.message ||
            (editingCityId ? "فشل تعديل المدينة" : "فشل إضافة المدينة"),
        );
      }

      setSuccess(
        editingCityId
          ? "تم تعديل المدينة بنجاح"
          : "تم إضافة المدينة بنجاح",
      );

      resetCityForm();
      await loadCountries();
    } catch (err) {
      setError(err instanceof Error ? err.message : "حدث خطأ غير معروف");
    } finally {
      setSavingCity(false);
    }
  }

  async function toggleCountry(country: Country) {
    if (!canManage) return;

    clearMessages();

    try {
      const token = localStorage.getItem("token");

      if (!token) {
        throw new Error("يجب تسجيل الدخول أولاً");
      }

      const response = await fetch(
        `http://localhost:5000/api/countries/${country.id}`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            isActive: !country.isActive,
          }),
        },
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || "فشل تعديل حالة الدولة");
      }

      setSuccess(country.isActive ? "تم تعطيل الدولة" : "تم تفعيل الدولة");
      await loadCountries();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "فشل تعديل حالة الدولة",
      );
    }
  }

  async function toggleCity(city: City) {
    if (!canManage) return;

    clearMessages();

    try {
      const token = localStorage.getItem("token");

      if (!token) {
        throw new Error("يجب تسجيل الدخول أولاً");
      }

      const response = await fetch(
        `http://localhost:5000/api/cities/${city.id}`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            isActive: !city.isActive,
          }),
        },
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || "فشل تعديل حالة المدينة");
      }

      setSuccess(city.isActive ? "تم تعطيل المدينة" : "تم تفعيل المدينة");
      await loadCountries();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "فشل تعديل حالة المدينة",
      );
    }
  }

  async function deleteCountry(country: Country) {
    if (!canManage) return;

    const confirmed = window.confirm(
      `هل أنت متأكد من حذف الدولة "${country.name}"؟\n\nملاحظة: إذا كانت الدولة مرتبطة بمدن أو مكاتب تسليم فقد يرفض النظام الحذف.`,
    );

    if (!confirmed) return;

    clearMessages();

    try {
      const token = localStorage.getItem("token");

      if (!token) {
        throw new Error("يجب تسجيل الدخول أولاً");
      }

      const response = await fetch(
        `http://localhost:5000/api/countries/${country.id}`,
        {
          method: "DELETE",
          headers: {
            Authorization: `Bearer ${token}`,
          },
        },
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || "فشل حذف الدولة");
      }

      if (editingCountryId === country.id) {
        resetCountryForm();
      }

      setSuccess("تم حذف الدولة بنجاح");
      await loadCountries();
    } catch (err) {
      setError(err instanceof Error ? err.message : "فشل حذف الدولة");
    }
  }

  async function deleteCity(city: City) {
    if (!canManage) return;

    const confirmed = window.confirm(
      `هل أنت متأكد من حذف المدينة "${city.name}"؟\n\nملاحظة: إذا كانت المدينة مرتبطة بمكتب تسليم فقد يرفض النظام الحذف.`,
    );

    if (!confirmed) return;

    clearMessages();

    try {
      const token = localStorage.getItem("token");

      if (!token) {
        throw new Error("يجب تسجيل الدخول أولاً");
      }

      const response = await fetch(
        `http://localhost:5000/api/cities/${city.id}`,
        {
          method: "DELETE",
          headers: {
            Authorization: `Bearer ${token}`,
          },
        },
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || "فشل حذف المدينة");
      }

      if (editingCityId === city.id) {
        resetCityForm();
      }

      setSuccess("تم حذف المدينة بنجاح");
      await loadCountries();
    } catch (err) {
      setError(err instanceof Error ? err.message : "فشل حذف المدينة");
    }
  }

  const inputClass = darkMode
    ? "border-slate-700 bg-slate-800 text-white placeholder:text-slate-500"
    : "border-slate-200 bg-white text-slate-900";

  const labelClass = darkMode ? "text-slate-200" : "text-slate-700";

  return (
    <main
      dir="rtl"
      className={`min-h-screen transition-colors duration-300 ${
        darkMode
          ? "bg-[#080d18] text-white"
          : "bg-[#f5f7fb] text-slate-900"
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
          <div className="flex items-center gap-3">
            <div
              className={`flex h-11 w-11 items-center justify-center rounded-xl text-xl font-bold ${
                darkMode ? "bg-white text-slate-900" : "bg-slate-900 text-white"
              }`}
            >
              ح
            </div>

            <div>
              <h1 className="text-lg font-bold">نظام الحوالات</h1>
              <p
                className={`text-xs ${
                  darkMode ? "text-slate-400" : "text-slate-500"
                }`}
              >
                إدارة الدول والمدن
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div
              className={`hidden h-11 items-center gap-2 rounded-xl border px-4 text-sm font-medium sm:flex ${
                darkMode
                  ? "border-slate-700 bg-slate-800 text-slate-200"
                  : "border-slate-200 bg-white text-slate-700"
              }`}
            >
              {darkMode ? "🌙 الوضع الليلي" : "☀️ الوضع النهاري"}
            </div>

            <button
              type="button"
              onClick={() => router.push("/dashboard")}
              className={`rounded-xl border px-4 py-2 text-sm font-semibold ${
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

      <div className="mx-auto max-w-7xl px-4 py-7 sm:px-6 lg:px-8">
        <section className="mb-7">
          <div
            className={`rounded-3xl p-6 shadow-lg sm:p-8 ${
              darkMode
                ? "bg-gradient-to-l from-[#172033] to-[#0f172a]"
                : "bg-gradient-to-l from-slate-900 to-slate-700"
            }`}
          >
            <p className="text-sm text-slate-300">🌍 الإدارة</p>

            <h2 className="mt-2 text-2xl font-bold text-white sm:text-3xl">
              الدول والمدن
            </h2>

            <p className="mt-2 text-sm text-slate-300">
              إدارة الدول والمدن التي تستخدمها الحوالات ومكاتب التسليم.
            </p>

            <div className="mt-5 flex flex-wrap gap-2 text-xs font-bold">
              <span className="rounded-full bg-white/10 px-3 py-2 text-white">
                دورك: {role || "جارٍ التحقق..."}
              </span>
              <span className="rounded-full bg-white/10 px-3 py-2 text-white">
                {canManage ? "صلاحية الإدارة مفعلة" : "صلاحية المشاهدة فقط"}
              </span>
            </div>
          </div>
        </section>

        {error && (
          <div className="mb-5 rounded-xl border border-red-200 bg-red-50 p-4 text-sm font-medium text-red-600">
            {error}
          </div>
        )}

        {success && (
          <div className="mb-5 rounded-xl border border-green-200 bg-green-50 p-4 text-sm font-medium text-green-600">
            {success}
          </div>
        )}

        {canManage && (
          <div className="grid gap-7 lg:grid-cols-2">
            <section
              className={`rounded-3xl border p-6 shadow-sm sm:p-8 ${
                darkMode
                  ? "border-slate-800 bg-[#111827]"
                  : "border-slate-200 bg-white"
              }`}
            >
              <div className="mb-6 flex items-center justify-between gap-3">
                <div>
                  <h3 className="text-xl font-bold">
                    {editingCountryId ? "تعديل دولة" : "إضافة دولة"}
                  </h3>
                  <p
                    className={`mt-1 text-sm ${
                      darkMode ? "text-slate-400" : "text-slate-500"
                    }`}
                  >
                    اسم الدولة ورمزها.
                  </p>
                </div>

                {editingCountryId && (
                  <button
                    type="button"
                    onClick={resetCountryForm}
                    className={`rounded-xl px-4 py-2 text-sm font-semibold ${
                      darkMode
                        ? "bg-slate-800 text-slate-200 hover:bg-slate-700"
                        : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                    }`}
                  >
                    إلغاء
                  </button>
                )}
              </div>

              <form onSubmit={saveCountry} className="grid gap-5">
                <div>
                  <label
                    className={`mb-2 block text-sm font-semibold ${labelClass}`}
                  >
                    اسم الدولة
                  </label>
                  <input
                    value={countryName}
                    onChange={(event) => setCountryName(event.target.value)}
                    required
                    placeholder="مثال: سوريا"
                    className={`w-full rounded-xl border px-4 py-3 outline-none ${inputClass}`}
                  />
                </div>

                <div>
                  <label
                    className={`mb-2 block text-sm font-semibold ${labelClass}`}
                  >
                    رمز الدولة
                  </label>
                  <input
                    value={countryCode}
                    onChange={(event) => setCountryCode(event.target.value)}
                    required
                    maxLength={10}
                    placeholder="مثال: SY"
                    className={`w-full rounded-xl border px-4 py-3 uppercase outline-none ${inputClass}`}
                  />
                </div>

                <button
                  type="submit"
                  disabled={savingCountry}
                  className={`w-full rounded-xl px-6 py-3.5 font-semibold text-white transition ${
                    savingCountry
                      ? "cursor-not-allowed bg-slate-500 opacity-70"
                      : "bg-[#26364F] hover:bg-[#314563]"
                  }`}
                >
                  {savingCountry
                    ? "جاري الحفظ..."
                    : editingCountryId
                      ? "حفظ تعديلات الدولة"
                      : "إضافة الدولة"}
                </button>
              </form>
            </section>

            <section
              className={`rounded-3xl border p-6 shadow-sm sm:p-8 ${
                darkMode
                  ? "border-slate-800 bg-[#111827]"
                  : "border-slate-200 bg-white"
              }`}
            >
              <div className="mb-6 flex items-center justify-between gap-3">
                <div>
                  <h3 className="text-xl font-bold">
                    {editingCityId ? "تعديل مدينة" : "إضافة مدينة"}
                  </h3>
                  <p
                    className={`mt-1 text-sm ${
                      darkMode ? "text-slate-400" : "text-slate-500"
                    }`}
                  >
                    اربط المدينة بالدولة المناسبة.
                  </p>
                </div>

                {editingCityId && (
                  <button
                    type="button"
                    onClick={resetCityForm}
                    className={`rounded-xl px-4 py-2 text-sm font-semibold ${
                      darkMode
                        ? "bg-slate-800 text-slate-200 hover:bg-slate-700"
                        : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                    }`}
                  >
                    إلغاء
                  </button>
                )}
              </div>

              <form onSubmit={saveCity} className="grid gap-5">
                <div>
                  <label
                    className={`mb-2 block text-sm font-semibold ${labelClass}`}
                  >
                    الدولة
                  </label>
                  <select
                    value={cityCountryId}
                    onChange={(event) => setCityCountryId(event.target.value)}
                    required
                    className={`w-full rounded-xl border px-4 py-3 outline-none ${inputClass}`}
                  >
                    <option value="">اختر الدولة</option>
                    {countries
                      .filter((country) => country.isActive)
                      .map((country) => (
                        <option key={country.id} value={country.id}>
                          {country.name} ({country.code})
                        </option>
                      ))}
                  </select>
                </div>

                <div>
                  <label
                    className={`mb-2 block text-sm font-semibold ${labelClass}`}
                  >
                    اسم المدينة
                  </label>
                  <input
                    value={cityName}
                    onChange={(event) => setCityName(event.target.value)}
                    required
                    placeholder="مثال: حمص"
                    className={`w-full rounded-xl border px-4 py-3 outline-none ${inputClass}`}
                  />
                </div>

                <button
                  type="submit"
                  disabled={savingCity}
                  className={`w-full rounded-xl px-6 py-3.5 font-semibold text-white transition ${
                    savingCity
                      ? "cursor-not-allowed bg-slate-500 opacity-70"
                      : "bg-[#26364F] hover:bg-[#314563]"
                  }`}
                >
                  {savingCity
                    ? "جاري الحفظ..."
                    : editingCityId
                      ? "حفظ تعديلات المدينة"
                      : "إضافة المدينة"}
                </button>
              </form>
            </section>
          </div>
        )}

        <section
          className={`mt-7 overflow-hidden rounded-3xl border shadow-sm ${
            darkMode
              ? "border-slate-800 bg-[#111827]"
              : "border-slate-200 bg-white"
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-3 p-5 sm:p-6">
            <div>
              <h3 className="text-xl font-bold">الدول والمدن المسجلة</h3>
              <p
                className={`mt-1 text-sm ${
                  darkMode ? "text-slate-400" : "text-slate-500"
                }`}
              >
                {canManage
                  ? "يمكنك إدارة الدول والمدن والحالات."
                  : "يمكنك مشاهدة الدول والمدن فقط."}
              </p>
            </div>

            <div
              className={`rounded-xl px-3 py-2 text-sm font-bold ${
                darkMode
                  ? "bg-slate-800 text-slate-200"
                  : "bg-slate-100 text-slate-700"
              }`}
            >
              {countries.length} دولة
            </div>
          </div>

          {loading ? (
            <div className="p-12 text-center text-sm text-slate-400">
              جاري تحميل الدول والمدن...
            </div>
          ) : countries.length === 0 ? (
            <div className="p-12 text-center">
              <div
                className={`mx-auto flex h-16 w-16 items-center justify-center rounded-2xl text-3xl ${
                  darkMode ? "bg-slate-800" : "bg-slate-100"
                }`}
              >
                🌍
              </div>
              <p
                className={`mt-4 font-semibold ${
                  darkMode ? "text-slate-200" : "text-slate-700"
                }`}
              >
                لا توجد دول حتى الآن
              </p>
              {canManage && (
                <p className="mt-1 text-sm text-slate-400">
                  أضف أول دولة من النموذج أعلاه.
                </p>
              )}
            </div>
          ) : (
            <div className="divide-y divide-slate-200 dark:divide-slate-800">
              {countries.map((country) => (
                <div key={country.id} className="p-5 sm:p-6">
                  <div className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h4
                          className={`text-lg font-bold ${
                            darkMode ? "text-white" : "text-slate-900"
                          }`}
                        >
                          {country.name}
                        </h4>

                        <span
                          className={`rounded-full px-3 py-1 text-xs font-bold ${
                            darkMode
                              ? "bg-slate-800 text-slate-300"
                              : "bg-slate-100 text-slate-600"
                          }`}
                        >
                          {country.code}
                        </span>

                        <span
                          className={`rounded-full px-3 py-1 text-xs font-bold ${
                            country.isActive
                              ? darkMode
                                ? "bg-green-950/50 text-green-400"
                                : "bg-green-50 text-green-700"
                              : darkMode
                                ? "bg-red-950/50 text-red-400"
                                : "bg-red-50 text-red-700"
                          }`}
                        >
                          {country.isActive ? "فعال" : "معطل"}
                        </span>
                      </div>

                      <p className="mt-1 text-sm text-slate-400">
                        {country.cities?.length || 0} مدينة
                      </p>
                    </div>

                    {canManage && (
                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() => startEditCountry(country)}
                          className={`rounded-lg px-3 py-2 text-xs font-semibold ${
                            darkMode
                              ? "bg-slate-800 text-slate-200 hover:bg-slate-700"
                              : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                          }`}
                        >
                          تعديل
                        </button>

                        <button
                          type="button"
                          onClick={() => toggleCountry(country)}
                          className={`rounded-lg px-3 py-2 text-xs font-semibold ${
                            country.isActive
                              ? darkMode
                                ? "bg-orange-950/40 text-orange-400"
                                : "bg-orange-50 text-orange-700"
                              : darkMode
                                ? "bg-green-950/40 text-green-400"
                                : "bg-green-50 text-green-700"
                          }`}
                        >
                          {country.isActive ? "تعطيل" : "تفعيل"}
                        </button>

                        <button
                          type="button"
                          onClick={() => deleteCountry(country)}
                          className={`rounded-lg px-3 py-2 text-xs font-semibold ${
                            darkMode
                              ? "bg-red-950/40 text-red-400"
                              : "bg-red-50 text-red-700"
                          }`}
                        >
                          حذف
                        </button>
                      </div>
                    )}
                  </div>

                  <div className="mt-5">
                    {country.cities?.length ? (
                      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                        {country.cities.map((city) => (
                          <div
                            key={city.id}
                            className={`rounded-2xl border p-4 ${
                              darkMode
                                ? "border-slate-800 bg-slate-900/40"
                                : "border-slate-200 bg-slate-50"
                            }`}
                          >
                            <div className="flex items-start justify-between gap-3">
                              <div className="min-w-0">
                                <div className="font-semibold">{city.name}</div>
                                <span
                                  className={`mt-2 inline-flex rounded-full px-3 py-1 text-xs font-bold ${
                                    city.isActive
                                      ? darkMode
                                        ? "bg-green-950/50 text-green-400"
                                        : "bg-green-50 text-green-700"
                                      : darkMode
                                        ? "bg-red-950/50 text-red-400"
                                        : "bg-red-50 text-red-700"
                                  }`}
                                >
                                  {city.isActive ? "فعال" : "معطل"}
                                </span>
                              </div>

                              {canManage && (
                                <div className="flex flex-wrap justify-end gap-2">
                                  <button
                                    type="button"
                                    onClick={() => startEditCity(city)}
                                    className={`rounded-lg px-3 py-2 text-xs font-semibold ${
                                      darkMode
                                        ? "bg-slate-800 text-slate-200 hover:bg-slate-700"
                                        : "bg-white text-slate-700 hover:bg-slate-100"
                                    }`}
                                  >
                                    تعديل
                                  </button>

                                  <button
                                    type="button"
                                    onClick={() => toggleCity(city)}
                                    className={`rounded-lg px-3 py-2 text-xs font-semibold ${
                                      city.isActive
                                        ? darkMode
                                          ? "bg-orange-950/40 text-orange-400"
                                          : "bg-orange-50 text-orange-700"
                                        : darkMode
                                          ? "bg-green-950/40 text-green-400"
                                          : "bg-green-50 text-green-700"
                                    }`}
                                  >
                                    {city.isActive ? "تعطيل" : "تفعيل"}
                                  </button>

                                  <button
                                    type="button"
                                    onClick={() => deleteCity(city)}
                                    className={`rounded-lg px-3 py-2 text-xs font-semibold ${
                                      darkMode
                                        ? "bg-red-950/40 text-red-400"
                                        : "bg-red-50 text-red-700"
                                    }`}
                                  >
                                    حذف
                                  </button>
                                </div>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div
                        className={`rounded-2xl border p-4 text-sm ${
                          darkMode
                            ? "border-slate-800 bg-slate-900/40 text-slate-400"
                            : "border-slate-200 bg-slate-50 text-slate-500"
                        }`}
                      >
                        لا توجد مدن مسجلة لهذه الدولة.
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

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
