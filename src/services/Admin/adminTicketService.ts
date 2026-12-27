import { adminApiClient } from "./adminApiClient";

import type {
  AdminTicket,
  AdminTicketListParams,
  AdminTicketListResponse,
  AdminTicketDetailResponse,
  AdminTicketMessageParams,
  AdminTicketReplyResponse,
  AdminTicketStatusRequest,
  AdminTicketAttachmentResponse,
} from "@/types/Admin/adminTicket";

// --------------------------------------------------
// Admin Tickets
// --------------------------------------------------

export async function getAdminTickets(
  params: AdminTicketListParams = {},
): Promise<AdminTicketListResponse> {
  const response =
    await adminApiClient.get<AdminTicketListResponse>(
      "/admin/tickets",
      {
        params: {
          ...(params.status && { status: params.status }),
          ...(params.category && { category: params.category }),
          limit: params.limit ?? 20,
          offset: params.offset ?? 0,
        },
      },
    );

  return response.data;
}

// --------------------------------------------------
// Ticket Details
// --------------------------------------------------

export const getAdminTicketById = async (
    ticketId: number,
    params?: {
      before_id?: number;
      limit?: number;
    },
  ) => {
    const { data } = await adminApiClient.get(
      `/tickets/${ticketId}`,
      { params },
    );
  
    return data;
  };

// --------------------------------------------------
// Ticket Reply
// --------------------------------------------------

export const replyToAdminTicket = async (
    ticketId: number,
    formData: FormData,
  ) => {
    const { data } = await adminApiClient.post(
      `/tickets/${ticketId}/messages`,
      formData,
      {
        headers: {
          "Content-Type": "multipart/form-data",
        },
      },
    );
  
    return data;
  };

// --------------------------------------------------
// Ticket Status
// --------------------------------------------------

export async function updateAdminTicketStatus(
  id: number,
  payload: AdminTicketStatusRequest,
): Promise<AdminTicket> {
  const response =
    await adminApiClient.put<AdminTicket>(
      `/admin/tickets/${id}/status`,
      payload,
    );

  return response.data;
}

// --------------------------------------------------
// Ticket Attachment
// --------------------------------------------------

export async function getAdminTicketAttachment(
  ticketId: number,
  messageId: number,
  attachmentId: number,
): Promise<AdminTicketAttachmentResponse> {
  const response =
    await adminApiClient.get<AdminTicketAttachmentResponse>(
      `/tickets/${ticketId}/messages/${messageId}/attachments/${attachmentId}`,
    );

  return response.data;
}