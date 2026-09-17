import {
  Prisma,
  PrismaClient,
  Role,
} from "@prisma/client";
import bcrypt from "bcrypt";

const prisma = new PrismaClient();

const MIN_PASSWORD_LENGTH = 8;

const userSelect = {
  id: true,
  fullName: true,
  email: true,
  phone: true,
  role: true,
  isActive: true,

  balances: {
    select: {
      currency: true,
      balance: true,
    },
  },

  deliveryOfficeId: true,

  deliveryOffice: {
    select: {
      id: true,
      name: true,
      address: true,
      phone: true,
      isActive: true,

      city: {
        select: {
          id: true,
          name: true,
          countryId: true,
          country: {
            select: {
              id: true,
              name: true,
              code: true,
            },
          },
        },
      },
    },
  },

  createdAt: true,
  updatedAt: true,
} satisfies Prisma.UserSelect;

// =========================
// HELPERS
// =========================

function normalizeRequiredString(
  value: unknown,
  fieldName: string
): string {
  if (
    typeof value !== "string" ||
    !value.trim()
  ) {
    throw new Error(
      `${fieldName} مطلوب`
    );
  }

  return value.trim();
}

function normalizeOptionalString(
  value:
    | string
    | null
    | undefined
): string | undefined {
  if (
    value === null ||
    value === undefined
  ) {
    return undefined;
  }

  const normalized = value.trim();

  return normalized || undefined;
}

function normalizeEmail(
  value: unknown
): string {
  const email =
    normalizeRequiredString(
      value,
      "البريد الإلكتروني"
    ).toLowerCase();

  if (
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(
      email
    )
  ) {
    throw new Error(
      "البريد الإلكتروني غير صالح"
    );
  }

  return email;
}

function normalizePhone(
  value: unknown
): string {
  const phone =
    normalizeRequiredString(
      value,
      "رقم الهاتف"
    );

  if (
    phone.length < 5 ||
    phone.length > 30
  ) {
    throw new Error(
      "رقم الهاتف غير صالح"
    );
  }

  return phone;
}

function validatePassword(
  password: unknown
): string {
  if (
    typeof password !== "string" ||
    password.length <
      MIN_PASSWORD_LENGTH
  ) {
    throw new Error(
      `كلمة المرور يجب أن تكون ${MIN_PASSWORD_LENGTH} أحرف على الأقل`
    );
  }

  if (password.length > 200) {
    throw new Error(
      "كلمة المرور طويلة جدًا"
    );
  }

  return password;
}

function normalizeDeliveryOfficeId(
  value:
    | string
    | null
    | undefined
): string | undefined {
  return normalizeOptionalString(
    value
  );
}

function normalizeCityId(
  value:
    | string
    | null
    | undefined
): string | undefined {
  return normalizeOptionalString(
    value
  );
}

function normalizeOfficeAddress(
  value:
    | string
    | null
    | undefined
): string | undefined {
  return normalizeOptionalString(
    value
  );
}

function validateRole(
  role: Role
): Role {
  if (
    !Object.values(Role).includes(
      role
    )
  ) {
    throw new Error(
      "الدور المحدد غير صالح"
    );
  }

  return role;
}

function roleNeedsOffice(
  role: Role
): boolean {
  return (
    role === Role.AGENT ||
    role === Role.MANAGER
  );
}

// =========================
// DELIVERY OFFICE HELPERS
// =========================

async function validateCity(
  cityId: string,
  tx: Prisma.TransactionClient | PrismaClient = prisma
) {
  const city =
    await tx.city.findUnique({
      where: {
        id: cityId,
      },
      select: {
        id: true,
        name: true,
        isActive: true,
      },
    });

  if (!city) {
    throw new Error(
      "المدينة غير موجودة"
    );
  }

  if (!city.isActive) {
    throw new Error(
      "لا يمكن ربط المستخدم بمدينة معطلة"
    );
  }

  return city;
}

async function validateDeliveryOffice(
  deliveryOfficeId:
    | string
    | undefined,
  role: Role,
  tx: Prisma.TransactionClient | PrismaClient = prisma
) {
  if (!deliveryOfficeId) {
    if (roleNeedsOffice(role)) {
      throw new Error(
        "مكتب التسليم مطلوب لهذا الدور"
      );
    }

    return;
  }

  const office =
    await tx.deliveryOffice.findUnique({
      where: {
        id: deliveryOfficeId,
      },
      select: {
        id: true,
        name: true,
        isActive: true,
      },
    });

  if (!office) {
    throw new Error(
      "مكتب التسليم غير موجود"
    );
  }

  if (!office.isActive) {
    throw new Error(
      "لا يمكن ربط المستخدم بمكتب تسليم معطل"
    );
  }
}

/**
 * إنشاء مكتب تسليم تلقائيًا وربطه بالمستخدم.
 *
 * اسم المكتب يتم توليده من اسم المستخدم ورقم هاتفه
 * حتى نتجنب تعارض @@unique([name, cityId]).
 */
async function createOfficeForUser(
  tx: Prisma.TransactionClient,
  data: {
    fullName: string;
    phone: string;
    cityId: string;
    address: string;
  }
) {
  await validateCity(
    data.cityId,
    tx
  );

  const officeName =
    `مكتب ${data.fullName} - ${data.phone}`;

  return tx.deliveryOffice.create({
    data: {
      name: officeName,
      address: data.address,
      phone: data.phone,
      cityId: data.cityId,
      isActive: true,
    },
    select: {
      id: true,
      name: true,
      address: true,
      phone: true,
      isActive: true,
      city: {
        select: {
          id: true,
          name: true,
          countryId: true,
          country: {
            select: {
              id: true,
              name: true,
              code: true,
            },
          },
        },
      },
    },
  });
}

// =========================
// GET USERS
// =========================

export async function getUsers() {
  return prisma.user.findMany({
    select: userSelect,
    orderBy: {
      createdAt: "desc",
    },
  });
}

// =========================
// CREATE USER BY ADMIN
// =========================

export async function createUserByAdmin(
  data: {
    fullName: string;
    email: string;
    phone: string;
    password: string;
    role: Role;
    isActive?: boolean;

    // قديم - يبقى مدعومًا للتوافق.
    deliveryOfficeId?: string | null;

    // الجديد
    cityId?: string | null;
    officeAddress?: string | null;
  }
) {
  const fullName =
    normalizeRequiredString(
      data.fullName,
      "الاسم الكامل"
    );

  const email =
    normalizeEmail(data.email);

  const phone =
    normalizePhone(data.phone);

  const password =
    validatePassword(
      data.password
    );

  const role =
    validateRole(data.role);

  const cityId =
    normalizeCityId(
      data.cityId
    );

  const officeAddress =
    normalizeOfficeAddress(
      data.officeAddress
    );

  const deliveryOfficeId =
    normalizeDeliveryOfficeId(
      data.deliveryOfficeId
    );

  // =========================
  // التحقق من المكتب/المدينة
  // =========================

  if (roleNeedsOffice(role)) {
    /*
     * بالحسابات الجديدة نريد:
     *
     * AGENT / MANAGER
     *      ↓
     * cityId + officeAddress
     *      ↓
     * DeliveryOffice تلقائي
     */

    if (!cityId) {
      throw new Error(
        "المدينة مطلوبة لهذا الدور"
      );
    }

    if (!officeAddress) {
      throw new Error(
        "عنوان المكتب مطلوب لهذا الدور"
      );
    }

    /*
     * إذا أرسلنا deliveryOfficeId من مكان قديم،
     * نتحقق منه بدل إنشاء مكتب ثاني.
     */
    if (deliveryOfficeId) {
      await validateDeliveryOffice(
        deliveryOfficeId,
        role
      );
    } else {
      await validateCity(
        cityId
      );
    }
  } else {
    /*
     * ADMIN / ACCOUNTANT
     * لا يحتاجان مكتبًا.
     */
    if (deliveryOfficeId) {
      throw new Error(
        "هذا الدور لا يحتاج إلى مكتب تسليم"
      );
    }
  }

  // =========================
  // التحقق من التكرار
  // =========================

  const existingUser =
    await prisma.user.findFirst({
      where: {
        OR: [
          { email },
          { phone },
        ],
      },
      select: {
        id: true,
      },
    });

  if (existingUser) {
    throw new Error(
      "يوجد مستخدم مسبقًا بنفس البريد الإلكتروني أو رقم الهاتف"
    );
  }

  const hashedPassword =
    await bcrypt.hash(
      password,
      12
    );

  try {
    return await prisma.$transaction(
      async (tx) => {
        let finalDeliveryOfficeId:
          | string
          | null = null;

        // =========================
        // AGENT / MANAGER
        // =========================

        if (roleNeedsOffice(role)) {
          /*
           * إذا أعطانا النظام مكتبًا موجودًا،
           * نستخدمه.
           *
           * وإلا ننشئ مكتبًا جديدًا تلقائيًا.
           */
          if (deliveryOfficeId) {
            finalDeliveryOfficeId =
              deliveryOfficeId;
          } else {
            const office =
              await createOfficeForUser(
                tx,
                {
                  fullName,
                  phone,
                  cityId:
                    cityId!,
                  address:
                    officeAddress!,
                }
              );

            finalDeliveryOfficeId =
              office.id;
          }
        }

        // =========================
        // CREATE USER
        // =========================

        return tx.user.create({
          data: {
            fullName,
            email,
            phone,
            password:
              hashedPassword,
            role,
            isActive:
              data.isActive ??
              true,

            deliveryOfficeId:
              finalDeliveryOfficeId,
          },
          select: userSelect,
        });
      }
    );
  } catch (error) {
    if (
      error instanceof
        Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      throw new Error(
        "البريد الإلكتروني أو رقم الهاتف مستخدم من قبل"
      );
    }

    throw error;
  }
}

// =========================
// UPDATE USER BY ADMIN
// =========================

export async function updateUserByAdmin(
  id: string,
  data: {
    fullName?: string;
    email?: string;
    phone?: string;
    role?: Role;
    isActive?: boolean;
    password?: string;

    // قديم
    deliveryOfficeId?: string | null;

    // الجديد
    cityId?: string | null;
    officeAddress?: string | null;
  }
) {
  const cleanId =
    normalizeRequiredString(
      id,
      "معرف المستخدم"
    );

  const existingUser =
    await prisma.user.findUnique({
      where: {
        id: cleanId,
      },
      select: {
        id: true,
        fullName: true,
        phone: true,
        role: true,
        deliveryOfficeId: true,

        deliveryOffice: {
          select: {
            id: true,
            address: true,
            phone: true,
            cityId: true,
          },
        },
      },
    });

  if (!existingUser) {
    throw new Error(
      "المستخدم غير موجود"
    );
  }

  const nextRole =
    data.role !== undefined
      ? validateRole(data.role)
      : existingUser.role;

  const cityId =
    normalizeCityId(
      data.cityId
    );

  const officeAddress =
    normalizeOfficeAddress(
      data.officeAddress
    );

  const officeWasProvided =
    Object.prototype.hasOwnProperty.call(
      data,
      "deliveryOfficeId"
    );

  const locationWasProvided =
    Object.prototype.hasOwnProperty.call(
      data,
      "cityId"
    ) ||
    Object.prototype.hasOwnProperty.call(
      data,
      "officeAddress"
    );

  let requestedDeliveryOfficeId:
    | string
    | undefined;

  if (officeWasProvided) {
    requestedDeliveryOfficeId =
      normalizeDeliveryOfficeId(
        data.deliveryOfficeId
      );
  }

  // =========================
  // التحقق الأساسي حسب الدور
  // =========================

  if (roleNeedsOffice(nextRole)) {
    /*
     * إذا كان المستخدم يملك مكتبًا حاليًا
     * ولم نرسل بيانات المكتب، نحافظ عليه.
     */
    if (
      !locationWasProvided &&
      !officeWasProvided &&
      existingUser.deliveryOfficeId
    ) {
      await validateDeliveryOffice(
        existingUser.deliveryOfficeId,
        nextRole
      );
    }

    /*
     * إذا أرسلنا مدينة أو عنوانًا،
     * يجب أن يكون الاثنان موجودين.
     */
    if (locationWasProvided) {
      const finalCityId =
        cityId ??
        existingUser.deliveryOffice?.cityId;

      const finalAddress =
        officeAddress ??
        normalizeOptionalString(
          existingUser.deliveryOffice?.address
        );

      if (!finalCityId) {
        throw new Error(
          "المدينة مطلوبة لهذا الدور"
        );
      }

      if (!finalAddress) {
        throw new Error(
          "عنوان المكتب مطلوب لهذا الدور"
        );
      }

      await validateCity(
        finalCityId
      );
    }

    if (
      officeWasProvided &&
      requestedDeliveryOfficeId
    ) {
      await validateDeliveryOffice(
        requestedDeliveryOfficeId,
        nextRole
      );
    }
  }

  // =========================
  // ADMIN / ACCOUNTANT
  // =========================

  if (
    !roleNeedsOffice(nextRole) &&
    (
      requestedDeliveryOfficeId ||
      locationWasProvided
    )
  ) {
    throw new Error(
      "هذا الدور لا يحتاج إلى مكتب تسليم"
    );
  }

  // =========================
  // DUPLICATE CHECK
  // =========================

  const cleanEmail =
    data.email !== undefined
      ? normalizeEmail(
          data.email
        )
      : undefined;

  const cleanPhone =
    data.phone !== undefined
      ? normalizePhone(
          data.phone
        )
      : undefined;

  if (
    cleanEmail !== undefined ||
    cleanPhone !== undefined
  ) {
    const duplicateUser =
      await prisma.user.findFirst({
        where: {
          OR: [
            ...(cleanEmail
              ? [
                  {
                    email:
                      cleanEmail,
                  },
                ]
              : []),

            ...(cleanPhone
              ? [
                  {
                    phone:
                      cleanPhone,
                  },
                ]
              : []),
          ],

          NOT: {
            id: cleanId,
          },
        },

        select: {
          id: true,
        },
      });

    if (duplicateUser) {
      throw new Error(
        "البريد الإلكتروني أو رقم الهاتف مستخدم من قبل"
      );
    }
  }

  try {
    return await prisma.$transaction(
      async (tx) => {
        const updateData:
          Prisma.UserUpdateInput = {};

        // =========================
        // USER DATA
        // =========================

        if (
          data.fullName !== undefined
        ) {
          updateData.fullName =
            normalizeRequiredString(
              data.fullName,
              "الاسم الكامل"
            );
        }

        if (
          cleanEmail !== undefined
        ) {
          updateData.email =
            cleanEmail;
        }

        if (
          cleanPhone !== undefined
        ) {
          updateData.phone =
            cleanPhone;
        }

        if (
          data.role !== undefined
        ) {
          updateData.role =
            nextRole;
        }

        if (
          data.isActive !== undefined
        ) {
          updateData.isActive =
            data.isActive;
        }

        if (
          data.password !== undefined
        ) {
          const password =
            validatePassword(
              data.password
            );

          updateData.password =
            await bcrypt.hash(
              password,
              12
            );
        }

        // =========================
        // OFFICE
        // =========================

        if (
          roleNeedsOffice(nextRole)
        ) {
          /*
           * الحالة 1:
           * المستخدم لديه مكتب حالي
           * ولم تتغير بيانات المكتب.
           */
          if (
            !locationWasProvided &&
            !officeWasProvided &&
            existingUser.deliveryOfficeId
          ) {
            updateData.deliveryOffice =
              {
                connect: {
                  id: existingUser.deliveryOfficeId,
                },
              };
          }

          /*
           * الحالة 2:
           * تم إرسال deliveryOfficeId صراحة.
           */
          else if (
            officeWasProvided &&
            requestedDeliveryOfficeId
          ) {
            updateData.deliveryOffice =
              {
                connect: {
                  id: requestedDeliveryOfficeId,
                },
              };
          }

          /*
           * الحالة 3:
           * المستخدم AGENT/MANAGER قديم
           * ولا يملك مكتبًا.
           *
           * أو تم إرسال المدينة/العنوان.
           *
           * ننشئ مكتبًا تلقائيًا.
           */
          else if (
            locationWasProvided ||
            !existingUser.deliveryOfficeId
          ) {
            const finalCityId =
              cityId ??
              existingUser
                .deliveryOffice
                ?.cityId;

            const finalAddress =
              officeAddress ??
              normalizeOptionalString(
                existingUser
                  .deliveryOffice
                  ?.address
              );

            if (!finalCityId) {
              throw new Error(
                "المدينة مطلوبة لهذا الدور"
              );
            }

            if (!finalAddress) {
              throw new Error(
                "عنوان المكتب مطلوب لهذا الدور"
              );
            }

            const finalFullName =
              data.fullName !==
              undefined
                ? normalizeRequiredString(
                    data.fullName,
                    "الاسم الكامل"
                  )
                : existingUser.fullName;

            const finalPhone =
              cleanPhone ??
              existingUser.phone;

            /*
             * إذا كان هناك مكتب حالي:
             * نحدث بياناته بدل إنشاء مكتب ثاني.
             */
            if (
              existingUser.deliveryOfficeId
            ) {
              const updatedOffice =
                await tx.deliveryOffice.update(
                  {
                    where: {
                      id: existingUser.deliveryOfficeId,
                    },
                    data: {
                      address:
                        finalAddress,
                      phone:
                        finalPhone,
                      cityId:
                        finalCityId,
                    },
                  }
                );

              updateData.deliveryOffice =
                {
                  connect: {
                    id: updatedOffice.id,
                  },
                };
            } else {
              /*
               * المستخدم القديم ليس لديه مكتب.
               * ننشئ له مكتبًا الآن.
               */
              const office =
                await createOfficeForUser(
                  tx,
                  {
                    fullName:
                      finalFullName,
                    phone:
                      finalPhone,
                    cityId:
                      finalCityId,
                    address:
                      finalAddress,
                  }
                );

              updateData.deliveryOffice =
                {
                  connect: {
                    id: office.id,
                  },
                };
            }
          }
        } else {
          /*
           * ADMIN / ACCOUNTANT
           * لا يوجد مكتب.
           */
          updateData.deliveryOffice =
            {
              disconnect: true,
            };
        }

        return tx.user.update({
          where: {
            id: cleanId,
          },
          data: updateData,
          select: userSelect,
        });
      }
    );
  } catch (error) {
    if (
      error instanceof
        Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      throw new Error(
        "البريد الإلكتروني أو رقم الهاتف مستخدم من قبل"
      );
    }

    throw error;
  }
}

// =========================
// TOGGLE USER STATUS
// =========================

export async function toggleUserStatus(
  id: string,
  isActive: boolean
) {
  const cleanId =
    normalizeRequiredString(
      id,
      "معرف المستخدم"
    );

  if (
    typeof isActive !==
    "boolean"
  ) {
    throw new Error(
      "حالة المستخدم غير صالحة"
    );
  }

  const user =
    await prisma.user.findUnique({
      where: {
        id: cleanId,
      },
      select: {
        id: true,
      },
    });

  if (!user) {
    throw new Error(
      "المستخدم غير موجود"
    );
  }

  return prisma.user.update({
    where: {
      id: cleanId,
    },
    data: {
      isActive,
    },
    select: userSelect,
  });
}

// =========================
// DELETE USER BY ADMIN
// =========================

export async function deleteUserByAdmin(
  id: string
) {
  const cleanId =
    normalizeRequiredString(
      id,
      "معرف المستخدم"
    );

  const user =
    await prisma.user.findUnique({
      where: {
        id: cleanId,
      },
      include: {
        transfers: {
          select: {
            id: true,
          },
          take: 1,
        },

        balanceTransactions: {
          select: {
            id: true,
          },
          take: 1,
        },

        transferHistory: {
          select: {
            id: true,
          },
          take: 1,
        },
      },
    });

  if (!user) {
    throw new Error(
      "المستخدم غير موجود"
    );
  }

  const performedBalanceTransaction =
    await prisma.balanceTransaction.findFirst(
      {
        where: {
          performedById: cleanId,
        },
        select: {
          id: true,
        },
      }
    );

  if (
    user.transfers.length > 0 ||
    user.balanceTransactions.length >
      0 ||
    user.transferHistory.length > 0 ||
    performedBalanceTransaction !==
      null
  ) {
    throw new Error(
      "لا يمكن حذف هذا المستخدم لأنه مرتبط بسجلات مالية أو حوالات أو عمليات سابقة. استخدم تعطيل الحساب بدل الحذف."
    );
  }

  await prisma.user.delete({
    where: {
      id: cleanId,
    },
  });

  return {
    id: cleanId,
    deleted: true,
  };
}