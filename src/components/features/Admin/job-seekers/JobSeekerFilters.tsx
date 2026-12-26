import { Filter } from "lucide-react";
import { SectionCard } from "@/components/ui/SectionCard";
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
    <SectionCard
      title="فیلتر کارجویان"
      icon={<Filter size={18} />}
    >
      <p className="mb-4 text-caption text-text-secondary">
        فهرست کارجویان را بر اساس وضعیت بررسی محدود کنید.
      </p>

      <div className="max-w-xs">
        <AdminStatusFilter
          label="وضعیت بررسی"
          value={status}
          options={statusOptions}
          onChange={onStatusChange}
        />
      </div>
    </SectionCard>
  );
}