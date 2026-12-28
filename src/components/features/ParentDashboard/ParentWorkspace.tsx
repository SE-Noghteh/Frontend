import { PageHeader } from "@/components/shared/PageHeader/PageHeader";
import { useDashboardScrollTop } from "@/hooks/useDashboardScrollTop";
import { WorkflowHero } from "@/components/features/Agreement/WorkflowHero";
import { TabPills } from "@/components/ui/TabPills";
import { formatDeadline } from "@/utils/formatDeadline";
import RealWorkStudio from "@/components/features/Agreement/RealWorkStudio";
import { CollaborationStepper, type CollaborationStepState } from "@/components/features/Collaboration/CollaborationStepper";
import { settlementPreviewFromApi, previewLabel } from "@/services/Collaboration/settlementPreview";
import { useEffect, useState, type ReactNode } from "react";
import { ParentFinance } from "./ParentFinance";
import "./parentDashboard.css";
import { useQuery, useQueryClient, useMutation } from "@tanstack/react-query";
import { useSearchParams } from "react-router-dom";
import { ArrowLeft, BriefcaseBusiness, GraduationCap, UsersRound, ShieldCheck, BookOpen, Inbox } from "lucide-react";
import { Sidebar } from "@/components/shared/Sidebar/Sidebar";
import { Header } from "@/components/shared/Header/Header";
import { SectionCard } from "@/components/ui/SectionCard";
import { Button } from "@/components/ui/Button";
import { ParentTicketWorkspace } from "@/components/features/Ticket/ParentTicketWorkspace";
import { Dialog } from "@/components/ui/Dialog";
import { Dropdown } from "@/components/ui/Dropdown";
import { ToastViewport } from "@/components/ui/ToastViewport";
import { useSidebar } from "@/hooks/useSidebar";
import { useToastStore } from "@/store/ui/useToastStore";
import { getApiErrorMessage } from "@/utils/getApiErrorMessage";
import type { SidebarNavItem } from "@/types/Navigation/sidebar";
import type { ParentAccount } from "@/types/Auth/parentAuth";
import { getChildren, getInvitations, getParentAgreementsView, getParentAgreementView, getParentChanges, decideAgreement, decideParentChange, pendingParentChange, parentWorkFinished, decideInvitation, type ParentChange, type ParentAgreement, type ParentChild, type ParentInvitation } from "@/services/Parent/dashboardApi";
const labels: Record<string, string> = { preview_completed: previewLabel, awaiting_job_seeker_approval: "منتظر پاسخ کارجو", awaiting_parent_approval: "منتظر تأیید والد", awaiting_employer_payment: "منتظر پرداخت کارفرما", scheduled: "منتظر شروع", in_progress: "در حال انجام", completed: "تمام‌شده", expired: "منقضی‌شده", job_seeker_rejected: "رد شده توسط کارجو", parent_rejected: "رد شده توسط والد", cancelled_by_employer: "لغو توسط کارفرما", cancelled_by_job_seeker: "لغو توسط کارجو", cancelled: "لغو شده", awaiting_parent: "منتظر تأیید والد", approved: "تأیید شده", pending: "در انتظار بررسی", rejected: "رد شده", needs_correction: "نیازمند اصلاح" };
const statusLabel = (status?: string) => labels[status ?? ""] ?? "وضعیت نامشخص";
const pending = (a: ParentAgreement) => a.status === "awaiting_parent_approval" || !!a.workflow?.change_requests?.some(pendingParentChange);
const parentPreview = (_a: ParentAgreement) => undefined as ReturnType<typeof settlementPreviewFromApi>;
const completed = (a: ParentAgreement) => !pending(a) && a.status==="completed";
const shownStatus = (a: ParentAgreement) => pending(a) ? "awaiting_parent_approval" : completed(a) ? (a.status === "completed" ? "completed" : "preview_completed") : a.status;
const active = (a: ParentAgreement) => !completed(a) && ["awaiting_employer_payment", "scheduled", "in_progress"].includes(a.status);
const money = (n?: number) => typeof n === "number" ? `${n.toLocaleString("fa-IR")} تومان` : "—";
const date = (s?: string) => { if (!s)
    return "—"; const d = new Date(s.length === 10 ? `${s}T12:00:00+03:30` : s); return Number.isNaN(d.getTime()) ? "—" : new Intl.DateTimeFormat("fa-IR", { timeZone: "Asia/Tehran", year: "numeric", month: "2-digit", day: "2-digit" }).format(d); };
const name = (c?: Pick<ParentChild, "first_name" | "last_name">) => c ? [c.first_name, c.last_name].filter(Boolean).join(" ") || "فرزند" : "فرزند";
const green = "bg-[#E1E9D0] text-[#485037]";
function Mark({ children }: {
    children: ReactNode;
}) { return <span className={`grid size-11 shrink-0 place-items-center rounded-xl ${green}`}>{children}</span>; }
function Status({ value }: {
    value?: string;
}) { const tone = value === "preview_completed" || value === "approved" || value === "completed" || value === "in_progress" ? green : value?.includes("rejected") || value?.includes("cancelled") ? "bg-error-soft text-error" : "bg-warning-soft text-warning"; return <span className={`inline-flex rounded-full px-3 py-1 text-caption font-medium ${tone}`}>{statusLabel(value)}</span>; }
function Empty({ children }: {
    children: ReactNode;
}) { return <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed border-border-soft p-8 text-center text-label text-text-secondary"><Inbox size={28}/>{children}</div>; }
function LoadError({ retry }: {
    retry: () => void;
}) { return <div className="rounded-xl border border-border-soft p-4 text-label"><p className="mb-3 text-text-secondary">دریافت اطلاعات انجام نشد.</p><Button variant="secondary" size="sm" onClick={retry}>تلاش مجدد</Button></div>; }
function Stat({ label, value }: {
    label: string;
    value: ReactNode;
}) { return <div className="rounded-xl bg-[#F0F4E8] p-4"><p className="text-caption text-[#485037]">{label}</p><p className="mt-2 text-card-title font-bold text-[#485037]">{value}</p></div>; }
function AgreementCard({ a, child, onOpen, collaboration = false }: {
    a: ParentAgreement;
    child?: ParentChild;
    onOpen: () => void;
    collaboration?: boolean;
}) { if (collaboration) return <article className="flex flex-col gap-4 rounded-2xl border border-border-soft bg-white p-5 shadow-[0_2px_10px_rgba(38,35,33,0.04)]">
    <div className="flex items-center justify-between gap-3"><Mark>{a.opportunity_type === "internship" ? <GraduationCap size={23}/> : <BriefcaseBusiness size={23}/>}</Mark><Status value={shownStatus(a)}/></div>
    <div><h2 className="text-card-title font-bold text-text-primary">{a.title || "همکاری"}</h2><p className="mt-1 text-label text-text-secondary">{name(child)} · {a.opportunity_type === "internship" ? "کارآموزی" : "کار"}</p></div>
    <Button className="mt-auto" fullWidth variant="secondary" color="green" endIcon={<ArrowLeft size={16}/>} onClick={onOpen}>{pending(a) ? "بررسی و تصمیم‌گیری" : "مشاهده همکاری"}</Button>
  </article>; return <SectionCard><div className="flex items-start justify-between gap-2"><Mark>{a.opportunity_type === "internship" ? <GraduationCap size={23}/> : <BriefcaseBusiness size={23}/>}</Mark><Status value={shownStatus(a)}/></div><h3 className="mt-3 text-card-title font-bold">{a.title || "همکاری"}</h3><p className="mt-1 text-label text-text-secondary">{name(child)} · {a.opportunity_type === "internship" ? "کارآموزی" : "کار"}</p><div className="my-4 flex flex-wrap justify-between gap-2 border-y border-border-soft py-3 text-caption text-text-secondary"><span>{money(a.amount_toman)}</span><span>شروع: {date(a.terms?.start_date ?? a.starts_at)}</span></div><Button fullWidth variant={pending(a) ? "primary" : "secondary"} color="green" endIcon={<ArrowLeft size={16}/>} onClick={onOpen}>{pending(a) ? "بررسی و تصمیم‌گیری" : "مشاهده همکاری"}</Button></SectionCard>; }
function ChildCard({ child, agreements, open, countsReady, actionLabel = "مشاهده پروفایل فرزند" }: {
    child: ParentChild;
    agreements: ParentAgreement[];
    open: () => void;
    countsReady: boolean;
    actionLabel?: string;
}) { return <SectionCard><div className="flex items-center gap-3"><Mark><UsersRound size={22}/></Mark><div className="min-w-0 flex-1"><h3 className="font-bold">{name(child)}</h3><Status value={child.signup_status}/></div></div><div className="my-4 grid grid-cols-3 gap-2 text-center"><Stat label="همکاری‌ها" value={countsReady ? agreements.length.toLocaleString("fa-IR") : "—"}/><Stat label="در جریان" value={countsReady ? agreements.filter(active).length.toLocaleString("fa-IR") : "—"}/><Stat label="پایان‌یافته" value={countsReady ? agreements.filter(completed).length.toLocaleString("fa-IR") : "—"}/></div><Button variant="secondary" color="green" fullWidth onClick={open}>{actionLabel}</Button></SectionCard>; }

function AgreementDetail({ id, initial, child, parentId, back, openDecision }: {
    id: number;
    initial: ParentAgreement;
    child?: ParentChild;
    parentId: number;
    back: () => void;
    openDecision: (a: ParentAgreement, d: "approve" | "reject", change?: ParentChange) => void;
}) {
    const q = useQuery({ queryKey: ["parent-dashboard", parentId, "agreement", id], queryFn: () => getParentAgreementView(id), retry: false, refetchInterval: 10000, refetchOnWindowFocus: true, refetchOnMount: "always" });
    const changesQ = useQuery({ queryKey: ["parent-dashboard", parentId, "agreement-changes", id], queryFn: () => getParentChanges(id), retry: false, refetchInterval: 10000, refetchOnWindowFocus: true, refetchOnMount: "always" });
    const base = q.data ?? initial;
    const a = { ...base, completionEvidenceReady: !q.isError && base.completionEvidenceReady === true, workflow: { ...base.workflow, change_requests: changesQ.data ?? base.workflow?.change_requests } };
    const t = a.terms;
    const decisionReady = !!q.data && !q.isError && q.isFetchedAfterMount && changesQ.isSuccess && changesQ.isFetchedAfterMount && !changesQ.isError;
    const qc = useQueryClient();
    useEffect(() => {
        const detail = q.data;
        if (!q.isSuccess || !detail) return;
        qc.setQueryData<ParentAgreement[]>(["parent-dashboard", parentId, "agreements"], old => old?.map(item => item.id === id && item.job_seeker_id === detail.job_seeker_id ? detail : item));
    }, [q.data, q.isSuccess, qc, parentId, id]);
    const pendingChanges = a.workflow?.change_requests?.filter(pendingParentChange) ?? [];
    const latestChange = [...(a.workflow?.change_requests ?? [])].sort((x,y)=>y.id-x.id)[0];
    const lastParentDecision = latestChange?.decisions?.filter(d=>d.role === "parent").at(-1)?.decision;
    const hasParentStep = a.requires_parent_approval === true || pending(a) || a.status === "parent_rejected";
    const phases = hasParentStep ? ["توافق", "تأیید والد", "پرداخت", "انجام همکاری", "تحویل", "پایان"] : ["توافق", "پرداخت", "انجام همکاری", "تحویل", "پایان"];
    const preview=parentPreview(a);
    const finished = completed(a);
    // Keep the parent's approval stage, but render the same states as the shared stepper.
    const deliveryStatus = a.delivery_status ?? "";
    const deliveryApproved = ["approve", "approved"].includes(deliveryStatus);
    const deliveryStarted = ["pending", "submitted", "awaiting_review", "request_revision", "revision_requested", "reject", "rejected"].includes(deliveryStatus);
    const baseStep = a.status === "in_progress" ? (deliveryApproved ? 4 : deliveryStarted ? 3 : 2) : a.status === "scheduled" ? 2 : a.status === "awaiting_employer_payment" ? 1 : 0;
    const parentWaiting = hasParentStep && pending(a) && baseStep <= 1;
    const step = finished ? phases.length : hasParentStep ? parentWaiting || a.status === "parent_rejected" ? 1 : baseStep > 0 ? baseStep + 1 : baseStep : baseStep;
    const failed = ["job_seeker_rejected", "parent_rejected", "cancelled_by_employer", "cancelled_by_job_seeker", "cancelled", "expired"].includes(a.status);
    const steps: CollaborationStepState[] = phases.map((_, i) => i < step ? "done" : i === step ? failed ? "failed" : "current" : "upcoming");
    return <div className="space-y-4"><Button variant="text" color="green" onClick={back} startIcon={<ArrowLeft size={17}/>}>بازگشت به همکاری‌ها</Button><div className="flex flex-wrap items-center justify-between gap-2"><h1 className="text-page-title font-bold">{a.title}</h1><Status value={shownStatus(a)}/></div><CollaborationStepper steps={steps} labels={phases}/>{finished&&<SectionCard><p className="font-bold text-green-2">تحویل نهایی همکاری فرزند تأیید شد.</p>{preview&&<p className="mt-2 text-label">{preview.unpaid?"دوره بدون کمک‌هزینه":`مبلغ توافق‌شده: ${money(preview.amount)}`}</p>}</SectionCard>}{q.isError ? <LoadError retry={() => void q.refetch()}/> : null}{changesQ.isError && <SectionCard><p className="text-error text-label">{changesQ.error instanceof Error ? changesQ.error.message : "دریافت درخواست‌های تغییر شرایط انجام نشد."}</p><Button variant="secondary" size="sm" onClick={()=>void changesQ.refetch()}>تلاش مجدد</Button></SectionCard>}{changesQ.isPending && <p className="text-label text-text-secondary">در حال بررسی درخواست‌های تغییر شرایط...</p>}{pendingChanges.map(r=><SectionCard key={r.id}><div className="flex items-center gap-3"><Mark><ShieldCheck size={23}/></Mark><div><h2 className="font-bold">در انتظار تأیید شما</h2><p className="text-label text-text-secondary">کارجو شرایط پیشنهادی را پذیرفته است. قبل از پرداخت، شرایط جدید را بررسی کنید.</p></div></div><dl className="mt-4 grid gap-3 text-label sm:grid-cols-2"><div>مبلغ فعلی: {money(a.amount_toman)}</div><div>مبلغ پیشنهادی: {money(r.terms?.amount_toman)}</div><div>تاریخ شروع: {date(r.terms?.start_date)}</div><div>تاریخ تحویل: {date(r.terms?.delivery_deadline)}</div>{r.terms?.duration_months !== undefined && <div>مدت (ماه): {r.terms.duration_months}</div>}{r.terms?.payment_mode && <div>روش پرداخت: {({monthly:"ماهانه",funded_monthly:"ماهانه",upfront:"ابتدای دوره",end:"پایان دوره",unpaid:"بدون کمک‌هزینه"} as Record<string,string>)[r.terms.payment_mode] ?? r.terms.payment_mode}</div>}</dl>{r.terms?.description && <p className="mt-3 whitespace-pre-wrap break-words text-label">{r.terms.description}</p>}{r.terms?.deliverables?.map((d,i)=><p key={i} className="text-label break-words">• {d}</p>)}<div className="mt-4 flex flex-wrap justify-end gap-2"><Button color="green" disabled={!decisionReady || !r.terms} onClick={()=>openDecision(a,"approve",r)}>تأیید شرایط همکاری</Button><Button color="error" variant="secondary" disabled={!decisionReady || !r.terms} onClick={()=>openDecision(a,"reject",r)}>رد شرایط همکاری</Button></div></SectionCard>)}{!pendingChanges.length && (lastParentDecision === "approve" || lastParentDecision === "approved" || lastParentDecision === "reject" || lastParentDecision === "rejected") && <SectionCard><p className="text-label font-medium">{lastParentDecision === "approve" || lastParentDecision === "approved" ? "تأیید شما برای پیشنهاد تغییر شرایط ثبت شده است." : "رد پیشنهاد تغییر شرایط توسط شما ثبت شده است."}</p></SectionCard>}<div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1fr)_18rem]"><div className="space-y-4">{a.status === "awaiting_parent_approval" && pendingChanges.length === 0 && <SectionCard><div className="flex items-center gap-3"><Mark><ShieldCheck size={23}/></Mark><div><h2 className="font-bold">در انتظار تأیید شما</h2><p className="text-caption text-text-secondary">کارجو شرایط همکاری را تأیید کرده است. لطفاً قرارداد را بررسی کنید و تصمیم خود را ثبت کنید.</p>{a.parent_decision_deadline && <p className="mt-2 text-caption font-medium text-text-secondary">مهلت پاسخ: {formatDeadline(a.parent_decision_deadline)}</p>}</div></div><div className="mt-4 flex flex-wrap justify-end gap-2"><Button color="green" disabled={!decisionReady || !a.active_version_id} onClick={() => openDecision(a, "approve")}>تأیید همکاری</Button><Button color="error" variant="secondary" disabled={!decisionReady || !a.active_version_id} onClick={() => openDecision(a, "reject")}>رد همکاری</Button></div></SectionCard>}<SectionCard><h2 className="mb-4 font-bold">شرایط توافق</h2><p className="whitespace-pre-wrap break-words text-label leading-7">{t?.description ?? a.description ?? "—"}</p><dl className="mt-4 grid gap-4 sm:grid-cols-2 text-label"><div><dt className="text-caption text-text-secondary">مبلغ توافق</dt><dd>{money(a.amount_toman)}</dd></div><div><dt className="text-caption text-text-secondary">تاریخ شروع</dt><dd>{date(t?.start_date ?? t?.internship?.start_date ?? a.starts_at)}</dd></div><div><dt className="text-caption text-text-secondary">تاریخ تحویل / پایان</dt><dd>{date(t?.delivery_deadline ?? a.delivery_deadline ?? a.ends_at)}</dd></div><div><dt className="text-caption text-text-secondary">نحوه همکاری</dt><dd>{({ online: "دورکاری", onsite: "حضوری", hybrid: "ترکیبی" } as Record<string, string>)[t?.work_mode ?? ""] ?? "—"}</dd></div></dl>{t?.deliverables?.length ? <div className="mt-4 border-t border-border-soft pt-3"><h3 className="mb-2 font-bold text-label">خروجی‌های مورد انتظار</h3>{t.deliverables.map((d, i) => <p key={i} className="text-label break-words">• {d}</p>)}</div> : null}</SectionCard>{a.workflow?.versions?.length ? <SectionCard><h2 className="mb-3 font-bold">نسخه‌های قرارداد</h2>{a.workflow.versions.map(v => <div key={v.id} className="flex flex-wrap justify-between gap-2 border-t border-border-soft py-3 text-label"><span>نسخه {v.id.toLocaleString("fa-IR")}{v.id === a.active_version_id ? " · فعال" : ""}</span><span>{date(v.created_at)}</span></div>)}</SectionCard> : null}{a.workflow?.change_requests?.length ? <SectionCard><h2 className="mb-3 font-bold">درخواست‌های تغییر</h2>{a.workflow.change_requests.map(r => <div key={r.id} className="border-t border-border-soft py-3 text-label"><p>{r.reason || "تغییر شرایط توافق"}</p><p className="text-caption text-text-secondary">{pendingParentChange(r) ? "در انتظار تأیید شما" : statusLabel(r.status)}</p>{pendingParentChange(r) && <div className="mt-3 space-y-3"><p>کارجو شرایط پیشنهادی را پذیرفته است. لطفاً شرایط جدید را بررسی کنید.</p><dl className="grid gap-2 sm:grid-cols-2"><div>مبلغ پیشنهادی: {money(r.terms?.amount_toman)}</div><div>شروع: {date(r.terms?.start_date)}</div><div>تحویل: {date(r.terms?.delivery_deadline)}</div>{r.terms?.duration_months !== undefined && <div>مدت (ماه): {r.terms.duration_months}</div>}{r.terms?.payment_mode && <div>روش پرداخت: {({monthly:"ماهانه",funded_monthly:"ماهانه",upfront:"ابتدای دوره",end:"پایان دوره",unpaid:"بدون کمک‌هزینه"} as Record<string,string>)[r.terms.payment_mode] ?? r.terms.payment_mode}</div>}</dl>{r.terms?.description && <p className="whitespace-pre-wrap break-words">{r.terms.description}</p>}{r.terms?.deliverables?.map((d,i)=><p key={i} className="break-words">• {d}</p>)}</div>}</div>)}</SectionCard> : null}{a.workflow?.deliveries?.length ? <SectionCard><h2 className="mb-3 font-bold">تحویل‌ها</h2>{a.workflow.deliveries.map(d => <div key={d.id} className="border-t border-border-soft py-3 text-label"><p className="break-words">{d.description || "تحویل خروجی"}</p><p className="text-caption text-text-secondary">{date(d.created_at)}</p></div>)}</SectionCard> : null}</div><aside className="space-y-4"><SectionCard><div className="flex items-center gap-3"><Mark><UsersRound size={22}/></Mark><div><p className="text-caption text-text-secondary">فرزند</p><strong>{name(child)}</strong></div></div></SectionCard><SectionCard><h2 className="mb-3 font-bold">وضعیت همکاری</h2><Status value={shownStatus(a)}/>{a.delivery_overdue && !completed(a) ? <p className="mt-3 text-label text-warning">مهلت تحویل گذشته است.</p> : null}{a.reason ? <p className="mt-3 text-label break-words">{a.reason}</p> : null}</SectionCard></aside></div></div>;
}
export function ParentWorkspace({ parent, onLogout, isLoggingOut }: {
    parent: ParentAccount;
    onLogout: () => void | Promise<void>;
    isLoggingOut: boolean;
}) {
    useDashboardScrollTop();
    const [params, setParams] = useSearchParams();
    const tab = params.get("tab") ?? "home";
    const page = ["home", "children", "collabs", "chat", "wallet", "support"].includes(tab) ? tab : "home";
    const childId = Number(params.get("child"));
    const contractId = Number(params.get("contract"));
    const [filter, setFilter] = useState("all");
    const [childFilter, setChildFilter] = useState("all");
    const { isDesktop, collapsed, drawerOpen, expanded, toggle, closeDrawer } = useSidebar();
    useEffect(() => () => closeDrawer(), [closeDrawer]);
    const qc = useQueryClient();
    const toast = useToastStore(s => s.showToast);
    const key = ["parent-dashboard", parent.id] as const;
    const childrenQ = useQuery({ queryKey: [...key, "children"], queryFn: getChildren, retry: false, refetchInterval: 30000 });
    const invitationsQ = useQuery({ queryKey: [...key, "invitations"], queryFn: getInvitations, retry: false, refetchInterval: 15000 });
    const agreementsQ = useQuery({ queryKey: [...key, "agreements"], queryFn: getParentAgreementsView, retry: false, refetchInterval: 15000, refetchOnWindowFocus: true });
    const children = childrenQ.data ?? [];
    const invitations = invitationsQ.data ?? [];
    const agreements = agreementsQ.data ?? [];
    const waiting = agreements.filter(pending);
    const selectedChild = children.find(c => c.id === childId);
    const selectedAgreement = agreements.find(a => a.id === contractId);
    const childName = (id: number) => children.find(c => c.id === id);
    const own = (id: number) => agreements.filter(a => a.job_seeker_id === id);
    const go = (key: string, extra: Record<string, string> = {}) => { setParams({ tab: key, ...extra }); closeDrawer(); };
    const openAgreement = (id: number) => go("collabs", { contract: String(id) });
    const openChild = (id: number) => go("children", { child: String(id) });
    const [confirmation, setConfirmation] = useState<{
        type: "agreement";
        agreement: ParentAgreement;
        change?: ParentChange;
        decision: "approve" | "reject";
    } | {
        type: "invitation";
        invitation: ParentInvitation;
        decision: "approve" | "reject";
    } | null>(null);
    const [reason, setReason] = useState("");
    const mutation = useMutation({ mutationFn: async () => { if (!confirmation)
            throw new Error("درخواست معتبر نیست."); if (confirmation.type === "agreement")
            return confirmation.change ? decideParentChange(confirmation.agreement, confirmation.change, confirmation.decision, reason) : decideAgreement(confirmation.agreement, confirmation.decision, reason); await decideInvitation(confirmation.invitation.job_seeker_id, confirmation.decision === "approve"); }, onSuccess: async () => { setConfirmation(null); setReason(""); toast({ tone: "success", title: "تصمیم شما ثبت شد." }); await qc.invalidateQueries({ queryKey: key }); }, onError: async (e) => { toast({ tone: "error", title: "ثبت تصمیم انجام نشد", description: e instanceof Error && !('response' in e) ? e.message : getApiErrorMessage(e) }); await qc.invalidateQueries({ queryKey: key }); } });
    const ask = (a: ParentAgreement, d: "approve" | "reject", change?: ParentChange) => { setReason(""); setConfirmation({ type: "agreement", agreement: a, decision: d, change }); };
    const nav: SidebarNavItem[] = [{ key: "home", label: "خانه", icon: "home" }, { key: "children", label: "فرزندان", icon: "user", ...(invitations.length ? { badge: invitations.length } : {}) }, { key: "collabs", label: "همکاری‌ها", icon: "grid", ...(waiting.length ? { badge: waiting.length, badgeTone: "warning" as const } : {}) }, { key: "chat", label: "گفت‌وگوها", icon: "chat" }, { key: "wallet", label: "مالی", icon: "wallet" }, { key: "support", label: "پشتیبانی", icon: "help" }];
    const cards = (items: ParentAgreement[], collaboration = false) => items.length ? <div className={collaboration ? "grid gap-4 lg:grid-cols-2" : "grid gap-3 md:grid-cols-2"}>{items.map(a => <AgreementCard key={a.id} a={a} collaboration={collaboration} child={childName(a.job_seeker_id)} onOpen={() => openAgreement(a.id)}/>)}</div> : <Empty>همکاری‌ای در این بخش وجود ندارد.</Empty>;
    const loading = (q: {
        isPending: boolean;
        isError: boolean;
        refetch: () => unknown;
    }, content: ReactNode) => q.isPending ? <Empty>در حال دریافت اطلاعات...</Empty> : q.isError ? <LoadError retry={() => void q.refetch()}/> : content;
    const childCards = children.length ? <div className="grid gap-3 md:grid-cols-2">{children.map(c => <ChildCard key={c.id} countsReady={agreementsQ.isSuccess} child={c} agreements={own(c.id)} open={() => openChild(c.id)}/>)}</div> : <Empty>هنوز فرزندی به حساب شما متصل نشده است.</Empty>;
    const allChildrenLabel = "همه فرزندان";
    const childOptions = [{ id: "all", label: allChildrenLabel }, ...children.map(c => {
        const label = name(c);
        const needsId = label === allChildrenLabel || children.some(other => other.id !== c.id && name(other) === label);
        return { id: String(c.id), label: needsId ? `${label} (${c.id.toLocaleString("fa-IR")})` : label };
    })];
    const selectedChildOption = childOptions.find(option => option.id === childFilter) ?? childOptions[0];
    const shown = agreements.filter(a => (selectedChildOption.id === "all" || String(a.job_seeker_id) === selectedChildOption.id) && (filter === "all" || (filter === "pending" && pending(a)) || (filter === "active" && active(a)) || (filter === "completed" && completed(a))));
    return <div dir="rtl" className="parent-dashboard min-h-svh bg-background-page text-text-primary"><Header onMenuToggle={toggle} menuExpanded={expanded} parentSession={{ fullName: name(parent), onLogout, isLoggingOut }}/><div className="mx-auto flex w-full max-w-[1440px] items-start gap-6 p-4 pb-28 lg:p-6"><Sidebar items={nav} bottomItems={nav.filter(item => item.key !== "support")} activeKey={page} onSelect={k => { if (k === "collabs") {
        setChildFilter("all");
        setFilter("all");
    } go(k); }} collapsed={collapsed} drawerOpen={drawerOpen} onDrawerClose={closeDrawer} theme={{ activeBg: "#485037", activeText: "#FFFFFF", hoverBg: "#F0F4E8", pressedBg: "#E1E9D0" }} className="sticky top-6 min-h-[calc(100svh-7.5rem)] self-start" footer={(!isDesktop || !collapsed) ? <div className="rounded-xl bg-[#F0F4E8] p-3 text-caption text-[#485037]"><strong>حساب والد</strong><p className="mt-1 truncate">{name(parent)}</p></div> : undefined}/><main className="min-w-0 flex-1 space-y-5">
 {page === "home" && <><div className="rounded-2xl border border-border-soft bg-white p-5"><div className="flex flex-wrap items-center justify-between gap-3"><div><h1 className="text-page-title font-bold">سلام {parent.first_name}!</h1><p className="mt-2 text-label text-text-secondary">وضعیت فرزندان و همکاری‌هایشان را دنبال کنید.</p></div><Mark><ShieldCheck size={24}/></Mark></div></div><div className="grid gap-3 sm:grid-cols-3"><Stat label="فرزندان" value={childrenQ.isSuccess ? children.length.toLocaleString("fa-IR") : "—"}/><Stat label="نیازمند تأیید شما" value={agreementsQ.isSuccess ? waiting.length.toLocaleString("fa-IR") : "—"}/><Stat label="همکاری در جریان" value={agreementsQ.isSuccess ? agreements.filter(active).length.toLocaleString("fa-IR") : "—"}/></div><SectionCard><div className="mb-4 flex items-center justify-between gap-2"><h2 className="font-bold">همکاری‌های نیازمند تصمیم شما</h2><Button size="sm" variant="text" color="green" onClick={() => { setFilter("pending"); setChildFilter("all"); go("collabs"); }}>مشاهده همه</Button></div>{loading(agreementsQ, cards(waiting))}</SectionCard><SectionCard><div className="mb-4 flex items-center justify-between gap-2"><h2 className="font-bold">فرزندان من</h2><Button variant="text" size="sm" color="green" onClick={() => go("children")}>مشاهده همه</Button></div>{loading(childrenQ, childCards)}</SectionCard></>}
 {page === "children" && (!selectedChild ? <><h1 className="text-page-title font-bold">فرزندان</h1>{loading(childrenQ, childCards)}<SectionCard><h2 className="mb-4 font-bold">دعوت‌های اتصال</h2>{loading(invitationsQ, invitations.length ? invitations.map(inv => <div key={inv.job_seeker_id} className="flex flex-wrap items-center justify-between gap-3 border-t border-border-soft py-3"><div><strong>{name(inv)}</strong><p className="text-caption text-text-secondary">مهلت دعوت: {date(inv.expires_at)}</p></div><div className="flex gap-2"><Button size="sm" color="green" onClick={() => setConfirmation({ type: "invitation", invitation: inv, decision: "approve" })}>پذیرش</Button><Button size="sm" variant="secondary" color="error" onClick={() => setConfirmation({ type: "invitation", invitation: inv, decision: "reject" })}>رد دعوت</Button></div></div>) : <Empty>دعوت جدیدی وجود ندارد.</Empty>)}</SectionCard></> : <><Button variant="text" color="green" onClick={() => go("children")}>بازگشت به فرزندان</Button><ChildCard countsReady={agreementsQ.isSuccess} actionLabel="مشاهده همکاری‌های فرزند" child={selectedChild} agreements={own(selectedChild.id)} open={() => { setChildFilter(String(selectedChild.id)); setFilter("all"); go("collabs"); }}/><SectionCard><div className="mb-4 flex items-center gap-3"><Mark><BookOpen size={22}/></Mark><div><h2 className="font-bold">پاسپورت مهارتی</h2><p className="text-caption text-text-secondary">مهارت‌های درج‌شده در توافق‌های فرزند، نه مهارت‌های تأییدشده پروفایل.</p></div></div>{loading(agreementsQ, (() => { const skills = [...new Set(own(selectedChild.id).flatMap(a => Array.isArray(a.terms?.skills) ? a.terms.skills.filter(s => typeof s === "string" && s.trim()) : []))]; return skills.length ? <div className="flex flex-wrap gap-2">{skills.map(s => <span key={s} className={`rounded-full px-3 py-2 text-label ${green}`}>{s}</span>)}</div> : <Empty>اطلاعات مهارتی قابل نمایش هنوز ثبت نشده است.</Empty>; })())}</SectionCard><SectionCard><h2 className="mb-4 font-bold">همکاری‌های فرزند</h2>{loading(agreementsQ, cards(own(selectedChild.id)))}</SectionCard></>)}
 {page === "collabs" && (selectedAgreement ? (selectedAgreement.opportunity_type==="work"&&selectedAgreement.status==="awaiting_parent_approval"?<RealWorkStudio role="parent" phase="agreements" contractId={selectedAgreement.id}/>:<AgreementDetail key={selectedAgreement.id} id={selectedAgreement.id} initial={selectedAgreement} child={childName(selectedAgreement.job_seeker_id)} parentId={parent.id} back={() => go("collabs")} openDecision={ask}/>) : <><PageHeader breadcrumb={[{label:"همکاری‌ها"}]} title="همکاری‌ها" subtitle="مراحل همکاری فرزندان را پیگیری کنید."/><WorkflowHero kind="collabs" role="parent"/><TabPills tabs={[{value:"all",label:"همه"},{value:"pending",label:"منتظر تأیید من"},{value:"active",label:"در جریان"},{value:"completed",label:"تمام‌شده"}]} value={filter} onChange={setFilter} ariaLabel="وضعیت همکاری‌ها" variant="filter" filterColor="green"/><div className="flex flex-wrap items-center gap-2 text-label"><label htmlFor="parent-child-filter">فرزند</label><div className="w-full min-w-0 sm:w-56"><Dropdown id="parent-child-filter" value={selectedChildOption.label} options={childOptions.map(option => option.label)} onChange={label => setChildFilter(childOptions.find(option => option.label === label)?.id ?? "all")} placeholder={allChildrenLabel} className="h-10 min-h-10 rounded-xl border-border-soft px-3 py-0" colors={{ activeBorder: "#485037", hoverBg: "#F0F4E8", selectedBg: "#E1E9D0", selectedText: "#485037", checkColor: "#485037" }}/></div></div>{agreementsQ.isSuccess && <p className="text-label text-text-secondary">{shown.length.toLocaleString("fa-IR")} همکاری</p>}{loading(agreementsQ, cards(shown, true))}{contractId > 0 && agreementsQ.isSuccess && !selectedAgreement ? <Empty>این همکاری در فهرست قابل دسترسی شما نیست.</Empty> : null}</>)}
 {page === "chat" && <><h1 className="text-page-title font-bold">گفت‌وگوها</h1><SectionCard><Empty>امکان مشاهده گفت‌وگوهای فرزندان هنوز در دسترس نیست.</Empty></SectionCard></>}
 {page === "wallet" && <ParentFinance key={parent.id} parentId={parent.id}/>}
 {page === "support" && <ParentTicketWorkspace references={agreements.map(a => ({ id: a.id, kind: "agreement", title: a.title || "همکاری", status: a.status, category: a.opportunity_type === "internship" ? "internship" : "collaboration" }))}/>}
 </main></div><Dialog isOpen={!!confirmation} title={confirmation?.decision === "approve" ? "تأیید درخواست" : "رد درخواست"} onClose={() => { if (!mutation.isPending)
        setConfirmation(null); }} isDismissible={!mutation.isPending}><div className="space-y-4"><p className="text-label leading-7">{confirmation?.type === "agreement" ? `آیا از ${confirmation.decision === "approve" ? "تأیید" : "رد"} ${confirmation.change ? "تغییر شرایط" : "همکاری"} «${confirmation.agreement.title}» مطمئن هستید؟` : "آیا از ثبت تصمیم درباره دعوت اتصال فرزند مطمئن هستید؟"}</p>{confirmation?.type === "agreement" && confirmation.decision === "reject" ? <label className="block text-label">دلیل رد (اختیاری)<textarea maxLength={1000} rows={3} value={reason} onChange={e => setReason(e.target.value)} className="mt-2 w-full rounded-xl border border-border-soft p-3"/></label> : null}<div className="grid grid-cols-2 gap-2"><Button variant="secondary" disabled={mutation.isPending} onClick={() => setConfirmation(null)}>انصراف</Button><Button color={confirmation?.decision === "reject" ? "error" : "green"} disabled={mutation.isPending} loading={mutation.isPending} onClick={() => mutation.mutate()}>ثبت تصمیم</Button></div></div></Dialog><ToastViewport /></div>;
}
