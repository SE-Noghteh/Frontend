import { Filter } from "lucide-react";
import { AdminStatusFilter } from "../shared/AdminStatusFilter";

interface JobSeekerFiltersProps {
  status: string;
  onStatusChange: (status: string) => void;
}

const statusOptions = [
  { label: "در انتظار بررسی", value: "pending" },
  { label: "تأیید شده", value: "approved" },
  { label: "رد شده", value: "rejected" },
  { label: "همه وضعیت‌ها", value: "all" },
];

export function JobSeekerFilters({
  status,
  onStatusChange,
}: JobSeekerFiltersProps) {
  return (
    <section className="rounded-2xl border border-border-decorative bg-surface-card p-5 shadow-sm sm:p-6">
      <div className="mb-5 flex items-center gap-3">
        <div className="flex size-10 items-center justify-center rounded-xl bg-ocean-8 text-ocean-3">
          <Filter size={20} />
        </div>

        <div className="flex flex-col gap-1">
          <h2 className="text-card-title font-bold text-text-primary">
            فیلتر کارجویان
          </h2>

          <p className="text-caption text-text-secondary">
            فهرست کارجویان را بر اساس وضعیت بررسی محدود کنید.
          </p>
        </div>
      </div>

      <div className="max-w-xs">
        <AdminStatusFilter
          label="وضعیت بررسی"
          value={status}
          options={statusOptions}
          onChange={onStatusChange}
        />
      </div>
    </section>
  );
}