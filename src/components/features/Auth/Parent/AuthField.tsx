import {
  AlertCircle,
  Eye,
  EyeOff,
  LockKeyhole,
} from "lucide-react";
import {
  useState,
  type InputHTMLAttributes,
} from "react";

import { cn } from "@/utils/cn";

interface AuthFieldProps
  extends Omit<
    InputHTMLAttributes<HTMLInputElement>,
    "size"
  > {
  label: string;
  error?: string;
  helperText?: string;
  requiredMark?: boolean;
  password?: boolean;
  locked?: boolean;
}

export function AuthField({
  label,
  error,
  helperText,
  requiredMark = false,
  password = false,
  locked = false,
  className,
  type,
  ...props
}: AuthFieldProps) {
  const [showPassword, setShowPassword] =
    useState(false);

  const resolvedType = password
    ? showPassword
      ? "text"
      : "password"
    : type;

  const hasError = Boolean(error);
  const hasTrailingIcon =
    password || locked || hasError;

  const sidePadding =
    password && hasError
      ? "pl-20"
      : hasTrailingIcon
        ? "pl-11"
        : "";

  return (
    <label className="flex w-full flex-col gap-1.5">
      <span className="text-label font-bold text-text-primary">
        {label}
        {requiredMark ? (
          <span className="me-1 text-error">*</span>
        ) : null}
      </span>

      <span className="relative block">
        <input
          {...props}
          dir="rtl"
          type={resolvedType}
          className={cn(
            "h-11 w-full rounded-lg border border-ocean-blue bg-white px-3 text-right text-label text-text-primary outline-none transition",
            "placeholder:text-right placeholder:text-text-disabled focus:border-action-primary focus:ring-2 focus:ring-action-primary/10",
            "disabled:cursor-not-allowed disabled:bg-background-page disabled:text-text-primary disabled:opacity-100",
            hasError &&
              "border-error focus:border-error focus:ring-error/10",
            sidePadding,
            className,
          )}
        />

        {locked ? (
          <LockKeyhole
            size={16}
            aria-hidden="true"
            className="absolute left-3 top-1/2 -translate-y-1/2 text-text-secondary"
          />
        ) : null}

        {hasError && !locked ? (
          <AlertCircle
            size={17}
            aria-hidden="true"
            className={cn(
              "absolute top-1/2 -translate-y-1/2 text-error",
              password ? "left-10" : "left-3",
            )}
          />
        ) : null}

        {password ? (
          <button
            type="button"
            tabIndex={-1}
            aria-label={
              showPassword
                ? "پنهان کردن رمز"
                : "نمایش رمز"
            }
            onClick={() =>
              setShowPassword((current) => !current)
            }
            className="absolute left-3 top-1/2 -translate-y-1/2 text-text-secondary transition hover:text-text-primary"
          >
            {showPassword ? (
              <EyeOff size={18} aria-hidden="true" />
            ) : (
              <Eye size={18} aria-hidden="true" />
            )}
          </button>
        ) : null}
      </span>

      {error ? (
        <span className="text-caption text-error">
          {error}
        </span>
      ) : helperText ? (
        <span className="text-caption leading-6 text-text-secondary">
          {helperText}
        </span>
      ) : null}
    </label>
  );
}
