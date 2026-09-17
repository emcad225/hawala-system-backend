import { Request, Response } from "express";

import {
  createExchangeRate,
  getExchangeRates,
  getExchangeRate,
  updateExchangeRate,
  deleteExchangeRate,
} from "../services/exchangeRate.service";

// إنشاء سعر صرف
export async function create(req: Request, res: Response) {
  try {
    const exchangeRate = await createExchangeRate(req.body);

    return res.status(201).json({
      success: true,
      data: exchangeRate,
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Internal Server Error";

    return res.status(400).json({
      success: false,
      message,
    });
  }
}

// جميع الأسعار
export async function list(req: Request, res: Response) {
  try {
    const exchangeRates = await getExchangeRates();

    return res.json({
      success: true,
      data: exchangeRates,
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Internal Server Error";

    return res.status(500).json({
      success: false,
      message,
    });
  }
}

// سعر صرف معين
export async function getOne(req: Request, res: Response) {
  try {
    const fromCurrency = req.params.fromCurrency as string;
    const toCurrency = req.params.toCurrency as string;

    const exchangeRate = await getExchangeRate(
      fromCurrency,
      toCurrency
    );

    if (!exchangeRate) {
      return res.status(404).json({
        success: false,
        message: "Exchange rate not found",
      });
    }

    return res.json({
      success: true,
      data: exchangeRate,
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Internal Server Error";

    return res.status(500).json({
      success: false,
      message,
    });
  }
}

// تعديل سعر الصرف
export async function update(req: Request, res: Response) {
  try {
    const id = req.params.id as string;

    const exchangeRate = await updateExchangeRate(
      id,
      req.body.rate
    );

    return res.json({
      success: true,
      data: exchangeRate,
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Internal Server Error";

    return res.status(500).json({
      success: false,
      message,
    });
  }
}

// حذف سعر الصرف
export async function remove(req: Request, res: Response) {
  try {
    const id = req.params.id as string;

    await deleteExchangeRate(id);

    return res.json({
      success: true,
      message: "Exchange rate deleted successfully",
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Internal Server Error";

    return res.status(500).json({
      success: false,
      message,
    });
  }
}