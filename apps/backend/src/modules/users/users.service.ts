// Users service
import { prisma } from "../../db/prisma.js";

export async function getMe(userId: bigint) {
  return prisma.user.findUnique({ where: { id: userId }, include: { profile: true } });
}

export async function updateMyProfile(userId: bigint, data: any) {
  // upsert profile por si un usuario no tiene (aunque en register lo creamos)
  await prisma.userProfile.upsert({
    where: { userId },
    update: data,
    create: {
      userId,
      firstName: data.firstName ?? "N/A",
      lastName: data.lastName ?? "N/A",
      phone: data.phone ?? null,
      address: data.address ?? null,
      idNumber: data.idNumber ?? null,
      birthDate: data.birthDate ?? null,
      notes: data.notes ?? null,
    },
  });

  return prisma.user.findUnique({
    where: { id: userId },
    include: { profile: true },
  });
}

export async function listUsers(take = 50) {
  return prisma.user.findMany({
    take,
    orderBy: { createdAt: "desc" },
    include: { profile: true },
  });
}

export async function adminUpdateUser(userId: bigint, data: { role?: any; isActive?: boolean }) {
  return prisma.user.update({
    where: { id: userId },
    data: {
      role: data.role,
      isActive: data.isActive,
    },
    include: { profile: true },
  });
}
