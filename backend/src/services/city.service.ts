import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

export async function createCity(data: {
  name: string;
  countryId: string;
}) {
  return prisma.city.create({
    data: {
      name: data.name,
      countryId: data.countryId,
    },
    include: {
      country: true,
    },
  });
}

export async function getCities() {
  return prisma.city.findMany({
    include: {
      country: true,
    },
    orderBy: {
      name: "asc",
    },
  });
}

export async function getCitiesByCountry(countryId: string) {
  return prisma.city.findMany({
    where: {
      countryId,
    },
    include: {
      country: true,
    },
    orderBy: {
      name: "asc",
    },
  });
}

export async function getCityById(id: string) {
  return prisma.city.findUnique({
    where: {
      id,
    },
    include: {
      country: true,
    },
  });
}

export async function updateCity(
  id: string,
  data: {
    name?: string;
    countryId?: string;
    isActive?: boolean;
  }
) {
  return prisma.city.update({
    where: {
      id,
    },
    data: {
      ...(data.name !== undefined && {
        name: data.name,
      }),
      ...(data.countryId !== undefined && {
        countryId: data.countryId,
      }),
      ...(data.isActive !== undefined && {
        isActive: data.isActive,
      }),
    },
    include: {
      country: true,
    },
  });
}

export async function deleteCity(id: string) {
  return prisma.city.delete({
    where: {
      id,
    },
  });
}