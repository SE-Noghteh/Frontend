import { AdminStatusFilter } from "@/components/features/Admin/shared/AdminStatusFilter";

import type {
  TicketCategory,
  TicketStatus,
} from "@/types/Ticket/ticket";

interface TicketFiltersProps {
  status: TicketStatus | "";
  category: TicketCategory | "";
  onStatusChange: (value: TicketStatus | "") => void;
  onCategoryChange: (value: TicketCategory | "") => void;
}

const STATUS_OPTIONS = [
  { label: "همه وضعیت‌ها", value: "" },
  { label: "باز", value: "open" },
  { label: "پاسخ داده شده", value: "answered" },
  { label: "بسته شده", value: "closed" },
];

const CATEGORY_OPTIONS = [
  { label: "همه دسته‌بندی‌ها", value: "" },
  { label: "همکاری", value: "collaboration" },
  { label: "کارآموزی", value: "internship" },
  { label: "حساب کاربری", value: "account" },
  { label: "آگهی و درخواست‌ها", value: "postings_and_applications" },
  { label: "کیف پول", value: "wallet" },
  { label: "گزارش", value: "report" },
  { label: "فنی", value: "technical" },
  { label: "سایر", value: "other" },
];

export function TicketFilters({
  status,
  category,
  onStatusChange,
  onCategoryChange,
}: TicketFiltersProps) {
  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
      <AdminStatusFilter
        label="وضعیت تیکت"
        value={status}
        options={STATUS_OPTIONS}
        onChange={(value) =>
          onStatusChange(value as TicketStatus | "")
        }
      />

      <AdminStatusFilter
        label="دسته‌بندی تیکت"
        value={category}
        options={CATEGORY_OPTIONS}
        onChange={(value) =>
          onCategoryChange(value as TicketCategory | "")
        }
      />
    </div>
  );
}