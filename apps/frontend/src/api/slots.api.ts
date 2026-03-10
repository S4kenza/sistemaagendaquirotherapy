// Slots API
import { api } from "./client";
import type {
  AllowedSlot,
  CalendarSlot,
  DayOffMutationResponse,
  ScheduleConfigResponse,
  SlotMutationResponse,
  SlotsCalendarResponse,
  SlotsPublicResponse,
} from "../types/api.types";

export type CreateSlotBody = {
  serviceId?: string | null;
  startAt: string; // ISO
  endAt: string; // ISO
  timezone?: string;
  publicNote?: string;
  internalNote?: string;
};

export async function listPublicOpenSlots() {
  const res = await api.get<SlotsPublicResponse>("/slots/public");
  return res.data.slots;
}

export async function listCalendarSlots() {
  const res = await api.get<SlotsCalendarResponse>("/slots/calendar");
  return res.data.slots;
}

export async function getScheduleConfig() {
  const res = await api.get<ScheduleConfigResponse>("/slots/schedule");
  return res.data;
}

export async function updateScheduleConfig(rules: Array<{ weekday: number; isActive: boolean; startMinute: number; endMinute: number; slotDurationMin: number }>) {
  const res = await api.put<ScheduleConfigResponse>("/slots/schedule", { rules });
  return res.data;
}

export async function createDayOff(body: { date: string; reason?: string }) {
  const res = await api.post<DayOffMutationResponse>("/slots/day-offs", body);
  return res.data.dayOff;
}

export async function deleteDayOff(dayOffId: string) {
  const res = await api.delete<DayOffMutationResponse>(`/slots/day-offs/${dayOffId}`);
  return res.data.dayOff;
}

export async function createSlot(body: CreateSlotBody) {
  const res = await api.post<SlotMutationResponse>("/slots", body);
  return res.data.slot;
}

export async function cancelSlot(slotId: string) {
  const res = await api.patch<SlotMutationResponse>(`/slots/${slotId}/cancel`);
  return res.data.slot;
}

