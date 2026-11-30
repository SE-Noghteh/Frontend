import {
  CheckCircle2,
  Circle,
  XCircle,
} from "lucide-react";

interface ParentPasswordCriteriaProps {
  password: string;
  confirmPassword?: string;
  showMatch?: boolean;
}

function passwordByteLength(value: string): number {
  return new TextEncoder().encode(value).length;
}

export function getParentPasswordChecks(
  password: string,
) {
  return {
    minLength: password.length >= 8,
    latinCase:
      /[a-z]/.test(password) &&
      /[A-Z]/.test(password),
    number: /\d/.test(password),
    symbol: /[^A-Za-z0-9\s]/.test(password),
    maxBytes: passwordByteLength(password) <= 72,
  };
}

export function isValidParentPassword(
  password: string,
): boolean {
  const checks = getParentPasswordChecks(password);

  return (
    checks.minLength &&
    checks.latinCase &&
    checks.number &&
    checks.symbol &&
    checks.maxBytes
  );
}

export function ParentPasswordCriteria({
  password,
  confirmPassword = "",
  showMatch = false,
}: ParentPasswordCriteriaProps) {
  const checks = getParentPasswordChecks(password);

  const items = [
    {
      label: "حداقل ۸ نویسه",
      valid: checks.minLength,
    },
    {
      label: "حرف بزرگ و کوچک لاتین",
      valid: checks.latinCase,
    },
    {
      label: "حداقل یک عدد",
      valid: checks.number,
    },
    {
      label: "حداقل یک نشانه (مثل ! # $)",
      valid: checks.symbol,
    },
    ...(showMatch
      ? [
          {
            label: "تکرار رمز عبور یکسان است",
            valid:
              confirmPassword.length > 0 &&
              confirmPassword === password,
          },
        ]
      : []),
  ];

  return (
    <ul className="space-y-1.5 text-caption">
      {items.map((item) => {
        const untouched =
          password.length === 0 &&
          (!showMatch ||
            confirmPassword.length === 0);

        return (
          <li
            key={item.label}
            className="flex items-center gap-2 text-text-secondary"
          >
            {untouched ? (
              <Circle
                size={14}
                className="text-text-disabled"
                aria-hidden="true"
              />
            ) : item.valid ? (
              <CheckCircle2
                size={14}
                className="text-success"
                aria-hidden="true"
              />
            ) : (
              <XCircle
                size={14}
                className="text-error"
                aria-hidden="true"
              />
            )}

            <span
              className={
                item.valid && !untouched
                  ? "text-success"
                  : undefined
              }
            >
              {item.label}
            </span>
          </li>
        );
      })}

      {password.length > 0 &&
      !checks.maxBytes ? (
        <li className="flex items-center gap-2 text-caption text-error">
          <XCircle
            size={14}
            aria-hidden="true"
          />
          رمز عبور نباید بیشتر از ۷۲ بایت باشد.
        </li>
      ) : null}
    </ul>
  );
}
