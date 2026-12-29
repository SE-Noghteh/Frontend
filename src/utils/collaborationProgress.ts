import type { InternshipProgress, ServerDelivery } from "@/services/Employer/agreementWorkflowApi";
import type { WorkDelivery, WorkVersion } from "@/services/Collaboration/workApi";
import { decodePlan, hasDeliveryPlan } from "@/components/features/Agreement/deliveryPlan";
import { resolveInternshipProgress } from "./internshipProgress";

function percentage(
  shares: readonly (number | undefined)[],
  completed: boolean,
  approvals?: readonly boolean[],
  approvedCount?: number,
) {
  if (completed) return 100;
  const count = approvals?.filter(Boolean).length ?? approvedCount;
  if (!shares.length || count === undefined) return undefined;
  if (count === 0) return 0;
  const hasShares = shares.some(share => share !== undefined && share !== 0);
  if (!hasShares) return Math.round(count * 100 / shares.length);
  if (!shares.every((share): share is number => share !== undefined && Number.isFinite(share) && share >= 0 && share <= 100)) return undefined;
  if (Math.abs(shares.reduce((sum, share) => sum + share, 0) - 100) > 0.000001) return undefined;
  if (count === shares.length) return 100;
  if (!approvals) return shares.every(share => share === shares[0]) ? count * shares[0] : undefined;
  return shares.reduce((sum, share, index) => sum + (approvals[index] ? share : 0), 0);
}

export function workProgressPercent(versions: readonly WorkVersion[], completed: boolean, deliveries?: readonly WorkDelivery[]) {
  const approved = deliveries && new Set(deliveries.filter(delivery => delivery.approved).map(delivery => delivery.version));
  return percentage(versions.map(version => version.payment_percent), completed,
    approved && versions.map((_, index) => approved.has(index + 1)));
}

export function internshipProgressPercent(
  plan: string,
  completed: boolean,
  progress?: InternshipProgress,
  deliveries?: readonly ServerDelivery[],
) {
  const versioned = hasDeliveryPlan(plan);
  const stages = versioned ? decodePlan(plan) : [{ stageId: undefined, percent: 100 }];
  const { approved, total } = resolveInternshipProgress(stages.length, completed, progress, deliveries);
  if (completed) return 100;
  if (total !== stages.length) return approved === 0 ? 0 : undefined;

  const byStage = new Map(progress?.stages?.map(stage => [stage.stage_id, stage.status]));
  const latest = new Map<string, ServerDelivery>();
  for (const delivery of deliveries ?? []) {
    const id = delivery.stage_id;
    if (id && (!latest.has(id) || delivery.id > latest.get(id)!.id)) latest.set(id, delivery);
  }
  const identifiable = stages.every(stage => stage.stageId);
  const approvals = stages.map(stage => {
    const id = stage.stageId;
    if (!id) return undefined;
    const status = byStage.get(id);
    if (status) return status === "approved";
    const decision = latest.get(id)?.decision;
    return decision === undefined ? undefined : decision === "approve" || decision === "approved";
  });
  const knownApproved = approvals.filter(state => state === true).length;
  const allAccountedFor = approvals.every(state => state !== undefined) ||
    (approved !== undefined && knownApproved === approved) ||
    (approved === undefined && !!deliveries && deliveries.every(delivery => !!delivery.stage_id));
  return percentage(stages.map(stage => stage.percent), false,
    identifiable && allAccountedFor ? approvals.map(state => state === true) : undefined, approved);
}
