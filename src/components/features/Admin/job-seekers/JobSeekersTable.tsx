
import { useMemo } from "react";
import { useNavigate } from "react-router-dom";
import {
  UserRound,
  Phone,
  CreditCard,
  Hash,
  CalendarDays,
  FileCheck2,
  Video,
} from "lucide-react";

import type { AdminJobSeeker } from "@/types/Admin/adminJobSeeker";

import {
  AdminTable,
  type AdminTableColumn,
} from "../shared/AdminTable";
import { AdminStatusBadge } from "../shared/AdminStatusBadge";

interface JobSeekersTableProps {
  data: AdminJobSeeker[];
}

function formatDate(date?: string | null) {
  if (!date) return "—";

  const parsedDate = new Date(date);

  if (Number.isNaN(parsedDate.getTime())) return "—";

  return new Intl.DateTimeFormat("fa-IR", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(parsedDate);
}

function DocumentStatus({ value }: { value: boolean }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-caption font-medium ${
        value
          ? "bg-surface-success text-success"
          : "bg-surface-error text-error"
      }`}
    >
      <FileCheck2 size={14} />
      {value ? "دارد" : "ندارد"}
    </span>
  );
}

function VideoStatus({ value }: { value: boolean }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-caption font-medium ${
        value
          ? "bg-surface-success text-success"
          : "bg-surface-error text-error"
      }`}
    >
      <Video size={14} />
      {value ? "دارد" : "ندارد"}
    </span>
  );
}

export function JobSeekersTable({ data }: JobSeekersTableProps) {
  const navigate = useNavigate();

  const columns = useMemo<AdminTableColumn<AdminJobSeeker>[]>(
    () => [
      {
        key: "id",
        header: "شناسه",
        render: (row) => (
          <span
            dir="ltr"
            className="inline-flex items-center gap-1.5 text-caption font-medium text-text-secondary"
          >
            <Hash size={14} className="text-charcoal-3" />
            {row.id}
          </span>
        ),
      },
      {
        key: "name",
        header: "نام و نام خانوادگی",
        render: (row) => (
          <div className="flex min-w-48 items-center gap-3">
            <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-ocean-8 text-ocean-3">
              <UserRound size={20} />
            </div>

            <span className="font-semibold text-text-primary">
              {row.first_name} {row.last_name}
            </span>
          </div>
        ),
      },
      {
        key: "phone",
        header: "شماره تماس",
        render: (row) => (
          <div className="flex items-center gap-2 text-text-secondary">
            <Phone size={15} className="shrink-0 text-charcoal-3" />
            <span dir="ltr">{row.phone || "—"}</span>
          </div>
        ),
      },
      {
        key: "national_code",
        header: "کد ملی",
        render: (row) => (
          <div className="flex items-center gap-2 text-text-secondary">
            <CreditCard
              size={16}
              className="shrink-0 text-charcoal-3"
            />
            <span dir="ltr">{row.national_code || "—"}</span>
          </div>
        ),
      },
      {
        key: "identity_document",
        header: "مدرک هویتی",
        render: (row) => (
          <DocumentStatus value={row.has_identity_document} />
        ),
      },
      {
        key: "verification_video",
        header: "ویدئوی احراز",
        render: (row) => (
          <VideoStatus value={row.has_verification_video} />
        ),
      },
      {
        key: "parent",
        header: "وضعیت والد",
        render: (row) => {
          const parentStatus = row.parent_approval_required
            ? row.admin_approved_parent
              ? "approved"
              : "pending"
            : "all";

          const parentLabel = row.parent_approval_required
            ? row.admin_approved_parent
              ? "تأیید شده"
              : "در انتظار تأیید"
            : "نیاز ندارد";

          return (
            <AdminStatusBadge
              status={parentStatus}
              label={parentLabel}
            />
          );
        },
      },
      {
        key: "status",
        header: "وضعیت بررسی",
        render: (row) => (
          <AdminStatusBadge status={row.admin_approval_status} />
        ),
      },
      {
        key: "created_at",
        header: "تاریخ ثبت‌نام",
        render: (row) => (
          <div className="flex items-center gap-2 whitespace-nowrap text-text-secondary">
            <CalendarDays
              size={15}
              className="shrink-0 text-charcoal-3"
            />
            <span>{formatDate(row.created_at)}</span>
          </div>
        ),
      },
    ],
    [],
  );

  return (
    <AdminTable
      columns={columns}
      data={data}
      getRowKey={(row) => row.id}
      onRowClick={(row) => navigate(`/admin/job-seekers/${row.id}`)}
    />
  );
}
