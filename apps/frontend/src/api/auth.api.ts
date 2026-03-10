// Auth API
import { api } from "./client";
import type { AuthLoginResponse, AuthMeResponse } from "../types/api.types";

export type LoginBody = { email: string; password: string };

export type RegisterBody = {
  email: string;
  password: string;
  profile: {
    firstName: string;
    lastName: string;
    idNumber?: string;
    phone?: string;
    address?: string;
    birthDate?: string; // YYYY-MM-DD
    notes?: string;
  };
};

export async function login(body: LoginBody) {
  const res = await api.post<AuthLoginResponse>("/auth/login", body);
  return res.data;
}

export async function register(body: RegisterBody) {
  const res = await api.post<AuthLoginResponse>("/auth/register", body);
  return res.data;
}

export async function me() {
  const res = await api.get<AuthMeResponse>("/auth/me");
  return res.data;
}