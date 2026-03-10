import { prisma } from "../../db/prisma.js";

export async function listServices(onlyActive = true) {
  return prisma.service.findMany({
    where: onlyActive ? { isActive: true } : undefined,
    orderBy: { name: "asc" },
  });
}

export async function createService(data: { name: string; description?: string | null; durationMin?: number; isActive?: boolean }) {
  return prisma.service.create({
    data: {
      name: data.name,
      description: data.description ?? null,
      durationMin: data.durationMin ?? 30,
      isActive: data.isActive ?? true,
    },
  });
}

export async function updateService(id: bigint, data: any) {
  return prisma.service.update({
    where: { id },
    data,
  });
}