import { Request, Response } from "express";

import {
  createDeliveryOffice,
  getDeliveryOffices,
  getDeliveryOfficesByCity,
  getDeliveryOfficeById,
  updateDeliveryOffice,
  deleteDeliveryOffice,
} from "../services/delivery-office.service";

export async function create(req: Request, res: Response) {
  try {
    const office = await createDeliveryOffice(req.body);

    return res.status(201).json({
      success: true,
      message: "تم إنشاء مكتب التسليم بنجاح",
      data: office,
    });
  } catch (error) {
    console.error("Create Delivery Office Error:", error);

    return res.status(400).json({
      success: false,
      message: "فشل إنشاء مكتب التسليم",
    });
  }
}

export async function getAll(req: Request, res: Response) {
  try {
    const offices = await getDeliveryOffices();

    return res.status(200).json({
      success: true,
      data: offices,
    });
  } catch (error) {
    console.error("Get Delivery Offices Error:", error);

    return res.status(500).json({
      success: false,
      message: "فشل جلب مكاتب التسليم",
    });
  }
}

export async function getByCity(req: Request, res: Response) {
  try {
    const cityId = String(req.params.cityId);

    const offices = await getDeliveryOfficesByCity(cityId);

    return res.status(200).json({
      success: true,
      data: offices,
    });
  } catch (error) {
    console.error("Get Delivery Offices By City Error:", error);

    return res.status(500).json({
      success: false,
      message: "فشل جلب مكاتب التسليم",
    });
  }
}

export async function getById(req: Request, res: Response) {
  try {
    const id = String(req.params.id);

    const office = await getDeliveryOfficeById(id);

    if (!office) {
      return res.status(404).json({
        success: false,
        message: "مكتب التسليم غير موجود",
      });
    }

    return res.status(200).json({
      success: true,
      data: office,
    });
  } catch (error) {
    console.error("Get Delivery Office Error:", error);

    return res.status(500).json({
      success: false,
      message: "فشل جلب مكتب التسليم",
    });
  }
}

export async function update(req: Request, res: Response) {
  try {
    const id = String(req.params.id);

    const office = await updateDeliveryOffice(id, req.body);

    return res.status(200).json({
      success: true,
      message: "تم تعديل مكتب التسليم بنجاح",
      data: office,
    });
  } catch (error) {
    console.error("Update Delivery Office Error:", error);

    return res.status(400).json({
      success: false,
      message: "فشل تعديل مكتب التسليم",
    });
  }
}

export async function remove(req: Request, res: Response) {
  try {
    const id = String(req.params.id);

    await deleteDeliveryOffice(id);

    return res.status(200).json({
      success: true,
      message: "تم حذف مكتب التسليم بنجاح",
    });
  } catch (error) {
    console.error("Delete Delivery Office Error:", error);

    return res.status(400).json({
      success: false,
      message: "فشل حذف مكتب التسليم",
    });
  }
}