import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

const currencies = [
  { code: "USD", name: "US Dollar", symbol: "$" },
  { code: "EUR", name: "Euro", symbol: "€" },
  { code: "TRY", name: "Turkish Lira", symbol: "₺" },
  { code: "SYP", name: "Syrian Pound", symbol: "£" },
  { code: "SAR", name: "Saudi Riyal", symbol: "﷼" },
  { code: "AED", name: "UAE Dirham", symbol: "د.إ" },
  { code: "QAR", name: "Qatari Riyal", symbol: "﷼" },
  { code: "KWD", name: "Kuwaiti Dinar", symbol: "د.ك" },
  { code: "JOD", name: "Jordanian Dinar", symbol: "د.ا" },
  { code: "LBP", name: "Lebanese Pound", symbol: "ل.ل" },
  { code: "IQD", name: "Iraqi Dinar", symbol: "ع.د" },
  { code: "EGP", name: "Egyptian Pound", symbol: "£" },
  { code: "GBP", name: "British Pound", symbol: "£" },
  { code: "CHF", name: "Swiss Franc", symbol: "CHF" },
  { code: "CAD", name: "Canadian Dollar", symbol: "C$" },
  { code: "AUD", name: "Australian Dollar", symbol: "A$" },
  { code: "JPY", name: "Japanese Yen", symbol: "¥" },
  { code: "CNY", name: "Chinese Yuan", symbol: "¥" },
  { code: "RUB", name: "Russian Ruble", symbol: "₽" },
  { code: "INR", name: "Indian Rupee", symbol: "₹" },
];

async function main() {
  // =========================
  // CURRENCIES
  // =========================

  for (const currency of currencies) {
    await prisma.currency.upsert({
      where: {
        code: currency.code,
      },
      update: {},
      create: currency,
    });
  }

  // =========================
  // TURKEY
  // =========================

  const turkey = await prisma.country.upsert({
    where: {
      code: "TR",
    },
    update: {},
    create: {
      code: "TR",
      name: "تركيا",
    },
  });

  const elazig = await prisma.city.upsert({
    where: {
      name_countryId: {
        name: "Elazığ",
        countryId: turkey.id,
      },
    },
    update: {},
    create: {
      name: "Elazığ",
      countryId: turkey.id,
    },
  });

  const malatya = await prisma.city.upsert({
    where: {
      name_countryId: {
        name: "Malatya",
        countryId: turkey.id,
      },
    },
    update: {},
    create: {
      name: "Malatya",
      countryId: turkey.id,
    },
  });

  const istanbul = await prisma.city.upsert({
    where: {
      name_countryId: {
        name: "Istanbul",
        countryId: turkey.id,
      },
    },
    update: {},
    create: {
      name: "Istanbul",
      countryId: turkey.id,
    },
  });

  // =========================
  // SYRIA
  // =========================

  const syria = await prisma.country.upsert({
    where: {
      code: "SY",
    },
    update: {},
    create: {
      code: "SY",
      name: "سوريا",
    },
  });

  const homs = await prisma.city.upsert({
    where: {
      name_countryId: {
        name: "حمص",
        countryId: syria.id,
      },
    },
    update: {},
    create: {
      name: "حمص",
      countryId: syria.id,
    },
  });

  const damascus = await prisma.city.upsert({
    where: {
      name_countryId: {
        name: "دمشق",
        countryId: syria.id,
      },
    },
    update: {},
    create: {
      name: "دمشق",
      countryId: syria.id,
    },
  });

  // =========================
  // DELIVERY OFFICES
  // =========================

  await prisma.deliveryOffice.createMany({
    data: [
      {
        name: "مكتب التسليم الرئيسي - Elazığ",
        address: "Merkez, Elazığ",
        phone: "05000000001",
        cityId: elazig.id,
      },
      {
        name: "مكتب التسليم الثاني - Elazığ",
        address: "Çarşı, Elazığ",
        phone: "05000000002",
        cityId: elazig.id,
      },
      {
        name: "مكتب التسليم الرئيسي - Malatya",
        address: "Merkez, Malatya",
        phone: "05000000003",
        cityId: malatya.id,
      },
      {
        name: "مكتب التسليم الرئيسي - Istanbul",
        address: "Fatih, Istanbul",
        phone: "05000000004",
        cityId: istanbul.id,
      },
      {
        name: "مكتب التسليم الرئيسي - حمص",
        address: "وسط حمص",
        phone: "09000000001",
        cityId: homs.id,
      },
      {
        name: "مكتب التسليم الرئيسي - دمشق",
        address: "وسط دمشق",
        phone: "09000000002",
        cityId: damascus.id,
      },
    ],
    skipDuplicates: true,
  });

  console.log("✅ Seed completed successfully");
}

main()
  .catch((error) => {
    console.error("❌ Seed error:", error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  })