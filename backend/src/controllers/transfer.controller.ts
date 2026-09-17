import { Response } from "express";
import path from "path";
import fs from "fs";
import { PrismaClient } from "@prisma/client";
import { AuthRequest } from "../middlewares/auth.middleware";

import {
  createTransfer,
  getTransfers,
  getTransferByReference,
  updateTransferStatus,
  updateTransferByAdmin,
  dispatchTransfer,
  markTransferArrived,
  verifyReceiverIdentity,
} from "../services/transfer.service";

import {
  assertTransferAccess,
  getReadableTransferIds,
} from "../services/transfer-access.service";

const prisma = new PrismaClient();

const identityDirectory = path.resolve(
  process.cwd(),
  "private_uploads",
  "identity"
);

const allowedIdentityExtensions = new Set([
  ".jpg",
  ".jpeg",
  ".png",
  ".webp",
]);

export async function getIdentityDocument(
  req: AuthRequest,
  res: Response
) {
  try {
    const currentUser = getRequestUser(req);

    const id =
      typeof req.params.id === "string"
        ? req.params.id.trim()
        : "";

    if (!id) {
      return res.status(400).json({
        success: false,
        message: "معرف الحوالة مطلوب",
      });
    }

    await assertTransferAccess(
      id,
      currentUser.id,
      "VIEW_IDENTITY"
    );

    const transfer =
      await prisma.transfer.findUnique({
        where: { id },
        select: {
          receiverIdDocumentUrl: true,
        },
      });

    if (!transfer) {
      return res.status(404).json({
        success: false,
        message: "الحوالة غير موجودة",
      });
    }

    const fileName =
      transfer.receiverIdDocumentUrl?.trim();

    if (!fileName) {
      return res.status(404).json({
        success: false,
        message:
          "لا توجد صورة هوية مسجلة لهذه الحوالة",
      });
    }

    // يجب أن يكون المرجع اسم ملف فقط.
    if (path.basename(fileName) !== fileName) {
      return res.status(400).json({
        success: false,
        message: "مرجع ملف الهوية غير صالح",
      });
    }

    const extension =
      path.extname(fileName).toLowerCase();

    if (!allowedIdentityExtensions.has(extension)) {
      return res.status(400).json({
        success: false,
        message: "نوع ملف الهوية غير مسموح",
      });
    }

    const filePath = path.resolve(
      identityDirectory,
      fileName
    );

    const relativePath = path.relative(
      identityDirectory,
      filePath
    );

    if (
      relativePath.startsWith("..") ||
      path.isAbsolute(relativePath)
    ) {
      return res.status(403).json({
        success: false,
        message: "الوصول إلى الملف مرفوض",
      });
    }

    try {
      const stat = await fs.promises.stat(filePath);
      if (!stat.isFile()) {
        return res.status(404).json({
          success: false,
          message: "ملف الهوية غير موجود",
        });
      }
    } catch {
      return res.status(404).json({
        success: false,
        message: "ملف الهوية غير موجود",
      });
    }

    res.setHeader(
      "Cache-Control",
      "private, no-store, max-age=0"
    );
    res.setHeader(
      "X-Content-Type-Options",
      "nosniff"
    );

    return res.sendFile(filePath);
  } catch (error) {
    console.error(
      "Get Identity Document Error:",
      error
    );

    const message =
      error instanceof Error
        ? error.message
        : "فشل عرض صورة الهوية";

    return res.status(
      message === "Unauthorized"
        ? 401
        : message.includes("صلاحية الوصول")
        ? 403
        : 500
    ).json({
      success: false,
      message,
    });
  }
}

function getRequestUser(
  req: AuthRequest
) {
  if (!req.user) {
    throw new Error("Unauthorized");
  }

  return req.user;
}

// =========================
// CREATE TRANSFER
// =========================

export async function create(
  req: AuthRequest,
  res: Response
) {
  try {
    const currentUser =
      getRequestUser(req);

    const {
      senderId,
      receiverId,
      senderName,
      senderPhone,
      receiverName,
      receiverPhone,
      amount,
      fee,
      exchangeRate,
      currency,
      notes,
      deliveryOfficeId,
    } = req.body;

    if (
      !senderId &&
      (!senderName || !senderPhone)
    ) {
      return res.status(400).json({
        success: false,
        message:
          "يجب إدخال اسم المرسل ورقم هاتفه أو معرف المرسل",
      });
    }

    if (
      !receiverId &&
      (!receiverName || !receiverPhone)
    ) {
      return res.status(400).json({
        success: false,
        message:
          "يجب إدخال اسم المستلم ورقم هاتفه أو معرف المستلم",
      });
    }

    if (
      amount === undefined ||
      amount === null ||
      !Number.isFinite(Number(amount)) ||
      Number(amount) <= 0
    ) {
      return res.status(400).json({
        success: false,
        message:
          "المبلغ يجب أن يكون رقمًا أكبر من صفر",
      });
    }

    if (
      fee === undefined ||
      fee === null ||
      !Number.isFinite(Number(fee)) ||
      Number(fee) < 0
    ) {
      return res.status(400).json({
        success: false,
        message:
          "العمولة غير صالحة",
      });
    }

    if (
      exchangeRate === undefined ||
      exchangeRate === null ||
      !Number.isFinite(
        Number(exchangeRate)
      ) ||
      Number(exchangeRate) <= 0
    ) {
      return res.status(400).json({
        success: false,
        message:
          "سعر الصرف غير صالح",
      });
    }

    if (
      typeof currency !== "string" ||
      !currency.trim()
    ) {
      return res.status(400).json({
        success: false,
        message: "العملة مطلوبة",
      });
    }

    if (
      typeof deliveryOfficeId !== "string" ||
      !deliveryOfficeId.trim()
    ) {
      return res.status(400).json({
        success: false,
        message:
          "يجب اختيار مكتب التسليم",
      });
    }

    const transfer =
      await createTransfer({
        senderId,
        receiverId,
        senderName,
        senderPhone,
        receiverName,
        receiverPhone,
        amount: Number(amount),
        fee: Number(fee),
        exchangeRate:
          Number(exchangeRate),
        currency:
          currency.trim(),
        notes,
        deliveryOfficeId:
          deliveryOfficeId.trim(),
        createdById:
          currentUser.id,
      });

    return res.status(201).json({
      success: true,
      message:
        "تم إنشاء الحوالة بنجاح",
      data: transfer,
    });
  } catch (error) {
    console.error(
      "Create Transfer Error:",
      error
    );

    const message =
      error instanceof Error
        ? error.message
        : "فشل إنشاء الحوالة";

    return res.status(
      message === "Unauthorized"
        ? 401
        : 400
    ).json({
      success: false,
      message,
    });
  }
}

// =========================
// LIST TRANSFERS
// =========================

export async function list(
  req: AuthRequest,
  res: Response
) {
  try {
    const currentUser =
      getRequestUser(req);

    const transfers =
      await getTransfers();

    const visibleIds =
      await getReadableTransferIds(
        currentUser.id
      );

    const visibleTransfers =
      visibleIds === null
        ? transfers
        : transfers.filter(
            (transfer) =>
              visibleIds.has(
                transfer.id
              )
          );

    return res.status(200).json({
      success: true,
      data: visibleTransfers,
    });
  } catch (error) {
    console.error(
      "Get Transfers Error:",
      error
    );

    const message =
      error instanceof Error
        ? error.message
        : "فشل جلب الحوالات";

    return res.status(
      message === "Unauthorized"
        ? 401
        : 500
    ).json({
      success: false,
      message,
    });
  }
}

// =========================
// DISPATCH TRANSFER
// =========================

export async function dispatch(
  req: AuthRequest,
  res: Response
) {
  try {
    const currentUser =
      getRequestUser(req);

    const id =
      typeof req.params.id === "string"
        ? req.params.id.trim()
        : "";

    if (!id) {
      return res.status(400).json({
        success: false,
        message:
          "معرف الحوالة مطلوب",
      });
    }

    await assertTransferAccess(
      id,
      currentUser.id,
      "DISPATCH"
    );

    const transfer =
      await dispatchTransfer(
        id,
        currentUser.id
      );

    return res.status(200).json({
      success: true,
      message:
        "تم إرسال الحوالة إلى المكتب",
      data: transfer,
    });
  } catch (error) {
    console.error(
      "Dispatch Transfer Error:",
      error
    );

    const message =
      error instanceof Error
        ? error.message
        : "فشل إرسال الحوالة إلى المكتب";

    return res.status(
      message === "Unauthorized"
        ? 401
        : message.includes(
            "صلاحية الوصول"
          )
        ? 403
        : 400
    ).json({
      success: false,
      message,
    });
  }
}

// =========================
// ARRIVE AT OFFICE
// =========================

export async function arriveAtOffice(
  req: AuthRequest,
  res: Response
) {
  try {
    const currentUser =
      getRequestUser(req);

    const id =
      typeof req.params.id === "string"
        ? req.params.id.trim()
        : "";

    if (!id) {
      return res.status(400).json({
        success: false,
        message:
          "معرف الحوالة مطلوب",
      });
    }

    await assertTransferAccess(
      id,
      currentUser.id,
      "ARRIVE"
    );

    const transfer =
      await markTransferArrived(
        id,
        currentUser.id
      );

    return res.status(200).json({
      success: true,
      message:
        "تم تسجيل وصول الحوالة إلى المكتب",
      data: transfer,
    });
  } catch (error) {
    console.error(
      "Arrive Transfer Error:",
      error
    );

    const message =
      error instanceof Error
        ? error.message
        : "فشل تسجيل وصول الحوالة";

    return res.status(
      message === "Unauthorized"
        ? 401
        : message.includes(
            "صلاحية الوصول"
          )
        ? 403
        : 400
    ).json({
      success: false,
      message,
    });
  }
}

// =========================
// VERIFY RECEIVER IDENTITY
// =========================

export async function verifyIdentity(
  req: AuthRequest,
  res: Response
) {
  try {
    const currentUser =
      getRequestUser(req);

    const id =
      typeof req.params.id === "string"
        ? req.params.id.trim()
        : "";

    if (!id) {
      return res.status(400).json({
        success: false,
        message:
          "معرف الحوالة مطلوب",
      });
    }

    await assertTransferAccess(
      id,
      currentUser.id,
      "VERIFY_IDENTITY"
    );

    const { documentUrl } =
      req.body;

    if (
      typeof documentUrl !== "string" ||
      !documentUrl.trim()
    ) {
      return res.status(400).json({
        success: false,
        message:
          "صورة هوية المستلم مطلوبة",
      });
    }

    const transfer =
      await verifyReceiverIdentity(
        id,
        currentUser.id,
        documentUrl.trim()
      );

    return res.status(200).json({
      success: true,
      message:
        "تم التحقق من هوية المستلم بنجاح",
      data: transfer,
    });
  } catch (error) {
    console.error(
      "Verify Receiver Identity Error:",
      error
    );

    const message =
      error instanceof Error
        ? error.message
        : "فشل التحقق من هوية المستلم";

    return res.status(
      message === "Unauthorized"
        ? 401
        : message.includes(
            "صلاحية الوصول"
          )
        ? 403
        : 400
    ).json({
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
    const currentUser =
      getRequestUser(req);

    const id =
      typeof req.params.id === "string"
        ? req.params.id.trim()
        : "";

    if (!id) {
      return res.status(400).json({
        success: false,
        message:
          "معرف الحوالة مطلوب",
      });
    }

    const status =
      typeof req.body?.status === "string"
        ? req.body.status
            .trim()
            .toUpperCase()
        : "";

    if (
      status !== "COMPLETED" &&
      status !== "CANCELLED"
    ) {
      return res.status(400).json({
        success: false,
        message:
          "حالة الحوالة غير صالحة",
      });
    }

    await assertTransferAccess(
      id,
      currentUser.id,
      status === "COMPLETED"
        ? "COMPLETE"
        : "CANCEL"
    );

    const transfer =
      await updateTransferStatus(
        id,
        status,
        currentUser.id
      );

    return res.status(200).json({
      success: true,
      message:
        status === "COMPLETED"
          ? "تم تسليم الحوالة بنجاح"
          : "تم إلغاء الحوالة وإرجاع المبلغ",
      data: transfer,
    });
  } catch (error) {
    console.error(
      "Change Transfer Status Error:",
      error
    );

    const message =
      error instanceof Error
        ? error.message
        : "فشل تحديث حالة الحوالة";

    return res.status(
      message === "Unauthorized"
        ? 401
        : message.includes(
            "صلاحية الوصول"
          )
        ? 403
        : 400
    ).json({
      success: false,
      message,
    });
  }
}

// =========================
// ADMIN UPDATE TRANSFER
// =========================

export async function adminUpdate(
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
      typeof req.params.id === "string"
        ? req.params.id.trim()
        : "";

    if (!id) {
      return res.status(400).json({
        success: false,
        message: "معرف الحوالة مطلوب",
      });
    }

    const transfer =
      await updateTransferByAdmin(
        id,
        req.body,
        req.user.id
      );

    return res.status(200).json({
      success: true,
      message: "تم تعديل الحوالة بنجاح",
      data: transfer,
    });
  } catch (error) {
    console.error(
      "Admin Update Transfer Error:",
      error
    );

    const message =
      error instanceof Error
        ? error.message
        : "فشل تعديل الحوالة";

    return res.status(400).json({
      success: false,
      message,
    });
  }
}

// =========================
// GET BY REFERENCE
// =========================

export async function getByReference(
  req: AuthRequest,
  res: Response
) {
  try {
    const currentUser =
      getRequestUser(req);

    const reference =
      typeof req.params.reference ===
      "string"
        ? req.params.reference.trim()
        : "";

    if (!reference) {
      return res.status(400).json({
        success: false,
        message:
          "رقم الحوالة مطلوب",
      });
    }

    const transfer =
  await getTransferByReference(
    reference
  );

    if (!transfer) {
      return res.status(404).json({
        success: false,
        message:
          "الحوالة غير موجودة",
      });
    }

    return res.status(200).json({
      success: true,
      data: transfer,
    });
  } catch (error) {
    console.error(
      "Get Transfer By Reference Error:",
      error
    );

    const message =
      error instanceof Error
        ? error.message
        : "فشل جلب الحوالة";

    return res.status(
      message === "Unauthorized"
        ? 401
        : message.includes(
            "صلاحية الوصول"
          )
        ? 403
        : 500
    ).json({
      success: false,
      message,
    });
  }
}

