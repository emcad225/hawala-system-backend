import { PrismaClient, Prisma, BalanceCurrency } from "@prisma/client";

const prisma = new PrismaClient();

type CustomerInput = {
  id?: string;
  name?: string;
  phone?: string;
};

type TransferStatus =
  | "PENDING"
  | "IN_TRANSIT"
  | "ARRIVED_AT_OFFICE"
  | "COMPLETED"
  | "CANCELLED";

async function getOrCreateCustomer(
  tx: Prisma.TransactionClient,
  data: CustomerInput,
  role: "sender" | "receiver"
) {
  if (data.id) {
    const customer = await tx.customer.findUnique({
      where: {
        id: data.id,
      },
    });

    if (!customer) {
      throw new Error(
        `${role === "sender" ? "Sender" : "Receiver"} not found`
      );
    }

    return customer;
  }

  const name = data.name?.trim();
  const phone = data.phone?.trim();

  if (!name) {
    throw new Error(
      `${role === "sender" ? "Sender" : "Receiver"} name is required`
    );
  }

  if (!phone) {
    throw new Error(
      `${role === "sender" ? "Sender" : "Receiver"} phone is required`
    );
  }

  const existingCustomer = await tx.customer.findUnique({
    where: {
      phone,
    },
  });

  if (existingCustomer) {
    if (existingCustomer.fullName !== name) {
      return tx.customer.update({
        where: {
          id: existingCustomer.id,
        },
        data: {
          fullName: name,
        },
      });
    }

    return existingCustomer;
  }

  return tx.customer.create({
    data: {
      fullName: name,
      phone,
      isActive: true,
    },
  });
}


const SUPPORTED_CURRENCIES = [
  BalanceCurrency.USD,
  BalanceCurrency.EUR,
  BalanceCurrency.TRY,
] as const;

function normalizeCurrency(currency: string): BalanceCurrency {
  const value = currency?.trim().toUpperCase();

  if (
    !SUPPORTED_CURRENCIES.includes(
      value as (typeof SUPPORTED_CURRENCIES)[number]
    )
  ) {
    throw new Error(
      "العملة غير مدعومة. العملات المتاحة: USD, EUR, TRY"
    );
  }

  return value as BalanceCurrency;
}

async function recordBalanceTransaction(
  tx: Prisma.TransactionClient,
  data: {
    userId: string;
    performedById: string;
    transferId: string;
    amount: Prisma.Decimal;
    type: "TRANSFER" | "REFUND";
    currency: BalanceCurrency;
    note: string;
  }
) {
  await tx.balanceTransaction.create({
    data: {
      userId: data.userId,
      performedById: data.performedById,
      transferId: data.transferId,
      amount: data.amount,
      type: data.type,
      currency: data.currency,
      note: data.note,
    },
  });
}

async function debitUserCurrencyBalance(
  tx: Prisma.TransactionClient,
  userId: string,
  currency: BalanceCurrency,
  amount: Prisma.Decimal,
  note: string
) {
  if (amount.lessThanOrEqualTo(0)) {
    throw new Error("مبلغ الخصم يجب أن يكون أكبر من صفر");
  }

  // Atomic debit:
  // لا نقرأ الرصيد ثم نكتب قيمة محسوبة، بل نخصم فقط
  // إذا كان الرصيد الحالي كافيًا.
  const result = await tx.userBalance.updateMany({
    where: {
      userId,
      currency,
      balance: {
        gte: amount,
      },
    },
    data: {
      balance: {
        decrement: amount,
      },
    },
  });

  if (result.count !== 1) {
    const balance = await tx.userBalance.findUnique({
      where: {
        userId_currency: {
          userId,
          currency,
        },
      },
      select: {
        balance: true,
      },
    });

    if (!balance) {
      throw new Error(
        `لا يوجد رصيد بعملة ${currency} للمستخدم`
      );
    }

    throw new Error(
      `الرصيد غير كافٍ بعملة ${currency}. الرصيد المتاح: ${new Prisma.Decimal(
        balance.balance
      ).toFixed(2)}`
    );
  }

}

async function creditUserCurrencyBalance(
  tx: Prisma.TransactionClient,
  userId: string,
  currency: BalanceCurrency,
  amount: Prisma.Decimal,
  note: string
) {
  if (amount.lessThanOrEqualTo(0)) {
    throw new Error("مبلغ الإرجاع يجب أن يكون أكبر من صفر");
  }

  const existing = await tx.userBalance.findUnique({
    where: {
      userId_currency: {
        userId,
        currency,
      },
    },
    select: {
      id: true,
    },
  });

  if (!existing) {
    await tx.userBalance.create({
      data: {
        userId,
        currency,
        balance: amount,
      },
    });
  } else {
    await tx.userBalance.update({
      where: {
        userId_currency: {
          userId,
          currency,
        },
      },
      data: {
        balance: {
          increment: amount,
        },
      },
    });
  }

}

function validateMoney(
  value: number,
  fieldName: string,
  maxDecimalPlaces: number
) {
  if (!Number.isFinite(value) || value < 0) {
    throw new Error(`${fieldName} غير صالح`);
  }

  const decimal = new Prisma.Decimal(
    value.toString()
  );

  if (
    decimal.decimalPlaces() > maxDecimalPlaces
  ) {
    throw new Error(
      `${fieldName} يجب ألا يتجاوز ${maxDecimalPlaces} منازل عشرية`
    );
  }

  if (
    decimal.greaterThan(
      "9999999999999999.99"
    )
  ) {
    throw new Error(
      `${fieldName} أكبر من الحد المسموح`
    );
  }

  return decimal;
}


function cryptoRandomDigits() {
  const value = Math.floor(
    1000 + Math.random() * 9000
  );

  return value.toString();
}

// =========================
// DELIVERY METHOD
// =========================

type DeliveryMethod = "CASH" | "VODAFONE_CASH";

function normalizeDeliveryMethod(value?: string): DeliveryMethod {
  const method = value?.trim().toUpperCase() || "CASH";

  if (method !== "CASH" && method !== "VODAFONE_CASH") {
    throw new Error("طريقة الاستلام غير مدعومة");
  }

  return method;
}

function normalizeWalletPhone(value?: string): string | null {
  const phone = value?.trim() || "";

  if (!phone) {
    return null;
  }

  const normalized = phone.replace(/\s|-/g, "");

  if (!/^01[0-2,5]\d{8}$/.test(normalized)) {
    throw new Error("رقم محفظة Vodafone Cash غير صالح. استخدم رقمًا مصريًا من 11 رقمًا");
  }

  return normalized;
}

// =========================
// CREATE TRANSFER
// =========================

export async function createTransfer(data: {
  senderId?: string;
  receiverId?: string;
  senderName?: string;
  senderPhone?: string;
  receiverName?: string;
  receiverPhone?: string;
  amount: number;
  fee: number;
  exchangeRate: number;
  currency: string;
  notes?: string;
  deliveryMethod?: string;
  walletPhone?: string;
  deliveryOfficeId: string;
  createdById: string;
}) {
  return prisma.$transaction(
    async (tx) => {
      const currency = normalizeCurrency(
        data.currency
      );

      const deliveryMethod = normalizeDeliveryMethod(
        data.deliveryMethod
      );

      const walletPhone = normalizeWalletPhone(
        data.walletPhone
      );

      if (!Number.isFinite(data.amount) || data.amount <= 0) {
        throw new Error(
          "Transfer amount must be greater than zero"
        );
      }

      if (!Number.isFinite(data.fee) || data.fee < 0) {
        throw new Error("Fee cannot be negative");
      }

      if (
        !Number.isFinite(data.exchangeRate) ||
        data.exchangeRate <= 0
      ) {
        throw new Error(
          "Exchange rate must be greater than zero"
        );
      }

      if (!data.deliveryOfficeId?.trim()) {
        throw new Error("Delivery office is required");
      }

      const transferAmount =
        validateMoney(
          data.amount,
          "المبلغ",
          2
        );

      const feeAmount =
        validateMoney(
          data.fee,
          "العمولة",
          2
        );

      const exchangeRate =
        validateMoney(
          data.exchangeRate,
          "سعر الصرف",
          6
        );

      if (exchangeRate.lessThanOrEqualTo(0)) {
        throw new Error(
          "سعر الصرف يجب أن يكون أكبر من صفر"
        );
      }

      const agent = await tx.user.findUnique({
        where: {
          id: data.createdById,
        },
        select: {
          id: true,
          fullName: true,
          email: true,
          phone: true,
          role: true,
          isActive: true,
        },
      });

      if (!agent) {
        throw new Error("Agent not found");
      }

      if (!agent.isActive) {
        throw new Error(
          "لا يمكن إنشاء حوالة من حساب معطل"
        );
      }

      const sender = await getOrCreateCustomer(
        tx,
        {
          id: data.senderId,
          name: data.senderName,
          phone: data.senderPhone,
        },
        "sender"
      );

      if (!sender.isActive) {
        throw new Error(
          "المرسل غير نشط"
        );
      }

      const receiver = await getOrCreateCustomer(
        tx,
        {
          id: data.receiverId,
          name:
            data.receiverName?.trim() ||
            (deliveryMethod === "VODAFONE_CASH"
              ? "Vodafone Cash"
              : undefined),
          phone:
            data.receiverPhone?.trim() ||
            (deliveryMethod === "VODAFONE_CASH"
              ? walletPhone || undefined
              : undefined),
        },
        "receiver"
      );

      if (!receiver.isActive) {
        throw new Error(
          "المستلم غير نشط"
        );
      }

      if (sender.id === receiver.id) {
        throw new Error(
          "Sender and receiver cannot be the same customer"
        );
      }

      const deliveryOffice =
        await tx.deliveryOffice.findUnique({
          where: {
            id: data.deliveryOfficeId,
          },
          select: {
            id: true,
            name: true,
            address: true,
            phone: true,
            isActive: true,
            city: {
              select: {
                country: {
                  select: {
                    code: true,
                    name: true,
                  },
                },
              },
            },
          },
        });

      if (!deliveryOffice) {
        throw new Error(
          "Delivery office not found"
        );
      }

      if (!deliveryOffice.isActive) {
        throw new Error(
          "Delivery office is not active"
        );
      }

      const isEgypt =
        deliveryOffice.city.country.code.trim().toUpperCase() === "EG";

      if (deliveryMethod === "VODAFONE_CASH" && !isEgypt) {
        throw new Error(
          "Vodafone Cash متاحة فقط للحوالات إلى مصر"
        );
      }

      if (deliveryMethod === "VODAFONE_CASH" && !walletPhone) {
        throw new Error(
          "رقم محفظة Vodafone Cash مطلوب عند اختيار طريقة الاستلام هذه"
        );
      }

      const finalWalletPhone =
        deliveryMethod === "VODAFONE_CASH"
          ? walletPhone
          : null;

      const totalAmount =
        transferAmount.add(feeAmount);

      const reference =
        `TR-${Date.now()}-${cryptoRandomDigits()}`;

      // خصم ذري وآمن من رصيد نفس العملة.
      await debitUserCurrencyBalance(
        tx,
        data.createdById,
        currency,
        transferAmount,
        `Transfer ${reference} - ${transferAmount.toFixed(
          2
        )} ${currency}`
      );

      const transfer =
        await tx.transfer.create({
          data: {
            reference,
            senderId: sender.id,
            receiverId: receiver.id,
            createdById: data.createdById,
            deliveryOfficeId:
              data.deliveryOfficeId,
            amount: transferAmount,
            fee: feeAmount,
            exchangeRate,
            totalAmount,
            currency,
            notes:
              data.notes?.trim() || null,
            deliveryMethod,
            walletPhone: finalWalletPhone,
            status: "PENDING",
          },
          include: {
            sender: {
              select: {
                id: true,
                fullName: true,
                phone: true,
                nationalId: true,
              },
            },
            receiver: {
              select: {
                id: true,
                fullName: true,
                phone: true,
                nationalId: true,
              },
            },
            deliveryOffice: true,
            createdBy: {
              select: {
                id: true,
                fullName: true,
                email: true,
                phone: true,
                role: true,
              },
            },
          },
        });

      // تسجيل حركة الخصم بعد إنشاء الحوالة
      // حتى ترتبط الحركة بالحوالة وبالمستخدم المنفذ.
      await recordBalanceTransaction(tx, {
        userId: data.createdById,
        performedById: data.createdById,
        transferId: transfer.id,
        amount: transferAmount,
        type: "TRANSFER",
        currency,
        note: `Transfer ${reference} - ${transferAmount.toFixed(
          2
        )} ${currency}`,
      });

      await tx.transferHistory.create({
        data: {
          transferId: transfer.id,
          userId: data.createdById,
          action: "CREATED",
          note: `Transfer ${transfer.reference} created`,
        },
      });

      return transfer;
    },
    {
      isolationLevel:
        Prisma.TransactionIsolationLevel.Serializable,
    }
  );
}
// =========================
// GET ALL TRANSFERS
// =========================

export async function getTransfers() {
  return prisma.transfer.findMany({
    include: {
      sender: {
        select: {
          id: true,
          fullName: true,
          phone: true,
          nationalId: true,
        },
      },

      receiver: {
        select: {
          id: true,
          fullName: true,
          phone: true,
          nationalId: true,
        },
      },

      deliveryOffice: {
        include: {
          city: {
            include: {
              country: true,
            },
          },
        },
      },

      createdBy: {
        select: {
          id: true,
          fullName: true,
          email: true,
          phone: true,
          role: true,
        },
      },

      dispatchedBy: {
        select: {
          id: true,
          fullName: true,
          role: true,
        },
      },

      arrivedAtOfficeBy: {
        select: {
          id: true,
          fullName: true,
          role: true,
        },
      },

      receivedBy: {
        select: {
          id: true,
          fullName: true,
          role: true,
        },
      },

      verifiedBy: {
        select: {
          id: true,
          fullName: true,
          role: true,
        },
      },

      history: {
        include: {
          user: {
            select: {
              id: true,
              fullName: true,
              role: true,
            },
          },
        },
        orderBy: {
          createdAt: "asc",
        },
      },
    },

    orderBy: {
      createdAt: "desc",
    },
  });
}
// =========================
// GET TRANSFER BY REFERENCE
// =========================

export async function getTransferByReference(
  reference: string
) {
  return prisma.transfer.findUnique({
    where: {
      reference: reference.trim(),
    },

    include: {
      sender: {
        select: {
          id: true,
          fullName: true,
          phone: true,
          nationalId: true,
        },
      },

      receiver: {
        select: {
          id: true,
          fullName: true,
          phone: true,
          nationalId: true,
        },
      },

      deliveryOffice: true,

      createdBy: {
        select: {
          id: true,
          fullName: true,
          email: true,
          phone: true,
          role: true,
        },
      },

      dispatchedBy: {
        select: {
          id: true,
          fullName: true,
          role: true,
        },
      },

      arrivedAtOfficeBy: {
        select: {
          id: true,
          fullName: true,
          role: true,
        },
      },

      receivedBy: {
        select: {
          id: true,
          fullName: true,
          role: true,
        },
      },

      verifiedBy: {
        select: {
          id: true,
          fullName: true,
          role: true,
        },
      },

      history: {
        include: {
          user: {
            select: {
              id: true,
              fullName: true,
              role: true,
            },
          },
        },

        orderBy: {
          createdAt: "asc",
        },
      },
    },
  });
}

// =========================
// ADMIN UPDATE TRANSFER
// =========================

export async function updateTransferByAdmin(
  id: string,
  data: {
    senderName?: unknown;
    senderPhone?: unknown;
    receiverName?: unknown;
    receiverPhone?: unknown;
    amount?: unknown;
    fee?: unknown;
    exchangeRate?: unknown;
    currency?: unknown;
    notes?: unknown;
    deliveryMethod?: unknown;
    walletPhone?: unknown;
    deliveryOfficeId?: unknown;
  },
  adminId: string
) {
  const cleanId = id.trim();

  if (!cleanId) {
    throw new Error("معرف الحوالة مطلوب");
  }

  if (!adminId?.trim()) {
    throw new Error("معرف المسؤول مطلوب");
  }

  return prisma.$transaction(
    async (tx) => {
      const transfer =
        await tx.transfer.findUnique({
          where: { id: cleanId },
          include: {
            sender: true,
            receiver: true,
          },
        });

      if (!transfer) {
        throw new Error("الحوالة غير موجودة");
      }

      if (
        transfer.status === "COMPLETED" ||
        transfer.status === "CANCELLED"
      ) {
        throw new Error(
          "لا يمكن تعديل حوالة مكتملة أو ملغاة"
        );
      }

      const hasSenderName =
        data.senderName !== undefined;
      const hasSenderPhone =
        data.senderPhone !== undefined;
      const hasReceiverName =
        data.receiverName !== undefined;
      const hasReceiverPhone =
        data.receiverPhone !== undefined;
      const hasAmount =
        data.amount !== undefined;
      const hasFee =
        data.fee !== undefined;
      const hasExchangeRate =
        data.exchangeRate !== undefined;
      const hasCurrency =
        data.currency !== undefined;
      const hasNotes =
        data.notes !== undefined;
      const hasDeliveryMethod =
        data.deliveryMethod !== undefined;
      const hasWalletPhone =
        data.walletPhone !== undefined;
      const hasDeliveryOffice =
        data.deliveryOfficeId !== undefined;

      const senderName =
        hasSenderName &&
        typeof data.senderName === "string"
          ? data.senderName.trim()
          : transfer.sender.fullName;

      const senderPhone =
        hasSenderPhone &&
        typeof data.senderPhone === "string"
          ? data.senderPhone.trim()
          : transfer.sender.phone;

      const receiverName =
        hasReceiverName &&
        typeof data.receiverName === "string"
          ? data.receiverName.trim()
          : transfer.receiver.fullName;

      const receiverPhone =
        hasReceiverPhone &&
        typeof data.receiverPhone === "string"
          ? data.receiverPhone.trim()
          : transfer.receiver.phone;

      if (!senderName) {
        throw new Error("اسم المرسل مطلوب");
      }

      if (!senderPhone) {
        throw new Error("هاتف المرسل مطلوب");
      }

      if (!receiverName) {
        throw new Error("اسم المستلم مطلوب");
      }

      if (!receiverPhone) {
        throw new Error("هاتف المستلم مطلوب");
      }

      // منع تعارض أرقام الهاتف مع عميل آخر.
      if (
        senderPhone !== transfer.sender.phone
      ) {
        const existingSender =
          await tx.customer.findUnique({
            where: {
              phone: senderPhone,
            },
            select: {
              id: true,
            },
          });

        if (
          existingSender &&
          existingSender.id !== transfer.sender.id
        ) {
          throw new Error(
            "رقم هاتف المرسل مستخدم لعميل آخر"
          );
        }
      }

      if (
        receiverPhone !== transfer.receiver.phone
      ) {
        const existingReceiver =
          await tx.customer.findUnique({
            where: {
              phone: receiverPhone,
            },
            select: {
              id: true,
            },
          });

        if (
          existingReceiver &&
          existingReceiver.id !== transfer.receiver.id
        ) {
          throw new Error(
            "رقم هاتف المستلم مستخدم لعميل آخر"
          );
        }
      }

      if (
        senderPhone === receiverPhone &&
        transfer.sender.id !== transfer.receiver.id
      ) {
        throw new Error(
          "لا يمكن أن يكون رقم هاتف المرسل والمستلم متطابقًا"
        );
      }

      // البيانات المالية الحالية.
      const oldAmount = new Prisma.Decimal(
        transfer.amount
      );
      const oldFee = new Prisma.Decimal(
        transfer.fee
      );
      const oldExchangeRate =
        new Prisma.Decimal(
          transfer.exchangeRate
        );
      const oldCurrency = normalizeCurrency(
        transfer.currency
      );

      const newAmount =
        hasAmount &&
        data.amount !== null &&
        data.amount !== ""
          ? validateMoney(
              Number(data.amount),
              "المبلغ",
              2
            )
          : oldAmount;

      const newFee =
        hasFee &&
        data.fee !== null &&
        data.fee !== ""
          ? validateMoney(
              Number(data.fee),
              "العمولة",
              2
            )
          : oldFee;

      const newExchangeRate =
        hasExchangeRate &&
        data.exchangeRate !== null &&
        data.exchangeRate !== ""
          ? validateMoney(
              Number(data.exchangeRate),
              "سعر الصرف",
              6
            )
          : oldExchangeRate;

      if (newAmount.lessThanOrEqualTo(0)) {
        throw new Error(
          "المبلغ يجب أن يكون أكبر من صفر"
        );
      }

      if (newExchangeRate.lessThanOrEqualTo(0)) {
        throw new Error(
          "سعر الصرف يجب أن يكون أكبر من صفر"
        );
      }

      const newCurrency =
        hasCurrency &&
        typeof data.currency === "string" &&
        data.currency.trim()
          ? normalizeCurrency(data.currency)
          : oldCurrency;

      const newDeliveryMethod =
        hasDeliveryMethod &&
        typeof data.deliveryMethod === "string"
          ? normalizeDeliveryMethod(data.deliveryMethod)
          : transfer.deliveryMethod;

      const requestedWalletPhone =
        hasWalletPhone &&
        typeof data.walletPhone === "string"
          ? normalizeWalletPhone(data.walletPhone)
          : transfer.walletPhone;

      const newDeliveryOfficeId =
        hasDeliveryOffice &&
        typeof data.deliveryOfficeId === "string" &&
        data.deliveryOfficeId.trim()
          ? data.deliveryOfficeId.trim()
          : transfer.deliveryOfficeId;

      if (
        hasDeliveryOffice &&
        typeof data.deliveryOfficeId !== "string"
      ) {
        throw new Error(
          "معرف مكتب التسليم غير صالح"
        );
      }

      const deliveryOffice =
        await tx.deliveryOffice.findUnique({
          where: {
            id: newDeliveryOfficeId,
          },
          select: {
            id: true,
            name: true,
            address: true,
            phone: true,
            isActive: true,
            city: {
              select: {
                country: {
                  select: {
                    code: true,
                    name: true,
                  },
                },
              },
            },
          },
        });

      if (!deliveryOffice) {
        throw new Error("مكتب التسليم غير موجود");
      }

      if (!deliveryOffice.isActive) {
        throw new Error("مكتب التسليم غير فعال");
      }

      const isNewDeliveryOfficeEgypt =
        deliveryOffice.city.country.code.trim().toUpperCase() === "EG";

      if (
        newDeliveryMethod === "VODAFONE_CASH" &&
        !isNewDeliveryOfficeEgypt
      ) {
        throw new Error(
          "Vodafone Cash متاحة فقط للحوالات إلى مصر"
        );
      }

      if (
        newDeliveryMethod === "VODAFONE_CASH" &&
        !requestedWalletPhone
      ) {
        throw new Error(
          "رقم محفظة Vodafone Cash مطلوب عند اختيار طريقة الاستلام هذه"
        );
      }

      const finalUpdatedWalletPhone =
        newDeliveryMethod === "VODAFONE_CASH"
          ? requestedWalletPhone
          : null;

      const financialChanged =
        !oldAmount.eq(newAmount) ||
        !oldFee.eq(newFee) ||
        !oldExchangeRate.eq(
          newExchangeRate
        ) ||
        oldCurrency !== newCurrency;

      const deliveryOfficeChanged =
        transfer.deliveryOfficeId !==
        newDeliveryOfficeId;

      // بعد إرسال الحوالة نمنع تعديل البيانات المالية،
      // لكن نسمح للمسؤول بتصحيح مكتب التسليم ما دامت
      // الحوالة لم تصبح COMPLETED أو CANCELLED.
      if (
        transfer.status !== "PENDING" &&
        financialChanged
      ) {
        throw new Error(
          "بعد إرسال الحوالة يمكن تعديل الأسماء والهواتف والملاحظات ومكتب التسليم فقط"
        );
      }

      // عند تصحيح مكتب التسليم بعد تسجيل الوصول:
      // نعيد الحوالة إلى IN_TRANSIT لأن المكتب الجديد لم يستلمها بعد.
      // كما نلغي أي تحقق هوية تم قبل التصحيح، ويجب إعادة التحقق في المكتب الجديد.
      const resetArrivalState =
        transfer.status === "ARRIVED_AT_OFFICE" &&
        deliveryOfficeChanged;

      // =========================
      // BALANCE ADJUSTMENT
      // =========================
      // عند تعديل مبلغ/عملة حوالة PENDING:
      // 1) نعيد المبلغ القديم.
      // 2) نخصم المبلغ الجديد.
      // 3) نسجل الحركتين وربطهما بالحوالة.
      const amountOrCurrencyChanged =
        !oldAmount.eq(newAmount) ||
        oldCurrency !== newCurrency;

      if (
        transfer.status === "PENDING" &&
        amountOrCurrencyChanged
      ) {
        await creditUserCurrencyBalance(
          tx,
          transfer.createdById,
          oldCurrency,
          oldAmount,
          `إعادة مبلغ الحوالة قبل التعديل ${transfer.reference}`
        );

        await recordBalanceTransaction(
          tx,
          {
            userId:
              transfer.createdById,
            performedById: adminId,
            transferId: transfer.id,
            amount: oldAmount,
            type: "REFUND",
            currency: oldCurrency,
            note:
              `إعادة مبلغ الحوالة قبل التعديل ${transfer.reference} - ${oldAmount.toFixed(2)} ${oldCurrency}`,
          }
        );

        await debitUserCurrencyBalance(
          tx,
          transfer.createdById,
          newCurrency,
          newAmount,
          `خصم مبلغ الحوالة بعد التعديل ${transfer.reference}`
        );

        await recordBalanceTransaction(
          tx,
          {
            userId:
              transfer.createdById,
            performedById: adminId,
            transferId: transfer.id,
            amount: newAmount,
            type: "TRANSFER",
            currency: newCurrency,
            note:
              `خصم مبلغ الحوالة بعد التعديل ${transfer.reference} - ${newAmount.toFixed(2)} ${newCurrency}`,
          }
        );
      }

      // =========================
      // UPDATE CUSTOMERS
      // =========================

      const senderChanged =
        senderName !== transfer.sender.fullName ||
        senderPhone !== transfer.sender.phone;

      if (senderChanged) {
        await tx.customer.update({
          where: {
            id: transfer.sender.id,
          },
          data: {
            fullName: senderName,
            phone: senderPhone,
          },
        });
      }

      const receiverChanged =
        receiverName !== transfer.receiver.fullName ||
        receiverPhone !== transfer.receiver.phone;

      if (receiverChanged) {
        await tx.customer.update({
          where: {
            id: transfer.receiver.id,
          },
          data: {
            fullName: receiverName,
            phone: receiverPhone,
          },
        });
      }

      const newNotes =
        hasNotes &&
        typeof data.notes === "string"
          ? data.notes.trim() || null
          : transfer.notes;

      // =========================
      // UPDATE TRANSFER
      // =========================

      await tx.transfer.update({
        where: {
          id: transfer.id,
        },
        data: {
          amount: newAmount,
          fee: newFee,
          exchangeRate: newExchangeRate,
          totalAmount:
            newAmount.add(newFee),
          currency: newCurrency,
          notes: newNotes,
          deliveryMethod: newDeliveryMethod,
          walletPhone: finalUpdatedWalletPhone,
          deliveryOfficeId:
            newDeliveryOfficeId,
          ...(resetArrivalState
            ? {
                status: "IN_TRANSIT",
                arrivedAtOfficeAt: null,
                arrivedAtOfficeById: null,
                receiverIdentityVerified: false,
                receiverIdentityVerifiedAt: null,
                receiverIdentityVerifiedById: null,
                receiverIdDocumentUrl: null,
                receivedAt: null,
                receivedById: null,
              }
            : {}),
        },
      });

      // =========================
      // HISTORY
      // =========================

      await tx.transferHistory.create({
        data: {
          transferId: transfer.id,
          userId: adminId,
          action: "UPDATED",
          note:
            `تم تعديل الحوالة ${transfer.reference} بواسطة المسؤول` +
            (financialChanged
              ? " مع تعديل بيانات مالية."
              : " (بيانات تعريفية/ملاحظات).") +
            (deliveryOfficeChanged
              ? ` تم تغيير مكتب التسليم إلى ${deliveryOffice.name}.`
              : "") +
            (resetArrivalState
              ? " وتمت إعادة الحالة إلى IN_TRANSIT لإعادة الاستلام والتحقق في المكتب الجديد."
              : ""),
        },
      });

      // إعادة البيانات كاملة للواجهة.
      return tx.transfer.findUnique({
        where: {
          id: transfer.id,
        },
        include: {
          sender: {
            select: {
              id: true,
              fullName: true,
              phone: true,
              nationalId: true,
            },
          },
          receiver: {
            select: {
              id: true,
              fullName: true,
              phone: true,
              nationalId: true,
            },
          },
          deliveryOffice: {
            include: {
              city: {
                include: {
                  country: true,
                },
              },
            },
          },
          createdBy: {
            select: {
              id: true,
              fullName: true,
              email: true,
              phone: true,
              role: true,
            },
          },
          history: {
            include: {
              user: {
                select: {
                  id: true,
                  fullName: true,
                  role: true,
                },
              },
            },
            orderBy: {
              createdAt: "asc",
            },
          },
        },
      });
    },
    {
      isolationLevel:
        Prisma.TransactionIsolationLevel.Serializable,
    }
  );
}

// =========================
// DISPATCH TRANSFER
// PENDING -> IN_TRANSIT
// =========================

export async function dispatchTransfer(
  id: string,
  userId: string
) {
  return prisma.$transaction(
    async (tx) => {
      const transfer =
        await tx.transfer.findUnique({
          where: { id },
          select: {
            id: true,
            reference: true,
            status: true,
          },
        });

      if (!transfer) {
        throw new Error("Transfer not found");
      }

      const updated =
        await tx.transfer.updateMany({
          where: {
            id,
            status: "PENDING",
          },
          data: {
            status: "IN_TRANSIT",
            dispatchedAt: new Date(),
            dispatchedById: userId,
          },
        });

      if (updated.count !== 1) {
        throw new Error(
          `Cannot dispatch transfer from status ${transfer.status}`
        );
      }

      await tx.transferHistory.create({
        data: {
          transferId: id,
          userId,
          action: "DISPATCHED",
          note: `Transfer ${transfer.reference} dispatched to delivery office`,
        },
      });

      return tx.transfer.findUnique({
        where: { id },
        include: {
          deliveryOffice: true,
        },
      });
    },
    {
      isolationLevel:
        Prisma.TransactionIsolationLevel.Serializable,
    }
  );
}

// =========================
// MARK AS ARRIVED
// IN_TRANSIT -> ARRIVED_AT_OFFICE
// =========================

export async function markTransferArrived(
  id: string,
  userId: string
) {
  return prisma.$transaction(
    async (tx) => {
      const transfer =
        await tx.transfer.findUnique({
          where: { id },
          select: {
            id: true,
            reference: true,
            status: true,
            deliveryOffice: {
              select: {
                name: true,
              },
            },
          },
        });

      if (!transfer) {
        throw new Error("Transfer not found");
      }

      const updated =
        await tx.transfer.updateMany({
          where: {
            id,
            status: "IN_TRANSIT",
          },
          data: {
            status: "ARRIVED_AT_OFFICE",
            arrivedAtOfficeAt: new Date(),
            arrivedAtOfficeById: userId,
          },
        });

      if (updated.count !== 1) {
        throw new Error(
          `Cannot mark transfer as arrived from status ${transfer.status}`
        );
      }

      await tx.transferHistory.create({
        data: {
          transferId: id,
          userId,
          action: "ARRIVED_AT_OFFICE",
          note: `Transfer ${transfer.reference} arrived at ${transfer.deliveryOffice.name}`,
        },
      });

      return tx.transfer.findUnique({
        where: { id },
        include: {
          deliveryOffice: true,
        },
      });
    },
    {
      isolationLevel:
        Prisma.TransactionIsolationLevel.Serializable,
    }
  );
}

// =========================
// VERIFY RECEIVER IDENTITY
// =========================

export async function verifyReceiverIdentity(
  id: string,
  userId: string,
  documentUrl: string
) {
  if (!documentUrl?.trim()) {
    throw new Error(
      "Receiver identity document is required"
    );
  }

  return prisma.$transaction(
    async (tx) => {
      const transfer =
        await tx.transfer.findUnique({
          where: { id },
          select: {
            id: true,
            reference: true,
            status: true,
            receiverIdentityVerified: true,
            receiver: {
              select: {
                id: true,
                fullName: true,
                phone: true,
                nationalId: true,
              },
            },
            deliveryOffice: true,
          },
        });

      if (!transfer) {
        throw new Error("Transfer not found");
      }

      if (
        transfer.status !==
        "ARRIVED_AT_OFFICE"
      ) {
        throw new Error(
          "Transfer must arrive at office before identity verification"
        );
      }

      if (transfer.receiverIdentityVerified) {
        throw new Error(
          "Receiver identity is already verified"
        );
      }

      const updated =
        await tx.transfer.updateMany({
          where: {
            id,
            status: "ARRIVED_AT_OFFICE",
            receiverIdentityVerified: false,
          },
          data: {
            receiverIdDocumentUrl:
              documentUrl.trim(),
            receiverIdentityVerified: true,
            receiverIdentityVerifiedAt:
              new Date(),
            receiverIdentityVerifiedById:
              userId,
          },
        });

      if (updated.count !== 1) {
        throw new Error(
          "تعذر تسجيل التحقق من هوية المستلم"
        );
      }

      await tx.transferHistory.create({
        data: {
          transferId: transfer.id,
          userId,
          action: "IDENTITY_VERIFIED",
          note: `Receiver identity verified for transfer ${transfer.reference}`,
        },
      });

      return tx.transfer.findUnique({
        where: { id },
        include: {
          receiver: true,
          deliveryOffice: true,
        },
      });
    },
    {
      isolationLevel:
        Prisma.TransactionIsolationLevel.Serializable,
    }
  );
}

// =========================
// UPDATE STATUS
// =========================

export async function updateTransferStatus(
  id: string,
  status: TransferStatus,
  userId: string
) {
  return prisma.$transaction(
    async (tx) => {
      const transfer =
        await tx.transfer.findUnique({
          where: { id },
          select: {
            id: true,
            reference: true,
            status: true,
            amount: true,
            currency: true,
            createdById: true,
            receiverIdentityVerified:
              true,
          },
        });

      if (!transfer) {
        throw new Error(
          "Transfer not found"
        );
      }

      if (status === transfer.status) {
        throw new Error(
          "Transfer already has this status"
        );
      }

      // =========================
      // COMPLETED
      // =========================

      if (status === "COMPLETED") {
        if (
          transfer.status !==
          "ARRIVED_AT_OFFICE"
        ) {
          throw new Error(
            "Transfer must arrive at office before completion"
          );
        }

        if (
          !transfer.receiverIdentityVerified
        ) {
          throw new Error(
            "Receiver identity must be verified before completing the transfer"
          );
        }

        const updated =
          await tx.transfer.updateMany({
            where: {
              id,
              status: "ARRIVED_AT_OFFICE",
              receiverIdentityVerified:
                true,
            },
            data: {
              status: "COMPLETED",
              receivedAt: new Date(),
              receivedById: userId,
            },
          });

        if (updated.count !== 1) {
          throw new Error(
            "تعذر إتمام الحوالة لأن حالتها تغيرت"
          );
        }

        await tx.transferHistory.create({
          data: {
            transferId: id,
            userId,
            action: "DELIVERED",
            note: `Transfer ${transfer.reference} delivered to receiver`,
          },
        });

        return tx.transfer.findUnique({
          where: { id },
        });
      }

      // =========================
      // CANCELLED + REFUND
      // =========================

      if (status === "CANCELLED") {
        if (
          transfer.status === "COMPLETED"
        ) {
          throw new Error(
            "Completed transfer cannot be cancelled"
          );
        }

        const currency =
          normalizeCurrency(
            transfer.currency
          );

        // أولًا نغير الحالة بشكل ذري.
        // هذا يمنع طلبين متزامنين من تنفيذ REFUND مرتين.
        const cancelled =
          await tx.transfer.updateMany({
            where: {
              id,
              status: {
                in: [
                  "PENDING",
                  "IN_TRANSIT",
                  "ARRIVED_AT_OFFICE",
                ],
              },
            },
            data: {
              status: "CANCELLED",
            },
          });

        if (cancelled.count !== 1) {
          throw new Error(
            "تعذر إلغاء الحوالة. قد تكون حالتها تغيرت بالفعل."
          );
        }

        await creditUserCurrencyBalance(
          tx,
          transfer.createdById,
          currency,
          new Prisma.Decimal(
            transfer.amount
          ),
          `Refund cancelled transfer ${transfer.reference} - ${transfer.amount.toString()} ${currency}`
        );

        // تسجيل حركة الاسترداد وربطها بالحوالة
        // وتسجيل المستخدم الذي نفذ الإلغاء.
        await recordBalanceTransaction(tx, {
          userId: transfer.createdById,
          performedById: userId,
          transferId: transfer.id,
          amount: new Prisma.Decimal(
            transfer.amount
          ),
          type: "REFUND",
          currency,
          note: `Refund cancelled transfer ${transfer.reference} - ${transfer.amount.toString()} ${currency}`,
        });

        await tx.transferHistory.create({
          data: {
            transferId: id,
            userId,
            action: "CANCELLED",
            note: `Transfer ${transfer.reference} cancelled and amount refunded`,
          },
        });

        return tx.transfer.findUnique({
          where: { id },
        });
      }

      if (status === "PENDING") {
        throw new Error(
          "PENDING status cannot be set manually"
        );
      }

      if (status === "IN_TRANSIT") {
        throw new Error(
          "Use dispatchTransfer to move transfer to IN_TRANSIT"
        );
      }

      if (
        status === "ARRIVED_AT_OFFICE"
      ) {
        throw new Error(
          "Use markTransferArrived to move transfer to ARRIVED_AT_OFFICE"
        );
      }

      throw new Error(
        "حالة الحوالة غير مدعومة"
      );
    },
    {
      isolationLevel:
        Prisma.TransactionIsolationLevel.Serializable,
    }
  );
}

