import { BriefcaseBusiness, Filter } from "lucide-react";
import { AdminStatusFilter } from "../shared/AdminStatusFilter";

interface EmployerFiltersProps {
  status: string;
  type: string;
  onStatusChange: (status: string) => void;
  onTypeChange: (type: string) => void;
}

const statusOptions = [
  { label: "در انتظار بررسی", value: "pending_review" },
  { label: "تأیید شده", value: "approved" },
  { label: "رد شده", value: "rejected" },
  { label: "همه وضعیت‌ها", value: "all" },
];

const typeOptions = [
  { label: "همه انواع", value: "all" },
  { label: "حقیقی", value: "individual" },
  { label: "حقوقی", value: "legal" },
];

export function EmployerFilters({
  status,
  type,
  onStatusChange,
  onTypeChange,
}: EmployerFiltersProps) {
  return (
    <section className="rounded-2xl border border-border-decorative bg-surface-card p-5 shadow-sm sm:p-6">
      <div className="mb-5 flex items-center gap-3">
        <div className="flex size-10 items-center justify-center rounded-xl bg-ocean-8 text-ocean-3">
          <Filter size={20} />
        </div>

        <div className="flex flex-col gap-1">
          <h2 className="text-card-title font-bold text-text-primary">
            فیلتر کارفرمایان
          </h2>
          <p className="text-caption text-text-secondary">
            برای محدود کردن فهرست، فیلترهای موردنظر را انتخاب کنید.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:max-w-2xl">
        <AdminStatusFilter
          value={status}
          options={statusOptions}
          onChange={onStatusChange}
        />

        <AdminStatusFilter
          label="نوع کارفرما"
          value={type}
          options={typeOptions}
          onChange={onTypeChange}
        />
      </div>
    </section>
  );
}