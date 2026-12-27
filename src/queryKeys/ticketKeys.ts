import type { ConnectedTicketRole, TicketCategory } from "@/types/Ticket/ticket";

export const ticketKeys = {
  root: (role: ConnectedTicketRole, scope: number) => ["tickets", role, scope] as const,
  list: (role: ConnectedTicketRole, scope: number) => [...ticketKeys.root(role, scope), "list"] as const,
  categories: (role: ConnectedTicketRole, scope: number) => [...ticketKeys.root(role, scope), "categories"] as const,
  options: (role: ConnectedTicketRole, scope: number, category?: TicketCategory) => [...ticketKeys.root(role, scope), "options", category] as const,
  thread: (role: ConnectedTicketRole, scope: number, id: number) => [...ticketKeys.root(role, scope), "thread", id] as const,
};
