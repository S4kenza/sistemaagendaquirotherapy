import type { Request, Response } from "express";
import { google } from "googleapis";
import { env } from "../../config/env.js";
import { prisma } from "../../db/prisma.js";
import { getOAuth2Client } from "./google.client.js";
import { releaseDeletedGoogleMirrorsForUser } from "./google.service.js";

function buildGoogleAuthUrl(userId: string) {
  const oauth2 = getOAuth2Client();
  const scopes = env.GOOGLE_SCOPES.split(",").map((s) => s.trim());
  return oauth2.generateAuthUrl({
    access_type: "offline",
    prompt: "consent",
    scope: scopes,
    state: userId,
  });
}

export const googleController = {
  async connectUrl(req: Request, res: Response) {
    const url = buildGoogleAuthUrl(req.auth!.userId);
    return res.json({ url });
  },

  async connect(req: Request, res: Response) {
    const url = buildGoogleAuthUrl(req.auth!.userId);
    res.redirect(url);
  },

  async oauthCallback(req: Request, res: Response) {
    const code = req.query.code?.toString();
    const stateUserId = req.query.state?.toString();

    if (!code || !stateUserId) return res.status(400).send("Missing code/state");

    const oauth2 = getOAuth2Client();
    const { tokens } = await oauth2.getToken(code);

    const userId = BigInt(stateUserId);
    const userExists = await prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, email: true },
    });

    if (!userExists) {
      return res
        .status(409)
        .send("El usuario del enlace de Google ya no existe o cambio despues del reseed. Vuelve a iniciar la conexion desde /secretary.");
    }

    // guarda/crea google_account
    const account = await prisma.googleAccount.upsert({
      where: { userId_provider: { userId, provider: "GOOGLE" } },
      update: {},
      create: { userId, provider: "GOOGLE", googleEmail: null },
    });

    // guarda token (1 fila activa)
    await prisma.googleToken.create({
      data: {
        googleAccountId: account.id,
        accessToken: tokens.access_token ?? "",
        refreshToken: tokens.refresh_token ?? null,
        scope: tokens.scope ?? null,
        tokenType: tokens.token_type ?? null,
        expiresAt: tokens.expiry_date ? new Date(tokens.expiry_date) : null,
      },
    });

    // Redirige a frontend (ajustalo luego)
    return res.send("Google conectado. Ya puedes cerrar esta ventana.");
  },

  async listEvents(req: Request, res: Response) {
    const userId = BigInt(req.auth!.userId);
    await releaseDeletedGoogleMirrorsForUser(userId);

    const account = await prisma.googleAccount.findUnique({
      where: { userId_provider: { userId, provider: "GOOGLE" } },
      include: { tokens: { orderBy: { createdAt: "desc" }, take: 1 } },
    });
    if (!account?.tokens?.[0]) return res.status(400).json({ message: "Google not connected" });

    const token = account.tokens[0];

    const oauth2 = getOAuth2Client();
    oauth2.setCredentials({
      access_token: token.accessToken,
      refresh_token: token.refreshToken ?? undefined,
      expiry_date: token.expiresAt?.getTime(),
      token_type: token.tokenType ?? undefined,
      scope: token.scope ?? undefined,
    });

    const calendar = google.calendar({ version: "v3", auth: oauth2 });

    const now = new Date();
    const timeMax = new Date(now);
    timeMax.setMonth(timeMax.getMonth() + 2);

    const resp = await calendar.events.list({
      calendarId: env.GOOGLE_CALENDAR_ID,
      timeMin: now.toISOString(),
      timeMax: timeMax.toISOString(),
      singleEvents: true,
      orderBy: "startTime",
      maxResults: 250,
    });

    res.json({ events: resp.data.items ?? [] });
  },

  async status(req: Request, res: Response) {
    const userId = BigInt(req.auth!.userId);
    const account = await prisma.googleAccount.findUnique({
      where: { userId_provider: { userId, provider: "GOOGLE" } },
    });
    res.json({ connected: !!account });
  },
};
