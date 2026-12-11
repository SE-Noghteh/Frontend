import { ChevronDown, ListFilter } from "lucide-react";

interface AdminStatusOption {
  label: string;
  value: string;
}

interface AdminStatusFilterProps {
  label?: string;
  value: string;
  options: AdminStatusOption[];
  onChange: (value: string) => void;
}

export function AdminStatusFilter({
  label = "وضعیت",
  value,
  options,
  onChange,
}: AdminStatusFilterProps) {
  return (
    <div className="flex min-w-52 flex-col gap-2">
      <label className="flex items-center gap-2 text-label font-semibold text-text-primary">
        <ListFilter size={16} className="text-interface-secondary" />
        {label}
      </label>

      <div className="relative">
        <select
          value={value}
          onChange={(event) => onChange(event.target.value)}
          className="w-full appearance-none rounded-xl border border-border-decorative bg-background-page px-4 py-3 pl-10 text-body text-text-primary outline-none transition-all hover:border-ocean-5 focus:border-focus-ring focus:ring-4 focus:ring-blue/10"
        >
          {options.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>

        <ChevronDown
          size={18}
          className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-text-secondary"
        />
      </div>
    </div>
  );
}