import { CollaborationStepper } from "@/components/features/Collaboration/CollaborationStepper";
import type { CollabStepStatus } from "@/types/Seeker/collab";
import { COLLAB_STEP_LABELS } from "@/utils/getCollabView";

interface CollabStepperProps {
  steps: CollabStepStatus[];
  requiresParent?: boolean;
}

/** Job-seeker adapter for the collaboration stepper shared with the employer view. */
export function CollabStepper({ steps, requiresParent = false }: CollabStepperProps) {
  const labels = requiresParent ? [COLLAB_STEP_LABELS[0], "تأیید والد", ...COLLAB_STEP_LABELS.slice(1)] : COLLAB_STEP_LABELS;
  return <CollaborationStepper steps={steps} labels={labels} />;
}
