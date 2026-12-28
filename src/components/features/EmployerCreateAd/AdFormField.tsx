import { stepToman, TOMAN_STEP } from "@/utils/stepToman";

import { useId, type InputHTMLAttributes } from "react";

import { cn } from "@/utils/cn";
import { Dropdown } from "@/components/ui/Dropdown";
import { JalaliDatePicker } from "@/components/ui/JalaliDatePicker";

interface AdFormFieldProps {
  label: string;
  compact?: boolean;
  value: string;
  onChange: (value: string) => void;

  error?: string;
  placeholder?: string;

  type?:
    | "text"
    | "number"
    | "date"
    | "textarea"
    | "select";

  options?: string[];

  min?: number;
  max?: number;
  step?: number;

  disabled?: boolean;
  required?: boolean;
  maxLength?: number;
  rows?: number;
  inputMode?: InputHTMLAttributes<HTMLInputElement>["inputMode"];
}

export function AdFormField({
  label,
  compact = false,
  value,
  onChange,
  error,
  placeholder,
  type = "text",
  options = [],
  min,
  max,
  step,
  disabled = false,
  required = false,
  maxLength,
  rows = 5,
  inputMode,
}: AdFormFieldProps) {
  const id = useId();
  const descriptionId = error ? `${id}-description` : undefined;

  const fieldClass = cn(
    "w-full rounded-lg border bg-white outline-none transition-colors",
    compact ? "px-2.5 py-1.5 text-caption" : "px-3 py-2.5 text-label",
    "disabled:cursor-not-allowed disabled:opacity-50",
    error
      ? "border-error"
      : "border-ocean-blue focus:border-blue",
  );

  return (
    <div className={cn("flex min-w-0 flex-col", compact ? "gap-1" : "gap-1.5")}>

      <label
        htmlFor={id}
        className={cn("font-bold text-text-primary", compact ? "text-caption" : "text-label")}
      >
        {label}
      </label>

      {/* Textarea */}

      {type === "textarea" ? (

        <textarea
          id={id}
          value={value}
          disabled={disabled}
          onChange={(event) =>
            onChange(event.target.value)
          }
          placeholder={placeholder}
          rows={rows}
          required={required}
          maxLength={maxLength}
          aria-describedby={descriptionId}
          aria-invalid={Boolean(error)}
          className={cn(fieldClass, "resize-y")}
        />

      /* Custom dropdown */

      ) : type === "select" ? (

        <Dropdown
          id={id}
          value={value}
          options={options}
          onChange={onChange}
          placeholder={placeholder || "انتخاب کنید"}
          error={Boolean(error)}
          disabled={disabled}
        />

      /* Persian date picker */

      ) : type === "date" ? (

        <JalaliDatePicker
          id={id}
          className={compact ? "!h-11 !gap-1 !px-2.5 !py-1.5 !text-caption [&_.dd-icon]:size-4" : undefined}
          value={value}
          onChange={onChange}
          placeholder={placeholder || "انتخاب تاریخ"}
          error={Boolean(error)}
          disabled={disabled}
        />

      /* Text and number inputs */

      ) : (

        <input
          id={id}
          type={type}
          value={value}
          min={min}
          max={max}
          step={step}
          onKeyDown={step === TOMAN_STEP ? event => stepToman(event, onChange) : undefined}
          required={required}
          maxLength={maxLength}
          inputMode={inputMode}
          disabled={disabled}
          onChange={(event) =>
            onChange(event.target.value)
          }
          placeholder={placeholder}
          aria-describedby={descriptionId}
          aria-invalid={Boolean(error)}
          className={cn(fieldClass, compact && "h-11")}
        />

      )}

      {error && <p id={descriptionId} role="alert" className="text-caption text-error">{error}</p>}

    </div>
  );
}
