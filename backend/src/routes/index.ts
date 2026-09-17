import { Router } from "express";

import authRoutes from "./auth.routes";
import customerRoutes from "./customer.routes";
import transferRoutes from "./transfer.routes";
import balanceRoutes from "./balance.routes";
import countryRoutes from "./country.routes";
import cityRoutes from "./city.routes";
import deliveryOfficeRoutes from "./delivery-office.routes";
import userRoutes from "./user.routes";

import { authenticate } from "../middlewares/auth.middleware";

const router = Router();

// =========================
// AUTH
// =========================
//
// register / login / forgot-password / reset-password
// تبقى متاحة بدون JWT.
// /auth/me محمي من داخل auth.routes.
//
router.use("/auth", authRoutes);

// =========================
// PROTECTED API
// =========================
//
// كل ما بعد /auth يتطلب تسجيل دخول.
// هذا يمنع أي route جديد من أن يصبح
// عامًا بالخطأ إذا نُسي authenticate داخله.
//
router.use(authenticate);

router.use("/customers", customerRoutes);
router.use("/transfers", transferRoutes);
router.use("/balances", balanceRoutes);
router.use("/countries", countryRoutes);
router.use("/cities", cityRoutes);
router.use(
  "/delivery-offices",
  deliveryOfficeRoutes
);
router.use("/users", userRoutes);

export default router;
