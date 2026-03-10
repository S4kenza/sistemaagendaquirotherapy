// Auth controller
import type { Request, Response } from "express";
import jwt from "jsonwebtoken";
import { prisma } from "../../db/prisma.js";
import { env, accessTtlMin, refreshTtlDays } from "../../config/env.js";
import { hashPassword, verifyPassword, sha256 } from "../../utils/crypto.js";

function signAccess(userId: bigint, role: "USER" | "SECRETARY" | "ADMIN") {
  return jwt.sign({ userId: userId.toString(), role }, env.JWT_ACCESS_SECRET, {
    expiresIn: `${accessTtlMin}m`,
  });
}

function signRefresh(sessionId: bigint, userId: bigint) {
  return jwt.sign({ sessionId: sessionId.toString(), userId: userId.toString() }, env.JWT_REFRESH_SECRET, {
    expiresIn: `${refreshTtlDays}d`,
  });
}

export const authController = {
  async register(req: Request, res: Response) {
    const body = req.body ?? {};
    const profile = body.profile ?? {};
    const email = body.email;
    const password = body.password;
    const firstName = body.firstName ?? profile.firstName;
    const lastName = body.lastName ?? profile.lastName;
    const phone = body.phone ?? profile.phone;
    const address = body.address ?? profile.address;
    const idNumber = body.idNumber ?? profile.idNumber;
    const birthDate = body.birthDate ?? profile.birthDate;

    if (!email || !password || !firstName || !lastName) {
      return res.status(400).json({ message: "email, password, firstName, lastName are required" });
    }

    const user = await prisma.user.create({
      data: {
        email,
        passwordHash: hashPassword(password),
        role: "USER",
        profile: {
          create: {
            firstName,
            lastName,
            phone: phone ?? null,
            address: address ?? null,
            idNumber: idNumber ?? null,
            birthDate: birthDate ? new Date(birthDate) : null,
          },
        },
      },
      include: { profile: true },
    });

    const accessToken = signAccess(user.id, user.role);

    // Crear sesión + refresh token (rotación simple en login/refresh)
    const session = await prisma.authSession.create({
      data: {
        userId: user.id,
        refreshToken: "temp", // lo remplazamos con hash
        userAgent: req.headers["user-agent"]?.toString() ?? null,
        ipAddress: req.ip,
        expiresAt: new Date(Date.now() + refreshTtlDays * 24 * 60 * 60 * 1000),
      },
    });

    const refreshToken = signRefresh(session.id, user.id);
    await prisma.authSession.update({
      where: { id: session.id },
      data: { refreshToken: sha256(refreshToken) },
    });

    return res.status(201).json({
      user: { id: user.id, email: user.email, role: user.role, profile: user.profile },
      accessToken,
      refreshToken,
    });
  },

  async login(req: Request, res: Response) {
    const { email, password } = req.body ?? {};
    if (!email || !password) return res.status(400).json({ message: "email and password required" });

    const user = await prisma.user.findUnique({ where: { email }, include: { profile: true } });
    if (!user || !user.isActive) return res.status(401).json({ message: "Invalid credentials" });
    if (!verifyPassword(password, user.passwordHash)) return res.status(401).json({ message: "Invalid credentials" });

    const accessToken = signAccess(user.id, user.role);

    const session = await prisma.authSession.create({
      data: {
        userId: user.id,
        refreshToken: "temp",
        userAgent: req.headers["user-agent"]?.toString() ?? null,
        ipAddress: req.ip,
        expiresAt: new Date(Date.now() + refreshTtlDays * 24 * 60 * 60 * 1000),
      },
    });

    const refreshToken = signRefresh(session.id, user.id);
    await prisma.authSession.update({
      where: { id: session.id },
      data: { refreshToken: sha256(refreshToken) },
    });

    return res.json({
      user: { id: user.id, email: user.email, role: user.role, profile: user.profile },
      accessToken,
      refreshToken,
    });
  },

  async refresh(req: Request, res: Response) {
    const { refreshToken } = req.body ?? {};
    if (!refreshToken) return res.status(400).json({ message: "refreshToken required" });

    let payload: any;
    try {
      payload = jwt.verify(refreshToken, env.JWT_REFRESH_SECRET);
    } catch {
      return res.status(401).json({ message: "Invalid/expired refresh token" });
    }

    const sessionId = BigInt(payload.sessionId);
    const session = await prisma.authSession.findUnique({ where: { id: sessionId }, include: { user: true } });
    if (!session || session.revokedAt) return res.status(401).json({ message: "Session revoked" });

    // compara hash
    if (session.refreshToken !== sha256(refreshToken)) {
      return res.status(401).json({ message: "Refresh token mismatch" });
    }

    // ROTACIÓN: creamos nueva sesión (o reusamos misma y reemplazamos hash)
    // aquí lo hacemos “replace in-place” para mantenerlo simple:
    const newRefreshToken = signRefresh(session.id, session.userId);
    await prisma.authSession.update({
      where: { id: session.id },
      data: {
        refreshToken: sha256(newRefreshToken),
        expiresAt: new Date(Date.now() + refreshTtlDays * 24 * 60 * 60 * 1000),
      },
    });

    const accessToken = signAccess(session.userId, session.user.role);

    return res.json({ accessToken, refreshToken: newRefreshToken });
  },

  async logoutMe(req: Request, res: Response) {
    // opcional: puedes recibir refreshToken y revocar la sesión exacta
    return res.json({ ok: true });
  },

  async me(req: Request, res: Response) {
    const userId = BigInt(req.auth!.userId);
    const user = await prisma.user.findUnique({ where: { id: userId }, include: { profile: true } });
    return res.json({ user });
  },
};
