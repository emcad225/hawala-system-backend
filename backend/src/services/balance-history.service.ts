import {
  PrismaClient,
  BalanceTransactionType,
  BalanceCurrency,
} from "@prisma/client";

const prisma = new PrismaClient();

const SUPPORTED_CURRENCIES: BalanceCurrency[] = [
  BalanceCurrency.USD,
  BalanceCurrency.EUR,
  BalanceCurrency.TRY,
];

const SUPPORTED_TYPES: BalanceTransactionType[] =
  [
    BalanceTransactionType.DEPOSIT,
    BalanceTransactionType.WITHDRAW,
    BalanceTransactionType.TRANSFER,
    BalanceTransactionType.REFUND,
  ];

// =========================
// GET BALANCE HISTORY
// =========================
//
// يعيد الحركات المالية الخاصة بالمستخدم
// المطلوب فقط. لا نعتمد على أي userId قادم
// من الـclient؛ الـcontroller يجب أن يمرر
// req.user.id.
//

export async function getBalanceHistory(
  userId: string,
  role: "ADMIN" | "MANAGER" | "AGENT" | "ACCOUNTANT"
) {
  if (
    typeof userId !== "string" ||
    !userId.trim()
  ) {
    throw new Error(
      "معرف المستخدم مطلوب"
    );
  }

  const cleanUserId =
    userId.trim();

  const user =
    await prisma.user.findUnique({
      where: {
        id: cleanUserId,
      },
      select: {
        id: true,
        isActive: true,
      },
    });

  if (!user) {
    throw new Error(
      "المستخدم غير موجود"
    );
  }

  if (!user.isActive) {
    throw new Error(
      "الحساب معطل"
    );
  }

  return prisma.balanceTransaction.findMany({
    where: {
      ...(role === "ADMIN" || role === "ACCOUNTANT"
        ? {}
        : { userId: cleanUserId }),

      // حماية إضافية من ظهور سجلات
      // قد تكون غير مكتملة من البيانات القديمة.
      OR: [
        {
          currency: {
            in: SUPPORTED_CURRENCIES,
          },
          type: {
            in: SUPPORTED_TYPES,
          },
        },
        {
          currency: null,
        },
      ],
    },

    orderBy: [
      {
        createdAt: "desc",
      },
      {
        id: "desc",
      },
    ],

    select: {
      id: true,
      amount: true,
      type: true,
      currency: true,
      note: true,
      createdAt: true,
      user: {
        select: {
          id: true,
          fullName: true,
          role: true,
        },
      },
    },
  });
}
