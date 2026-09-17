import jwt, {
  type SignOptions,
} from "jsonwebtoken";

import { env } from "../config/env";

const JWT_ALGORITHM = "HS256" as const;
const JWT_ISSUER = "hawala-system";
const JWT_AUDIENCE = "hawala-system-users";

type TokenPayload = {
  id: string;
  email: string;
  role: string;
};

export function generateToken(
  user: TokenPayload
): string {
  if (!user.id?.trim()) {
    throw new Error(
      "معرف المستخدم مطلوب لإنشاء التوكن"
    );
  }

  if (!user.email?.trim()) {
    throw new Error(
      "البريد الإلكتروني مطلوب لإنشاء التوكن"
    );
  }

  if (!user.role?.trim()) {
    throw new Error(
      "صلاحية المستخدم مطلوبة لإنشاء التوكن"
    );
  }

  const payload = {
    id: user.id.trim(),
    email: user.email.trim().toLowerCase(),
    role: user.role.trim().toUpperCase(),
  };

  const options: SignOptions = {
    algorithm: JWT_ALGORITHM,
    expiresIn: "7d",
    issuer: JWT_ISSUER,
    audience: JWT_AUDIENCE,
  };

  return jwt.sign(
    payload,
    env.JWT_SECRET,
    options
  );
}

export const JWT_CONFIG = {
  algorithm: JWT_ALGORITHM,
  issuer: JWT_ISSUER,
  audience: JWT_AUDIENCE,
} as const;
