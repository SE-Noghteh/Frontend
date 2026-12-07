import { Check } from "lucide-react";

import { cn } from "@/utils/cn";
import { toPersianDigits } from "@/utils/toPersianDigits";

export type CollaborationStepState = "done" | "current" | "failed" | "upcoming";

interface CollaborationStepperProps {
  steps: CollaborationStepState[];
  labels?: readonly string[];
}

const DEFAULT_LABELS = ["توافق", "پرداخت", "انجام کار", "تحویل", "واریز"] as const;
const circle: Record<CollaborationStepState, string> = {
  done: "border-blue bg-blue text-white", current: "border-blue bg-white text-text-primary",
  failed: "border-error bg-white text-error", upcoming: "border-border-soft bg-white text-text-secondary",
};

/** Shared workflow for the employer and job-seeker collaboration views. */
export function CollaborationStepper({ steps, labels = DEFAULT_LABELS }: CollaborationStepperProps) {
  const lastReached = steps.reduce((last, status, index) => status === "upcoming" ? last : index, 0);
  const column = 100 / labels.length;
  const span = 100 - column;
  return <div className="rounded-2xl border border-border-soft bg-white px-3 py-4 shadow-[0_2px_10px_rgba(38,35,33,0.04)] md:px-6 md:py-5">
    <div className="relative">
      <span aria-hidden="true" style={{ insetInlineStart: `${column / 2}%`, width: `${span}%` }} className="absolute top-3.5 h-0.5 bg-border-soft" />
      <span aria-hidden="true" style={{ insetInlineStart: `${column / 2}%`, width: `${(lastReached / (labels.length - 1)) * span}%` }} className="absolute top-3.5 h-0.5 bg-blue" />
      <ol aria-label="مراحل همکاری" className="relative grid" style={{ gridTemplateColumns: `repeat(${labels.length}, minmax(0, 1fr))` }}>
        {labels.map((label, index) => <li key={label} className="flex flex-col items-center gap-1.5 text-center">
          <span aria-current={steps[index] === "current" ? "step" : undefined} className={cn("grid size-7 place-items-center rounded-full border-2 text-caption font-bold", circle[steps[index]])}>
            {steps[index] === "done" ? <Check size={13} aria-hidden="true" /> : toPersianDigits(index + 1)}
          </span>
          <span className={cn("text-[10px] md:text-caption", steps[index] === "current" || steps[index] === "failed" ? "font-bold text-text-primary" : "text-text-secondary")}>{label}</span>
        </li>)}
      </ol>
    </div>
  </div>;
}
