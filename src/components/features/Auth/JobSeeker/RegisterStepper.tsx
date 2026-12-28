import { AuthStepper } from "../Shared/AuthStepper";
const STEPS = ["اطلاعات پایه", "حساب کاربری", "اطلاعات والد", "پایان"] as const;
export function RegisterStepper({ currentStep = 1 }: { currentStep?: number }) {
  return <AuthStepper step={currentStep} steps={STEPS} />;
}
