import { z } from "zod";

export const createRequestSchema = z.object({
  slotId: z.union([z.string(), z.number()]),
  reason: z.string().min(1),
  extraData: z.any().optional(),
});

export const rejectSchema = z.object({
  decisionNote: z.string().optional(),
});