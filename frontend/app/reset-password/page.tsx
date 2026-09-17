"use client";

import {
  FormEvent,
  useState,
} from "react";
import {
  useRouter,
  useSearchParams,
} from "next/navigation";

const API_URL =
  process.env.NEXT_PUBLIC_API_URL?.replace(
    /\/+$/,
    ""
  ) || "http://localhost:5000";

const MIN_PASSWORD_LENGTH = 8;

export default function ResetPasswordPage() {
  const router = useRouter();
  const searchParams =
    useSearchParams();

  const token =
    searchParams.get("token");

  const [password, setPassword] =
    useState("");
  const [confirmPassword, setConfirmPassword] =
    useState("");

  const [showPassword, setShowPassword] =
    useState(false);
  const [
    showConfirmPassword,
    setShowConfirmPassword,
  ] = useState(false);

  const [loading, setLoading] =
    useState(false);
  const [message, setMessage] =
    useState("");
  const [error, setError] =
    useState("");

  async function handleSubmit(
    e: FormEvent<HTMLFormElement>
  ) {
    e.preventDefault();

    setError("");
    setMessage("");

    if (!token?.trim()) {
      setError(
        "رابط إعادة تعيين كلمة المرور غير صالح أو ناقص."
      );
      return;
    }

    if (
      password.length <
      MIN_PASSWORD_LENGTH
    ) {
      setError(
        `كلمة المرور يجب أن تكون ${MIN_PASSWORD_LENGTH} أحرف على الأقل.`
      );
      return;
    }

    if (password.length > 200) {
      setError(
        "كلمة المرور طويلة جدًا."
      );
      return;
    }

    if (
      password !== confirmPassword
    ) {
      setError(
        "كلمتا المرور غير متطابقتين."
      );
      return;
    }

    setLoading(true);

    try {
      const response =
        await fetch(
          `${API_URL}/api/auth/reset-password`,
          {
            method: "POST",
            headers: {
              "Content-Type":
                "application/json",
            },
            body: JSON.stringify({
              token: token.trim(),
              password,
            }),
          }
        );

      let result:
        | {
            success?: boolean;
            message?: string;
          }
        | null = null;

      try {
        result =
          await response.json();
      } catch {
        result = null;
      }

      if (
        !response.ok ||
        !result?.success
      ) {
        throw new Error(
          result?.message ||
            "فشل تغيير كلمة المرور."
        );
      }

      setMessage(
        "تم تغيير كلمة المرور بنجاح. سيتم تحويلك إلى تسجيل الدخول..."
      );

      setPassword("");
      setConfirmPassword("");

      window.setTimeout(() => {
        router.push("/");
      }, 2000);
    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : "حدث خطأ أثناء تغيير كلمة المرور."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <main
      dir="rtl"
      className="min-h-screen bg-slate-100 px-4 py-12"
    >
      <div className="mx-auto flex min-h-[90vh] w-full max-w-md flex-col justify-center">
        <div className="mb-8 text-center">
          <div className="mx-auto mb-5 flex h-20 w-20 items-center justify-center rounded-2xl bg-slate-900 text-3xl font-bold text-white shadow-lg">
            ح
          </div>

          <h1 className="text-3xl font-bold text-slate-900">
            تغيير كلمة المرور
          </h1>

          <p className="mt-2 text-sm text-slate-500">
            اختر كلمة مرور جديدة لحسابك
          </p>
        </div>

        <div className="rounded-2xl bg-white p-6 shadow-xl sm:p-8">
          {!token ? (
            <div className="rounded-xl bg-red-50 px-4 py-4 text-center text-sm text-red-600">
              رابط إعادة تعيين كلمة المرور غير صالح.
            </div>
          ) : (
            <form
              onSubmit={handleSubmit}
              className="space-y-5"
            >
              <div>
                <label
                  htmlFor="password"
                  className="mb-2 block text-sm font-medium text-slate-700"
                >
                  كلمة المرور الجديدة
                </label>

                <div className="relative">
                  <input
                    id="password"
                    type={
                      showPassword
                        ? "text"
                        : "password"
                    }
                    value={password}
                    onChange={(e) =>
                      setPassword(
                        e.target.value
                      )
                    }
                    placeholder="أدخل كلمة المرور الجديدة"
                    required
                    minLength={
                      MIN_PASSWORD_LENGTH
                    }
                    maxLength={200}
                    autoComplete="new-password"
                    className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 pl-20 text-slate-900 outline-none transition focus:border-slate-900 focus:ring-2 focus:ring-slate-200"
                  />

                  <button
                    type="button"
                    onClick={() =>
                      setShowPassword(
                        (current) =>
                          !current
                      )
                    }
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-sm font-medium text-slate-500 hover:text-slate-900"
                  >
                    {showPassword
                      ? "إخفاء"
                      : "إظهار"}
                  </button>
                </div>
              </div>

              <div>
                <label
                  htmlFor="confirmPassword"
                  className="mb-2 block text-sm font-medium text-slate-700"
                >
                  تأكيد كلمة المرور
                </label>

                <div className="relative">
                  <input
                    id="confirmPassword"
                    type={
                      showConfirmPassword
                        ? "text"
                        : "password"
                    }
                    value={
                      confirmPassword
                    }
                    onChange={(e) =>
                      setConfirmPassword(
                        e.target.value
                      )
                    }
                    placeholder="أعد إدخال كلمة المرور"
                    required
                    minLength={
                      MIN_PASSWORD_LENGTH
                    }
                    maxLength={200}
                    autoComplete="new-password"
                    className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 pl-20 text-slate-900 outline-none transition focus:border-slate-900 focus:ring-2 focus:ring-slate-200"
                  />

                  <button
                    type="button"
                    onClick={() =>
                      setShowConfirmPassword(
                        (current) =>
                          !current
                      )
                    }
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-sm font-medium text-slate-500 hover:text-slate-900"
                  >
                    {showConfirmPassword
                      ? "إخفاء"
                      : "إظهار"}
                  </button>
                </div>
              </div>

              {error && (
                <div
                  role="alert"
                  className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-600"
                >
                  {error}
                </div>
              )}

              {message && (
                <div
                  role="status"
                  className="rounded-xl bg-green-50 px-4 py-3 text-sm text-green-700"
                >
                  {message}
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full rounded-xl bg-slate-900 py-3.5 font-semibold text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {loading
                  ? "جاري تغيير كلمة المرور..."
                  : "تغيير كلمة المرور"}
              </button>
            </form>
          )}

          <div className="mt-6 border-t border-slate-100 pt-5 text-center">
            <button
              type="button"
              onClick={() =>
                router.push("/")
              }
              className="text-sm font-semibold text-slate-700 hover:text-slate-900 hover:underline"
            >
              العودة إلى تسجيل الدخول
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
