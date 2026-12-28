import type { FinanceRow, FinanceFilter, ParentFinanceContract, ParentFinanceInstallment } from "@/types/Parent/finance";
import type { ParentChild } from "@/services/Parent/dashboardApi";
import type { TimelineStep } from "@/utils/buildRequestTimeline";

export const amounts = (n: unknown): number | undefined => typeof n === "number" && Number.isSafeInteger(n) && n >= 0 ? n : undefined;
const positive = (n: unknown): n is number => (amounts(n) ?? 0) > 0;
const normalized = (s?: string) => s?.trim().toLowerCase() ?? "";
const complete = (s?: string) => ["completed", "paid_out", "paid"].includes(normalized(s));
const funded = (s?: string) => ["funded", "held", "paid", "completed"].includes(normalized(s));
const closed = (s?: string) => ["cancelled", "cancelled_by_employer", "cancelled_by_job_seeker", "expired", "job_seeker_rejected", "parent_rejected"].includes(normalized(s));
const pending = (s?: string) => ["pending", "not_started", "unpaid", "not_funded", "awaiting_payment", "payment_pending", "awaiting_employer_payment", "awaiting_work_funding"].includes(normalized(s));
export function financeDate(value?: string) {
  if (!value) return undefined;
  const date = new Date(value.length === 10 ? value + "T12:00:00+03:30" : value);
  return Number.isFinite(date.getTime()) ? new Intl.DateTimeFormat("fa-IR", { timeZone: "Asia/Tehran", year: "numeric", month: "2-digit", day: "2-digit" }).format(date) : undefined;
}
export const childName = (child?: ParentChild) => child ? [child.first_name, child.last_name].filter(Boolean).join(" ") || "فرزند" : "فرزند";
export const isInternship = (c: ParentFinanceContract) => c.agreement.opportunity_type === "internship";
export const isSimulated = (c: ParentFinanceContract) => normalized(c.agreement.payment_status) === "simulated";
export const contractAmount = (c: ParentFinanceContract) => amounts(c.statement?.agreed_total_toman) ?? amounts(c.agreement.amount_toman) ?? amounts(c.agreement.work?.terms?.amount_toman) ?? amounts(c.agreement.terms?.amount_toman);
export const heldAmount = (c: ParentFinanceContract) => amounts(c.statement?.held_toman) ?? (isSimulated(c) && positive(c.agreement.held_amount_toman) ? undefined : amounts(c.agreement.held_amount_toman));
export function releasedAmount(c: ParentFinanceContract): number | undefined {
  if (isInternship(c)) return 0; // Different workflow: internships are reported as payouts.
  const work = c.agreement.work;
  const statementTotal = amounts(c.statement?.released_toman);
  if (statementTotal !== undefined) return statementTotal;
  if (isSimulated(c)) return 0; // Legacy test contracts do not establish actual releases.
  const total = amounts(work?.released_toman);
  if (total !== undefined) return total;
  const parts = work?.deliveries;
  if (parts?.length && new Set(parts.map(p=>p.version)).size === parts.length && parts.every(p => amounts(p.released_toman) !== undefined)) {
    const sum = parts.reduce((n, p) => n + p.released_toman!, 0);
    return amounts(sum);
  }
  return undefined;
}
export function paidAmount(c: ParentFinanceContract): number | undefined {
  if (isSimulated(c)) return 0; // Exclude the simulated contract from actual payment totals.
  // An installment settlement can be reflected in paid_out_toman already.
  // Prefer that aggregate and use a completed settlement only as fallback.
  const total = isInternship(c) ? amounts(c.schedule?.paid_out_toman) : undefined;
  if (total !== undefined) return total;
  if (normalized(c.settlement?.status) === "completed") return amounts(c.settlement?.seeker_amount_toman);
  if (c.settlement && ["pending", "failed", "not_started"].includes(normalized(c.settlement.status))) return 0;
  return undefined;
}
export function sumMetric(contracts: ParentFinanceContract[], metric: (a: ParentFinanceContract) => number | undefined) {
  let value = 0, missing = 0;
  for (const contract of contracts) {
    const amount = metric(contract);
    if (amount === undefined || !Number.isSafeInteger(value + amount)) missing++;
    else value += amount;
  }
  return { value: missing > 0 && missing === contracts.length ? undefined : value, missing };
}
export const statusLabel = (s?: string) => ({
  pending: "در انتظار", not_started: "شروع نشده", unpaid: "پرداخت نشده", not_funded: "تأمین نشده", not_applicable: "بدون پرداخت",
  funded: "تأمین شده", held: "در امانت", paid: "پرداخت ثبت‌شده", paid_out: "پرداخت ثبت‌شده", released: "آزادشده",
  processing: "در حال انجام", requested: "درخواست شده", rejected: "رد شده", reversed: "برگشت خورده", refunded: "عودت داده شده", credited: "ثبت در کیف پول",
  completed: "تکمیل شده", in_progress: "در جریان", scheduled: "زمان‌بندی شده", simulated: "آزمایشی",
  requires_reconciliation: "نیازمند بررسی", failed: "ناموفق", cancelled: "لغو شده", expired: "منقضی‌شده",
  awaiting_employer_payment: "منتظر پرداخت کارفرما", awaiting_work_funding: "منتظر تأمین اعتبار",
  awaiting_job_seeker_approval: "منتظر تأیید کارجو", awaiting_parent_approval: "منتظر تأیید والد",
  awaiting_work_terms: "در انتظار شرایط همکاری", awaiting_work_terms_approval: "در انتظار تأیید شرایط",
  awaiting_work_delivery_plan: "در انتظار برنامه تحویل", awaiting_work_delivery_plan_review: "در انتظار بررسی برنامه تحویل",
  awaiting_work_final_approval: "در انتظار تأیید نهایی", awaiting_payment: "در انتظار پرداخت", payment_pending: "در انتظار پرداخت",
  cancelled_by_employer: "لغو توسط کارفرما", cancelled_by_job_seeker: "لغو توسط کارجو",
  job_seeker_rejected: "رد شده توسط کارجو", parent_rejected: "رد شده توسط والد",
} as Record<string, string>)[normalized(s)] ?? "نامشخص";
export const paymentModeLabel = (s?: string) => ({ unpaid:"بدون کمک‌هزینه", monthly:"ماهانه", funded_monthly:"تأمین و پرداخت ماهانه", upfront:"ابتدای دوره", end:"پایان دوره" } as Record<string,string>)[normalized(s)] ?? "نامشخص";

function installmentState(part: ParentFinanceInstallment, contract: ParentFinanceContract): Pick<FinanceRow, "filter" | "status" | "tone" | "date"> {
  const fs = normalized(part.funding_status), ps = normalized(part.payout_status);
  if (fs === "simulated" || ps === "simulated") return { filter:"simulated", status:"پرداخت آزمایشی", tone:"neutral" };
  if (complete(ps) || (part.paid_out_at && !ps)) return { filter:"paid", status:"پرداخت ثبت‌شده", tone:"success", date:part.paid_out_at };
  if (fs === "failed" || ps === "failed") return { filter:"other", status:"پرداخت ناموفق", tone:"error", date:part.payout_due_at ?? part.due_at };
  if (closed(contract.agreement.status) || fs === "cancelled" || ps === "cancelled") return { filter:"other", status:"لغو شده", tone:"neutral", date:part.due_at };
  if (funded(fs) || part.funded_at) return { filter:"pending", status:"تأمین شده؛ در انتظار پرداخت", tone:"info", date:part.payout_due_at ?? part.funded_at };
  if (pending(fs) || pending(ps)) return { filter:"pending", status:"در انتظار تأمین یا پرداخت", tone:"warning", date:part.due_at ?? part.payout_due_at };
  return { filter:"other", status:"وضعیت نامشخص", tone:"neutral", date:part.due_at ?? part.payout_due_at };
}
export function financeRows(contracts: ParentFinanceContract[]): FinanceRow[] {
  const rows: FinanceRow[] = [];
  for (const contract of contracts) {
    const a = contract.agreement;
    const add = (suffix: string, value: Omit<FinanceRow, "key" | "contract">) => rows.push({ key: `${a.id}-${suffix}`, contract, ...value });
    const transactions = contract.transactions ?? [];
    const hasRelease = transactions.some(t => t.type === "release" && ["completed", "paid", "released", "credited", "paid_out"].includes(normalized(t.status)));
    for (const transaction of transactions) {
      const state = normalized(transaction.status);
      const tone = ["completed", "paid", "released", "credited", "paid_out"].includes(state) ? "success" : ["failed", "rejected"].includes(state) ? "error" : ["processing", "pending", "requested"].includes(state) ? "info" : "neutral";
      add(`transaction-${transaction.id}`, { kind:"transaction", filter:transaction.type === "withdrawal" ? "withdrawal" : "released", label:transaction.type === "withdrawal" ? "برداشت مرتبط با همکاری" : "واریز ثبت‌شده در کیف پول", status:statusLabel(transaction.status), tone, amount:transaction.amount_toman, date:transaction.settled_at ?? transaction.created_at, transaction });
    }
    // Keep an explicit test-payment record visible, but do not present its
    // contract amount, schedule or release as a confirmed actual payment.
    if (isSimulated(contract) && !contract.statement) {
      add("simulated", { kind:"simulated", filter:"simulated", label:"مبلغ قرارداد", status:"پرداخت آزمایشی", tone:"neutral", amount:contractAmount(contract) });
      continue;
    }
    const held = heldAmount(contract);
    if (positive(held)) add("held", { kind:"held", filter:"held", label:"در امانت", status:"در امانت", tone:"info", amount:held, date:a.funded_at });
    if (isInternship(contract)) {
      const seen = new Set<number>();
      const parts = Array.isArray(contract.schedule?.installments) ? contract.schedule.installments : [];
      let paidRows = 0;
      for (const part of parts) {
        if (!Number.isSafeInteger(part.id) || part.id < 1 || seen.has(part.id) || (part.contract_id != null && part.contract_id !== a.id)) continue;
        seen.add(part.id);
        const amount = amounts(part.amount_toman);
        if (amount === 0) continue; // An unpaid internship has no monetary payout.
        const state = installmentState(part, contract);
        if (state.filter === "paid") paidRows++;
        const title = Number.isSafeInteger(part.number) && part.number > 0 ? `قسط ${part.number.toLocaleString("fa-IR")}` : "قسط کارآموزی";
        add(`installment-${part.id}`, { ...state, kind:"installment", label:title, amount, installment:part });
      }
      if (!paidRows && positive(contract.schedule?.paid_out_toman)) add("payout-total", { kind:"payout", filter:"paid", label:"جمع پرداخت‌های کارآموزی", status:"پرداخت ثبت‌شده", tone:"success", amount:contract.schedule.paid_out_toman });
    } else {
      // Staged work releases are reported on the contract, not as wallet transfers.
      const releases = (a.payment_status !== "simulated" && Array.isArray(a.work?.deliveries) ? a.work.deliveries : []).filter(p => Number.isSafeInteger(p.version) && p.version > 0 && positive(p.released_toman));
      const unique = [...new Map(releases.map(p => [p.version,p])).values()];
      const total = releasedAmount(contract);
      if (!hasRelease && positive(total) && (!unique.length || unique.reduce((sum,p)=> sum + p.released_toman!,0) !== total)) {
        add("release-total", { kind:"release", filter:"released", label:"جمع مبلغ آزادشده", status:"آزادشده", tone:"success", amount:total, date:a.work?.completed_at });
      } else if (!hasRelease) {
        for (const release of unique) add(`release-${release.version}`, { kind:"release", filter:"released", label:`آزادسازی مرحله ${release.version.toLocaleString("fa-IR")}`, status:"آزادشده", tone:"success", amount:release.released_toman, date:release.approved_at, release });
      }
      const shortfall = amounts(contract.statement?.remaining_to_fund_toman) ?? amounts(a.work?.funding_shortfall_toman);
      if (a.status === "awaiting_work_funding" && positive(shortfall)) add("shortfall", { kind:"shortfall", filter:"pending", label:"کسری تأمین اعتبار", status:"منتظر تأمین اعتبار کارفرما", tone:"warning", amount:shortfall, date:a.payment_deadline });
      else if (a.status === "awaiting_employer_payment" && a.payment_status !== "simulated" && positive(contractAmount(contract))) add("funding", {kind:"funding",filter:"pending",label:"تأمین مبلغ قرارداد",status:"در انتظار پرداخت کارفرما",tone:"warning",amount:contractAmount(contract),date:a.payment_deadline});
    }
    const s = contract.settlement;
    if (!s || hasRelease) continue;
    const amount = amounts(s.seeker_amount_toman);
    const settlementStatus = normalized(s.status);
    // The internship schedule is authoritative for paid amounts. Avoid a
    // second row for the same payment; its settlement is shown in detail.
    const coveredBySchedule = isInternship(contract) && amounts(contract.schedule?.paid_out_toman) !== undefined;
    if (settlementStatus === "completed" && positive(amount) && !coveredBySchedule) add("settlement", { kind:"settlement", filter:"paid", label:"تسویه ثبت‌شده", status:"تسویه تکمیل‌شده", tone:"success", amount, date:s.recorded_at });
    else if (["pending","failed"].includes(settlementStatus) && (positive(amount) || s.recorded_at || s.reference) && !coveredBySchedule) add("settlement", { kind:"settlement", filter:settlementStatus==="pending"?"pending":"other", label:"تسویه", status:settlementStatus==="pending"?"در انتظار تسویه":"تسویه ناموفق", tone:settlementStatus==="pending"?"warning":"error", amount, date:s.recorded_at });
  }
  return rows.sort((a,b)=>(Date.parse(b.date ?? "")||0)-(Date.parse(a.date ?? "")||0) || b.contract.agreement.id-a.contract.agreement.id || a.key.localeCompare(b.key));
}
export function matchesFinanceFilter(row: FinanceRow, filter: FinanceFilter) { return filter === "all" || row.filter === filter; }
export function moneyTimeline(row: FinanceRow): TimelineStep[] {
  const a = row.contract.agreement, s = row.contract.settlement, part = row.installment;
  const steps: TimelineStep[] = [];
  if (row.transaction) {
    const transaction = row.transaction;
    const events = transaction.timeline ?? [];
    if (events.length) return events.map(event => {
      const status = normalized(event.status);
      const label = ({ release:"آزادسازی مبلغ", withdrawal:"برداشت", escrow:"امانت", refund:"برگشت مبلغ", credit:"ثبت واریز", debit:"ثبت برداشت" } as Record<string,string>)[normalized(event.kind)] ?? "رویداد مالی";
      return { label, date:financeDate(event.created_at), hint:statusLabel(event.status), state:["completed","paid","released","credited","paid_out"].includes(status)?"done":["failed","rejected"].includes(status)?"failed":"current" };
    });
    return [{ label:row.label, date:financeDate(transaction.settled_at ?? transaction.created_at), hint:row.status, state:["completed","paid","released","credited","paid_out"].includes(normalized(transaction.status))?"done":["failed","rejected"].includes(normalized(transaction.status))?"failed":"current" }];
  }
  if (row.filter === "simulated") return [{label:"وضعیت پرداخت آزمایشی",state:"current",hint:"واریز واقعی برای این رکورد تأیید نشده است."}];
  if (part) {
    steps.push({ label:"تأمین قسط", state:part.funding_status==="simulated"?"upcoming":funded(part.funding_status)||(!part.funding_status&&!!part.funded_at)?"done":part.funding_status==="failed"?"failed":"current", date:part.funding_status==="simulated"?undefined:financeDate(part.funded_at), hint:part.due_at ? "موعد تأمین: " + (financeDate(part.due_at)??"—") : statusLabel(part.funding_status) });
    steps.push({ label:"پرداخت به کارجو", state:row.filter==="paid"?"done":part.payout_status==="failed"?"failed":"upcoming", date:financeDate(part.paid_out_at), hint:part.payout_due_at ? "موعد پرداخت: " + (financeDate(part.payout_due_at)??"—") : statusLabel(part.payout_status) });
  } else {
    if (a.funded_at && a.payment_status !== "simulated") steps.push({ label:"تأمین اعتبار همکاری", state:"done", date:financeDate(a.funded_at) });
    if (row.kind==="held") steps.push({ label:"مبلغ در امانت", state:"current" });
    if (row.kind==="shortfall") steps.push({ label:"تأمین کسری اعتبار", state:"current", date:financeDate(a.payment_deadline) });
    if (row.kind==="funding") steps.push({ label:"تأمین مبلغ قرارداد", state:"current", hint:financeDate(a.payment_deadline) });
    if (row.kind==="release") {
      if (row.release?.approved_at) steps.push({ label:"تأیید مرحله توسط کارفرما", state:"done", date:financeDate(row.release.approved_at) });
      steps.push({ label:"آزادسازی مبلغ", state:"done", hint:"ثبت آزادسازی در همکاری؛ نه تأیید انتقال بانکی" });
    }
    if (row.kind==="settlement" && s) steps.push({ label:"ثبت تسویه", state:s.status==="completed"?"done":s.status==="failed"?"failed":"current", date:financeDate(s.recorded_at) });
    if (row.kind==="payout") steps.push({label:"ثبت پرداخت کارآموزی",state:"done"});
  }
  return steps;
}
