import { makeInternshipPlan, nextInternshipFunding, tehranDay, type InternshipPlan, type InternshipPaymentMode } from "./internshipPlan";
import type { AgreementScenario } from "@/types/Agreement/agreement";

export type WorkflowPhase = "agreement" | "parent" | "payment" | "scheduled" | "work" | "review" | "revision" | "settlement" | "completed" | "cancelled" | "dispute";
export interface DeliveryAttachment { name: string; size: number; url: string }
export interface DeliveryVersion { number: number; submittedAt: string; description: string; files: DeliveryAttachment[]; receipt?: { channel: "onsite" | "external"; receivedOn: string }; review?: { decision: "approve" | "revision" | "reject"; comment: string; deadline?: string; at: string } }
export interface WorkflowRating { stars: number; comment: string; at: string }
export interface SupportReport { id: string; subject: string; description: string; at: string }
export interface AgreementWorkflow { internship?: InternshipPlan; startDate?: string; incomingStart?: { date: string; decision?: "approve" | "reject" }; phase: WorkflowPhase; enteredAt: string; versions: DeliveryVersion[]; ratings: Partial<Record<"employer" | "seeker", WorkflowRating>>; reports: SupportReport[]; settledAt?: string; cancelReason?: string; wasFunded?: boolean; requiresParent?: boolean; applicant?: {id: string; name: string; age?: number; title?: string} }
export type WorkflowAction =
  | { type: "cancelAgreement" | "fund" }
  | { type: "startWhenDue" }
  | { type: "decideStart"; decision: "approve" | "reject" }
  | { type: "internshipPlan"; mode: InternshipPaymentMode; total: number; months: number }
  | { type: "fundInternship" }
  | { type: "recordReceipt"; channel: "onsite" | "external"; receivedOn: string; description: string }
  | { type: "review"; decision: "approve" | "revision" | "reject"; comment: string; deadline?: string }
  | { type: "rate"; stars: number; comment: string }
  | { type: "report"; subject: string; description: string };
export const RESPONSE_WINDOW_MS = 48 * 60 * 60 * 1000;
export const activePhase = (phase: WorkflowPhase) => !["completed", "cancelled"].includes(phase);
export const fundedPhase = (phase: WorkflowPhase) => ["scheduled", "work", "review", "revision", "settlement", "completed", "dispute"].includes(phase);
export const workflowFunded = (flow: AgreementWorkflow) => !!flow.wasFunded || fundedPhase(flow.phase);
export function responseDeadline(enteredAt?: string) { const n = Date.parse(enteredAt ?? ""); return Number.isFinite(n) ? new Date(n + RESPONSE_WINDOW_MS).toISOString() : undefined; }
const phaseByScenario: Partial<Record<AgreementScenario, WorkflowPhase>> = {
  "awaiting-jobseeker":"agreement", "editing-terms":"agreement", "cancel-dialog":"agreement", "seeker-change-requested":"agreement", "seeker-counter-offer":"agreement", "awaiting-parent":"parent", payment:"payment", "insufficient-balance":"payment", "payment-failed":"payment", "payment-cancelled":"payment", "payment-held":"scheduled", "in-progress":"work", late:"work", "delivery-review":"review", "revision-requested":"revision", "revision-progress":"revision", "revision-history":"review", payout:"settlement", completed:"completed", "dispute-review":"dispute", "dispute-split":"completed", "dispute-refund":"cancelled", "cancel-settlement":"cancelled", "cancelled-by-seeker":"cancelled", "seeker-change-rejected":"agreement", "internship-paid":"work", "internship-unpaid":"work", "internship-completed":"completed"
};
const scenarioByPhase: Record<WorkflowPhase, AgreementScenario> = { agreement:"awaiting-jobseeker", parent:"awaiting-parent", payment:"payment", scheduled:"payment-held", work:"in-progress", review:"delivery-review", revision:"revision-progress", settlement:"payout", completed:"completed", cancelled:"cancel-settlement", dispute:"dispute-review" };
export function workflowScenario(flow: AgreementWorkflow, initial: AgreementScenario): AgreementScenario {
  if (phaseByScenario[initial] === flow.phase && ["late", "insufficient-balance", "payment-failed", "payment-cancelled", "internship-paid", "internship-unpaid", "internship-completed", "revision-history", "editing-terms", "cancel-dialog", "seeker-change-requested", "seeker-change-rejected", "seeker-counter-offer", "dispute-split", "dispute-refund", "cancelled-by-seeker"].includes(initial)) return initial;
  return scenarioByPhase[flow.phase];
}
export function seedWorkflow(scenario: AgreementScenario, now = new Date().toISOString(), overdue = false): AgreementWorkflow {
  const phase = phaseByScenario[scenario] ?? "agreement";
  const at = overdue ? new Date(Date.parse(now) - RESPONSE_WINDOW_MS - 3600000).toISOString() : now;
  const needsVersion = ["review", "revision", "settlement", "completed", "dispute"].includes(phase);
  const exampleFile = { name:"delivery-notes.txt", size:0, url:`data:text/plain;charset=utf-8,${encodeURIComponent("شرح خروجی‌های تحویلی: طرح‌های پست شبکه اجتماعی.")}` };
  const v1: DeliveryVersion = { number:1, submittedAt:at, description:"طرح‌های پست آماده بررسی هستند.", files:[exampleFile] };
  if (phase === "revision" || scenario === "revision-history") v1.review = { decision:"revision", comment:"اندازه لوگو و هماهنگی رنگ پس‌زمینه اصلاح شود.", at, deadline:new Date(Date.parse(now)+2*86400000).toISOString().slice(0,10) };
  if (phase === "settlement" || phase === "completed") v1.review = {decision:"approve", comment:"خروجی‌ها مطابق توافق هستند.", at};
  if (phase === "dispute") v1.review = {decision:"reject", comment:"خروجی‌ها با شرایط توافق مطابقت ندارند.", at};
  const versions = needsVersion ? [v1] : [];
  if (scenario === "revision-history") versions.push({ number:2, submittedAt:now, description:"لوگو و رنگ پس‌زمینه مطابق بازخورد اصلاح شدند.", files:[exampleFile] });
  return { phase, enteredAt:at, versions, ratings:{}, reports:[], wasFunded:fundedPhase(phase)||scenario==="dispute-refund", requiresParent:scenario==="awaiting-parent", ...(phase === "completed" ? {settledAt:now} : {}) };
}
function fail(message = "این عملیات در وضعیت فعلی امکان‌پذیر نیست."): never { throw new Error(message); }
export function transitionWorkflow(flow: AgreementWorkflow, action: WorkflowAction, options: {now?: string} = {}): AgreementWorkflow {
  const at = options.now ?? new Date().toISOString();
  const enter = (phase: WorkflowPhase, extra: Partial<AgreementWorkflow> = {}): AgreementWorkflow => ({ ...flow, ...extra, phase, enteredAt:at });
  const expired = Date.parse(at) >= Date.parse(flow.enteredAt) + RESPONSE_WINDOW_MS;
  switch(action.type) {
    case "startWhenDue": {
      if(flow.phase!=="scheduled" || !flow.startDate || flow.startDate>tehranDay(at)) return fail();
      return enter("work");
    }
    case "decideStart": {
      const proposal=flow.incomingStart;
      if(flow.phase!=="scheduled" || !proposal || proposal.decision || flow.requiresParent || flow.internship || !flow.startDate || proposal.date>=flow.startDate || proposal.date<tehranDay(at)) return fail();
      const updated={incomingStart:{...proposal,decision:action.decision}, ...(action.decision==="approve"?{startDate:proposal.date}:{})};
      return action.decision==="approve" && proposal.date<=tehranDay(at)?enter("work",updated):{...flow,...updated};
    }
    case "internshipPlan": {
      if(flow.phase!=="agreement" || !flow.internship) return fail();
      return {...flow, internship:makeInternshipPlan(action.mode,action.total,action.months,flow.internship.startDate)};
    }
    case "fundInternship": {
      if(!flow.internship || !["payment","scheduled","work","revision","review","settlement"].includes(flow.phase)) return fail();
      const due=nextInternshipFunding(flow.internship,flow.phase,tehranDay(at));
      if(!due.length) return fail("در حال حاضر مبلغی برای پرداخت وجود ندارد.");
      const internship={...flow.internship,funded:[...flow.internship.funded,...due.map(p=>p.index)]};
      return flow.phase==="payment"?enter(internship.startDate<=tehranDay(at)?"work":"scheduled",{internship,wasFunded:true}):{...flow,internship,wasFunded:true};
    }
    case "recordReceipt": {
      if(!["work","revision"].includes(flow.phase) || !action.description.trim() || !["onsite","external"].includes(action.channel) || !/^\d{4}-\d{2}-\d{2}$/.test(action.receivedOn) || !Number.isFinite(Date.parse(action.receivedOn)) || new Date(action.receivedOn).toISOString().slice(0,10)!==action.receivedOn || action.receivedOn>tehranDay(at) || (flow.startDate && action.receivedOn<flow.startDate)) return fail("اطلاعات دریافت خروجی را بررسی کنید.");
      return enter("review",{versions:[...flow.versions,{number:(flow.versions.at(-1)?.number??0)+1,submittedAt:at,description:action.description.trim(),files:[],receipt:{channel:action.channel,receivedOn:action.receivedOn}}]});
    }
    case "cancelAgreement": if (flow.phase === "agreement") return enter("cancelled", {cancelReason:"توافق توسط کارفرما لغو شد."}); return fail();
    case "fund": if(flow.internship) return fail(); if (flow.phase === "payment" && !expired) return enter("scheduled", {wasFunded:true}); return fail(expired ? "مهلت پرداخت پایان یافته است." : undefined);
    case "review": {
      if (flow.phase !== "review" || !flow.versions.length || flow.versions.at(-1)?.review) return fail();
      if (action.decision !== "approve" && !action.comment.trim()) return fail("بازخورد خود را وارد کنید.");
      if (action.decision === "revision" && (!action.deadline || !/^\d{4}-\d{2}-\d{2}$/.test(action.deadline) || !Number.isFinite(Date.parse(action.deadline)) || new Date(action.deadline).toISOString().slice(0,10)!==action.deadline || action.deadline < new Date(Date.parse(at)+3.5*3600000).toISOString().slice(0,10))) return fail("مهلت اصلاح معتبر وارد کنید.");
      const versions = flow.versions.map((v,i) => i === flow.versions.length-1 ? {...v, review:{decision:action.decision, comment:action.comment.trim(), deadline:action.deadline, at}} : v);
      return enter(action.decision === "approve" ? flow.internship?.mode === "unpaid" ? "completed" : "settlement" : action.decision === "revision" ? "revision" : "dispute", {versions});
    }
    case "rate": {
      if (flow.phase !== "completed" || flow.ratings.employer || !Number.isInteger(action.stars) || action.stars < 1 || action.stars > 5 || !action.comment.trim()) return fail("امتیاز و نظر معتبر وارد کنید.");
      return {...flow, ratings:{...flow.ratings, employer:{stars:action.stars,comment:action.comment.trim(),at}}};
    }
    case "report": {
      if (!activePhase(flow.phase) || !action.subject.trim() || !action.description.trim()) return fail("موضوع و شرح مشکل را وارد کنید.");
      return {...flow, reports:[...flow.reports,{id:crypto.randomUUID(),subject:action.subject.trim(),description:action.description.trim(),at}]};
    }
    default: return fail();
  }
}
const key = (adId: string) => `zedlancer:local-collaboration:v1:${adId}`;
export function readWorkflow(adId: string): AgreementWorkflow | null {
  if (!adId.startsWith("mock-")) return null;
  try { const text = localStorage.getItem(key(adId)); return text ? JSON.parse(text) as AgreementWorkflow : null; } catch { return null; }
}
export function writeWorkflow(adId: string, flow: AgreementWorkflow) {
  if (!adId.startsWith("mock-")) throw new Error("شناسه همکاری معتبر نیست.");
  localStorage.setItem(key(adId), JSON.stringify(flow));
  window.dispatchEvent(new Event("local-collaboration-changed"));
}
export function clearWorkflow(adId: string) { if (adId.startsWith("mock-")) { localStorage.removeItem(key(adId)); window.dispatchEvent(new Event("local-collaboration-changed")); } }
