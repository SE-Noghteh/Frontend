import { httpClient } from "@/services/api/httpClient";
import { axiosInstance } from "@/services/api/axiosInstance";
import { checkSessionToken, getRoleToken } from "@/services/api/session";
import { getApiErrorMessage } from "@/utils/getApiErrorMessage";
import axios from "axios";
import type { ConnectedTicketRole, CreateTicketInput, MessageInput, Ticket, TicketCategory, TicketCategoryOption, TicketMessage, TicketOptionsPage, TicketPage, TicketReferenceOption, TicketThread } from "@/types/Ticket/ticket";

const sessionRole = (role: ConnectedTicketRole) => role === "seeker" ? "jobseeker" : "employer";
const scopes = new Map<ConnectedTicketRole, { token: string | null; scope: number }>();
let scopeCounter = 0;
/** Scope query caches without placing bearer tokens in query keys. */
export function ticketSessionScope(role: ConnectedTicketRole) {
  const token = getRoleToken(sessionRole(role));
  const current = scopes.get(role);
  if (current && current.token === token) return current.scope;
  const scope = ++scopeCounter;
  scopes.set(role, { token, scope });
  return scope;
}
function client(role: ConnectedTicketRole) {
  const authRole = sessionRole(role);
  const token = getRoleToken(authRole);
  if (!token || !checkSessionToken(authRole, token)) throw new Error("لطفاً دوباره وارد حساب کاربری شوید.");
  return role === "seeker" ? httpClient : axiosInstance;
}
export function ticketApiError(error: unknown) {
  if (axios.isAxiosError(error)) {
    const raw = error.response?.data?.messages;
    if (raw && typeof raw === "object") {
      const messages = Object.values(raw).flat().filter((value): value is string => typeof value === "string" && value.trim().length > 0);
      if (messages.length) return messages.join("، ");
    }
    return getApiErrorMessage(error);
  }
  return error instanceof Error ? error.message : "انجام عملیات ناموفق بود.";
}
function positiveId(id: number) {
  if (!Number.isSafeInteger(id) || id < 1) throw new Error("شناسه تیکت معتبر نیست.");
  return id;
}
function nextOffset(offset: number, next: number | null | undefined) {
  if (next == null || next === 0) return undefined;
  if (!Number.isSafeInteger(next) || next <= offset) throw new Error("صفحه‌بندی پاسخ سرور معتبر نیست.");
  return next;
}
export async function listTickets(role: ConnectedTicketRole, signal?: AbortSignal): Promise<Ticket[]> {
  const all = new Map<number, Ticket>();
  let offset = 0;
  for (;;) {
    const { data } = await client(role).get<TicketPage>("/tickets", { params: { limit: 50, offset }, signal });
    if (!Array.isArray(data?.tickets)) throw new Error("ساختار فهرست تیکت‌ها معتبر نیست.");
    for (const ticket of data.tickets) all.set(positiveId(ticket.id), ticket);
    const next = nextOffset(offset, data.next_offset);
    if (next === undefined) return [...all.values()];
    offset = next;
  }
}
export async function listTicketCategories(role: ConnectedTicketRole, signal?: AbortSignal) {
  const { data } = await client(role).get<{ categories: TicketCategoryOption[] }>("/tickets/categories", { signal });
  if (!Array.isArray(data?.categories)) throw new Error("ساختار دسته‌بندی‌ها معتبر نیست.");
  return data.categories;
}
export async function listTicketOptions(role: ConnectedTicketRole, category: TicketCategory, signal?: AbortSignal): Promise<TicketReferenceOption[]> {
  if (category !== "collaboration" && category !== "internship") return [];
  const all = new Map<string, TicketReferenceOption>();
  let offset = 0;
  for (;;) {
    const { data } = await client(role).get<TicketOptionsPage>(`/tickets/options/${category}`, { params: { limit: 50, offset }, signal });
    if (!Array.isArray(data?.options)) throw new Error("ساختار گزینه‌های مرتبط معتبر نیست.");
    for (const option of data.options) all.set(`${option.kind}:${positiveId(option.id)}`, option);
    const next = nextOffset(offset, data.next_offset);
    if (next === undefined) return [...all.values()];
    offset = next;
  }
}
export async function readTicket(role: ConnectedTicketRole, id: number, beforeId?: number, signal?: AbortSignal) {
  const { data } = await client(role).get<TicketThread>(`/tickets/${positiveId(id)}`, { params: { limit: 30, before_id: beforeId }, signal });
  if (data?.ticket?.id !== id || !Array.isArray(data.messages)) throw new Error("ساختار جزئیات تیکت معتبر نیست.");
  return data;
}
function requestBody(input: MessageInput | CreateTicketInput) {
  const fields: Record<string, string | number> = { message: input.message.trim() };
  if ("category" in input) {
    fields.category = input.category;
    if (input.reference) {
      fields.reference_kind = input.reference.kind;
      fields.reference_id = input.reference.id;
    }
  }
  if (!input.attachments.length) return fields;
  const form = new FormData();
  for (const [key, value] of Object.entries(fields)) form.append(key, String(value));
  for (const attachment of input.attachments) form.append("attachments", attachment);
  return form;
}
export async function createTicket(role: ConnectedTicketRole, input: CreateTicketInput) {
  const body = requestBody(input);
  const { data } = await client(role).post<TicketThread>("/tickets", body, { headers: { "Content-Type": body instanceof FormData ? false : "application/json" } });
  if (!data?.ticket || !Array.isArray(data.messages)) throw new Error("پاسخ ثبت تیکت معتبر نیست.");
  positiveId(data.ticket.id);
  return data;
}
export async function sendTicketMessage(role: ConnectedTicketRole, id: number, input: MessageInput) {
  const body = requestBody(input);
  const { data } = await client(role).post<TicketMessage>(`/tickets/${positiveId(id)}/messages`, body, { headers: { "Content-Type": body instanceof FormData ? false : "application/json" } });
  positiveId(data?.id);
  return data;
}
export async function ticketAttachmentUrl(role: ConnectedTicketRole, ticket: number, message: number, attachment: number) {
  const { data } = await client(role).get<{ url: string }>(`/tickets/${positiveId(ticket)}/messages/${positiveId(message)}/attachments/${positiveId(attachment)}`);
  const url = new URL(data?.url);
  if (!["https:", "http:"].includes(url.protocol)) throw new Error("نشانی دانلود معتبر نیست.");
  return url.href;
}
