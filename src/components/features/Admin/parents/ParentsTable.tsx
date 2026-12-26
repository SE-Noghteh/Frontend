import { useMemo } from "react";
import { useNavigate } from "react-router-dom";
import {
  UserRound,
  Phone,
  Users,
  Hash,
  CalendarDays,
  FileCheck2,
  Video,
} from "lucide-react";

import { StatusChip } from "@/components/ui/StatusChip";
import type { AdminParent } from "@/types/Admin/adminParent";

import {
  AdminTable,
  type AdminTableColumn,
} from "../shared/AdminTable";
import { AdminStatusBadge } from "../shared/AdminStatusBadge";

import {
  formatParentRelationship,
} from "@/utils/Admin/adminFormatters";

interface ParentsTableProps {
  data: AdminParent[];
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
    <StatusChip
      tone={value ? "success" : "error"}
      icon={<FileCheck2 size={14} />}
      className="px-2.5 py-1.5 text-caption"
    >
      {value ? "دارد" : "ندارد"}
    </StatusChip>
  );
}

function VideoStatus({ value }: { value: boolean }) {
  return (
    <StatusChip
      tone={value ? "success" : "error"}
      icon={<Video size={14} />}
      className="px-2.5 py-1.5 text-caption"
    >
      {value ? "دارد" : "ندارد"}
    </StatusChip>
  );
}

export function ParentsTable({ data }: ParentsTableProps) {
  const navigate = useNavigate();

  const columns = useMemo<AdminTableColumn<AdminParent>[]>(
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
            <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-green-8 text-green-2">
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
        key: "relationship",
        header: "نسبت با فرزند",
        render: (row) => (
          <span className="whitespace-nowrap text-text-secondary">
            {formatParentRelationship(row.relationship) || "—"}
          </span>
        ),
      },
      {
        key: "children",
        header: "تعداد فرزندان",
        render: (row) => (
          <StatusChip
            tone="info"
            icon={<Users size={15} />}
            className="whitespace-nowrap px-3 py-1.5 text-caption font-semibold"
          >
            {row.child_ids.length} فرزند
          </StatusChip>
        ),
      },
      // {
      //   key: "identity_document",
      //   header: "مدرک هویتی",
      //   render: (row) => (
      //     <DocumentStatus value={row.has_identity_document} />
      //   ),
      // },
      // {
      //   key: "consent_video",
      //   header: "ویدئوی رضایت",
      //   render: (row) => (
      //     <VideoStatus value={row.has_consent_video} />
      //   ),
      // },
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
      onRowClick={(row) => navigate(`/admin/parents/${row.id}`)}
    />
  );
}