import { useId } from "react";
import { Dropdown } from "@/components/ui/Dropdown";
import type { DropdownColors } from "@/types/Dropdown/dropdown";

/** Adapts stored IDs to the existing label-based design-system dropdown. */
export function ValueDropdown({ value, options, onChange, colors, label }: {
  value: string;
  options: { value: string; label: string }[];
  onChange: (value: string) => void;
  colors?: DropdownColors;
  label: string;
}) {
  const id = useId();
  const used = new Set<string>();
  const entries = options.map(option => {
    let display = option.label;
    let n = 2;
    while (used.has(display)) display = `${option.label} (${n++})`;
    used.add(display);
    return { ...option, display };
  });
  return <div className="w-full min-w-0" role="group" aria-label={label}>
    <Dropdown id={id} value={entries.find(o => o.value === value)?.display ?? ""}
      options={entries.map(o => o.display)} colors={colors} disabled={!entries.length}
      className="cursor-pointer" onChange={display => {
        const option = entries.find(o => o.display === display);
        if (option) onChange(option.value);
      }} />
  </div>;
}
