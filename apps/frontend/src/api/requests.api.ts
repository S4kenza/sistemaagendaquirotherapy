// Requests API
import { api } from "./client";
import type { AppointmentRequest, InboxResponse, RequestMutationResponse } from "../types/api.types";

export type CreateRequestBody = {
  slotId: string;
  reason: string;
  extraData?: any;
};

export async function createRequest(body: CreateRequestBody) {
  const res = await api.post<RequestMutationResponse>("/requests", body);
  return res.data.request;
}

export async function myRequests() {
  const res = await api.get<InboxResponse>("/requests/my");
  return res.data.items;
}

export async function inboxRequests() {
  const res = await api.get<InboxResponse>("/requests/inbox");
  return res.data.items;
}

export async function scheduledRequests() {
  const res = await api.get<InboxResponse>("/requests/scheduled");
  return res.data.items;
}

export async function approveRequest(id: string) {
  const res = await api.patch<RequestMutationResponse>(`/requests/${id}/approve`);
  return res.data.request;
}

export async function rejectRequest(id: string, decisionNote?: string) {
  const res = await api.patch<RequestMutationResponse>(`/requests/${id}/reject`, {
    decisionNote,
  });
  return res.data.request;
}

