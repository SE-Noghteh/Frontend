/** Horizontal pill tabs (scrollable on phones). Generic: values and labels come from the caller. */

import { Check } from "lucide-react";
import { cn } from "@/utils/cn";

interface TabPillsProps<T extends string> {
  tabs: { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
  ariaLabel: string;
  variant?: "pill" | "underline" | "filter";
  disabled?: boolean;
  filterColor?: "green" | "peach";
  pillColor?: "blue" | "green";
}

export function TabPills<T extends string>({ tabs, value, onChange, ariaLabel, variant = "pill", disabled = false, filterColor = "green", pillColor = "blue" }: TabPillsProps<T>) {
  if (variant === "filter") {
    const filterClasses = filterColor === "peach"
      ? {
          active: "border-peach-4 bg-peach-7 text-peach-2 hover:bg-peach-6",
          inactive: "border-border-soft bg-white text-text-secondary hover:border-peach-4 hover:bg-peach-8 hover:text-peach-2",
        }
      : {
          active: "border-green-4 bg-green-7 text-green-2 hover:bg-green-6",
          inactive: "border-border-soft bg-white text-text-secondary hover:border-green-5 hover:bg-green-8 hover:text-green-2",
        };
    return (
      <div dir="rtl" role="group" aria-label={ariaLabel} className="flex w-fit min-w-0 max-w-full flex-wrap items-center gap-2">
        {tabs.map(tab => {
          const active = tab.value === value;
          return (
            <button
              key={tab.value}
              type="button"
              aria-pressed={active}
              disabled={disabled}
              onClick={() => onChange(tab.value)}
              className={cn(
                "inline-flex min-h-10 cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-lg border px-3 py-2 text-label font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring disabled:cursor-not-allowed disabled:opacity-60",
                active ? filterClasses.active : filterClasses.inactive,
              )}
            >
              {tab.label}
              <Check size={14} strokeWidth={2} aria-hidden="true" className={cn("shrink-0", !active && "invisible")} />
            </button>
          );
        })}
      </div>
    );
  }
  if (variant === "underline") {
    return (
      <div dir="rtl" className="ml-auto mr-0 w-fit min-w-0 max-w-full self-start overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        <div role="group" aria-label={ariaLabel} className="relative flex w-max items-center gap-5 sm:gap-7">
          <span aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 h-px bg-green-7" />
          {tabs.map(tab => {
            const active = tab.value === value;
            return (
              <button key={tab.value} type="button" aria-pressed={active} disabled={disabled}
                onClick={() => onChange(tab.value)}
                className={cn(
                  "relative min-h-11 shrink-0 cursor-pointer whitespace-nowrap px-1.5 pt-2 pb-3 text-label font-medium transition-colors focus-visible:rounded-sm focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-focus-ring disabled:cursor-not-allowed disabled:opacity-60",
                  active ? "text-green-2 font-bold" : "text-text-secondary hover:text-green-3",
                )}>
                {tab.label}
                {active && <span aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 h-[3px] rounded-full bg-green-3" />}
              </button>
            );
          })}
        </div>
      </div>
    );
  }
  return (
    <div role="tablist" aria-label={ariaLabel} className="-mx-1 flex gap-2 overflow-x-auto px-1 py-1 [scrollbar-width:none]">
      {tabs.map((tab) => {
        const isActive = tab.value === value;
        return (
          <button
            key={tab.value}
            type="button"
            role="tab"
            aria-selected={isActive}
            disabled={disabled}
            onClick={() => onChange(tab.value)}
            className={cn(
              "shrink-0 rounded-xl border px-4 py-2 text-label font-medium transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring",
              isActive
                ? (pillColor === "green" ? "border-green-2 bg-green-2 text-white" : "border-blue bg-blue text-white")
                : "border-border-soft bg-white text-text-secondary hover:border-ocean-6 hover:text-text-primary",
            )}
          >
            {tab.label}
          </button>
        );
      })}
    </div>
  );
}
