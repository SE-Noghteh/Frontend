import { parentPasswordByteRule, passwordRules } from "@/utils/passwordValidation";

interface PasswordCriteriaProps {
  password: string;
  enforceParentByteLimit?: boolean;
}

export function PasswordCriteria({ password, enforceParentByteLimit = false }: PasswordCriteriaProps) {
  const rules = enforceParentByteLimit ? [...passwordRules, parentPasswordByteRule] : passwordRules;

  return (
    <ul dir="rtl" className="mt-2 flex w-full flex-col gap-1.5 text-right text-caption">
      {rules.map((rule) => {
        const valid = rule.check(password) && password.length > 0;
        return (
          <li key={rule.key} className="flex items-center gap-2">
            <span
              aria-hidden="true"
              className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-full border ${valid ? "border-status-success bg-status-success text-white" : "border-text-disabled"}`}
            >
              {valid && (
                <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                  <polyline points="20 6 9 17 4 12" />
                </svg>
              )}
            </span>
            <span className={valid ? "text-status-success" : "text-text-secondary"}>
              {rule.label}
              <span className="sr-only">{valid ? " — برقرار است" : " — برقرار نیست"}</span>
            </span>
          </li>
        );
      })}
    </ul>
  );
}
