import { ArrowLeft, CheckCircle2, XCircle } from "lucide-react";
import { ButtonLink } from "@/components/ui/Button";
import { cn } from "@/utils/cn";
import type { RequestPresentation } from "@/services/Seeker/requestPresentation";

export function RequestNextStep({ presentation, compact = false }: { presentation: RequestPresentation; compact?: boolean }) {
  if (!presentation.title) return null;
  const unsuccessful = presentation.stage === "rejected" || presentation.stage === "closed";
  const Icon = unsuccessful ? XCircle : CheckCircle2;
  return (
    <div className={cn("flex flex-col gap-3 rounded-xl border p-4 sm:flex-row sm:items-center", unsuccessful ? "border-border-soft bg-background-page" : "border-peach-6 bg-peach-8 text-peach-2", compact ? "sm:gap-4" : "md:p-5")} role="status">
      <div className="flex min-w-0 flex-1 items-start gap-3">
        <span className={cn("grid size-9 shrink-0 place-items-center rounded-lg", unsuccessful ? "bg-white text-text-secondary" : "bg-white text-peach-2")}><Icon size={20} aria-hidden="true" /></span>
        <div className="min-w-0 space-y-1">
          <p className="text-label font-bold leading-7">{presentation.title}</p>
          {presentation.description && <p className="text-caption leading-6">{presentation.description}</p>}
        </div>
      </div>
      {presentation.action && <ButtonLink to={presentation.action.to} size={compact ? "sm" : "md"} endIcon={<ArrowLeft size={16} aria-hidden="true" />} className="w-full shrink-0 sm:w-auto">{presentation.action.label}</ButtonLink>}
    </div>
  );
}
