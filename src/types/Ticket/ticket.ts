export type TicketRole = "seeker" | "employer" | "parent";
export type ConnectedTicketRole = Exclude<TicketRole, "parent">;
export type TicketStatus = "open" | "answered" | "closed";
export type TicketFilter = "all" | "open" | "closed";
export type TicketCategory = "collaboration" | "internship" | "account" | "postings_and_applications" | "wallet" | "report" | "technical" | "other";
export type TicketReferenceKind = "agreement" | "posting";

export interface TicketCategoryOption {
  code: TicketCategory;
  title: string;
  requires_reference: boolean;
}
export interface TicketReferenceOption {
  id: number;
  kind: TicketReferenceKind;
  title: string;
  status: string;
}
export interface Ticket {
  id: number;
  subject: string;
  category: TicketCategory;
  status: TicketStatus;
  reference?: TicketReferenceOption | null;
  created_at: string;
  updated_at: string;
  owner_id?: number;
  owner_role?: string;
}
export interface TicketAttachment {
  id: number;
  name: string;
  content_type: string;
  size: number;
}
export interface TicketMessage {
  id: number;
  sender: "user" | "admin";
  message: string;
  created_at: string;
  attachments?: TicketAttachment[];
}
export interface TicketThread {
  ticket: Ticket;
  messages: TicketMessage[];
  next_before_id?: number | null;
}
export interface TicketPage {
  tickets: Ticket[];
  next_offset?: number | null;
}
export interface TicketOptionsPage {
  options: TicketReferenceOption[];
  next_offset?: number | null;
}
export interface MessageInput {
  message: string;
  attachments: File[];
}
export interface CreateTicketInput extends MessageInput {
  category: TicketCategory;
  reference?: TicketReferenceOption;
}
