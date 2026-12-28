import { BookOpen, Briefcase } from "lucide-react";

import { StatusChip } from "@/components/ui/StatusChip";
import type { SeekerAdKind } from "@/types/Seeker/seeker";

interface AdKindTagProps {
  kind: SeekerAdKind;
  audience?: "seeker" | "employer";
}

/** "کاری" (blue) or "کارآموزی" (pink). */
export function AdKindTag({ kind, audience = "seeker" }: AdKindTagProps) {
  return kind === "work" ? (
    <StatusChip tone={audience === "employer" ? "employer" : "info"} icon={<Briefcase size={12} aria-hidden="true" />}>
      کاری
    </StatusChip>
  ) : (
    <StatusChip tone={audience === "employer" ? "employer" : "error"} icon={<BookOpen size={12} aria-hidden="true" />}>
      کارآموزی
    </StatusChip>
  );
}
