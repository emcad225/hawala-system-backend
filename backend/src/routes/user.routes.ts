import { Router } from "express";

import {
  listUsers,
  createUser,
  updateUser,
  changeStatus,
  deleteUser,
} from "../controllers/user.controller";

import { authenticate } from "../middlewares/auth.middleware";
import { requireRoles } from "../middlewares/role.middleware";

const router = Router();

// تسجيل الدخول مطلوب
router.use(authenticate);

// ADMIN فقط
router.use(requireRoles("ADMIN"));

// جميع المستخدمين
router.get("/", listUsers);

// إضافة مستخدم
router.post("/", createUser);

// تعديل مستخدم
router.put("/:id", updateUser);

// تفعيل / تعطيل
router.patch("/:id/status", changeStatus);

// حذف مستخدم
router.delete("/:id", deleteUser);

export default router;