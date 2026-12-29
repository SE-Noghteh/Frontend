import type { InternshipProgress, ServerDelivery } from "@/services/Employer/agreementWorkflowApi";

export const internshipFundingLabel = "منتظر پرداخت وجه توسط کارفرما";

export function resolveInternshipProgress(planTotal: number, completed: boolean, progress?: InternshipProgress, deliveries?: readonly ServerDelivery[]) {
  const validCount = (n: unknown): n is number => typeof n === "number" && Number.isInteger(n) && n >= 0;
  const total = validCount(progress?.total_stages) && progress.total_stages > 0
    ? progress.total_stages : Math.max(1, validCount(planTotal) ? planTotal : 1);
  let approved: number | undefined;
  if (completed) approved = total;
  else if (validCount(progress?.approved_stages)) approved = progress.approved_stages;
  else if (progress?.stages?.length && progress.stages.every(stage => !!stage.status)) {
    approved = new Set(progress.stages.filter(stage => stage.status === "approved").map(stage => stage.stage_id)).size;
  } else if (deliveries) {
    const latest = [...deliveries].sort((a, b) => a.id - b.id);
    if (total === 1) approved = Number(["approve", "approved"].includes(latest.at(-1)?.decision ?? ""));
    else if (!latest.length) approved = 0;
    else if (latest.every(delivery => !!delivery.stage_id)) {
      const byStage = new Map<string, ServerDelivery>();
      for (const delivery of latest) byStage.set(delivery.stage_id!, delivery);
      approved = [...byStage.values()].filter(delivery => ["approve", "approved"].includes(delivery.decision ?? "")).length;
    }
  }
  return { total, approved: approved === undefined ? undefined : Math.min(total, approved) };
}
