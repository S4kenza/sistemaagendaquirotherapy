import { prisma } from "../../db/prisma.js";

export async function getRequestFull(id: bigint) {
  return prisma.appointmentRequest.findUnique({
    where: { id },
    include: { slot: { include: { service: true } }, user: { include: { profile: true } }, eventMirror: true },
  });
}