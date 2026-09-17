import express, {
  type ErrorRequestHandler,
} from "express";

import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";

import routes from "./routes";
import exchangeRateRoutes from "./routes/exchangeRate.routes";

const app = express();

const isProduction =
  process.env.NODE_ENV === "production";

const rawFrontendUrl =
  process.env.FRONTEND_URL?.trim();

const frontendUrl =
  rawFrontendUrl
    ?.replace(/^FRONTEND_URL\s*=\s*/i, "")
    .replace(/^["']|["']$/g, "")
    .replace(/\/+$/, "")
    .trim();

if (
  isProduction &&
  !frontendUrl
) {
  throw new Error(
    "FRONTEND_URL is required in production"
  );
}

const allowedOrigin =
  frontendUrl ||
  "http://localhost:3000";

app.disable("x-powered-by");

app.use(
  helmet({
    crossOriginResourcePolicy: {
      policy: "same-origin",
    },
  })
);

app.use(
  cors({
    origin: allowedOrigin,
    methods: [
      "GET",
      "POST",
      "PUT",
      "PATCH",
      "DELETE",
      "OPTIONS",
    ],
    allowedHeaders: ["Content-Type", "Authorization"],
    credentials: false,
  })
);

app.use(morgan(isProduction ? "combined" : "dev"));

app.use(
  express.json({
    limit: "1mb",
  })
);

app.use(
  express.urlencoded({
    extended: false,
    limit: "1mb",
  })
);

// لا تعرض ملفات الهوية أو أي upload بشكل public.
// الوصول إلى صور الهوية يجب أن يتم لاحقًا عبر endpoint محمي.

app.use("/api/exchange-rates", exchangeRateRoutes);
app.use("/api", routes);

app.use((req, res) => {
  return res.status(404).json({
    success: false,
    message: "المسار غير موجود",
  });
});

const errorHandler: ErrorRequestHandler = (
  error,
  _req,
  res,
  _next
) => {
  console.error("Unhandled API Error:", error);

  if (
    error &&
    typeof error === "object" &&
    "type" in error &&
    error.type === "entity.parse.failed"
  ) {
    return res.status(400).json({
      success: false,
      message: "صيغة البيانات المرسلة غير صالحة",
    });
  }

  if (
    error &&
    typeof error === "object" &&
    "code" in error &&
    error.code === "LIMIT_FILE_SIZE"
  ) {
    return res.status(400).json({
      success: false,
      message: "حجم الملف يتجاوز الحد المسموح",
    });
  }

  return res.status(500).json({
    success: false,
    message: "حدث خطأ داخلي في الخادم",
  });
};

app.use(errorHandler);

export default app;
