import { AuthStepper } from "../Shared/AuthStepper";
const STEPS = ["کد دعوت", "اطلاعات والد", "حساب کاربری", "پایان"] as const;
export function ParentStepper({ step }: { step: 1 | 2 | 3 | 4 }) {
  return <AuthStepper step={step} steps={STEPS} />;
}
