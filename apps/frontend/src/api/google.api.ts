// Google API
import { api } from "./client";
import type { GoogleEventsResponse } from "../types/api.types";

export async function googleStatus() {
  const res = await api.get<{ connected: boolean }>("/google/status");
  return res.data;
}

export async function googleEvents() {
  const res = await api.get<GoogleEventsResponse>("/google/events");
  return res.data.events;
}

export async function openGoogleConnect() {
  const res = await api.get<{ url: string }>("/google/connect-url");
  const popup = window.open(res.data.url, "_blank", "noopener,noreferrer");

  if (!popup) {
    throw new Error("El navegador bloqueo la ventana emergente de Google.");
  }
}
