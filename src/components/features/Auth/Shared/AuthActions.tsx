import type { ReactNode } from "react";
import { cn } from "@/utils/cn";

export function AuthActions({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div dir="rtl" className={cn("mt-6 grid grid-cols-1 gap-3 sm:grid-cols-[180px_minmax(0,1fr)]", className)}>
      {children}
    </div>
  );
}
