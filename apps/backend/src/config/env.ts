// Validacion de variables de entorno
import { z } from "zod";
import dotenv from "dotenv";

dotenv.config();

const schema = z.object({
  PORT: z.string().default("4000"),
  NODE_ENV: z.string().default("development"),

  DATABASE_URL: z.string(),

  JWT_ACCESS_SECRET: z.string(),
  JWT_REFRESH_SECRET: z.string(),
  ACCESS_TOKEN_TTL_MIN: z.string().default("15"),
  REFRESH_TOKEN_TTL_DAYS: z.string().default("14"),

  COOKIE_SECURE: z.string().default("false"),
  COOKIE_SAMESITE: z.string().default("lax"),

  GOOGLE_CLIENT_ID: z.string().optional(),
  GOOGLE_CLIENT_SECRET: z.string().optional(),
  GOOGLE_REDIRECT_URI: z.string().optional(),
  GOOGLE_CALENDAR_ID: z.string().default("primary"),
  GOOGLE_SCOPES: z.string().default("https://www.googleapis.com/auth/calendar"),
});

export const env = schema.parse(process.env);

export const isProd = env.NODE_ENV === "production";
export const accessTtlMin = Number(env.ACCESS_TOKEN_TTL_MIN);
export const refreshTtlDays = Number(env.REFRESH_TOKEN_TTL_DAYS);
export const cookieSecure = env.COOKIE_SECURE === "true";