import { Router } from "express";

import {
  myBalances,
  deposit,
} from "../controllers/balance.controller";

import { history } from "../controllers/balance-history.controller";

import { authenticate } from "../middlewares/auth.middleware";

import { requireRoles } from "../middlewares/role.middleware";

const router = Router();

// =========================
// CURRENT USER BALANCES
// =========================
//
// GET /api/balances/me
//

router.get(
  "/me",
  authenticate,
  myBalances
);

// =========================
// BALANCE HISTORY
// =========================

router.get(
  "/history",
  authenticate,
  history
);

// =========================
// DEPOSIT - ADMIN ONLY
// =========================

router.post(
  "/deposit",
  authenticate,
  requireRoles("ADMIN"),
  deposit
);

export default router;
