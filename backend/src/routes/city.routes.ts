import { Router } from "express";

import {
  create,
  list,
  listByCountry,
  getOne,
  update,
  remove,
} from "../controllers/city.controller";

import { requireRoles } from "../middlewares/role.middleware";

const router = Router();

// =========================
// READ CITIES
// =========================
//
// المستخدمون المسجلون يستطيعون قراءة المدن.
// هذا مطلوب لاختيار المدينة أثناء إنشاء الحوالة.
// routes/index.ts يحمي هذه المسارات بالمصادقة.
//

router.get(
  "/",
  list
);

router.get(
  "/country/:countryId",
  listByCountry
);

router.get(
  "/:id",
  getOne
);

// =========================
// MANAGE CITIES
// =========================
//
// ADMIN / MANAGER فقط.
// AGENT و ACCOUNTANT لا يستطيعان إنشاء
// أو تعديل أو حذف المدن.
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
