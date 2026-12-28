export type TicketStatus = "open" | "answered" | "closed";
export type TicketRole = "seeker" | "employer" | "parent";
export type ConnectedTicketRole = Exclude<TicketRole, "parent">;
export type TicketFilter = "all" | "open" | "closed";
export type TicketReferenceKind = "agreement" | "posting";

export type TicketCategory =
  | "collaboration"
  | "internship"
  | "account"
  | "postings_and_applications"
  | "wallet"
  | "report"
  | "technical"
  | "other";

export type TicketOwnerRole =
  | "job_seeker"
  | "employer"
  | "parent"
  | "individual_employer"
  | "legal_employer";

export interface TicketReference {
  id: number;
  kind: TicketReferenceKind;
  status: string;
  title: string;
}
export type TicketReferenceOption = TicketReference;

export interface TicketCategoryOption {
  code: TicketCategory;
  title: string;
  requires_reference: boolean;
}

export interface Ticket {
  id: number;
  category: TicketCategory;
  created_at: string;
  owner_id: number;
  owner_role: TicketOwnerRole;
  reference: TicketReference | null;
  status: TicketStatus;
  subject: string;
  updated_at: string;
}

export interface AdminTicketsResponse {
  tickets: Ticket[];
  next_offset: number | null;
}

export interface AdminTicketFilters {
  status?: TicketStatus;
  category?: TicketCategory;
  limit: number;
  offset: number;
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
