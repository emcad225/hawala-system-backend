"use client";

import { FormEvent, useEffect, useState } from "react";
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
  createdAt: string;
  updatedAt: string;

  deliveryOfficeId?: string | null;

  deliveryOffice?: {
    id: string;
    name: string;
    address?: string | null;
    phone?: string | null;
    isActive: boolean;
    city?: {
      id: string;
      name: string;
      countryId: string;
      country?: {
        id: string;
        name: string;
        code: string;
      };
    } | null;
  } | null;
};

type Country = {
  id: string;
  name: string;
  code: string;
  isActive?: boolean;
};

type City = {
  id: string;
  name: string;
  countryId: string;
  isActive?: boolean;
};

export default function UsersPage() {
  const router = useRouter();

  const [darkMode, setDarkMode] = useState(false);

  const [currentUserId, setCurrentUserId] =
    useState("");

  const [currentUserRole, setCurrentUserRole] =
    useState<UserRole | null>(null);

  const [users, setUsers] = useState<SystemUser[]>(
    []
  );
  const [search, setSearch] = useState("");

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [editingId, setEditingId] =
    useState<string | null>(null);

  // =========================
  // FORM
  // =========================

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");

  const [role, setRole] =
    useState<UserRole>("AGENT");

  const [isActive, setIsActive] =
    useState(true);

  // =========================
  // OFFICE
  // =========================

  const [countries, setCountries] =
    useState<Country[]>([]);

  const [cities, setCities] =
    useState<City[]>([]);

  const [countryId, setCountryId] =
    useState("");

  const [cityId, setCityId] =
    useState("");

  const [officeAddress, setOfficeAddress] =
    useState("");

  const [loadingCountries, setLoadingCountries] =
    useState(false);

  const [loadingCities, setLoadingCities] =
    useState(false);

  // =========================
  // THEME
  // =========================

  useEffect(() => {
    function updateTheme() {
      const hour = new Date().getHours();
      const isNight = hour >= 18 || hour < 6;

      setDarkMode(isNight);

      if (isNight) {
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

    return () => clearInterval(interval);
  }, []);

  // =========================
  // ADMIN CHECK
  // =========================

  useEffect(() => {
    try {
      const storedUser =
        localStorage.getItem("user");

      if (!storedUser) {
        router.push("/");
        return;
      }

      const parsedUser = JSON.parse(
        storedUser
      );

      setCurrentUserId(parsedUser.id || "");
      setCurrentUserRole(
        parsedUser.role || null
      );

      if (parsedUser.role !== "ADMIN") {
        router.push("/dashboard");
      }
    } catch (error) {
      console.error("User check error:", error);

      localStorage.removeItem("token");
      localStorage.removeItem("user");

      router.push("/");
    }
  }, [router]);

  // =========================
  // LOAD USERS
  // =========================

  async function loadUsers() {
    try {
      setLoading(true);
      setError("");

      const token = localStorage.getItem("token");

      if (!token) {
        throw new Error(
          "يجب تسجيل الدخول أولاً"
        );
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
          result.message ||
            "فشل جلب المستخدمين"
        );
      }

      setUsers(result.data || []);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "فشل جلب المستخدمين"
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (currentUserRole === "ADMIN") {
      loadUsers();
    }
  }, [currentUserRole]);

  // =========================
  // LOAD COUNTRIES
  // =========================

  async function loadCountries() {
    try {
      setLoadingCountries(true);

      const token =
        localStorage.getItem("token");

      if (!token) {
        throw new Error(
          "يجب تسجيل الدخول أولاً"
        );
      }

      const response = await fetch(
        "http://localhost:5000/api/countries",
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
          cache: "no-store",
        }
      );

      const result =
        await response.json();

      if (!response.ok) {
        throw new Error(
          result.message ||
            "فشل جلب الدول"
        );
      }

      setCountries(
        Array.isArray(result.data)
          ? result.data
          : []
      );
    } catch (err) {
      console.error(
        "Countries Error:",
        err
      );

      setCountries([]);

      setError(
        err instanceof Error
          ? err.message
          : "فشل جلب الدول"
      );
    } finally {
      setLoadingCountries(false);
    }
  }

  // =========================
  // LOAD CITIES
  // =========================

  async function loadCities(
    selectedCountryId: string
  ) {
    if (!selectedCountryId) {
      setCities([]);
      return;
    }

    try {
      setLoadingCities(true);

      const token =
        localStorage.getItem("token");

      if (!token) {
        throw new Error(
          "يجب تسجيل الدخول أولاً"
        );
      }

      const response = await fetch(
        `http://localhost:5000/api/cities/country/${selectedCountryId}`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
          cache: "no-store",
        }
      );

      const result =
        await response.json();

      if (!response.ok) {
        throw new Error(
          result.message ||
            "فشل جلب المدن"
        );
      }

      setCities(
        Array.isArray(result.data)
          ? result.data
          : []
      );
    } catch (err) {
      console.error(
        "Cities Error:",
        err
      );

      setCities([]);

      setError(
        err instanceof Error
          ? err.message
          : "فشل جلب المدن"
      );
    } finally {
      setLoadingCities(false);
    }
  }

  useEffect(() => {
    if (currentUserRole === "ADMIN") {
      loadCountries();
    }
  }, [currentUserRole]);

  // =========================
  // RESET FORM
  // =========================

  function resetForm() {
    setEditingId(null);

    setFullName("");
    setEmail("");
    setPhone("");
    setPassword("");

    setRole("AGENT");
    setIsActive(true);

    setCountryId("");
    setCityId("");
    setCities([]);
    setOfficeAddress("");
  }

  // =========================
  // ROLE NAME
  // =========================

  function getRoleName(
    value: UserRole
  ) {
    switch (value) {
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
  // COUNTRY CHANGE
  // =========================

  function handleCountryChange(
    selectedCountryId: string
  ) {
    setCountryId(
      selectedCountryId
    );

    setCityId("");
    setCities([]);

    if (selectedCountryId) {
      loadCities(
        selectedCountryId
      );
    }
  }

  // =========================
  // EDIT USER
  // =========================

  async function handleEdit(user: SystemUser) {
    setEditingId(user.id);

    setFullName(user.fullName);
    setEmail(user.email);
    setPhone(user.phone);
    setPassword("");

    setRole(user.role);
    setIsActive(user.isActive);

    const existingOffice =
      user.deliveryOffice;

    const existingCity =
      existingOffice?.city;

    setCountryId(
      existingCity?.countryId || ""
    );

    setCityId(
      existingCity?.id || ""
    );

    setOfficeAddress(
      existingOffice?.address || ""
    );

    if (existingCity?.countryId) {
      await loadCities(
        existingCity.countryId
      );
    } else {
      setCities([]);
    }

    setError("");
    setSuccess("");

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
        throw new Error(
          "يجب تسجيل الدخول أولاً"
        );
      }

      if (!fullName.trim()) {
        throw new Error(
          "يرجى إدخال الاسم الكامل"
        );
      }

      if (!email.trim()) {
        throw new Error(
          "يرجى إدخال البريد الإلكتروني"
        );
      }

      if (!phone.trim()) {
        throw new Error(
          "يرجى إدخال رقم الهاتف"
        );
      }

      if (
        role === "AGENT" ||
        role === "MANAGER"
      ) {
        if (!cityId) {
          throw new Error(
            "يرجى اختيار المدينة / المنطقة"
          );
        }

        if (!officeAddress.trim()) {
          throw new Error(
            "يرجى إدخال عنوان المكتب"
          );
        }
      }

      if (
        !editingId &&
        password.length < 8
      ) {
        throw new Error(
          "كلمة المرور يجب أن تكون 8 أحرف على الأقل"
        );
      }

      const body: {
        fullName: string;
        email: string;
        phone: string;
        role: UserRole;
        isActive: boolean;
        password?: string;
        cityId?: string;
        officeAddress?: string;
      } = {
        fullName: fullName.trim(),
        email: email.trim().toLowerCase(),
        phone: phone.trim(),
        role,
        isActive,
      };

      if (password.trim()) {
        body.password = password;
      }

      if (
        role === "AGENT" ||
        role === "MANAGER"
      ) {
        body.cityId = cityId;
        body.officeAddress =
          officeAddress.trim();
      }

      const url = editingId
        ? `http://localhost:5000/api/users/${editingId}`
        : "http://localhost:5000/api/users";

      const method = editingId
        ? "PUT"
        : "POST";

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
              ? "فشل تعديل المستخدم"
              : "فشل إنشاء المستخدم")
        );
      }

      setSuccess(
        editingId
          ? "تم تعديل المستخدم بنجاح"
          : "تم إنشاء المستخدم بنجاح"
      );

      resetForm();

      await loadUsers();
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
  // TOGGLE STATUS
  // =========================

  async function handleDeleteUser(user: SystemUser) {
    if (user.id === currentUserId) {
      setError("لا يمكنك حذف حسابك الحالي");
      return;
    }

    const confirmed = window.confirm(
      `هل أنت متأكد من حذف المستخدم "${user.fullName}"؟`
    );

    if (!confirmed) {
      return;
    }

    try {
      const token = localStorage.getItem("token");

      if (!token) {
        throw new Error("يجب تسجيل الدخول أولاً");
      }

      setError("");
      setSuccess("");

      const response = await fetch(
        `http://localhost:5000/api/users/${user.id}`,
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
          result.message || "فشل حذف المستخدم"
        );
      }

      setSuccess("تم حذف المستخدم بنجاح");
      await loadUsers();
    } catch (err) {
      console.error("Delete User Error:", err);

      setError(
        err instanceof Error
          ? err.message
          : "فشل حذف المستخدم"
      );
    }
  }

  async function handleToggleStatus(
    user: SystemUser
  ) {
    if (user.id === currentUserId) {
      setError(
        "لا يمكنك تعطيل حسابك الحالي"
      );
      return;
    }

    try {
      const token =
        localStorage.getItem("token");

      if (!token) {
        throw new Error(
          "يجب تسجيل الدخول أولاً"
        );
      }

      const response = await fetch(
        `http://localhost:5000/api/users/${user.id}/status`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            isActive: !user.isActive,
          }),
        }
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(
          result.message ||
            "فشل تعديل حالة المستخدم"
        );
      }

      setSuccess(
        user.isActive
          ? "تم تعطيل المستخدم"
          : "تم تفعيل المستخدم"
      );

      await loadUsers();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "فشل تعديل حالة المستخدم"
      );
    }
  }

  const inputClass = darkMode
    ? "border-slate-700 bg-slate-800 text-white placeholder:text-slate-500"
    : "border-slate-200 bg-white text-slate-900";

  const normalizedSearch = search.trim().toLowerCase();

  const filteredUsers = users.filter((item) => {
    if (!normalizedSearch) {
      return true;
    }

    return (
      item.fullName.toLowerCase().includes(normalizedSearch) ||
      item.email.toLowerCase().includes(normalizedSearch) ||
      item.phone.toLowerCase().includes(normalizedSearch) ||
      getRoleName(item.role).toLowerCase().includes(normalizedSearch)
    );
  });

  const exactMatchedUser = normalizedSearch
    ? users.find((item) =>
        [
          item.fullName.toLowerCase(),
          item.email.toLowerCase(),
          item.phone.toLowerCase(),
          getRoleName(item.role).toLowerCase(),
        ].includes(normalizedSearch)
      )
    : null;

  const uniqueMatchedUser =
    normalizedSearch && filteredUsers.length === 1
      ? filteredUsers[0]
      : null;

  const hasSearchMatch =
    normalizedSearch && filteredUsers.length > 0;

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
                إدارة المستخدمين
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
              ⚙️ مسؤول النظام
            </p>

            <h2 className="mt-2 text-2xl font-bold text-white sm:text-3xl">
              المستخدمون والصلاحيات
            </h2>

            <p className="mt-2 text-sm text-slate-300">
              إضافة المستخدمين وتحديد أدوارهم وإدارة حالة الحسابات.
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
          <div className="mb-6 flex items-center justify-between gap-4">
            <div>
              <h3
                className={`text-xl font-bold ${
                  darkMode
                    ? "text-white"
                    : "text-slate-900"
                }`}
              >
                {editingId
                  ? "تعديل المستخدم"
                  : "إضافة مستخدم"}
              </h3>

              <p className="mt-1 text-sm text-slate-400">
                حدد الدور الذي سيحصل عليه المستخدم.
              </p>
            </div>

            {editingId && (
              <button
                type="button"
                onClick={resetForm}
                className={`rounded-xl px-4 py-2 text-sm font-semibold ${
                  darkMode
                    ? "bg-slate-800 text-slate-200"
                    : "bg-slate-100 text-slate-700"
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
            {/* FULL NAME */}
            <div>
              <label className="mb-2 block text-sm font-semibold">
                الاسم الكامل
              </label>

              <input
                value={fullName}
                onChange={(event) =>
                  setFullName(
                    event.target.value
                  )
                }
                required
                placeholder="مثال: أحمد محمد"
                className={`w-full rounded-xl border px-4 py-3 outline-none ${inputClass}`}
              />
            </div>

            {/* EMAIL */}
            <div>
              <label className="mb-2 block text-sm font-semibold">
                البريد الإلكتروني
              </label>

              <input
                type="email"
                value={email}
                onChange={(event) =>
                  setEmail(event.target.value)
                }
                required
                placeholder="user@example.com"
                className={`w-full rounded-xl border px-4 py-3 outline-none ${inputClass}`}
              />
            </div>

            {/* PHONE */}
            <div>
              <label className="mb-2 block text-sm font-semibold">
                رقم الهاتف
              </label>

              <input
                type="tel"
                value={phone}
                onChange={(event) =>
                  setPhone(event.target.value)
                }
                required
                placeholder="05xxxxxxxx"
                className={`w-full rounded-xl border px-4 py-3 outline-none ${inputClass}`}
              />
            </div>

            {/* PASSWORD */}
            <div>
              <label className="mb-2 block text-sm font-semibold">
                كلمة المرور{" "}
                {editingId && (
                  <span className="text-xs text-slate-400">
                    (اختياري عند التعديل)
                  </span>
                )}
              </label>

              <input
                type="password"
                value={password}
                onChange={(event) =>
                  setPassword(
                    event.target.value
                  )
                }
                required={!editingId}
                placeholder={
                  editingId
                    ? "اتركه فارغًا إذا لا تريد تغييرها"
                    : "6 أحرف على الأقل"
                }
                className={`w-full rounded-xl border px-4 py-3 outline-none ${inputClass}`}
              />
            </div>

            {/* ROLE */}
            <div>
              <label className="mb-2 block text-sm font-semibold">
                الدور والصلاحية
              </label>

              <select
                value={role}
                onChange={(event) =>
                  setRole(
                    event.target
                      .value as UserRole
                  )
                }
                className={`w-full rounded-xl border px-4 py-3 outline-none ${inputClass}`}
              >
                <option value="ADMIN">
                  ADMIN - مسؤول النظام
                </option>

                <option value="MANAGER">
                  MANAGER - مدير فرع
                </option>

                <option value="AGENT">
                  AGENT - موظف حوالات
                </option>

                <option value="ACCOUNTANT">
                  ACCOUNTANT - محاسب
                </option>
              </select>
            </div>

            {/* OFFICE LOCATION */}

            {(role === "AGENT" ||
              role === "MANAGER") && (
              <>
                {/* COUNTRY */}

                <div>
                  <label className="mb-2 block text-sm font-semibold">
                    الدولة
                  </label>

                  <select
                    value={countryId}
                    onChange={(event) =>
                      handleCountryChange(
                        event.target.value
                      )
                    }
                    disabled={loadingCountries}
                    required
                    className={`w-full rounded-xl border px-4 py-3 outline-none ${inputClass}`}
                  >
                    <option value="">
                      {loadingCountries
                        ? "جاري تحميل الدول..."
                        : "اختر الدولة"}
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
                  <label className="mb-2 block text-sm font-semibold">
                    المدينة / المنطقة
                  </label>

                  <select
                    value={cityId}
                    onChange={(event) =>
                      setCityId(
                        event.target.value
                      )
                    }
                    disabled={
                      !countryId ||
                      loadingCities
                    }
                    required
                    className={`w-full rounded-xl border px-4 py-3 outline-none ${inputClass}`}
                  >
                    <option value="">
                      {!countryId
                        ? "اختر الدولة أولاً"
                        : loadingCities
                        ? "جاري تحميل المدن..."
                        : "اختر المدينة / المنطقة"}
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

                {/* OFFICE ADDRESS */}

                <div className="md:col-span-2">
                  <label className="mb-2 block text-sm font-semibold">
                    عنوان المكتب
                  </label>

                  <input
                    type="text"
                    value={officeAddress}
                    onChange={(event) =>
                      setOfficeAddress(
                        event.target.value
                      )
                    }
                    required
                    placeholder="مثال: شارع الدبلان، جانب جامع..."
                    className={`w-full rounded-xl border px-4 py-3 outline-none ${inputClass}`}
                  />
                </div>
              </>
            )}

            {/* ACTIVE */}
            <div className="flex items-center gap-3 md:items-end">
              <input
                id="user-active"
                type="checkbox"
                checked={isActive}
                onChange={(event) =>
                  setIsActive(
                    event.target.checked
                  )
                }
                className="h-5 w-5"
              />

              <label
                htmlFor="user-active"
                className="text-sm font-semibold"
              >
                الحساب فعال
              </label>
            </div>

            {/* BUTTON */}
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
                  ? "جاري الحفظ..."
                  : editingId
                  ? "حفظ التعديلات"
                  : "إضافة المستخدم"}
              </button>
            </div>
          </form>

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
              <h3 className="text-xl font-bold">
                جدول المستخدمين
              </h3>

              <p className="mt-1 text-sm text-slate-400">
                جميع الحسابات المسجلة في النظام
              </p>
            </div>

            <div
              className={`rounded-xl px-3 py-2 text-sm font-bold ${
                darkMode
                  ? "bg-slate-800 text-slate-200"
                  : "bg-slate-100 text-slate-700"
              }`}
            >
              {filteredUsers.length} مستخدم
            </div>
          </div>

          <div className="px-5 pb-5 sm:px-6 sm:pb-6">
            <div className="relative">
              <input
                type="text"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="ابحث بالاسم أو الإيميل أو الهاتف أو الدور..."
                className={`w-full rounded-xl border px-4 py-3 pr-12 pl-12 text-right outline-none transition ${
                  hasSearchMatch
                    ? darkMode
                      ? "border-green-500 bg-slate-800 text-white ring-1 ring-green-500/30"
                      : "border-green-500 bg-white text-slate-900 ring-1 ring-green-500/20"
                    : normalizedSearch
                    ? darkMode
                      ? "border-red-500 bg-slate-800 text-white ring-1 ring-red-500/30"
                      : "border-red-500 bg-white text-slate-900 ring-1 ring-red-500/20"
                    : inputClass
                }`}
              />

              <div className="pointer-events-none absolute inset-y-0 right-4 flex items-center text-base text-slate-400">
                🔎
              </div>

              {normalizedSearch && (
                <div className="pointer-events-none absolute inset-y-0 left-4 flex items-center">
                  {hasSearchMatch ? (
                    <span className="flex h-7 w-7 items-center justify-center rounded-full bg-green-500 text-sm font-bold text-white shadow-sm">
                      ✓
                    </span>
                  ) : (
                    <span className="flex h-7 w-7 items-center justify-center rounded-full bg-red-500 text-sm font-bold text-white shadow-sm">
                      !
                    </span>
                  )}
                </div>
              )}
            </div>

            {uniqueMatchedUser && (
              <div className="mt-2 flex items-center gap-2 text-sm font-semibold text-green-600">
                <span className="flex h-5 w-5 items-center justify-center rounded-full bg-green-500 text-xs text-white">
                  ✓
                </span>
                تم العثور على: {uniqueMatchedUser.fullName}
              </div>
            )}

            {normalizedSearch && filteredUsers.length > 1 && (
              <div className="mt-2 flex items-center gap-2 text-sm font-semibold text-green-600">
                <span className="flex h-5 w-5 items-center justify-center rounded-full bg-green-500 text-xs text-white">
                  ✓
                </span>
                تم العثور على {filteredUsers.length} نتائج مطابقة
              </div>
            )}

            {normalizedSearch && filteredUsers.length === 0 && (
              <div className="mt-2 flex items-center gap-2 text-sm font-semibold text-red-500">
                <span className="flex h-5 w-5 items-center justify-center rounded-full bg-red-500 text-xs text-white">
                  !
                </span>
                لم يتم العثور على مستخدم
              </div>
            )}
          </div>

          {loading ? (
            <div className="p-12 text-center text-sm text-slate-400">
              جاري تحميل المستخدمين...
            </div>
          ) : users.length === 0 ? (
            <div className="p-12 text-center text-slate-400">
              لا يوجد مستخدمون حاليًا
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
                      الهاتف
                    </th>

                    <th className="px-5 py-4 text-sm font-bold">
                      الدور
                    </th>

                    <th className="px-5 py-4 text-sm font-bold">
                      الرصيد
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
                  {filteredUsers.map((item) => (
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
                            {item.fullName}
                          </p>

                          <p className="mt-1 text-xs text-slate-400">
                            {item.email}
                          </p>
                        </div>
                      </td>

                      <td className="px-5 py-4 text-sm">
                        {item.phone}
                      </td>

                      <td className="px-5 py-4">
                        <span
                          className={`inline-flex rounded-full px-3 py-1 text-xs font-bold ${
                            item.role === "ADMIN"
                              ? "bg-red-50 text-red-700"
                              : item.role ===
                                "MANAGER"
                              ? "bg-blue-50 text-blue-700"
                              : item.role ===
                                "ACCOUNTANT"
                              ? "bg-purple-50 text-purple-700"
                              : "bg-green-50 text-green-700"
                          }`}
                        >
                          {getRoleName(
                            item.role
                          )}
                        </span>
                      </td>

                      <td className="px-5 py-4 text-sm font-semibold">
                        {String(item.balance)}
                      </td>

                      <td className="px-5 py-4">
                        <span
                          className={`inline-flex rounded-full px-3 py-1 text-xs font-bold ${
                            item.isActive
                              ? "bg-green-50 text-green-700"
                              : "bg-red-50 text-red-700"
                          }`}
                        >
                          {item.isActive
                            ? "فعال"
                            : "معطل"}
                        </span>
                      </td>

                      <td className="px-5 py-4">
                        <div className="flex flex-wrap gap-2">
                          <button
                            type="button"
                            onClick={() =>
                              handleEdit(item)
                            }
                            className={`rounded-lg px-3 py-2 text-xs font-semibold ${
                              darkMode
                                ? "bg-slate-800 text-slate-200"
                                : "bg-slate-100 text-slate-700"
                            }`}
                          >
                            تعديل
                          </button>

                          <button
                            type="button"
                            onClick={() =>
                              handleToggleStatus(
                                item
                              )
                            }
                            disabled={
                              item.id ===
                              currentUserId
                            }
                            className={`rounded-lg px-3 py-2 text-xs font-semibold ${
                              item.id ===
                              currentUserId
                                ? "cursor-not-allowed bg-slate-200 text-slate-400"
                                : item.isActive
                                ? "bg-orange-50 text-orange-700"
                                : "bg-green-50 text-green-700"
                            }`}
                          >
                            {item.id ===
                            currentUserId
                              ? "حسابك"
                              : item.isActive
                              ? "تعطيل"
                              : "تفعيل"}
                          </button>

                          <button
                            type="button"
                            onClick={() => handleDeleteUser(item)}
                            disabled={item.id === currentUserId}
                            className={`rounded-lg px-3 py-2 text-xs font-semibold ${
                              item.id === currentUserId
                                ? "cursor-not-allowed bg-slate-200 text-slate-400"
                                : darkMode
                                ? "bg-red-950/40 text-red-400 hover:bg-red-950/70"
                                : "bg-red-50 text-red-700 hover:bg-red-100"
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