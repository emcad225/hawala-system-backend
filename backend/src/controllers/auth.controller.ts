import {
  PrismaClient,
} from "@prisma/client";
import {
  Request,
  Response,
} from "express";

import {
  registerUser,
  loginUser,
  forgotPassword,
  resetPassword,
} from "../services/auth.service";

import {
  AuthRequest,
} from "../middlewares/auth.middleware";

import {
  getUserBalances,
} from "../services/balance.service";

const prisma = new PrismaClient();

const MIN_PASSWORD_LENGTH = 8;

// =========================
// REGISTER
// =========================

export async function register(
  req: Request,
  res: Response
) {
  try {
    if (
      !req.body ||
      typeof req.body !== "object"
    ) {
      return res.status(400).json({
        success: false,
        message:
          "بيانات التسجيل غير صالحة",
      });
    }

    const {
      fullName,
      email,
      phone,
      password,
    } = req.body;

    if (
      typeof fullName !== "string" ||
      !fullName.trim()
    ) {
      return res.status(400).json({
        success: false,
        message:
          "الاسم الكامل مطلوب",
      });
    }

    if (
      typeof email !== "string" ||
      !email.trim()
    ) {
      return res.status(400).json({
        success: false,
        message:
          "البريد الإلكتروني مطلوب",
      });
    }

    if (
      typeof phone !== "string" ||
      !phone.trim()
    ) {
      return res.status(400).json({
        success: false,
        message:
          "رقم الهاتف مطلوب",
      });
    }

    if (
      typeof password !== "string" ||
      password.length <
        MIN_PASSWORD_LENGTH
    ) {
      return res.status(400).json({
        success: false,
        message:
          `كلمة المرور يجب أن تكون ${MIN_PASSWORD_LENGTH} أحرف على الأقل`,
      });
    }

    const user =
      await registerUser({
        fullName,
        email,
        phone,
        password,
      });

    return res.status(201).json({
      success: true,
      message:
        "تم إنشاء الحساب بنجاح",
      data: user,
    });
  } catch (error) {
    console.error(
      "Register Error:",
      error
    );

    const message =
      error instanceof Error
        ? error.message
        : "فشل إنشاء الحساب";

    return res.status(400).json({
      success: false,
      message,
    });
  }
}

// =========================
// LOGIN
// =========================

export async function login(
  req: Request,
  res: Response
) {
  try {
    if (
      !req.body ||
      typeof req.body !== "object"
    ) {
      return res.status(400).json({
        success: false,
        message:
          "بيانات تسجيل الدخول غير صالحة",
      });
    }

    const {
      email,
      password,
    } = req.body;

    if (
      typeof email !== "string" ||
      !email.trim()
    ) {
      return res.status(400).json({
        success: false,
        message:
          "البريد الإلكتروني مطلوب",
      });
    }

    if (
      typeof password !== "string" ||
      !password
    ) {
      return res.status(400).json({
        success: false,
        message:
          "كلمة المرور مطلوبة",
      });
    }

    const result =
      await loginUser({
        email,
        password,
      });

    return res.status(200).json({
      success: true,
      message:
        "تم تسجيل الدخول بنجاح",
      data: result,
    });
  } catch (error) {
    console.error(
      "Login Error:",
      error
    );

    // لا نكشف هل البريد موجود
    // أو كلمة المرور هي المشكلة.
    return res.status(401).json({
      success: false,
      message:
        "البريد الإلكتروني أو كلمة المرور غير صحيحة",
    });
  }
}

// =========================
// FORGOT PASSWORD
// =========================

export async function forgotPasswordController(
  req: Request,
  res: Response
) {
  try {
    const {
      email,
    } = req.body ?? {};

    if (
      typeof email !== "string" ||
      !email.trim()
    ) {
      return res.status(400).json({
        success: false,
        message:
          "البريد الإلكتروني مطلوب",
      });
    }

    await forgotPassword(
      email
    );

    // لا نكشف إذا كان البريد موجودًا.
    return res.status(200).json({
      success: true,
      message:
        "إذا كان البريد الإلكتروني مسجلًا، سيتم إرسال رابط إعادة تعيين كلمة المرور.",
    });
  } catch (error) {
    console.error(
      "Forgot Password Error:",
      error
    );

    // لا نكشف تفاصيل داخلية مرتبطة
    // بوجود البريد أو بخدمة البريد.
    return res.status(200).json({
      success: true,
      message:
        "إذا كان البريد الإلكتروني مسجلًا، سيتم إرسال رابط إعادة تعيين كلمة المرور.",
    });
  }
}

// =========================
// RESET PASSWORD
// =========================

export async function resetPasswordController(
  req: Request,
  res: Response
) {
  try {
    const {
      token,
      password,
    } = req.body ?? {};

    if (
      typeof token !== "string" ||
      !token.trim()
    ) {
      return res.status(400).json({
        success: false,
        message:
          "رمز إعادة التعيين مطلوب",
      });
    }

    if (
      typeof password !== "string" ||
      !password
    ) {
      return res.status(400).json({
        success: false,
        message:
          "كلمة المرور الجديدة مطلوبة",
      });
    }

    if (
      password.length <
      MIN_PASSWORD_LENGTH
    ) {
      return res.status(400).json({
        success: false,
        message:
          `كلمة المرور يجب أن تكون ${MIN_PASSWORD_LENGTH} أحرف على الأقل`,
      });
    }

    if (
      password.length > 200
    ) {
      return res.status(400).json({
        success: false,
        message:
          "كلمة المرور طويلة جدًا",
      });
    }

    await resetPassword(
      token,
      password
    );

    return res.status(200).json({
      success: true,
      message:
        "تم تغيير كلمة المرور بنجاح",
    });
  } catch (error) {
    console.error(
      "Reset Password Error:",
      error
    );

    const message =
      error instanceof Error
        ? error.message
        : "حدث خطأ أثناء تغيير كلمة المرور";

    return res.status(400).json({
      success: false,
      message,
    });
  }
}

// =========================
// ME
// =========================

export async function me(
  req: AuthRequest,
  res: Response
) {
  try {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized",
      });
    }

    const user =
      await prisma.user.findUnique({
        where: {
          id: req.user.id,
        },
        select: {
          id: true,
          fullName: true,
          email: true,
          phone: true,
          role: true,
          isActive: true,

          deliveryOfficeId: true,

          deliveryOffice: {
            select: {
              id: true,
              name: true,
              address: true,
              phone: true,
              isActive: true,
            },
          },
        },
      });

    if (!user) {
      return res.status(404).json({
        success: false,
        message:
          "المستخدم غير موجود",
      });
    }

    if (!user.isActive) {
      return res.status(403).json({
        success: false,
        message:
          "الحساب معطل",
      });
    }

    const balances =
      await getUserBalances(
        user.id
      );

    return res.status(200).json({
      success: true,
      user: {
        ...user,
        balances,
      },
    });
  } catch (error) {
    console.error(
      "Get Current User Error:",
      error
    );

    return res.status(500).json({
      success: false,
      message:
        "فشل جلب بيانات المستخدم",
    });
  }
}
