import { Request, Response } from "express";
import {
  createCustomer,
  getCustomers,
  searchCustomers,
} from "../services/customer.service";

export async function create(req: Request, res: Response) {
  try {
    const customer = await createCustomer(req.body);

    return res.status(201).json({
      success: true,
      data: customer,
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
    const customers = await getCustomers();

    return res.status(200).json({
      success: true,
      data: customers,
    });
  } catch {
    return res.status(500).json({
      success: false,
      message: "Internal Server Error",
    });
  }
}

export async function search(req: Request, res: Response) {
  try {
    const query = req.query.q as string;

    if (!query) {
      return res.status(400).json({
        success: false,
        message: "Search query is required",
      });
    }

    const customers = await searchCustomers(query);

    return res.status(200).json({
      success: true,
      data: customers,
    });
  } catch {
    return res.status(500).json({
      success: false,
      message: "Server error",
    });
  }
}