// Users schemas
import { z } from "zod";

const optionalNullableText = z.preprocess((value) => {
  if (value === undefined || value === null) return value;
  if (typeof value === "string") {
    const trimmed = value.trim();
    return trimmed.length === 0 ? null : trimmed;
  }
  return value;
}, z.string().nullable().optional());

export const updateProfileSchema = z.object({
  firstName: z.string().trim().min(1).optional(),
  lastName: z.string().trim().min(1).optional(),
  phone: optionalNullableText,
  address: optionalNullableText,
  idNumber: optionalNullableText,
  birthDate: z.preprocess((value) => {
    if (value === undefined || value === null) return value;
    if (typeof value === "string") {
      const trimmed = value.trim();
      return trimmed.length === 0 ? null : trimmed;
    }
    return value;
  }, z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable().optional()),
  notes: optionalNullableText,
});

export const adminUpdateRoleSchema = z.object({
  role: z.enum(["USER", "SECRETARY", "ADMIN"]),
  isActive: z.boolean().optional(),
});
