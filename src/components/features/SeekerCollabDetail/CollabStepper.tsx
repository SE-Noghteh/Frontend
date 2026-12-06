import { CollaborationStepper } from "@/components/features/Collaboration/CollaborationStepper";
import type { CollabStepStatus } from "@/types/Seeker/collab";
import { COLLAB_STEP_LABELS } from "@/utils/getCollabView";

interface CollabStepperProps {
  steps: CollabStepStatus[];
}

/** Job-seeker adapter for the collaboration stepper shared with the employer view. */
export function CollabStepper({ steps }: CollabStepperProps) {
  return <CollaborationStepper steps={steps} labels={COLLAB_STEP_LABELS} />;
}
