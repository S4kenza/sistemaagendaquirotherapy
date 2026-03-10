// Auth service
import jwt from "jsonwebtoken";
import { prisma } from "../../db/prisma.js";
import { env, accessTtlMin, refreshTtlDays } from "../../config/env.js";
import { hashPassword, verifyPassword, sha256 } from "../../utils/crypto.js";

export function signAccess(userId: bigint, role: "USER" | "SECRETARY" | "ADMIN") {
  return jwt.sign({ userId: userId.toString(), role }, env.JWT_ACCESS_SECRET, {
    expiresIn: `${accessTtlMin}m`,
  });
}

export function signRefresh(sessionId: bigint, userId: bigint) {
  return jwt.sign({ sessionId: sessionId.toString(), userId: userId.toString() }, env.JWT_REFRESH_SECRET, {
    expiresIn: `${refreshTtlDays}d`,
  });
}

export async function registerUser(input: {
  email: string;
  password: string;
  firstName: string;
  lastName: string;
  phone?: string | null;
  address?: string | null;
  idNumber?: string | null;
  birthDate?: Date | null;
}) {
  return prisma.user.create({
    data: {
      email: input.email,
      passwordHash: hashPassword(input.password),
      role: "USER",
      profile: {
        create: {
          firstName: input.firstName,
          lastName: input.lastName,
          phone: input.phone ?? null,
          address: input.address ?? null,
          idNumber: input.idNumber ?? null,
          birthDate: input.birthDate ?? null,
        },
      },
    },
    include: { profile: true },
  });
}

export async function verifyLogin(email: string, password: string) {
  const user = await prisma.user.findUnique({ where: { email }, include: { profile: true } });
  if (!user || !user.isActive) return null;
  if (!verifyPassword(password, user.passwordHash)) return null;
  return user;
}

export async function createSession(params: { userId: bigint; userAgent?: string | null; ip?: string | null }) {
  const session = await prisma.authSession.create({
    data: {
      userId: params.userId,
      refreshToken: "temp",
      userAgent: params.userAgent ?? null,
      ipAddress: params.ip ?? null,
      expiresAt: new Date(Date.now() + refreshTtlDays * 24 * 60 * 60 * 1000),
    },
  });
  return session;
}

export async function setSessionRefresh(sessionId: bigint, refreshToken: string) {
  await prisma.authSession.update({
    where: { id: sessionId },
    data: { refreshToken: sha256(refreshToken) },
  });
}

export async function rotateRefresh(sessionId: bigint, newRefreshToken: string) {
  await prisma.authSession.update({
    where: { id: sessionId },
    data: {
      refreshToken: sha256(newRefreshToken),
      expiresAt: new Date(Date.now() + refreshTtlDays * 24 * 60 * 60 * 1000),
    },
  });
}