import { Router, Response, NextFunction } from "express";

import {
  create,
  list,
  changeStatus,
  getByReference,
  dispatch,
  arriveAtOffice,
  verifyIdentity,
  getIdentityDocument,
  adminUpdate,
} from "../controllers/transfer.controller";

import { AuthRequest } from "../middlewares/auth.middleware";
import { requireRoles } from "../middlewares/role.middleware";
import { uploadIdentity } from "../middlewares/upload.middleware";

const router = Router();

/*
 * routes/index.ts يطبق authenticate
 * على كل ما بعد /auth.
 *
 * صلاحيات الحوالات:
 *
 * ADMIN:
 * إدارة كاملة.
 *
 * MANAGER:
 * إدارة وتشغيل الحوالات.
 *
 * AGENT:
 * تشغيل الحوالات فقط:
 * إنشاء / إرسال / وصول / تحقق هوية / إتمام.
 *
 * ACCOUNTANT:
 * قراءة الحوالات فقط.
 */

// =========================
// STATUS AUTHORIZATION
// =========================

function authorizeStatusChange(
  req: AuthRequest,
  res: Response,
  next: NextFunction
) {
  if (!req.user) {
    return res.status(401).json({
      success: false,
      message: "Unauthorized",
    });
  }

  const requestedStatus =
    typeof req.body?.status === "string"
      ? req.body.status
          .trim()
          .toUpperCase()
      : "";

  const role = req.user.role;

  // CANCELLED
  if (requestedStatus === "CANCELLED") {
    if (
      role !== "ADMIN" &&
      role !== "MANAGER"
    ) {
      return res.status(403).json({
        success: false,
        message:
          "ليس لديك صلاحية لإلغاء الحوالة",
      });
    }

    return next();
  }

  // COMPLETED
  if (requestedStatus === "COMPLETED") {
    if (
      role !== "ADMIN" &&
      role !== "MANAGER" &&
      role !== "AGENT"
    ) {
      return res.status(403).json({
        success: false,
        message:
          "ليس لديك صلاحية لإتمام الحوالة",
      });
    }

    return next();
  }

  return res.status(400).json({
    success: false,
    message:
      "الحالة المسموح بها هنا هي COMPLETED أو CANCELLED",
  });
}

// =========================
// GET ALL TRANSFERS
// =========================

router.get(
  "/",
  requireRoles(
    "ADMIN",
    "MANAGER",
    "AGENT",
    "ACCOUNTANT"
  ),
  list
);

// =========================
// GET BY REFERENCE
// =========================

router.get(
  "/reference/:reference",
  requireRoles(
    "ADMIN",
    "MANAGER",
    "AGENT",
    "ACCOUNTANT"
  ),
  getByReference
);

// =========================
// CREATE TRANSFER
// =========================

router.post(
  "/",
  requireRoles(
    "ADMIN",
    "MANAGER",
    "AGENT"
  ),
  create
);

// =========================
// ADMIN UPDATE TRANSFER
// =========================
//
// PUT /api/transfers/:id/admin
//
// ADMIN فقط
//

router.put(
  "/:id/admin",
  requireRoles("ADMIN"),
  adminUpdate
);

// =========================
// DISPATCH TRANSFER
// =========================

router.patch(
  "/:id/dispatch",
  requireRoles(
    "ADMIN",
    "MANAGER",
    "AGENT"
  ),
  dispatch
);

// =========================
// ARRIVE AT OFFICE
// =========================

router.patch(
  "/:id/arrive",
  requireRoles(
    "ADMIN",
    "MANAGER",
    "AGENT"
  ),
  arriveAtOffice
);

// =========================
// VIEW IDENTITY DOCUMENT
// =========================

router.get(
  "/:id/identity-document",
  requireRoles(
    "ADMIN",
    "MANAGER",
    "AGENT"
  ),
  getIdentityDocument
);

// =========================
// VERIFY RECEIVER IDENTITY
// =========================

router.post(
  "/:id/verify-identity",
  requireRoles(
    "ADMIN",
    "MANAGER",
    "AGENT"
  ),
  uploadIdentity.single("identity"),
  verifyIdentity
);

// =========================
// FINAL STATUS
// =========================

router.patch(
  "/:id/status",
  authorizeStatusChange,
  changeStatus
);

export default router;
