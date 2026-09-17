import {
  PrismaClient,
  Prisma,
} from "@prisma/client";

const prisma = new PrismaClient();

const SUPPORTED_CURRENCIES = new Set([
  "USD",
  "EUR",
  "TRY",
]);

function normalizeCurrency(
  currency: string,
  fieldName: string
): string {
  if (typeof currency !== "string") {
    throw new Error(`${fieldName} مطلوبة`);
  }

  const value = currency.trim().toUpperCase();

  if (!value) {
    throw new Error(`${fieldName} مطلوبة`);
  }

  if (!SUPPORTED_CURRENCIES.has(value)) {
    throw new Error(
      `${fieldName} غير مدعومة. العملات المتاحة: USD, EUR, TRY`
    );
  }

  return value;
}

function validateRate(
  value: number
): Prisma.Decimal {
  if (
    typeof value !== "number" ||
    !Number.isFinite(value)
  ) {
    throw new Error("سعر الصرف غير صالح");
  }

  if (value <= 0) {
    throw new Error(
      "سعر الصرف يجب أن يكون أكبر من صفر"
    );
  }

  const rate = new Prisma.Decimal(
    value.toString()
  );

  if (rate.decimalPlaces() > 6) {
    throw new Error(
      "سعر الصرف يجب ألا يتجاوز 6 منازل عشرية"
    );
  }

  return rate;
}

function validateCurrencyPair(
  fromCurrency: string,
  toCurrency: string
) {
  if (fromCurrency === toCurrency) {
    throw new Error(
      "لا يمكن استخدام نفس العملة كمصدر وهدف"
    );
  }
}

// =========================
// CREATE
// =========================

export async function createExchangeRate(data: {
  fromCurrency: string;
  toCurrency: string;
  rate: number;
}) {
  const fromCurrency = normalizeCurrency(
    data.fromCurrency,
    "عملة المصدر"
  );

  const toCurrency = normalizeCurrency(
    data.toCurrency,
    "العملة الهدف"
  );

  validateCurrencyPair(
    fromCurrency,
    toCurrency
  );

  const rate = validateRate(data.rate);

  try {
    return await prisma.exchangeRate.create({
      data: {
        fromCurrency,
        toCurrency,
        rate,
      },
    });
  } catch (error) {
    if (
      error instanceof
        Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      throw new Error(
        `سعر الصرف ${fromCurrency} → ${toCurrency} موجود مسبقًا`
      );
    }

    throw error;
  }
}

// =========================
// LIST
// =========================

export async function getExchangeRates() {
  return prisma.exchangeRate.findMany({
    orderBy: [
      { fromCurrency: "asc" },
      { toCurrency: "asc" },
    ],
  });
}

// =========================
// GET ONE
// =========================

export async function getExchangeRate(
  fromCurrency: string,
  toCurrency: string
) {
  const normalizedFrom = normalizeCurrency(
    fromCurrency,
    "عملة المصدر"
  );

  const normalizedTo = normalizeCurrency(
    toCurrency,
    "العملة الهدف"
  );

  validateCurrencyPair(
    normalizedFrom,
    normalizedTo
  );

  return prisma.exchangeRate.findUnique({
    where: {
      fromCurrency_toCurrency: {
        fromCurrency: normalizedFrom,
        toCurrency: normalizedTo,
      },
    },
  });
}

// =========================
// UPDATE
// =========================

export async function updateExchangeRate(
  id: string,
  rate: number
) {
  if (
    typeof id !== "string" ||
    !id.trim()
  ) {
    throw new Error(
      "معرف سعر الصرف مطلوب"
    );
  }

  const normalizedRate = validateRate(rate);

  try {
    return await prisma.exchangeRate.update({
      where: {
        id: id.trim(),
      },
      data: {
        rate: normalizedRate,
      },
    });
  } catch (error) {
    if (
      error instanceof
        Prisma.PrismaClientKnownRequestError &&
      error.code === "P2025"
    ) {
      throw new Error(
        "سعر الصرف غير موجود"
      );
    }

    throw error;
  }
}

// =========================
// DELETE
// =========================

export async function deleteExchangeRate(
  id: string
) {
  if (
    typeof id !== "string" ||
    !id.trim()
  ) {
    throw new Error(
      "معرف سعر الصرف مطلوب"
    );
  }

  try {
    return await prisma.exchangeRate.delete({
      where: {
        id: id.trim(),
      },
    });
  } catch (error) {
    if (
      error instanceof
        Prisma.PrismaClientKnownRequestError &&
      error.code === "P2025"
    ) {
      throw new Error(
        "سعر الصرف غير موجود"
      );
    }

    throw error;
  }
}