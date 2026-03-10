import { RequestStatus, SlotStatus } from "@prisma/client";
import { google } from "googleapis";
import { prisma } from "../../db/prisma.js";
import { env } from "../../config/env.js";
import { getOAuth2Client } from "./google.client.js";

async function getGoogleAccountWithToken(userId: bigint) {
  return prisma.googleAccount.findUnique({
    where: {
      userId_provider: {
        userId,
        provider: "GOOGLE",
      },
    },
    include: {
      tokens: { orderBy: { createdAt: "desc" }, take: 1 },
    },
  });
}

async function getAnyGoogleAccountWithToken() {
  return prisma.googleAccount.findFirst({
    include: {
      tokens: { orderBy: { createdAt: "desc" }, take: 1 },
    },
    orderBy: { createdAt: "asc" },
  });
}

function buildCalendarClient(token: {
  accessToken: string;
  refreshToken: string | null;
  expiresAt: Date | null;
}) {
  const oauth2 = getOAuth2Client();
  oauth2.setCredentials({
    access_token: token.accessToken,
    refresh_token: token.refreshToken ?? undefined,
    expiry_date: token.expiresAt?.getTime(),
  });

  return google.calendar({ version: "v3", auth: oauth2 });
}

export async function createGoogleEventForApprovedRequest(requestId: bigint, actorUserId?: bigint) {
  const req = await prisma.appointmentRequest.findUnique({
    where: { id: requestId },
    include: { slot: { include: { service: true } }, user: { include: { profile: true } }, eventMirror: true },
  });

  if (!req) throw new Error("Request not found");
  if (req.status !== "APPROVED") return null;
  if (req.eventMirror) return req.eventMirror;

  const account =
    (actorUserId ? await getGoogleAccountWithToken(actorUserId) : null) ??
    (await getAnyGoogleAccountWithToken());
  const token = account?.tokens?.[0];
  if (!account || !token) return null;

  const calendar = buildCalendarClient(token);

  const summary = "Cita: Consulta General";
  const description =
    `Motivo: ${req.reason}\n` +
    `Usuario: ${req.user.profile?.firstName ?? ""} ${req.user.profile?.lastName ?? ""}\n` +
    `Email: ${req.user.email}\n` +
    `Extra: ${JSON.stringify(req.extraData ?? {})}`;

  const created = await calendar.events.insert({
    calendarId: env.GOOGLE_CALENDAR_ID,
    requestBody: {
      summary,
      description,
      start: { dateTime: req.slot.startAt.toISOString() },
      end: { dateTime: req.slot.endAt.toISOString() },
    },
  });

  const ev = created.data;
  if (!ev.id) return null;

  return prisma.eventMirror.create({
    data: {
      requestId: req.id,
      googleAccountId: account.id,
      calendarId: env.GOOGLE_CALENDAR_ID,
      googleEventId: ev.id,
      etag: ev.etag ?? null,
      htmlLink: ev.htmlLink ?? null,
      status: ev.status ?? null,
    },
  });
}

export async function releaseDeletedGoogleMirrorsForUser(userId: bigint) {
  const account = await getGoogleAccountWithToken(userId);
  const token = account?.tokens?.[0];
  if (!account || !token) return { released: 0 };

  const calendar = buildCalendarClient(token);
  const now = new Date();
  const timeMax = new Date(now);
  timeMax.setMonth(timeMax.getMonth() + 2);

  const [eventsResp, mirrors] = await Promise.all([
    calendar.events.list({
      calendarId: env.GOOGLE_CALENDAR_ID,
      timeMin: now.toISOString(),
      timeMax: timeMax.toISOString(),
      singleEvents: true,
      orderBy: "startTime",
      maxResults: 500,
    }),
    prisma.eventMirror.findMany({
      where: {
        googleAccountId: account.id,
        request: {
          slot: {
            startAt: {
              gte: now,
              lte: timeMax,
            },
          },
        },
      },
      include: {
        request: {
          include: {
            slot: true,
          },
        },
      },
    }),
  ]);

  const liveEventIds = new Set((eventsResp.data.items ?? []).map((event) => event.id).filter((id): id is string => Boolean(id)));
  const staleMirrors = mirrors.filter(
    (mirror) => mirror.request.status !== RequestStatus.APPROVED || mirror.request.slot.status !== SlotStatus.LOCKED
  );
  const deletedMirrors = mirrors.filter(
    (mirror) =>
      mirror.request.status === RequestStatus.APPROVED &&
      mirror.request.slot.status === SlotStatus.LOCKED &&
      !liveEventIds.has(mirror.googleEventId)
  );

  for (const mirror of staleMirrors) {
    try {
      await calendar.events.delete({
        calendarId: env.GOOGLE_CALENDAR_ID,
        eventId: mirror.googleEventId,
      });
    } catch (error: any) {
      const status = error?.code ?? error?.response?.status;
      if (status !== 404) {
        throw error;
      }
    }

    await prisma.eventMirror.delete({
      where: { id: mirror.id },
    });
  }

  for (const mirror of deletedMirrors) {
    await prisma.$transaction([
      prisma.appointmentRequest.update({
        where: { id: mirror.requestId },
        data: {
          status: RequestStatus.CANCELLED_BY_USER,
          decisionNote: "Liberada automaticamente porque el evento fue eliminado de Google Calendar.",
          decidedAt: new Date(),
        },
      }),
      prisma.allowedSlot.update({
        where: { id: mirror.request.slotId },
        data: {
          status: SlotStatus.OPEN,
        },
      }),
      prisma.eventMirror.delete({
        where: { id: mirror.id },
      }),
    ]);
  }

  return { released: deletedMirrors.length };
}
