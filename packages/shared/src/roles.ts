export const ROLES = {
  USER: "USER",
  SECRETARY: "SECRETARY",
  ADMIN: "ADMIN",
} as const;

export type Role = (typeof ROLES)[keyof typeof ROLES];
