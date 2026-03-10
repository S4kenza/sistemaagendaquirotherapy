import type { Request, Response } from "express";
import { Prisma, SlotStatus } from "@prisma/client";
import { prisma } from "../../db/prisma.js";
import { createGoogleEventForApprovedRequest } from "../google/google.service.js";

async function actorHasGoogleConnected(userId: bigint) {
  const account = await prisma.googleAccount.findUnique({
    where: { userId_provider: { userId, provider: "GOOGLE" } },
    select: { id: true },
  });
  return !!account;
}

export const requestsController = {
  async create(req: Request, res: Response) {
    const { slotId, reason, extraData } = req.body ?? {};
    if (!slotId || !reason) {
      return res.status(400).json({ message: "slotId and reason required" });
    }

    const slotIdBig = BigInt(slotId);
    const userIdBig = BigInt(req.auth!.userId);

    // 1) Validate slot exists.
    const slot = await prisma.allowedSlot.findUnique({ where: { id: slotIdBig } });
    if (!slot) return res.status(404).json({ message: "Slot no existe" });

    // 2) Validate slot is available.
    if (slot.status !== "OPEN") {
      return res.status(409).json({ message: "Slot no disponible (no esta OPEN)" });
    }

    const [activeSlotRequest, userPendingRequest, userActiveApprovedRequest] = await Promise.all([
      prisma.appointmentRequest.findFirst({
        where: {
          slotId: slotIdBig,
          status: { in: ["PENDING", "APPROVED"] },
        },
        select: { id: true },
      }),
      prisma.appointmentRequest.findFirst({
        where: {
          userId: userIdBig,
          status: "PENDING",
        },
        include: {
          slot: {
            include: { service: true },
          },
        },
      }),
      prisma.appointmentRequest.findFirst({
        where: {
          userId: userIdBig,
          status: "APPROVED",
          slot: {
            endAt: {
              gte: new Date(),
            },
          },
        },
        include: {
          slot: {
            include: { service: true },
          },
        },
        orderBy: {
          slot: {
            startAt: "asc",
          },
        },
      }),
    ]);

    if (activeSlotRequest) {
      return res.status(409).json({
        message: "Este slot ya tiene una solicitud activa (PENDING/APPROVED). Elige otro slot.",
      });
    }

    if (userPendingRequest) {
      return res.status(409).json({
        message: "Ya tienes una solicitud pendiente. Espera a que sea aprobada o rechazada antes de crear otra.",
        request: userPendingRequest,
      });
    }

    if (userActiveApprovedRequest) {
      return res.status(409).json({
        message: "Ya tienes una cita agendada vigente. Debes esperar a que pase o sea cancelada antes de crear otra solicitud.",
        request: userActiveApprovedRequest,
      });
    }

    // 3) Create request with known DB error handling.
    try {
      const request = await prisma.appointmentRequest.create({
        data: {
          slotId: slotIdBig,
          userId: userIdBig,
          reason,
          extraData: extraData ?? {},
        },
        include: { slot: true },
      });

      return res.status(201).json({ request });
    } catch (e: any) {
      // P2002 = unique constraint (one active request per slot).
      if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") {
        return res.status(409).json({
          message: "Este slot ya tiene una solicitud activa (PENDING/APPROVED). Elige otro slot.",
        });
      }

      // P2003 = FK constraint.
      if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2003") {
        return res.status(400).json({
          message: "Datos invalidos: slotId/userId no existen o no coinciden.",
        });
      }

      console.error("Create request error:", e);
      return res.status(500).json({ message: "Error interno creando solicitud" });
    }
  },

  async my(req: Request, res: Response) {
    const userId = BigInt(req.auth!.userId);
    const items = await prisma.appointmentRequest.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
      include: { slot: { include: { service: true } }, eventMirror: true },
      take: 200,
    });
    return res.json({ items });
  },

  async inbox(_req: Request, res: Response) {
    const items = await prisma.appointmentRequest.findMany({
      where: { status: "PENDING" },
      orderBy: { createdAt: "desc" },
      include: { slot: { include: { service: true } }, user: { include: { profile: true } } },
      take: 200,
    });
    return res.json({ items });
  },

  async scheduled(_req: Request, res: Response) {
    const items = await prisma.appointmentRequest.findMany({
      where: { status: "APPROVED" },
      orderBy: [{ decidedAt: "desc" }, { createdAt: "desc" }],
      include: { slot: { include: { service: true } }, user: { include: { profile: true } }, eventMirror: true },
      take: 200,
    });
    return res.json({ items });
  },

  async approve(req: Request, res: Response) {
    const id = BigInt(req.params.id);
    const actorUserId = BigInt(req.auth!.userId);

    if (!(await actorHasGoogleConnected(actorUserId))) {
      return res.status(409).json({
        message: "Debes conectar Google Calendar antes de aprobar solicitudes.",
      });
    }

    // 1) Verify it exists and is pending.
    const existing = await prisma.appointmentRequest.findUnique({
      where: { id },
      select: { status: true, slotId: true },
    });

    if (!existing) return res.status(404).json({ message: "Solicitud no existe" });

    if (existing.status !== "PENDING") {
      return res.status(409).json({
        message: `No se puede aprobar porque esta en estado ${existing.status}`,
      });
    }

    // 2) Approve.
    let updated;
    try {
      await prisma.$transaction([
        prisma.appointmentRequest.update({
          where: { id },
          data: {
            status: "APPROVED",
            decidedById: actorUserId,
            decidedAt: new Date(),
          },
        }),
        prisma.allowedSlot.update({
          where: { id: existing.slotId },
          data: {
            status: SlotStatus.LOCKED,
          },
        }),
      ]);

      updated = await prisma.appointmentRequest.findUniqueOrThrow({
        where: { id },
        include: { slot: true, user: { include: { profile: true } }, eventMirror: true },
      });
    } catch (e: any) {
      if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2025") {
        return res.status(404).json({ message: "Solicitud no existe (P2025)" });
      }
      console.error("Approve error:", e);
      return res.status(500).json({ message: "Error interno aprobando solicitud" });
    }

    // 3) Google sync.
    try {
      const mirror = await createGoogleEventForApprovedRequest(updated.id, actorUserId);
      return res.json({ request: updated, mirror });
    } catch (e) {
      console.error("Google sync error (approve):", e);
      return res.json({
        request: updated,
        mirror: null,
        warning: "Aprobado, pero fallo la sincronizacion con Google Calendar",
      });
    }
  },

  async reject(req: Request, res: Response) {
    const id = BigInt(req.params.id);
    const { decisionNote } = req.body ?? {};
    const actorUserId = BigInt(req.auth!.userId);

    if (!(await actorHasGoogleConnected(actorUserId))) {
      return res.status(409).json({
        message: "Debes conectar Google Calendar antes de rechazar solicitudes.",
      });
    }

    // 1) Verify it exists and is pending.
    const existing = await prisma.appointmentRequest.findUnique({
      where: { id },
      select: { status: true },
    });

    if (!existing) return res.status(404).json({ message: "Solicitud no existe" });

    if (existing.status !== "PENDING") {
      return res.status(409).json({
        message: `No se puede rechazar porque esta en estado ${existing.status}`,
      });
    }

    // 2) Reject.
    try {
      const updated = await prisma.appointmentRequest.update({
        where: { id },
        data: {
          status: "REJECTED",
          decidedById: actorUserId,
          decidedAt: new Date(),
          decisionNote: decisionNote ?? null,
        },
      });

      return res.json({ request: updated });
    } catch (e: any) {
      if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2025") {
        return res.status(404).json({ message: "Solicitud no existe (P2025)" });
      }
      console.error("Reject error:", e);
      return res.status(500).json({ message: "Error interno rechazando solicitud" });
    }
  },
};
