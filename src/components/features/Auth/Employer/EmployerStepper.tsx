import { AuthStepper } from "../Shared/AuthStepper";
const STEPS = ["نوع کارفرما", "اطلاعات هویتی", "مدارک", "حساب کاربری", "پایان"] as const;
export function EmployerStepper({ step }: { step: number }) {
  return <AuthStepper step={step} steps={STEPS} />;
}
