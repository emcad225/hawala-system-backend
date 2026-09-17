import { Router } from "express";

import {
  create,
  list,
  getOne,
  update,
  remove,
} from "../controllers/country.controller";

import { requireRoles } from "../middlewares/role.middleware";

const router = Router();

// =========================
// READ COUNTRIES
// =========================
//
// المستخدم المسجل دخوله يستطيع قراءة الدول.
// هذا مطلوب للعمليات التشغيلية مثل إنشاء حوالة.
// لا يوجد authenticate هنا لأن routes/index.ts
// يحمي كل ما بعد /api/auth تلقائيًا.
//

router.get(
  "/",
  list
);

router.get(
  "/:id",
  getOne
);

// =========================
// MANAGE COUNTRIES
// =========================
//
// ADMIN / MANAGER فقط.
// AGENT لا يستطيع إضافة أو تعديل أو حذف الدول.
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
