import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

type TransferAction =
  | "READ"
  | "DISPATCH"
  | "ARRIVE"
  | "VERIFY_IDENTITY"
  | "COMPLETE"
  | "CANCEL";

type Actor = {
  id: string;
  role:
    | "ADMIN"
    | "MANAGER"
    | "AGENT"
    | "ACCOUNTANT";
  isActive: boolean;
  deliveryOfficeId: string | null;
};

async function getActor(
  userId: string
): Promise<Actor> {
  const actor = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      role: true,
      isActive: true,
      deliveryOfficeId: true,
    },
  });

  if (!actor) {
    throw new Error("المستخدم غير موجود");
  }

  if (!actor.isActive) {
    throw new Error("الحساب معطل");
  }

  return actor as Actor;
}

async function getTransferContext(
  transferId: string
) {
  const transfer = await prisma.transfer.findUnique({
    where: { id: transferId },
    select: {
      id: true,
      reference: true,
      createdById: true,
      deliveryOfficeId: true,
      status: true,
      createdBy: {
        select: {
          deliveryOfficeId: true,
        },
      },
    },
  });

  if (!transfer) {
    throw new Error("Transfer not found");
  }

  return transfer;
}

function hasOffice(
  actor: Actor
): string {
  if (!actor.deliveryOfficeId) {
    throw new Error(
      "هذا المستخدم غير مرتبط بمكتب تسليم"
    );
  }

  return actor.deliveryOfficeId;
}

export async function assertTransferAccess(
  transferId: string,
  userId: string,
  action: TransferAction
) {
  const actor = await getActor(userId);
  const transfer =
    await getTransferContext(transferId);

  if (actor.role === "ADMIN") {
    return { actor, transfer };
  }

  if (
    actor.role === "ACCOUNTANT" &&
    action === "READ"
  ) {
    return { actor, transfer };
  }

  const officeId = hasOffice(actor);
  const sourceOfficeId =
    transfer.createdBy.deliveryOfficeId;
  const destinationOfficeId =
    transfer.deliveryOfficeId;

  if (action === "READ") {
    if (
      officeId === sourceOfficeId ||
      officeId === destinationOfficeId
    ) {
      return { actor, transfer };
    }
  }

  if (action === "DISPATCH") {
    if (
      (actor.role === "AGENT" ||
        actor.role === "MANAGER") &&
      officeId === sourceOfficeId
    ) {
      return { actor, transfer };
    }
  }

  if (
    action === "ARRIVE" ||
    action === "VERIFY_IDENTITY" ||
    action === "COMPLETE"
  ) {
    if (
      (actor.role === "AGENT" ||
        actor.role === "MANAGER") &&
      officeId === destinationOfficeId
    ) {
      return { actor, transfer };
    }
  }

  if (action === "CANCEL") {
    if (
      actor.role === "MANAGER" &&
      (officeId === sourceOfficeId ||
        officeId === destinationOfficeId)
    ) {
      return { actor, transfer };
    }
  }

  throw new Error(
    "ليس لديك صلاحية الوصول إلى هذه الحوالة"
  );
}

/**
 * يعيد IDs الحوالات التي يحق للمستخدم رؤيتها.
 *
 * ADMIN / ACCOUNTANT:
 * null = كل الحوالات.
 *
 * MANAGER / AGENT:
 * حوالات مكتبه (المنشأة من موظفي المكتب)
 * + الحوالات التي مكتبها هو مكتب التسليم.
 */
export async function getReadableTransferIds(
  userId: string
): Promise<Set<string> | null> {
  const actor = await getActor(userId);

  if (
    actor.role === "ADMIN" ||
    actor.role === "ACCOUNTANT"
  ) {
    return null;
  }

  const officeId = hasOffice(actor);

  const officeUsers =
    await prisma.user.findMany({
      where: {
        deliveryOfficeId: officeId,
        isActive: true,
      },
      select: {
        id: true,
      },
    });

  const sourceUserIds =
    officeUsers.map(
      (user) => user.id
    );

  const transfers =
    await prisma.transfer.findMany({
      where: {
        OR: [
          {
            deliveryOfficeId: officeId,
          },
          {
            createdById: {
              in: sourceUserIds,
            },
          },
        ],
      },
      select: {
        id: true,
      },
    });

  return new Set(
    transfers.map(
      (transfer) => transfer.id
    )
  );
}
