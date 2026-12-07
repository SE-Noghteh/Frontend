import { cn } from "@/utils/cn";
import "./authForms.css";

interface AuthStepperProps {
  step: number;
  steps: readonly string[];
}

export function AuthStepper({ step, steps }: AuthStepperProps) {
  return (
    <nav aria-label="مراحل ثبت‌نام" dir="rtl" className="auth-stepper mb-3">
      <ol className="grid list-none p-0" style={{ gridTemplateColumns: `repeat(${steps.length}, minmax(0, 1fr))` }}>
        {steps.map((label, index) => {
          const active = index + 1 === step;
          return (
            <li key={label} aria-current={active ? "step" : undefined} className={cn("auth-stepper-item", active && "auth-stepper-item-active")}>
              <span>{label}</span>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
