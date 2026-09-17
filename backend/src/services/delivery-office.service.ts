import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

// إنشاء مكتب تسليم
export async function createDeliveryOffice(data: {
  name: string;
  address?: string;
  phone?: string;
  notes?: string;
  cityId: string;
}) {
  return prisma.deliveryOffice.create({
    data: {
      name: data.name,
      address: data.address,
      phone: data.phone,
      notes: data.notes,
      cityId: data.cityId,
    },
    include: {
      city: {
        include: {
          country: true,
        },
      },
    },
  });
}

// جلب جميع مكاتب التسليم
export async function getDeliveryOffices() {
  return prisma.deliveryOffice.findMany({
    include: {
      city: {
        include: {
          country: true,
        },
      },
    },
    orderBy: {
      name: "asc",
    },
  });
}

// جلب مكاتب التسليم حسب المدينة
export async function getDeliveryOfficesByCity(cityId: string) {
  return prisma.deliveryOffice.findMany({
    where: {
      cityId,
      isActive: true,
    },
    include: {
      city: {
        include: {
          country: true,
        },
      },
    },
    orderBy: {
      name: "asc",
    },
  });
}

// جلب مكتب تسليم واحد
export async function getDeliveryOfficeById(id: string) {
  return prisma.deliveryOffice.findUnique({
    where: {
      id,
    },
    include: {
      city: {
        include: {
          country: true,
        },
      },
    },
  });
}

// تعديل مكتب تسليم
export async function updateDeliveryOffice(
  id: string,
  data: {
    name?: string;
    address?: string;
    phone?: string;
    notes?: string;
    cityId?: string;
    isActive?: boolean;
  }
) {
  return prisma.deliveryOffice.update({
    where: {
      id,
    },
    data: {
      ...(data.name !== undefined && {
        name: data.name,
      }),

      ...(data.address !== undefined && {
        address: data.address,
      }),

      ...(data.phone !== undefined && {
        phone: data.phone,
      }),

      ...(data.notes !== undefined && {
        notes: data.notes,
      }),

      ...(data.cityId !== undefined && {
        cityId: data.cityId,
      }),

      ...(data.isActive !== undefined && {
        isActive: data.isActive,
      }),
    },
    include: {
      city: {
        include: {
          country: true,
        },
      },
    },
  });
}

// حذف مكتب تسليم
export async function deleteDeliveryOffice(id: string) {
  return prisma.deliveryOffice.delete({
    where: {
      id,
    },
  });
}