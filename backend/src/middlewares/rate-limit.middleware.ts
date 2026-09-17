import rateLimit from "express-rate-limit";

// =========================
// LOGIN RATE LIMIT
// =========================
//
// 10 محاولات فاشلة/10 دقائق لكل IP.
// لا نستخدم strict global limit حتى لا نمنع
// بقية الـAPI.
//

export const loginRateLimiter =
  rateLimit({
    windowMs: 10 * 60 * 1000,
    limit: 10,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    message: {
      success: false,
      message:
        "عدد محاولات تسجيل الدخول كبير. حاول مرة أخرى بعد قليل.",
    },
  });

// =========================
// PASSWORD RESET RATE LIMIT
// =========================

export const forgotPasswordRateLimiter =
  rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 5,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    message: {
      success: false,
      message:
        "عدد طلبات استعادة كلمة المرور كبير. حاول مرة أخرى لاحقًا.",
    },
  });

export const resetPasswordRateLimiter =
  rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 5,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    message: {
      success: false,
      message:
        "عدد محاولات إعادة تعيين كلمة المرور كبير. حاول مرة أخرى لاحقًا.",
    },
  });

// =========================
// REGISTER RATE LIMIT
// =========================

export const registerRateLimiter =
  rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 5,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    message: {
      success: false,
      message:
        "عدد محاولات إنشاء الحساب كبير. حاول مرة أخرى لاحقًا.",
    },
  });
