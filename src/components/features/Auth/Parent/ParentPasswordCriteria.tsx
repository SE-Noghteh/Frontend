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

export function getParentPasswordChecks(password: string) {
  const byteLength = new TextEncoder().encode(password).length;

  return {
    minBytes: byteLength >= 8,
    maxBytes: byteLength <= 72,
  };
}

export function isValidParentPassword(password: string): boolean {
  const checks = getParentPasswordChecks(password);
  return checks.minBytes && checks.maxBytes;
}

export function ParentPasswordCriteria({
  password,
  confirmPassword = "",
  showMatch = false,
}: ParentPasswordCriteriaProps) {
  const checks = getParentPasswordChecks(password);
  const items = [
    {
      label: "حداقل ۸ بایت",
      valid: checks.minBytes,
    },
    {
      label: "حداکثر ۷۲ بایت",
      valid: checks.maxBytes,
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
          (!showMatch || confirmPassword.length === 0);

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
                item.valid && !untouched ? "text-success" : undefined
              }
            >
              {item.label}
            </span>
          </li>
        );
      })}
    </ul>
  );
}
