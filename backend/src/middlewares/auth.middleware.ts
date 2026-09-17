import {
  Request,
  Response,
  NextFunction,
} from "express";

import jwt, {
  JwtPayload,
  VerifyOptions,
} from "jsonwebtoken";

import {
  PrismaClient,
  Role,
} from "@prisma/client";

import { env } from "../config/env";

const prisma = new PrismaClient();

const JWT_ALGORITHM = "HS256" as const;
const JWT_ISSUER = "hawala-system";
const JWT_AUDIENCE = "hawala-system-users";

const jwtVerifyOptions: VerifyOptions = {
  algorithms: [JWT_ALGORITHM],
  issuer: JWT_ISSUER,
  audience: JWT_AUDIENCE,
};

export interface AuthRequest
  extends Request {
  user?: {
    id: string;
    email: string;
    role: Role;
  };
}

function isValidRole(
  value: unknown
): value is Role {
  return (
    typeof value === "string" &&
    Object.values(Role).includes(
      value as Role
    )
  );
}

function isJwtPayload(
  value: string | JwtPayload
): value is JwtPayload {
  return (
    typeof value === "object" &&
    value !== null
  );
}

export async function authenticate(
  req: AuthRequest,
  res: Response,
  next: NextFunction
) {
  try {
    const authHeader =
      req.headers.authorization;

    // يجب أن يكون Authorization بالشكل:
    // Bearer <JWT>
    if (
      typeof authHeader !== "string" ||
      !authHeader.trim()
    ) {
      return res.status(401).json({
        success: false,
        message:
          "لم يتم إرسال رمز الدخول",
      });
    }

    const parts = authHeader
      .trim()
      .split(/\s+/);

    if (
      parts.length !== 2 ||
      parts[0].toLowerCase() !==
        "bearer" ||
      !parts[1]
    ) {
      return res.status(401).json({
        success: false,
        message:
          "صيغة رمز الدخول غير صالحة",
      });
    }

    const token = parts[1];

    let decoded:
      | string
      | JwtPayload;

    try {
      decoded = jwt.verify(
        token,
        env.JWT_SECRET,
        jwtVerifyOptions
      );
    } catch {
      return res.status(401).json({
        success: false,
        message:
          "رمز الدخول غير صالح أو منتهي الصلاحية",
      });
    }

    if (
      !isJwtPayload(decoded) ||
      typeof decoded.id !== "string" ||
      !decoded.id.trim() ||
      typeof decoded.email !==
        "string" ||
      !decoded.email.trim() ||
      !isValidRole(decoded.role)
    ) {
      return res.status(401).json({
        success: false,
        message:
          "بيانات رمز الدخول غير صالحة",
      });
    }

    // لا نعتمد على role/isActive داخل JWT وحدها.
    // نقرأ الحساب الحالي من قاعدة البيانات.
    const user =
      await prisma.user.findUnique({
        where: {
          id: decoded.id,
        },
        select: {
          id: true,
          email: true,
          role: true,
          isActive: true,
        },
      });

    if (!user) {
      return res.status(401).json({
        success: false,
        message:
          "المستخدم المرتبط برمز الدخول غير موجود",
      });
    }

    if (!user.isActive) {
      return res.status(403).json({
        success: false,
        message: "الحساب معطل",
      });
    }

    req.user = {
      id: user.id,
      email: user.email,
      role: user.role,
    };

    return next();
  } catch (error) {
    console.error(
      "Authentication Middleware Error:",
      error
    );

    return res.status(500).json({
      success: false,
      message:
        "حدث خطأ أثناء التحقق من تسجيل الدخول",
    });
  }
}
