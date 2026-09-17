import dotenv from "dotenv";

dotenv.config();

function requiredEnv(name: string): string {
  const value = process.env[name]?.trim();

  if (!value) {
    throw new Error(
      `متغير البيئة ${name} مطلوب`
    );
  }

  return value;
}

function getPort(): string {
  const raw =
    process.env.PORT?.trim() || "5000";

  if (!/^\d+$/.test(raw)) {
    throw new Error(
      "PORT يجب أن يكون رقمًا صحيحًا"
    );
  }

  const port = Number(raw);

  if (
    !Number.isInteger(port) ||
    port < 1 ||
    port > 65535
  ) {
    throw new Error(
      "PORT يجب أن يكون بين 1 و 65535"
    );
  }

  return String(port);
}

function getNodeEnv():
  | "development"
  | "test"
  | "production" {
  const value =
    process.env.NODE_ENV
      ?.trim()
      .toLowerCase() || "development";

  if (
    value !== "development" &&
    value !== "test" &&
    value !== "production"
  ) {
    throw new Error(
      "NODE_ENV يجب أن يكون development أو test أو production"
    );
  }

  return value;
}

function getFrontendUrl(
  nodeEnv:
    | "development"
    | "test"
    | "production"
): string {
  const value =
    process.env.FRONTEND_URL?.trim();

  if (
    nodeEnv === "production" &&
    !value
  ) {
    throw new Error(
      "FRONTEND_URL مطلوب في وضع production"
    );
  }

  return (
    value ||
    "http://localhost:3000"
  );
}

function getDatabaseUrl(): string {
  const value =
    requiredEnv("DATABASE_URL");

  if (
    !/^postgres(?:ql)?:\/\//i.test(
      value
    )
  ) {
    throw new Error(
      "DATABASE_URL يجب أن يكون رابط PostgreSQL صالحًا"
    );
  }

  return value;
}

function getJwtSecret(): string {
  const value =
    requiredEnv("JWT_SECRET");

  if (value.length < 64) {
    throw new Error(
      "JWT_SECRET يجب أن يكون بطول 64 حرفًا على الأقل"
    );
  }

  const weakSecrets = new Set([
    "change_this_secret",
    "change-me",
    "secret",
    "password",
    "jwt_secret",
    "your_jwt_secret",
    "changeme",
    "123456789",
    "1234567890",
  ]);

  if (
    weakSecrets.has(
      value.toLowerCase()
    )
  ) {
    throw new Error(
      "JWT_SECRET ضعيف أو افتراضي. استخدم قيمة عشوائية قوية"
    );
  }

  return value;
}

const NODE_ENV = getNodeEnv();

export const env = Object.freeze({
  NODE_ENV,

  PORT: getPort(),

  DATABASE_URL:
    getDatabaseUrl(),

  JWT_SECRET:
    getJwtSecret(),

  FRONTEND_URL:
    getFrontendUrl(NODE_ENV),
});