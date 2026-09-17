import { Router } from "express";

import {
  register,
  login,
  me,
  forgotPasswordController,
  resetPasswordController,
} from "../controllers/auth.controller";

import { authenticate } from "../middlewares/auth.middleware";

import {
  loginRateLimiter,
  forgotPasswordRateLimiter,
  resetPasswordRateLimiter,
  registerRateLimiter,
} from "../middlewares/rate-limit.middleware";

const router = Router();

// الحصول على بيانات المستخدم الحالي
router.get(
  "/me",
  authenticate,
  me
);

// إنشاء حساب
router.post(
  "/register",
  registerRateLimiter,
  register
);

// تسجيل الدخول
router.post(
  "/login",
  loginRateLimiter,
  login
);

// طلب إعادة تعيين كلمة المرور
router.post(
  "/forgot-password",
  forgotPasswordRateLimiter,
  forgotPasswordController
);

// تغيير كلمة المرور باستخدام Token
router.post(
  "/reset-password",
  resetPasswordRateLimiter,
  resetPasswordController
);

export default router;
