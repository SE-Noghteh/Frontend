import type {
    Ticket,
    TicketCategory,
    TicketOwnerRole,
    TicketStatus,
    TicketReference,
    AdminTicketsResponse,
  } from "@/types/Ticket/ticket";
  
  export type AdminTicket = Ticket;
  export type AdminTicketCategory = TicketCategory;
  export type AdminTicketOwnerRole = TicketOwnerRole;
  export type AdminTicketStatus = TicketStatus;
  export type AdminTicketReference = TicketReference;
  
  export type AdminTicketListParams = {
    status?: AdminTicketStatus;
    category?: AdminTicketCategory;
    limit?: number;
    offset?: number;
  };
  
  export type AdminTicketListResponse = AdminTicketsResponse;
  
  export interface AdminTicketAttachment {
    id: number;
    name: string;
    content_type: string;
    size: number;
  }
  
  export interface AdminTicketMessage {
    id: number;
    message: string;
    created_at: string;
    sender: "user" | "admin";
    attachments: AdminTicketAttachment[];
  }
  
  export interface AdminTicketDetailResponse {
    ticket: AdminTicket;
    messages: AdminTicketMessage[];
    next_before_id: number | null;
  }
  
  export interface AdminTicketMessageParams {
    before_id?: number;
    limit?: number;
  }
  
  export type AdminTicketReplyResponse = AdminTicketMessage;
  
  export interface AdminTicketStatusRequest {
    status: "open" | "closed";
  }
  
  export interface AdminTicketAttachmentResponse {
    url: string;
  }