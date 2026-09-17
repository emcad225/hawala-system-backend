import {
  Prisma,
  PrismaClient,
} from "@prisma/client";

import bcrypt from "bcrypt";
import crypto from "crypto";

import { generateToken } from "../lib/jwt";
import {
  sendPasswordResetEmail,
} from "../lib/mailer";

const prisma = new PrismaClient();

const BCRYPT_ROUNDS = 12;
const MIN_PASSWORD_LENGTH = 8;
const MAX_PASSWORD_LENGTH = 200;
const RESET_TOKEN_TTL_MS =
  60 * 60 * 1000;

// =========================
// HELPERS
// =========================

function normalizeEmail(
  email: unknown
): string {
  if (
    typeof email !== "string"
  ) {
    throw new Error(
      "البريد الإلكتروني مطلوب"
    );
  }

  const value =
    email.trim().toLowerCase();

  if (!value) {
    throw new Error(
      "البريد الإلكتروني مطلوب"
    );
  }

  if (
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(
      value
    )
  ) {
    throw new Error(
      "البريد الإلكتروني غير صالح"
    );
  }

  return value;
}

function normalizePhone(
  phone: unknown
): string {
  if (
    typeof phone !== "string"
  ) {
    throw new Error(
      "رقم الهاتف مطلوب"
    );
  }

  const value =
    phone.trim();

  if (
    !value ||
    value.length < 5 ||
    value.length > 30
  ) {
    throw new Error(
      "رقم الهاتف غير صالح"
    );
  }

  return value;
}

function validatePassword(
  password: unknown
): string {
  if (
    typeof password !== "string"
  ) {
    throw new Error(
      "كلمة المرور مطلوبة"
    );
  }

  if (
    password.length <
    MIN_PASSWORD_LENGTH
  ) {
    throw new Error(
      `كلمة المرور يجب أن تكون ${MIN_PASSWORD_LENGTH} أحرف على الأقل`
    );
  }

  if (
    password.length >
    MAX_PASSWORD_LENGTH
  ) {
    throw new Error(
      "كلمة المرور طويلة جدًا"
    );
  }

  return password;
}

function hashResetToken(
  token: string
): string {
  return crypto
    .createHash("sha256")
    .update(token, "utf8")
    .digest("hex");
}

function getFrontendUrl(): string {
  const configuredUrl =
    process.env.FRONTEND_URL?.trim();

  if (configuredUrl) {
    return configuredUrl.replace(
      /\/+$/,
      ""
    );
  }

  if (
    process.env.NODE_ENV ===
    "production"
  ) {
    throw new Error(
      "FRONTEND_URL is required in production"
    );
  }

  return "http://localhost:3000";
}

// =========================
// REGISTER
// =========================
//
// الحسابات في نظام الحوالات تُنشأ
// من الإدارة حتى يتم ربط AGENT/MANAGER
// بمكتب تسليم صحيح.
// =========================

export async function registerUser(
  _data: {
    fullName: string;
    email: string;
    phone: string;
    password: string;
  }
) {
  throw new Error(
    "التسجيل الذاتي غير متاح. يجب إنشاء الحساب من الإدارة."
  );
}

// =========================
// LOGIN
// =========================

export async function loginUser(
  data: {
    email: string;
    password: string;
  }
) {
  const email =
    normalizeEmail(data?.email);

  // في تسجيل الدخول لا نفرض حد 8 أحرف،
  // لأننا نتحقق من كلمة المرور المخزنة فعلًا.
  const password =
    typeof data?.password === "string"
      ? data.password
      : "";

  if (!password) {
    throw new Error(
      "البريد الإلكتروني أو كلمة المرور غير صحيحة"
    );
  }

  const user =
    await prisma.user.findUnique({
      where: {
        email,
      },
    });

  if (!user) {
    throw new Error(
      "البريد الإلكتروني أو كلمة المرور غير صحيحة"
    );
  }

  if (!user.isActive) {
    throw new Error(
      "الحساب معطل"
    );
  }

  const passwordMatch =
    await bcrypt.compare(
      password,
      user.password
    );

  if (!passwordMatch) {
    throw new Error(
      "البريد الإلكتروني أو كلمة المرور غير صحيحة"
    );
  }

  const token =
    generateToken({
      id: user.id,
      email: user.email,
      role: user.role,
    });

  return {
    token,
    user: {
      id: user.id,
      fullName: user.fullName,
      email: user.email,
      phone: user.phone,
      role: user.role,
      isActive: user.isActive,
    },
  };
}
// =========================
// FORGOT PASSWORD
// =========================

export async function forgotPassword(
  email: string
) {
  const cleanEmail =
    normalizeEmail(email);

  const user =
    await prisma.user.findUnique({
      where: {
        email: cleanEmail,
      },
      select: {
        id: true,
        email: true,
        isActive: true,
      },
    });

  // لا نكشف وجود البريد أو حالة الحساب.
  if (
    !user ||
    !user.isActive
  ) {
    return;
  }

  // Token خام يرسل بالبريد فقط.
  const resetToken =
    crypto
      .randomBytes(32)
      .toString("hex");

  // نحفظ Hash فقط في قاعدة البيانات.
  const resetTokenHash =
    hashResetToken(
      resetToken
    );

  const resetTokenExpiry =
    new Date(
      Date.now() +
        RESET_TOKEN_TTL_MS
    );

  await prisma.user.update({
    where: {
      id: user.id,
    },
    data: {
      resetToken:
        resetTokenHash,
      resetTokenExpiry,
    },
  });

  const resetLink =
    `${getFrontendUrl()}/reset-password?token=${resetToken}`;

  // لا تطبع token أو الرابط في logs.
  await sendPasswordResetEmail(
    user.email,
    resetLink
  );
}

// =========================
// RESET PASSWORD
// =========================

export async function resetPassword(
  token: string,
  newPassword: string
) {
  if (
    typeof token !== "string" ||
    !token.trim()
  ) {
    throw new Error(
      "رابط إعادة تعيين كلمة المرور غير صالح."
    );
  }

  const password =
    validatePassword(
      newPassword
    );

  const cleanToken =
    token.trim();

  const tokenHash =
    hashResetToken(
      cleanToken
    );

  // نتأكد من وجود مستخدم صالح قبل
  // حساب كلمة المرور المكلف نسبيًا.
  const user =
    await prisma.user.findUnique({
      where: {
        resetToken: tokenHash,
      },
      select: {
        id: true,
        resetTokenExpiry: true,
        isActive: true,
      },
    });

  if (!user) {
    throw new Error(
      "رابط إعادة تعيين كلمة المرور غير صالح."
    );
  }

  if (!user.isActive) {
    throw new Error(
      "الحساب معطل."
    );
  }

  if (
    !user.resetTokenExpiry ||
    user.resetTokenExpiry.getTime() <=
      Date.now()
  ) {
    // تنظيف token المنتهي فقط إذا كان ما زال
    // يشير إلى نفس الـhash.
    await prisma.user.updateMany({
      where: {
        id: user.id,
        resetToken: tokenHash,
      },
      data: {
        resetToken: null,
        resetTokenExpiry: null,
      },
    });

    throw new Error(
      "رابط إعادة تعيين كلمة المرور منتهي الصلاحية."
    );
  }

  const hashedPassword =
    await bcrypt.hash(
      password,
      BCRYPT_ROUNDS
    );

  /*
   * تحديث مشروط:
   * - نفس المستخدم
   * - نفس token hash
   * - غير منتهي
   * - الحساب فعال
   *
   * لذلك لا يمكن استهلاك الرابط مرتين
   * بنجاح في طلبين متزامنين.
   */
  const updated =
    await prisma.user.updateMany({
      where: {
        id: user.id,
        resetToken: tokenHash,
        resetTokenExpiry: {
          gt: new Date(),
        },
        isActive: true,
      },
      data: {
        password:
          hashedPassword,
        resetToken: null,
        resetTokenExpiry:
          null,
      },
    });

  if (updated.count !== 1) {
    throw new Error(
      "رابط إعادة تعيين كلمة المرور غير صالح أو منتهي الصلاحية."
    );
  }
}
