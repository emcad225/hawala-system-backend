import { Router } from "express";

import {
  create,
  getAll,
  getByCity,
  getById,
  update,
  remove,
} from "../controllers/delivery-office.controller";

import { requireRoles } from "../middlewares/role.middleware";

const router = Router();

// =========================
// READ DELIVERY OFFICES
// =========================
//
// جميع المستخدمين المسجلين يستطيعون القراءة.
// routes/index.ts يطبق authenticate على هذا القسم.
//

router.get(
  "/",
  getAll
);

router.get(
  "/city/:cityId",
  getByCity
);

router.get(
  "/:id",
  getById
);

// =========================
// MANAGE DELIVERY OFFICES
// =========================
//
// ADMIN / MANAGER فقط.
// AGENT / ACCOUNTANT لا يستطيعان
// إنشاء أو تعديل أو حذف مكاتب التسليم.
//

router.post(
  "/",
  requireRoles(
    "ADMIN",
    "MANAGER"
  ),
  create
);

router.put(
  "/:id",
  requireRoles(
    "ADMIN",
    "MANAGER"
  ),
  update
);

router.delete(
  "/:id",
  requireRoles(
    "ADMIN",
    "MANAGER"
  ),
  remove
);

export default router;
