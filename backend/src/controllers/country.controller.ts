import { Request, Response } from "express";


import {
  createCountry,
  getCountries,
  getCountryById,
  updateCountry,
  deleteCountry,
} from "../services/country.service";

// إنشاء دولة
export async function create(req: Request, res: Response) {
  try {
    const country = await createCountry(req.body);

    return res.status(201).json({
      success: true,
      data: country,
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

// جميع الدول
export async function list(req: Request, res: Response) {
  try {
    const countries = await getCountries();

    return res.json({
      success: true,
      data: countries,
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

// دولة معينة
export async function getOne(req: Request, res: Response) {
  try {
    const id = req.params.id as string;

    const country = await getCountryById(id);

    if (!country) {
      return res.status(404).json({
        success: false,
        message: "Country not found",
      });
    }

    return res.json({
      success: true,
      data: country,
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

// تعديل دولة
export async function update(req: Request, res: Response) {
  try {
    const id = req.params.id as string;

    const country = await updateCountry(id, req.body);

    return res.json({
      success: true,
      data: country,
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

// حذف دولة
export async function remove(req: Request, res: Response) {
  try {
    const id = req.params.id as string;

    await deleteCountry(id);

    return res.json({
      success: true,
      message: "Country deleted successfully",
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