import { Sparkles, CalendarDays } from "lucide-react";
import { StatusChip } from "@/components/ui/StatusChip";
import type { SeekerAd } from "@/types/Seeker/seeker";

export function RecommendationReasons({ reasons }: { reasons?: SeekerAd["recommendationReasons"] }) {
  if (!reasons?.length) return null;
  return (
    <span className="inline-flex flex-wrap items-center gap-1.5">
      {reasons.includes("skill") && (
        <StatusChip tone="peach" icon={<Sparkles size={12} aria-hidden="true" />}>
          بر اساس مهارت
        </StatusChip>
      )}
      {reasons.includes("age") && (
        <StatusChip tone="info" icon={<CalendarDays size={12} aria-hidden="true" />}>
          متناسب با سن
        </StatusChip>
      )}
    </span>
  );
}
