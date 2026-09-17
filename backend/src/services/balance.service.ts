import {
  BalanceCurrency,
  Prisma,
  PrismaClient,
} from "@prisma/client";

const prisma = new PrismaClient();

const MAX_BALANCE = new Prisma.Decimal(
  "9999999999999999.99"
);

const SUPPORTED_CURRENCIES: BalanceCurrency[] = [
  BalanceCurrency.USD,
  BalanceCurrency.EUR,
  BalanceCurrency.TRY,
];

function validateCurrency(
  currency: BalanceCurrency
) {
  if (
    !SUPPORTED_CURRENCIES.includes(
      currency
    )
  ) {
    throw new Error(
      "العملة غير مدعومة. العملات المتاحة: USD, EUR, TRY"
    );
  }
}

function validateAmount(
  amount: number
): Prisma.Decimal {
  if (
    typeof amount !== "number" ||
    !Number.isFinite(amount) ||
    amount <= 0
  ) {
    throw new Error(
      "مبلغ الإيداع يجب أن يكون أكبر من صفر"
    );
  }

  const decimalAmount =
    new Prisma.Decimal(
      amount.toString()
    );

  if (
    decimalAmount.decimalPlaces() > 2
  ) {
    throw new Error(
      "مبلغ الإيداع يجب ألا يتجاوز منزلتين عشريتين"
    );
  }

  if (
    decimalAmount.greaterThan(
      MAX_BALANCE
    )
  ) {
    throw new Error(
      "مبلغ الإيداع أكبر من الحد المسموح"
    );
  }

  return decimalAmount;
}

// =========================
// DEPOSIT BALANCE
// =========================

export async function depositBalance(
  userId: string,
  performedById: string,
  amount: number,
  currency: BalanceCurrency,
  note?: string
) {
  if (!userId?.trim()) {
    throw new Error(
      "معرف المستخدم مطلوب"
    );
  }

  if (!performedById?.trim()) {
    throw new Error(
      "معرف منفذ العملية مطلوب"
    );
  }

  validateCurrency(currency);

  const decimalAmount =
    validateAmount(amount);

  const cleanUserId =
    userId.trim();

  const cleanPerformedById =
    performedById.trim();

  const cleanNote =
    typeof note === "string"
      ? note.trim() || null
      : null;

  return prisma.$transaction(
    async (tx) => {
      const existingUser =
        await tx.user.findUnique({
          where: {
            id: cleanUserId,
          },
          select: {
            id: true,
            fullName: true,
            email: true,
            phone: true,
            role: true,
            isActive: true,
            createdAt: true,
            updatedAt: true,
          },
        });

      if (!existingUser) {
        throw new Error(
          "المستخدم غير موجود"
        );
      }

      if (!existingUser.isActive) {
        throw new Error(
          "لا يمكن إضافة رصيد إلى حساب معطل"
        );
      }

      // التحقق من منفذ العملية داخل نفس Transaction.
      const performedBy =
        await tx.user.findUnique({
          where: {
            id: cleanPerformedById,
          },
          select: {
            id: true,
            role: true,
            isActive: true,
          },
        });

      if (!performedBy) {
        throw new Error(
          "منفذ العملية غير موجود"
        );
      }

      if (!performedBy.isActive) {
        throw new Error(
          "لا يمكن تنفيذ العملية من حساب معطل"
        );
      }

      if (
        performedBy.role !== "ADMIN"
      ) {
        throw new Error(
          "ليس لديك صلاحية لتنفيذ إيداع"
        );
      }

      /*
       * التحديث المالي يتم داخل Transaction
       * وبعزل Serializable لمنع حالات السباق.
       */
      const existingBalance =
        await tx.userBalance.findUnique({
          where: {
            userId_currency: {
              userId: cleanUserId,
              currency,
            },
          },
          select: {
            balance: true,
          },
        });

      let userBalance;

      if (existingBalance) {
        const currentBalance =
          new Prisma.Decimal(
            existingBalance.balance
          );

        if (
          currentBalance.lessThan(0)
        ) {
          throw new Error(
            "الرصيد الحالي غير صالح"
          );
        }

        if (
          currentBalance.greaterThan(
            MAX_BALANCE
          )
        ) {
          throw new Error(
            "الرصيد الحالي يتجاوز الحد المسموح"
          );
        }

        const newBalance =
          currentBalance.add(
            decimalAmount
          );

        if (
          newBalance.greaterThan(
            MAX_BALANCE
          )
        ) {
          throw new Error(
            `لا يمكن إضافة المبلغ. رصيد ${currency} النهائي سيتجاوز الحد المسموح`
          );
        }

        userBalance =
          await tx.userBalance.update({
            where: {
              userId_currency: {
                userId: cleanUserId,
                currency,
              },
            },
            data: {
              balance: {
                increment:
                  decimalAmount,
              },
            },
          });
      } else {
        userBalance =
          await tx.userBalance.create({
            data: {
              userId: cleanUserId,
              currency,
              balance: decimalAmount,
            },
          });
      }

      await tx.balanceTransaction.create({
        data: {
          userId: cleanUserId,
          performedById:
            cleanPerformedById,
          amount: decimalAmount,
          type: "DEPOSIT",
          currency,
          note: cleanNote,
        },
      });

      return {
        user: existingUser,
        balance: userBalance,
        currency,
        amount: decimalAmount,
      };
    },
    {
      isolationLevel:
        Prisma.TransactionIsolationLevel.Serializable,
      maxWait: 5000,
      timeout: 10000,
    }
  );
}

// =========================
// GET CURRENT USER BALANCES
// =========================

export async function getUserBalances(
  userId: string
) {
  if (!userId?.trim()) {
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

  const balances =
    await prisma.userBalance.findMany({
      where: {
        userId: cleanUserId,
      },
      select: {
        currency: true,
        balance: true,
      },
      orderBy: {
        currency: "asc",
      },
    });

  const result: Record<
    BalanceCurrency,
    string
  > = {
    USD: "0.00",
    EUR: "0.00",
    TRY: "0.00",
  };

  for (const item of balances) {
    result[item.currency] =
      item.balance.toFixed(2);
  }

  return result;
}
