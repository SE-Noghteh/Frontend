import { decodePlan, hasDeliveryPlan } from "@/components/features/Agreement/deliveryPlan";
import type { InternshipProgress, ServerDelivery } from "@/services/Employer/agreementWorkflowApi";

export function deliveryStageSelection(value: string, progress?: InternshipProgress, selected?: number) {
  const stages = hasDeliveryPlan(value) ? decodePlan(value) : [];
  const count = Math.max(1, stages.length, progress?.total_stages ?? 0, progress?.stages?.length ?? 0);
  const ids = Array.from({length: count}, (_, i) => stages[i]?.stageId || progress?.stages?.[i]?.stage_id);
  const current = Math.max(0, ids.findIndex(id => !!id && id === progress?.current_stage_id));
  const index = Math.max(0, Math.min(selected ?? current, count - 1));
  return { index, count, stageId: ids[index], isCurrent: count === 1 || (!!progress?.current_stage_id && ids[index] === progress.current_stage_id) };
}

export function deliveriesForStage(deliveries: readonly ServerDelivery[], selection: ReturnType<typeof deliveryStageSelection>) {
  if (selection.count === 1) return [...deliveries].filter(d => !selection.stageId || !d.stage_id || d.stage_id === selection.stageId).sort((a,b)=>a.id-b.id);
  if (!selection.stageId) return [];
  return deliveries.filter(d => d.stage_id === selection.stageId).sort((a,b)=>a.id-b.id);
}
