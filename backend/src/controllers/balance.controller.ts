import { Response } from "express";

import {
  BalanceCurrency,
  Role,
} from "@prisma/client";

import {
  AuthRequest,
} from "../middlewares/auth.middleware";

import {
  depositBalance,
  getUserBalances,
} from "../services/balance.service";

// =========================
// HELPERS
// =========================

function parseCurrency(
  value: unknown
): BalanceCurrency | null {
  if (typeof value !== "string") {
    return null;
  }

  const normalized =
    value.trim().toUpperCase();

  if (
    !Object.values(
      BalanceCurrency
    ).includes(
      normalized as BalanceCurrency
    )
  ) {
    return null;
  }

  return normalized as BalanceCurrency;
}

function parseAmount(
  value: unknown
): number | null {
  let normalized: string;

  if (
    typeof value === "number"
  ) {
    if (
      !Number.isFinite(value) ||
      value <= 0
    ) {
      return null;
    }

    normalized =
      value.toString();
  } else if (
    typeof value === "string" &&
    value.trim()
  ) {
    normalized =
      value.trim();
  } else {
    return null;
  }

  // رقم موجب، وبحد أقصى منزلتين عشريتين
  if (
    !/^\d+(?:\.\d{1,2})?$/.test(
      normalized
    )
  ) {
    return null;
  }

  const amount =
    Number(normalized);

  if (
    !Number.isFinite(amount) ||
    amount <= 0
  ) {
    return null;
  }

  return amount;
}

// =========================
// GET CURRENT USER BALANCES
// =========================

export async function myBalances(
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

    const balances =
      await getUserBalances(
        req.user.id
      );

    return res.status(200).json({
      success: true,
      data: balances,
    });
  } catch (error) {
    console.error(
      "Get My Balances Error:",
      error
    );

    const message =
      error instanceof Error
        ? error.message
        : "فشل جلب الأرصدة";

    if (
      message ===
      "المستخدم غير موجود"
    ) {
      return res.status(404).json({
        success: false,
        message,
      });
    }

    if (
      message ===
      "الحساب معطل"
    ) {
      return res.status(403).json({
        success: false,
        message,
      });
    }

    return res.status(500).json({
      success: false,
      message:
        "فشل جلب الأرصدة",
    });
  }
}

// =========================
// DEPOSIT BALANCE
// =========================

export async function deposit(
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

    // حماية إضافية داخل الـcontroller
    if (
      req.user.role !==
      Role.ADMIN
    ) {
      return res.status(403).json({
        success: false,
        message:
          "ليس لديك صلاحية لإضافة الرصيد",
      });
    }

    const {
      userId,
      amount,
      currency,
      note,
    } = req.body ?? {};

    // =========================
    // USER ID
    // =========================

    if (
      typeof userId !== "string" ||
      !userId.trim()
    ) {
      return res.status(400).json({
        success: false,
        message:
          "معرف المستخدم مطلوب",
      });
    }

    const cleanUserId =
      userId.trim();

    // =========================
    // AMOUNT
    // =========================

    const numericAmount =
      parseAmount(amount);

    if (
      numericAmount === null
    ) {
      return res.status(400).json({
        success: false,
        message:
          "مبلغ الإيداع غير صالح. استخدم رقمًا موجبًا وبحد أقصى منزلتين عشريتين",
      });
    }

    // =========================
    // CURRENCY
    // =========================

    const normalizedCurrency =
      parseCurrency(currency);

    if (
      normalizedCurrency === null
    ) {
      return res.status(400).json({
        success: false,
        message:
          "العملة غير مدعومة. العملات المتاحة: USD, EUR, TRY",
      });
    }

    // =========================
    // NOTE
    // =========================

    let normalizedNote:
      | string
      | undefined;

    if (
      note !== undefined &&
      note !== null
    ) {
      if (
        typeof note !== "string"
      ) {
        return res.status(400).json({
          success: false,
          message:
            "الملاحظة غير صالحة",
        });
      }

      normalizedNote =
        note.trim() || undefined;

      if (
        normalizedNote &&
        normalizedNote.length > 500
      ) {
        return res.status(400).json({
          success: false,
          message:
            "الملاحظة طويلة جدًا",
        });
      }
    }

    // =========================
    // DEPOSIT
    // =========================
    //
    // userId       = صاحب الرصيد
    // req.user.id  = الـADMIN المنفذ للعملية
    //

    const result =
      await depositBalance(
        cleanUserId,
        req.user.id,
        numericAmount,
        normalizedCurrency,
        normalizedNote
      );

    return res.status(200).json({
      success: true,
      message:
        `تمت إضافة ${numericAmount.toFixed(
          2
        )} ${normalizedCurrency} إلى الرصيد بنجاح`,
      data: result,
    });
  } catch (error) {
    console.error(
      "Deposit Balance Error:",
      error
    );

    const message =
      error instanceof Error
        ? error.message
        : "فشل إضافة الرصيد";

    if (
      message ===
      "المستخدم غير موجود"
    ) {
      return res.status(404).json({
        success: false,
        message,
      });
    }

    if (
      message ===
      "منفذ العملية غير موجود"
    ) {
      return res.status(404).json({
        success: false,
        message,
      });
    }

    if (
      message ===
        "الحساب معطل" ||
      message.includes(
        "حساب معطل"
      )
    ) {
      return res.status(403).json({
        success: false,
        message,
      });
    }

    if (
      message.includes(
        "صلاحية"
      )
    ) {
      return res.status(403).json({
        success: false,
        message,
      });
    }

    return res.status(400).json({
      success: false,
      message,
    });
  }
}