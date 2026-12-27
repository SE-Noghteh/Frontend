import { Eye } from "lucide-react";

import { AdminTable } from "@/components/features/Admin/shared/AdminTable";
import { TicketStatusBadge } from "./TicketStatusBadge";

import type {
  Ticket,
  TicketCategory,
  TicketOwnerRole,
} from "@/types/Ticket/ticket";

interface TicketTableProps {
  tickets: Ticket[];
  onTicketClick: (ticket: Ticket) => void;
}

const CATEGORY_LABELS: Record<TicketCategory, string> = {
  collaboration: "همکاری",
  internship: "کارآموزی",
  account: "حساب کاربری",
  postings_and_applications: "آگهی و درخواست‌ها",
  wallet: "کیف پول",
  report: "گزارش",
  technical: "فنی",
  other: "سایر",
};

const ROLE_LABELS: Record<TicketOwnerRole, string> = {
  job_seeker: "کارجو",
  employer: "کارفرما",
  parent: "والد",
  individual_employer: "کارفرمای حقیقی",
  legal_employer: "کارفرمای حقوقی"
};

function formatDate(date: string) {
  return new Intl.DateTimeFormat("fa-IR", {
    dateStyle: "short",
    timeStyle: "short",
  }).format(new Date(date));
}

export function TicketTable({
  tickets,
  onTicketClick,
}: TicketTableProps) {
  const columns = [
    {
      key: "id",
      header: "شناسه",
      render: (ticket: Ticket) => (
        <span className="font-semibold" dir="ltr">
          #{ticket.id}
        </span>
      ),
    },
    {
      key: "subject",
      header: "موضوع تیکت",
      render: (ticket: Ticket) => (
        <span className="font-semibold">
          {ticket.subject || "بدون عنوان"}
        </span>
      ),
    },
    {
      key: "owner",
      header: "صاحب تیکت",
      render: (ticket: Ticket) => (
        <div className="flex flex-col gap-1">
          <span>{ROLE_LABELS[ticket.owner_role] ?? "نامشخص"}</span>
          <span className="text-caption text-text-secondary">
            شناسه: {ticket.owner_id}
          </span>
        </div>
      ),
    },
    {
      key: "category",
      header: "دسته‌بندی",
      render: (ticket: Ticket) =>
        CATEGORY_LABELS[ticket.category],
    },
    {
      key: "status",
      header: "وضعیت",
      render: (ticket: Ticket) => (
        <TicketStatusBadge status={ticket.status} />
      ),
    },
    {
      key: "created_at",
      header: "تاریخ ثبت",
      render: (ticket: Ticket) => (
        <span className="whitespace-nowrap">
          {formatDate(ticket.created_at)}
        </span>
      ),
    },
    {
      key: "updated_at",
      header: "آخرین بروزرسانی",
      render: (ticket: Ticket) => (
        <span className="whitespace-nowrap">
          {formatDate(ticket.updated_at)}
        </span>
      ),
    },
    {
      key: "actions",
      header: "عملیات",
      render: (ticket: Ticket) => (
        <button
          type="button"
          onClick={(event) => {
            event.stopPropagation();
            onTicketClick(ticket);
          }}
          className="inline-flex items-center gap-2 rounded-lg px-3 py-2 text-caption font-semibold text-action-primary transition-colors hover:bg-surface-hover"
        >
          <Eye size={16} />
          مشاهده
        </button>
      ),
    },
  ];

  return (
    <AdminTable
      columns={columns}
      data={tickets}
      getRowKey={(ticket) => ticket.id}
      onRowClick={onTicketClick}
    />
  );
}