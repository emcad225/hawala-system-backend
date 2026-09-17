"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";

export default function ForgotPassword() {
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();

    setLoading(true);
    setMessage("");
    setError("");

    try {
      // عنوان الـ Backend حسب الجهاز الذي فتح الموقع
      const apiUrl = `http://${window.location.hostname}:5000`;

      // عنوان الموقع الحالي
      // على الكمبيوتر: http://localhost:3000
      // على الجوال: http://192.168.1.10:3000
      const frontendUrl = window.location.origin;

      const response = await fetch(
        `${apiUrl}/api/auth/forgot-password`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            email,
            frontendUrl,
          }),
        }
      );

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(
          result.message ||
            "حدث خطأ أثناء إرسال رابط الاستعادة"
        );
      }

      setMessage(
        result.message ||
          "إذا كان البريد الإلكتروني مسجلًا، سيتم إرسال رابط إعادة تعيين كلمة المرور."
      );
    } catch (error) {
      console.error(error);

      setError(
        error instanceof Error
          ? error.message
          : "حدث خطأ، حاول مرة أخرى."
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
      <div className="mx-auto w-full max-w-md">

        {/* العنوان */}
        <div className="mb-8 text-center">
          <div className="mx-auto mb-5 flex h-20 w-20 items-center justify-center rounded-2xl bg-slate-900 text-3xl font-bold text-white shadow-lg">
            ح
          </div>

          <h1 className="text-3xl font-bold text-slate-900">
            نسيت كلمة المرور؟
          </h1>

          <p className="mt-2 text-sm text-slate-500">
            أدخل بريدك الإلكتروني لاستعادة حسابك
          </p>
        </div>

        {/* النموذج */}
        <div className="rounded-2xl bg-white p-6 shadow-xl sm:p-8">

          <form
            onSubmit={handleSubmit}
            className="space-y-5"
          >
            {/* البريد */}
            <div>
              <label
                htmlFor="email"
                className="mb-2 block text-sm font-medium text-slate-700"
              >
                البريد الإلكتروني
              </label>

              <input
                id="email"
                type="email"
                value={email}
                onChange={(e) =>
                  setEmail(e.target.value)
                }
                placeholder="example@email.com"
                required
                className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-left text-slate-900 outline-none transition focus:border-slate-900 focus:ring-2 focus:ring-slate-200"
              />
            </div>

            {/* رسالة النجاح */}
            {message && (
              <div className="rounded-xl bg-green-50 px-4 py-3 text-sm text-green-700">
                {message}
              </div>
            )}

            {/* رسالة الخطأ */}
            {error && (
              <div className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-600">
                {error}
              </div>
            )}

            {/* زر الإرسال */}
            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-xl bg-slate-900 py-3.5 font-semibold text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading
                ? "جاري الإرسال..."
                : "إرسال رابط الاستعادة"}
            </button>
          </form>

          {/* العودة */}
          <div className="mt-6 border-t border-slate-100 pt-5 text-center">
            <button
              type="button"
              onClick={() => router.push("/")}
              className="text-sm font-semibold text-slate-700 hover:text-slate-900 hover:underline"
            >
              العودة إلى تسجيل الدخول
            </button>
          </div>

        </div>

        {/* الفوتر */}
        <p className="mt-6 text-center text-xs text-slate-400">
          نظام إدارة الحوالات © 2026
        </p>

      </div>
    </main>
  );
}