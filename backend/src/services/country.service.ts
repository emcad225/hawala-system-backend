import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

export async function createCountry(data: {
  code: string;
  name: string;
}) {
  return prisma.country.create({
    data: {
      code: data.code.toUpperCase(),
      name: data.name,
    },
  });
}

export async function getCountries() {
  return prisma.country.findMany({
    include: {
      cities: true,
    },
    orderBy: {
      name: "asc",
    },
  });
}

export async function getCountryById(id: string) {
  return prisma.country.findUnique({
    where: {
      id,
    },
    include: {
      cities: true,
    },
  });
}

export async function updateCountry(
  id: string,
  data: {
    code?: string;
    name?: string;
    isActive?: boolean;
  }
) {
  return prisma.country.update({
    where: {
      id,
    },
    data: {
      ...(data.code !== undefined && {
        code: data.code.toUpperCase(),
      }),
      ...(data.name !== undefined && {
        name: data.name,
      }),
      ...(data.isActive !== undefined && {
        isActive: data.isActive,
      }),
    },
  });
}

export async function deleteCountry(id: string) {
  return prisma.country.delete({
    where: {
      id,
    },
  });
}