import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ticketKeys } from "@/queryKeys/ticketKeys";
import { createTicket, listTicketCategories, listTicketOptions, listTickets, readTicket, sendTicketMessage, ticketSessionScope } from "@/services/Ticket/ticketService";
import type { ConnectedTicketRole, CreateTicketInput, MessageInput, TicketCategory, TicketRole } from "@/types/Ticket/ticket";

export function useTickets(role: ConnectedTicketRole) {
  const scope = ticketSessionScope(role);
  return useQuery({ queryKey: ticketKeys.list(role, scope), queryFn: ({ signal }) => listTickets(role, signal), retry: false });
}
export function useTicketCategories(role: TicketRole) {
  const connected = role === "parent" ? "seeker" : role;
  const scope = role === "parent" ? 0 : ticketSessionScope(connected);
  return useQuery({ queryKey: ticketKeys.categories(connected, scope), queryFn: ({ signal }) => listTicketCategories(connected, signal), enabled: role !== "parent", staleTime: 300_000, retry: false });
}
export function useTicketOptions(role: TicketRole, category?: TicketCategory) {
  const connected = role === "parent" ? "seeker" : role;
  const scope = role === "parent" ? 0 : ticketSessionScope(connected);
  return useQuery({
    queryKey: ticketKeys.options(connected, scope, category),
    queryFn: ({ signal }) => category ? listTicketOptions(connected, category, signal) : Promise.resolve([]),
    enabled: role !== "parent" && (category === "collaboration" || category === "internship"),
    retry: false,
  });
}
export function useTicketThread(role: ConnectedTicketRole, id: number) {
  const scope = ticketSessionScope(role);
  return useInfiniteQuery({
    queryKey: ticketKeys.thread(role, scope, id),
    queryFn: ({ pageParam, signal }) => readTicket(role, id, pageParam ?? undefined, signal),
    initialPageParam: null as number | null,
    getNextPageParam: (last, _all, before) => {
      const next = last.next_before_id;
      return typeof next === "number" && next > 0 && (before === null || next < before) ? next : undefined;
    },
    enabled: Number.isSafeInteger(id) && id > 0,
    retry: false,
    refetchInterval: 30_000,
  });
}
export function useCreateTicket(role: ConnectedTicketRole) {
  const scope = ticketSessionScope(role);
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateTicketInput) => createTicket(role, input),
    onSuccess: () => { void qc.invalidateQueries({ queryKey: ticketKeys.list(role, scope) }); },
  });
}
export function useSendTicketMessage(role: ConnectedTicketRole, id: number) {
  const scope = ticketSessionScope(role);
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: MessageInput) => sendTicketMessage(role, id, input),
    onSuccess: (message) => {
      qc.setQueryData<import("@tanstack/react-query").InfiniteData<import("@/types/Ticket/ticket").TicketThread, number | null>>(ticketKeys.thread(role, scope, id), old => {
        if (!old?.pages.length) return old;
        const [latest, ...older] = old.pages;
        const messages = latest.messages.some(item => item.id === message.id) ? latest.messages : [...latest.messages, message];
        return { ...old, pages: [{ ...latest, ticket: { ...latest.ticket, status: "open", updated_at: message.created_at }, messages }, ...older] };
      });
      void qc.invalidateQueries({ queryKey: ticketKeys.thread(role, scope, id) });
      void qc.invalidateQueries({ queryKey: ticketKeys.list(role, scope) });
    },
  });
}
