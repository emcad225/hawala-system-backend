import { Request, Response } from "express";

import {
  createCity,
  getCities,
  getCitiesByCountry,
  getCityById,
  updateCity,
  deleteCity,
} from "../services/city.service";

export async function create(req: Request, res: Response) {
  try {
    const city = await createCity(req.body);

    return res.status(201).json({
      success: true,
      data: city,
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

export async function list(req: Request, res: Response) {
  try {
    const cities = await getCities();

    return res.json({
      success: true,
      data: cities,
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

export async function listByCountry(req: Request, res: Response) {
  try {
    const countryId = req.params.countryId as string;

    const cities = await getCitiesByCountry(countryId);

    return res.json({
      success: true,
      data: cities,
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

export async function getOne(req: Request, res: Response) {
  try {
    const id = req.params.id as string;

    const city = await getCityById(id);

    if (!city) {
      return res.status(404).json({
        success: false,
        message: "City not found",
      });
    }

    return res.json({
      success: true,
      data: city,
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

export async function update(req: Request, res: Response) {
  try {
    const id = req.params.id as string;

    const city = await updateCity(id, req.body);

    return res.json({
      success: true,
      data: city,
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

export async function remove(req: Request, res: Response) {
  try {
    const id = req.params.id as string;

    await deleteCity(id);

    return res.json({
      success: true,
      message: "City deleted successfully",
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