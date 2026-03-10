// Services API
import { api } from "./client";
import type { ServicesListResponse } from "../types/api.types";

export async function listServices() {
  const res = await api.get<ServicesListResponse>("/services");
  return res.data.services;
}
