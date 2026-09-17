import { Response } from "express";
import { AuthRequest } from "../middlewares/auth.middleware";
import { getBalanceHistory } from "../services/balance-history.service";

export async function history(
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

    const transactions =
      await getBalanceHistory(
        req.user.id
      );

    return res.status(200).json({
      success: true,
      data: transactions,
    });
  } catch (error) {
    console.error(
      "Get Balance History Error:",
      error
    );

    const message =
      error instanceof Error
        ? error.message
        : "فشل جلب سجل الرصيد";

    if (
      message === "Unauthorized"
    ) {
      return res.status(401).json({
        success: false,
        message,
      });
    }

    if (
      message === "المستخدم غير موجود"
    ) {
      return res.status(404).json({
        success: false,
        message,
      });
    }

    if (
      message === "الحساب معطل"
    ) {
      return res.status(403).json({
        success: false,
        message,
      });
    }

    return res.status(500).json({
      success: false,
      message:
        "فشل جلب سجل الرصيد",
    });
  }
}
