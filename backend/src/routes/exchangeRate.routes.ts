import { Router } from "express";

import {
  create,
  list,
  getOne,
  update,
  remove,
} from "../controllers/exchangeRate.controller";

import { authenticate } from "../middlewares/auth.middleware";
import { requireRoles } from "../middlewares/role.middleware";

const router = Router();

// =========================
// READ EXCHANGE RATES
// =========================

router.get(
  "/",
  authenticate,
  requireRoles(
    "ADMIN",
    "MANAGER",
    "AGENT",
    "ACCOUNTANT"
  ),
  list
);

router.get(
  "/:fromCurrency/:toCurrency",
  authenticate,
  requireRoles(
    "ADMIN",
    "MANAGER",
    "AGENT",
    "ACCOUNTANT"
  ),
  getOne
);

// =========================
// ADMIN ONLY
// =========================

router.post(
  "/",
  authenticate,
  requireRoles("ADMIN"),
  create
);

router.put(
  "/:id",
  authenticate,
  requireRoles("ADMIN"),
  update
);

router.delete(
  "/:id",
  authenticate,
  requireRoles("ADMIN"),
  remove
);

export default router;