export type TicketStatus = "open" | "answered" | "closed";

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
  kind: "agreement" | "posting";
  status: string;
  title: string;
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