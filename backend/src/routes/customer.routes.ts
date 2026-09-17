import { Router } from "express";

import {
  create,
  list,
  search,
} from "../controllers/customer.controller";

import { requireRoles } from "../middlewares/role.middleware";

const router = Router();

// =========================
// LIST CUSTOMERS
// =========================
//
// كل المستخدمين المسجلين يمكنهم قراءة العملاء
// حسب الصلاحيات الموجودة داخل الـcontroller/service.
//

router.get(
  "/",
  list
);

// =========================
// SEARCH CUSTOMERS
// =========================

router.get(
  "/search",
  search
);

// =========================
// CREATE CUSTOMER
// =========================
//
// إنشاء عميل مطلوب للعمليات التشغيلية.
// AGENT مسموح له لأن إنشاء العميل جزء من
// عملية إرسال/استقبال الحوالة.
//
// ACCOUNTANT لا يحتاج إنشاء عملاء.
//

router.post(
  "/",
  requireRoles(
    "ADMIN",
    "MANAGER",
    "AGENT"
  ),
  create
);

export default router;