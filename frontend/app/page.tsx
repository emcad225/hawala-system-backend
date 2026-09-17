"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";

export default function Home() {
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const [emailFocused, setEmailFocused] = useState(false);
  const [passwordFocused, setPasswordFocused] = useState(false);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();

    setLoading(true);
    setError("");

    try {
      const apiUrl =
        process.env.NEXT_PUBLIC_API_URL ||
        "http://localhost:5000";

      const response = await fetch(
        `${apiUrl}/api/auth/login`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            email: email.trim().toLowerCase(),
            password,
          }),
        }
      );

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(
          result.message ||
            "البريد الإلكتروني أو كلمة المرور غير صحيحة"
        );
      }

      localStorage.setItem(
        "token",
        result.data.token
      );

      localStorage.setItem(
        "user",
        JSON.stringify(result.data.user)
      );

      router.push("/dashboard");
    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : "حدث خطأ أثناء تسجيل الدخول"
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <main
      dir="rtl"
      className="min-h-screen bg-slate-100 px-4 py-10"
    >
      <div className="mx-auto flex min-h-[90vh] w-full max-w-md flex-col justify-center">

        {/* Logo */}
        <div className="mb-8 text-center">
          <div className="mx-auto mb-5 flex h-20 w-20 items-center justify-center rounded-2xl bg-slate-900 text-3xl font-bold text-white shadow-lg">
            ح
          </div>

          <h1 className="text-3xl font-bold text-slate-900">
            نظام الحوالات
          </h1>

          <p className="mt-2 text-sm text-slate-500">
            تسجيل الدخول إلى لوحة التحكم
          </p>
        </div>

        {/* Login Card */}
        <div className="rounded-2xl bg-white p-6 shadow-xl sm:p-8">

          <h2 className="mb-6 text-xl font-semibold text-slate-800">
            تسجيل الدخول
          </h2>

          <form
            onSubmit={handleSubmit}
            autoComplete="off"
            className="space-y-5"
          >

            {/* Email */}
            <div>
              <label
                htmlFor="login-email"
                className="mb-2 block text-sm font-medium text-slate-700"
              >
                البريد الإلكتروني
              </label>

              <input
                id="login-email"
                name="login-email"
                type="email"
                value={email}
                readOnly={!emailFocused}
                onFocus={() => setEmailFocused(true)}
                onChange={(e) =>
                  setEmail(e.target.value)
                }
                placeholder="example@email.com"
                required
                autoComplete="off"
                spellCheck={false}
                className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-left text-slate-900 outline-none transition focus:border-slate-900 focus:ring-2 focus:ring-slate-200"
              />
            </div>

            {/* Password */}
            <div>
              <label
                htmlFor="login-password"
                className="mb-2 block text-sm font-medium text-slate-700"
              >
                كلمة المرور
              </label>

              <div className="relative">

                <input
                  id="login-password"
                  name="login-password"
                  type={
                    showPassword
                      ? "text"
                      : "password"
                  }
                  value={password}
                  readOnly={!passwordFocused}
                  onFocus={() => setPasswordFocused(true)}
                  onChange={(e) =>
                    setPassword(e.target.value)
                  }
                  placeholder="أدخل كلمة المرور"
                  required
                  autoComplete="off"
                  className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 pl-20 text-left text-slate-900 outline-none transition focus:border-slate-900 focus:ring-2 focus:ring-slate-200"
                />

                <button
                  type="button"
                  onClick={() =>
                    setShowPassword(!showPassword)
                  }
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-sm font-medium text-slate-500 hover:text-slate-900"
                >
                  {showPassword
                    ? "إخفاء"
                    : "إظهار"}
                </button>

              </div>
            </div>

            {/* Forgot Password */}
            <div className="text-right">
              <button
                type="button"
                onClick={() =>
                  router.push("/forgot-password")
                }
                className="text-sm font-semibold text-blue-600 hover:text-blue-800 hover:underline"
              >
                نسيت كلمة المرور؟
              </button>
            </div>

            {/* Error */}
            {error && (
              <div className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-600">
                {error}
              </div>
            )}

            {/* Login Button */}
            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-xl bg-slate-900 py-3.5 font-semibold text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading
                ? "جاري تسجيل الدخول..."
                : "تسجيل الدخول"}
            </button>

          </form>

          {/* Register */}
          <div className="mt-6 border-t border-slate-100 pt-5 text-center">

            <span className="text-sm text-slate-500">
              ليس لديك حساب؟{" "}
            </span>

            <button
              type="button"
              onClick={() =>
                router.push("/register")
              }
              className="text-sm font-semibold text-slate-900 hover:underline"
            >
              إنشاء حساب
            </button>

          </div>

        </div>

        <p className="mt-6 text-center text-xs text-slate-400">
          نظام إدارة الحوالات © 2026
        </p>

      </div>
    </main>
  );
}