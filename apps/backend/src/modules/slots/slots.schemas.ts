import { z } from "zod";

export const createSlotSchema = z.object({
  startAt: z.string().min(1),
  endAt: z.string().min(1),
  serviceId: z.union([z.string(), z.number()]).optional(),
  publicNote: z.string().optional(),
  internalNote: z.string().optional(),
  timezone: z.string().optional(),
});

export const updateScheduleSchema = z.object({
  rules: z
    .array(
      z.object({
        weekday: z.number().int().min(0).max(6),
        isActive: z.boolean(),
        startMinute: z.number().int().min(0).max(1439),
        endMinute: z.number().int().min(1).max(1440),
        slotDurationMin: z.number().int().min(5).max(240),
      })
    )
    .length(7),
});

export const createDayOffSchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  reason: z.string().trim().min(1).max(200).optional(),
});
