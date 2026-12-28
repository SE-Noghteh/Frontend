import { useId, type TextareaHTMLAttributes } from "react";
import { cn } from "@/utils/cn";

interface TextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  label: string;
  isRequired?: boolean;
  error?: string;
  helperText?: string;
  hideLabel?: boolean;
}
/** Textarea counterpart to the shared Input, including accessible field errors. */
export function Textarea({ id, label, isRequired, error, helperText, hideLabel, className, ...props }: TextareaProps) {
  const generated = useId();
  const fieldId = id ?? generated;
  return <div className="flex w-full min-w-0 flex-col gap-1.5">
    <label htmlFor={fieldId} className={cn("text-label font-medium text-text-primary", hideLabel && "sr-only")}>{label} {isRequired && <span className="text-status-error">*</span>}</label>
    <textarea {...props} id={fieldId} required={isRequired || props.required} aria-invalid={Boolean(error)} aria-describedby={error || helperText ? fieldId + "-hint" : undefined}
      className={cn("w-full resize-y rounded-md border border-border-decorative bg-surface-card px-3 py-2 text-label leading-7 text-text-primary outline-none placeholder:text-text-disabled focus:ring-1 focus:ring-focus-ring", className, error ? "border-status-error focus:ring-status-error" : "")} />
    {(error || helperText) && <p id={fieldId + "-hint"} className={cn("text-caption", error ? "text-status-error" : "text-text-secondary")}>{error || helperText}</p>}
  </div>;
}
