import type { ReactNode } from "react";
export function SignupFrame({ children }: { children: ReactNode }) {
  return <div dir="rtl" className="shared-signup mx-auto w-full max-w-[680px]">{children}</div>;
}
