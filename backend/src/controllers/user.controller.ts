import { Response } from "express";
import { Role } from "@prisma/client";
import { AuthRequest } from "../middlewares/auth.middleware";

import {
  getUsers,
  createUserByAdmin,
  updateUserByAdmin,
  toggleUserStatus,
  deleteUserByAdmin,
} from "../services/user.service";

function normalizeOptionalString(
  value: unknown
): string | undefined {
  if (typeof value !== "string") {
    return undefined;
  }

  const normalized = value.trim();

  return normalized || undefined;
}

function parseRole(
  value: unknown
): Role | undefined {
  if (typeof value !== "string") {
    return undefined;
  }

  const normalized =
    value.trim().toUpperCase();

  if (
    !Object.values(Role).includes(
      normalized as Role
    )
  ) {
    return undefined;
  }

  return normalized as Role;
}

// =========================
// LIST USERS
// =========================

export async function listUsers(
  req: AuthRequest,
  res: Response
) {
  try {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized",
      });
    }

    const users = await getUsers();

    return res.status(200).json({
      success: true,
      data: users,
    });
  } catch (error) {
    console.error(
      "Get Users Error:",
      error
    );

    return res.status(500).json({
      success: false,
      message: "فشل جلب المستخدمين",
    });
  }
}

// =========================
// CREATE USER
// =========================

export async function createUser(
  req: AuthRequest,
  res: Response
) {
  try {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized",
      });
    }

    const {
      fullName,
      email,
      phone,
      password,
      role,
      isActive,
      deliveryOfficeId,
      cityId,
      officeAddress,
    } = req.body;

    const parsedRole =
      parseRole(role);

    if (!parsedRole) {
      return res.status(400).json({
        success: false,
        message:
          "الدور المحدد غير صالح",
      });
    }

    const user =
      await createUserByAdmin({
        fullName:
          typeof fullName ===
          "string"
            ? fullName
            : "",

        email:
          typeof email === "string"
            ? email
            : "",

        phone:
          typeof phone === "string"
            ? phone
            : "",

        password:
          typeof password ===
          "string"
            ? password
            : "",

        role: parsedRole,

        isActive,

        // قديم - للتوافق
        deliveryOfficeId:
          normalizeOptionalString(
            deliveryOfficeId
          ),

        // جديد
        cityId:
          normalizeOptionalString(
            cityId
          ),

        officeAddress:
          normalizeOptionalString(
            officeAddress
          ),
      });

    return res.status(201).json({
      success: true,
      message:
        "تم إنشاء المستخدم بنجاح",
      data: user,
    });
  } catch (error) {
    console.error(
      "Create User Error:",
      error
    );

    const message =
      error instanceof Error
        ? error.message
        : "فشل إنشاء المستخدم";

    return res.status(400).json({
      success: false,
      message,
    });
  }
}

// =========================
// UPDATE USER
// =========================

export async function updateUser(
  req: AuthRequest,
  res: Response
) {
  try {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized",
      });
    }

    const id =
      typeof req.params.id ===
      "string"
        ? req.params.id.trim()
        : "";

    if (!id) {
      return res.status(400).json({
        success: false,
        message:
          "معرف المستخدم مطلوب",
      });
    }

    const {
      fullName,
      email,
      phone,
      password,
      role,
      isActive,
      deliveryOfficeId,
      cityId,
      officeAddress,
    } = req.body;

    // =========================
    // منع المستخدم من تغيير صلاحية حسابه
    // =========================

    if (
      req.user.id === id &&
      role !== undefined
    ) {
      return res.status(400).json({
        success: false,
        message:
          "لا يمكنك تغيير صلاحية حسابك من هنا",
      });
    }

    // =========================
    // منع تعطيل الحساب الحالي
    // =========================

    if (
      req.user.id === id &&
      isActive === false
    ) {
      return res.status(400).json({
        success: false,
        message:
          "لا يمكنك تعطيل حسابك الحالي",
      });
    }

    // =========================
    // ROLE
    // =========================

    let parsedRole:
      | Role
      | undefined;

    if (role !== undefined) {
      parsedRole =
        parseRole(role);

      if (!parsedRole) {
        return res.status(400).json({
          success: false,
          message:
            "الدور المحدد غير صالح",
        });
      }
    }

    // =========================
    // UPDATE DATA
    // =========================

    const updateData: {
      fullName?: string;
      email?: string;
      phone?: string;
      password?: string;
      role?: Role;
      isActive?: boolean;

      deliveryOfficeId?:
        | string
        | null;

      cityId?: string | null;

      officeAddress?:
        | string
        | null;
    } = {
      fullName:
        fullName !== undefined
          ? String(fullName)
          : undefined,

      email:
        email !== undefined
          ? String(email)
          : undefined,

      phone:
        phone !== undefined
          ? String(phone)
          : undefined,

      password:
        password !== undefined
          ? String(password)
          : undefined,

      role: parsedRole,

      isActive,
    };

    // =========================
    // DELIVERY OFFICE ID
    // =========================

    if (
      Object.prototype.hasOwnProperty.call(
        req.body,
        "deliveryOfficeId"
      )
    ) {
      updateData.deliveryOfficeId =
        normalizeOptionalString(
          deliveryOfficeId
        ) ?? null;
    }

    // =========================
    // CITY
    // =========================

    if (
      Object.prototype.hasOwnProperty.call(
        req.body,
        "cityId"
      )
    ) {
      updateData.cityId =
        normalizeOptionalString(
          cityId
        ) ?? null;
    }

    // =========================
    // OFFICE ADDRESS
    // =========================

    if (
      Object.prototype.hasOwnProperty.call(
        req.body,
        "officeAddress"
      )
    ) {
      updateData.officeAddress =
        normalizeOptionalString(
          officeAddress
        ) ?? null;
    }

    const user =
      await updateUserByAdmin(
        id,
        updateData
      );

    return res.status(200).json({
      success: true,
      message:
        "تم تعديل المستخدم بنجاح",
      data: user,
    });
  } catch (error) {
    console.error(
      "Update User Error:",
      error
    );

    const message =
      error instanceof Error
        ? error.message
        : "فشل تعديل المستخدم";

    return res.status(400).json({
      success: false,
      message,
    });
  }
}

// =========================
// CHANGE STATUS
// =========================

export async function changeStatus(
  req: AuthRequest,
  res: Response
) {
  try {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized",
      });
    }

    const id =
      typeof req.params.id ===
      "string"
        ? req.params.id.trim()
        : "";

    if (!id) {
      return res.status(400).json({
        success: false,
        message:
          "معرف المستخدم مطلوب",
      });
    }

    const { isActive } =
      req.body;

    if (
      typeof isActive !==
      "boolean"
    ) {
      return res.status(400).json({
        success: false,
        message:
          "حالة المستخدم غير صالحة",
      });
    }

    if (
      req.user.id === id &&
      !isActive
    ) {
      return res.status(400).json({
        success: false,
        message:
          "لا يمكنك تعطيل حسابك الحالي",
      });
    }

    const user =
      await toggleUserStatus(
        id,
        isActive
      );

    return res.status(200).json({
      success: true,
      message: isActive
        ? "تم تفعيل المستخدم"
        : "تم تعطيل المستخدم",
      data: user,
    });
  } catch (error) {
    console.error(
      "Change User Status Error:",
      error
    );

    const message =
      error instanceof Error
        ? error.message
        : "فشل تعديل حالة المستخدم";

    return res.status(400).json({
      success: false,
      message,
    });
  }
}

// =========================
// DELETE USER
// =========================

export async function deleteUser(
  req: AuthRequest,
  res: Response
) {
  try {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized",
      });
    }

    const id =
      typeof req.params.id ===
      "string"
        ? req.params.id.trim()
        : "";

    if (!id) {
      return res.status(400).json({
        success: false,
        message:
          "معرف المستخدم مطلوب",
      });
    }

    // منع حذف الحساب الحالي
    if (req.user.id === id) {
      return res.status(400).json({
        success: false,
        message:
          "لا يمكنك حذف حسابك الحالي",
      });
    }

    await deleteUserByAdmin(
      id
    );

    return res.status(200).json({
      success: true,
      message:
        "تم حذف المستخدم بنجاح",
    });
  } catch (error) {
    console.error(
      "Delete User Error:",
      error
    );

    const message =
      error instanceof Error
        ? error.message
        : "فشل حذف المستخدم";

    return res.status(400).json({
      success: false,
      message,
    });
  }
}