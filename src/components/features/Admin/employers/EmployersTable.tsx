import { useMemo } from "react";
import { useNavigate } from "react-router-dom";
import {
  BriefcaseBusiness,
  MapPin,
  Phone,
  Hash,
  CalendarDays,
} from "lucide-react";

import { StatusChip } from "@/components/ui/StatusChip";
import type { AdminEmployer } from "@/types/Admin/adminEmployer";

import {
  AdminTable,
  type AdminTableColumn,
} from "../shared/AdminTable";
import { AdminStatusBadge } from "../shared/AdminStatusBadge";

interface EmployersTableProps {
  data: AdminEmployer[];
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

export function EmployersTable({ data }: EmployersTableProps) {
  const navigate = useNavigate();

  const columns = useMemo<AdminTableColumn<AdminEmployer>[]>(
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
        header: "نام کارفرما",
        render: (row) => (
          <div className="flex min-w-48 items-center gap-3">
            <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-ocean-8 text-ocean-3">
              <BriefcaseBusiness size={20} />
            </div>

            <span className="font-semibold text-text-primary">
              {row.name}
            </span>
          </div>
        ),
      },
      {
        key: "type",
        header: "نوع کارفرما",
        render: (row) => (
          <StatusChip
            tone={row.employer_type === "individual" ? "peach" : "info"}
            className="whitespace-nowrap px-3 py-1.5 text-caption font-semibold"
          >
            {row.employer_type === "individual" ? "حقیقی" : "حقوقی"}
          </StatusChip>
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
        key: "location",
        header: "موقعیت",
        render: (row) => (
          <div className="flex min-w-36 items-center gap-2 text-text-secondary">
            <MapPin size={16} className="shrink-0 text-charcoal-3" />
            <span>
              {[row.province, row.city].filter(Boolean).join("، ") || "—"}
            </span>
          </div>
        ),
      },
      {
        key: "status",
        header: "وضعیت بررسی",
        render: (row) => (
          <AdminStatusBadge status={row.review_status} />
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
      onRowClick={(row) => navigate(`/admin/employers/${row.id}`)}
    />
  );
}