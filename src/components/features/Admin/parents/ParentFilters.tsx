import { Filter } from "lucide-react";
import { AdminStatusFilter } from "../shared/AdminStatusFilter";

interface ParentFiltersProps {
  status: string;
  onStatusChange: (status: string) => void;
}

const statusOptions = [
  { label: "در انتظار بررسی", value: "pending" },
  { label: "تأیید شده", value: "approved" },
  { label: "رد شده", value: "rejected" },
  { label: "همه وضعیت‌ها", value: "all" },
];

export function ParentFilters({
  status,
  onStatusChange,
}: ParentFiltersProps) {
  return (
    <section className="rounded-2xl border border-border-decorative bg-surface-card p-5 shadow-sm sm:p-6">
      <div className="mb-5 flex items-center gap-3">
        <div className="flex size-10 items-center justify-center rounded-xl bg-green-8 text-green-2">
          <Filter size={20} />
        </div>

        <div className="flex flex-col gap-1">
          <h2 className="text-card-title font-bold text-text-primary">
            فیلتر والدین
          </h2>
          <p className="text-caption text-text-secondary">
            وضعیت بررسی اطلاعات والدین را انتخاب کنید.
          </p>
        </div>
      </div>

      <div className="max-w-xs">
        <AdminStatusFilter
          value={status}
          options={statusOptions}
          onChange={onStatusChange}
        />
      </div>
    </section>
  );
}