import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

export async function createCustomer(data: {
  fullName: string;
  phone: string;
  nationalId?: string;
  address?: string;
  notes?: string;
}) {
  const customer = await prisma.customer.create({
    data,
  });

  return customer;
}

export async function getCustomers() {
  return prisma.customer.findMany({
    orderBy: {
      createdAt: "desc",
    },
  });
}

export async function searchCustomers(query: string) {
  return prisma.customer.findMany({
    where: {
      OR: [
        {
          fullName: {
            contains: query,
            mode: "insensitive",
          },
        },
        {
          phone: {
            contains: query,
          },
        },
      ],
    },
    orderBy: {
      fullName: "asc",
    },
  });
}