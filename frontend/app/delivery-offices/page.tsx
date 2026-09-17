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
  notes: string | null;
  isActive: boolean;
  cityId: string;
  city: {
    id: string;
    name: string;
    country: {
      id: string;
      code: string;
      name: string;
    };
  };
};

export default function DeliveryOfficesPage() {
  const router = useRouter();

  const [darkMode, setDarkMode] = useState(false);

  const [countries, setCountries] = useState<Country[]>([]);
  const [cities, setCities] = useState<City[]>([]);
  const [offices, setOffices] = useState<DeliveryOffice[]>([]);

  const [loading, setLoading] = useState(true);
  const [loadingCities, setLoadingCities] = useState(false);
  const [saving, setSaving] = useState(false);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [editingId, setEditingId] = useState<string | null>(null);

  const [name, setName] = useState("");
  const [countryId, setCountryId] = useState("");
  const [cityId, setCityId] = useState("");
  const [address, setAddress] = useState("");
  const [phone, setPhone] = useState("");
  const [notes, setNotes] = useState("");
  const [isActive, setIsActive] = useState(true);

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
      setError(
        err instanceof Error
          ? err.message
          : "فشل جلب الدول"
      );
    }
  }

  // =========================
  // LOAD OFFICES
  // =========================

  async function loadOffices() {
    try {
      const token = localStorage.getItem("token");

      if (!token) {
        throw new Error("يجب تسجيل الدخول أولاً");
      }

      const response = await fetch(
        "http://localhost:5000/api/delivery-offices",
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(
          result.message || "فشل جلب مكاتب التسليم"
        );
      }

      setOffices(result.data || []);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "فشل جلب مكاتب التسليم"
      );
    }
  }

  // =========================
  // INITIAL LOAD
  // =========================

  useEffect(() => {
    async function loadData() {
      setLoading(true);
      setError("");

      try {
        await Promise.all([
          loadCountries(),
          loadOffices(),
        ]);
      } finally {
        setLoading(false);
      }
    }

    loadData();
  }, []);

  // =========================
  // COUNTRY CHANGE
  // =========================

  async function handleCountryChange(
    selectedCountryId: string
  ) {
    setCountryId(selectedCountryId);
    setCityId("");
    setCities([]);

    if (!selectedCountryId) {
      return;
    }

    setLoadingCities(true);
    setError("");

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
      setError(
        err instanceof Error
          ? err.message
          : "فشل جلب المدن"
      );
    } finally {
      setLoadingCities(false);
    }
  }

  // =========================
  // RESET FORM
  // =========================

  function resetForm() {
    setEditingId(null);
    setName("");
    setCountryId("");
    setCityId("");
    setCities([]);
    setAddress("");
    setPhone("");
    setNotes("");
    setIsActive(true);
  }

  // =========================
  // EDIT
  // =========================

  async function handleEdit(
    office: DeliveryOffice
  ) {
    setEditingId(office.id);

    setName(office.name);
    setAddress(office.address || "");
    setPhone(office.phone || "");
    setNotes(office.notes || "");
    setIsActive(office.isActive);

    setCountryId(office.city.country.id);
    setCityId(office.city.id);

    setError("");
    setSuccess("");

    try {
      const token = localStorage.getItem("token");

      if (!token) {
        throw new Error("يجب تسجيل الدخول أولاً");
      }

      const response = await fetch(
        `http://localhost:5000/api/cities/country/${office.city.country.id}`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      const result = await response.json();

      if (response.ok) {
        setCities(result.data || []);
      }
    } catch (err) {
      console.error("Edit City Load Error:", err);
    }

    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });
  }

  // =========================
  // SUBMIT
  // =========================

  async function handleSubmit(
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

      if (!name.trim()) {
        throw new Error("يرجى إدخال اسم المكتب");
      }

      if (!countryId) {
        throw new Error("يرجى اختيار الدولة");
      }

      if (!cityId) {
        throw new Error("يرجى اختيار المدينة");
      }

      const body = {
        name: name.trim(),
        address: address.trim() || undefined,
        phone: phone.trim() || undefined,
        notes: notes.trim() || undefined,
        cityId,
        isActive,
      };

      const url = editingId
        ? `http://localhost:5000/api/delivery-offices/${editingId}`
        : "http://localhost:5000/api/delivery-offices";

      const method = editingId ? "PUT" : "POST";

      const response = await fetch(url, {
        method,
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(body),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(
          result.message ||
            (editingId
              ? "فشل تعديل المكتب"
              : "فشل إنشاء المكتب")
        );
      }

      setSuccess(
        editingId
          ? "تم تعديل مكتب التسليم بنجاح"
          : "تم إضافة مكتب التسليم بنجاح"
      );

      resetForm();
      await loadOffices();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "حدث خطأ غير معروف"
      );
    } finally {
      setSaving(false);
    }
  }

  // =========================
  // TOGGLE ACTIVE
  // =========================

  async function handleToggle(
    office: DeliveryOffice
  ) {
    try {
      const token = localStorage.getItem("token");

      if (!token) {
        throw new Error("يجب تسجيل الدخول أولاً");
      }

      const response = await fetch(
        `http://localhost:5000/api/delivery-offices/${office.id}`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            isActive: !office.isActive,
          }),
        }
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(
          result.message || "فشل تعديل حالة المكتب"
        );
      }

      setSuccess(
        office.isActive
          ? "تم تعطيل المكتب"
          : "تم تفعيل المكتب"
      );

      await loadOffices();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "فشل تعديل حالة المكتب"
      );
    }
  }

  // =========================
  // DELETE
  // =========================

  async function handleDelete(
    office: DeliveryOffice
  ) {
    const confirmed = window.confirm(
      `هل أنت متأكد من حذف مكتب "${office.name}"؟`
    );

    if (!confirmed) {
      return;
    }

    try {
      const token = localStorage.getItem("token");

      if (!token) {
        throw new Error("يجب تسجيل الدخول أولاً");
      }

      const response = await fetch(
        `http://localhost:5000/api/delivery-offices/${office.id}`,
        {
          method: "DELETE",
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(
          result.message || "فشل حذف المكتب"
        );
      }

      setSuccess("تم حذف مكتب التسليم بنجاح");

      if (editingId === office.id) {
        resetForm();
      }

      await loadOffices();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "فشل حذف المكتب"
      );
    }
  }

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
                إدارة مكاتب التسليم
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
              🏢 الإدارة
            </p>

            <h2 className="mt-2 text-2xl font-bold text-white sm:text-3xl">
              مكاتب التسليم
            </h2>

            <p className="mt-2 text-sm text-slate-300">
              أضف وأدر المكاتب التي ستعمل معها الشركة.
            </p>
          </div>
        </section>

        {/* FORM */}
        <section
          className={`mb-7 rounded-3xl border p-6 shadow-sm sm:p-8 ${
            darkMode
              ? "border-slate-800 bg-[#111827]"
              : "border-slate-200 bg-white"
          }`}
        >
          <div className="mb-6 flex items-center justify-between">
            <div>
              <h3
                className={`text-xl font-bold ${
                  darkMode
                    ? "text-white"
                    : "text-slate-900"
                }`}
              >
                {editingId
                  ? "تعديل مكتب التسليم"
                  : "إضافة مكتب تسليم"}
              </h3>

              <p
                className={`mt-1 text-sm ${
                  darkMode
                    ? "text-slate-400"
                    : "text-slate-500"
                }`}
              >
                أدخل بيانات المكتب وحدد موقعه.
              </p>
            </div>

            {editingId && (
              <button
                type="button"
                onClick={resetForm}
                className={`rounded-xl px-4 py-2 text-sm font-semibold ${
                  darkMode
                    ? "bg-slate-800 text-slate-200 hover:bg-slate-700"
                    : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                }`}
              >
                إلغاء التعديل
              </button>
            )}
          </div>

          <form
            onSubmit={handleSubmit}
            className="grid gap-5 md:grid-cols-2"
          >
            {/* NAME */}
            <div>
              <label
                className={`mb-2 block text-sm font-semibold ${labelClass}`}
              >
                اسم المكتب
              </label>

              <input
                value={name}
                onChange={(event) =>
                  setName(event.target.value)
                }
                required
                placeholder="مثال: مكتب أحمد"
                className={`w-full rounded-xl border px-4 py-3 outline-none ${inputClass}`}
              />
            </div>

            {/* PHONE */}
            <div>
              <label
                className={`mb-2 block text-sm font-semibold ${labelClass}`}
              >
                رقم الهاتف
              </label>

              <input
                type="tel"
                value={phone}
                onChange={(event) =>
                  setPhone(event.target.value)
                }
                placeholder="رقم هاتف المكتب"
                className={`w-full rounded-xl border px-4 py-3 outline-none ${inputClass}`}
              />
            </div>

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
                  setCityId(event.target.value)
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

            {/* ADDRESS */}
            <div className="md:col-span-2">
              <label
                className={`mb-2 block text-sm font-semibold ${labelClass}`}
              >
                العنوان
              </label>

              <input
                value={address}
                onChange={(event) =>
                  setAddress(event.target.value)
                }
                placeholder="عنوان المكتب"
                className={`w-full rounded-xl border px-4 py-3 outline-none ${inputClass}`}
              />
            </div>

            {/* NOTES */}
            <div className="md:col-span-2">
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
                rows={3}
                placeholder="ملاحظات عن المكتب"
                className={`w-full resize-none rounded-xl border px-4 py-3 outline-none ${inputClass}`}
              />
            </div>

            {/* ACTIVE */}
            <div className="flex items-center gap-3">
              <input
                id="office-active"
                type="checkbox"
                checked={isActive}
                onChange={(event) =>
                  setIsActive(event.target.checked)
                }
                className="h-5 w-5"
              />

              <label
                htmlFor="office-active"
                className={`text-sm font-semibold ${labelClass}`}
              >
                المكتب فعال
              </label>
            </div>

            {/* SUBMIT */}
            <div className="flex justify-end md:col-span-2">
              <button
                type="submit"
                disabled={saving}
                className={`w-full rounded-xl px-6 py-3.5 font-semibold text-white transition sm:w-auto ${
                  saving
                    ? "cursor-not-allowed bg-slate-500 opacity-70"
                    : "bg-[#26364F] hover:bg-[#314563]"
                }`}
              >
                {saving
                  ? "جاري الحفظ..."
                  : editingId
                  ? "حفظ التعديلات"
                  : "إضافة المكتب"}
              </button>
            </div>
          </form>

          {/* MESSAGES */}
          {error && (
            <div className="mt-5 rounded-xl border border-red-200 bg-red-50 p-4 text-sm font-medium text-red-600">
              {error}
            </div>
          )}

          {success && (
            <div className="mt-5 rounded-xl border border-green-200 bg-green-50 p-4 text-sm font-medium text-green-600">
              {success}
            </div>
          )}
        </section>

        {/* TABLE */}
        <section
          className={`overflow-hidden rounded-3xl border shadow-sm ${
            darkMode
              ? "border-slate-800 bg-[#111827]"
              : "border-slate-200 bg-white"
          }`}
        >
          <div className="flex items-center justify-between p-5 sm:p-6">
            <div>
              <h3
                className={`text-xl font-bold ${
                  darkMode
                    ? "text-white"
                    : "text-slate-900"
                }`}
              >
                جدول مكاتب التسليم
              </h3>

              <p
                className={`mt-1 text-sm ${
                  darkMode
                    ? "text-slate-400"
                    : "text-slate-500"
                }`}
              >
                جميع المكاتب المسجلة في النظام
              </p>
            </div>

            <div
              className={`rounded-xl px-3 py-2 text-sm font-bold ${
                darkMode
                  ? "bg-slate-800 text-slate-200"
                  : "bg-slate-100 text-slate-700"
              }`}
            >
              {offices.length} مكتب
            </div>
          </div>

          {loading ? (
            <div className="p-12 text-center text-sm text-slate-400">
              جاري تحميل المكاتب...
            </div>
          ) : offices.length === 0 ? (
            <div className="p-12 text-center">
              <div
                className={`mx-auto flex h-16 w-16 items-center justify-center rounded-2xl text-3xl ${
                  darkMode
                    ? "bg-slate-800"
                    : "bg-slate-100"
                }`}
              >
                🏢
              </div>

              <p
                className={`mt-4 font-semibold ${
                  darkMode
                    ? "text-slate-200"
                    : "text-slate-700"
                }`}
              >
                لا توجد مكاتب حتى الآن
              </p>

              <p className="mt-1 text-sm text-slate-400">
                أضف أول مكتب من النموذج أعلاه.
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
                      المكتب
                    </th>

                    <th className="px-5 py-4 text-sm font-bold">
                      الدولة
                    </th>

                    <th className="px-5 py-4 text-sm font-bold">
                      المدينة
                    </th>

                    <th className="px-5 py-4 text-sm font-bold">
                      العنوان
                    </th>

                    <th className="px-5 py-4 text-sm font-bold">
                      الهاتف
                    </th>

                    <th className="px-5 py-4 text-sm font-bold">
                      الحالة
                    </th>

                    <th className="px-5 py-4 text-sm font-bold">
                      الإجراءات
                    </th>
                  </tr>
                </thead>

                <tbody>
                  {offices.map((office) => (
                    <tr
                      key={office.id}
                      className={`border-t ${
                        darkMode
                          ? "border-slate-800"
                          : "border-slate-100"
                      }`}
                    >
                      <td
                        className={`px-5 py-4 font-semibold ${
                          darkMode
                            ? "text-white"
                            : "text-slate-900"
                        }`}
                      >
                        {office.name}
                      </td>

                      <td className="px-5 py-4 text-sm">
                        {office.city.country.name}
                      </td>

                      <td className="px-5 py-4 text-sm">
                        {office.city.name}
                      </td>

                      <td className="px-5 py-4 text-sm">
                        {office.address || "-"}
                      </td>

                      <td className="px-5 py-4 text-sm">
                        {office.phone || "-"}
                      </td>

                      <td className="px-5 py-4">
                        <span
                          className={`inline-flex rounded-full px-3 py-1 text-xs font-bold ${
                            office.isActive
                              ? darkMode
                                ? "bg-green-950/50 text-green-400"
                                : "bg-green-50 text-green-700"
                              : darkMode
                              ? "bg-red-950/50 text-red-400"
                              : "bg-red-50 text-red-700"
                          }`}
                        >
                          {office.isActive
                            ? "فعال"
                            : "معطل"}
                        </span>
                      </td>

                      <td className="px-5 py-4">
                        <div className="flex flex-wrap gap-2">
                          <button
                            type="button"
                            onClick={() =>
                              handleEdit(office)
                            }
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
                            onClick={() =>
                              handleToggle(office)
                            }
                            className={`rounded-lg px-3 py-2 text-xs font-semibold ${
                              office.isActive
                                ? darkMode
                                  ? "bg-orange-950/40 text-orange-400"
                                  : "bg-orange-50 text-orange-700"
                                : darkMode
                                ? "bg-green-950/40 text-green-400"
                                : "bg-green-50 text-green-700"
                            }`}
                          >
                            {office.isActive
                              ? "تعطيل"
                              : "تفعيل"}
                          </button>

                          <button
                            type="button"
                            onClick={() =>
                              handleDelete(office)
                            }
                            className={`rounded-lg px-3 py-2 text-xs font-semibold ${
                              darkMode
                                ? "bg-red-950/40 text-red-400"
                                : "bg-red-50 text-red-700"
                            }`}
                          >
                            حذف
                          </button>
                        </div>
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