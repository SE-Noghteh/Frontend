import { useState, type ReactNode } from "react";
import { ParentFinance } from "./ParentFinance";
import { useQuery, useQueryClient, useMutation } from "@tanstack/react-query";
import { useSearchParams } from "react-router-dom";
import { ArrowLeft, BriefcaseBusiness, GraduationCap, UsersRound, ShieldCheck, BookOpen, CheckCircle2, Inbox } from "lucide-react";
import { Sidebar } from "@/components/shared/Sidebar/Sidebar";
import { Header } from "@/components/shared/Header/Header";
import { SectionCard } from "@/components/ui/SectionCard";
import { Button, ButtonLink } from "@/components/ui/Button";
import { Dialog } from "@/components/ui/Dialog";
import { Dropdown } from "@/components/ui/Dropdown";
import { ToastViewport } from "@/components/ui/ToastViewport";
import { useSidebar } from "@/hooks/useSidebar";
import { useToastStore } from "@/store/ui/useToastStore";
import { getApiErrorMessage } from "@/utils/getApiErrorMessage";
import type { SidebarNavItem } from "@/types/Navigation/sidebar";
import type { ParentAccount } from "@/types/Auth/parentAuth";
import { getChildren, getInvitations, getAgreements, getAgreement, decideAgreement, decideInvitation, type ParentAgreement, type ParentChild, type ParentInvitation } from "@/services/Parent/dashboardApi";
const labels: Record<string, string> = { awaiting_job_seeker_approval: "منتظر پاسخ کارجو", awaiting_parent_approval: "منتظر تأیید والد", awaiting_employer_payment: "منتظر پرداخت کارفرما", scheduled: "منتظر شروع", in_progress: "در حال انجام", completed: "تمام‌شده", expired: "منقضی‌شده", job_seeker_rejected: "رد شده توسط کارجو", parent_rejected: "رد شده توسط والد", cancelled_by_employer: "لغو توسط کارفرما", cancelled_by_job_seeker: "لغو توسط کارجو", cancelled: "لغو شده", approved: "تأیید شده", pending: "در انتظار بررسی", rejected: "رد شده", needs_correction: "نیازمند اصلاح" };
const statusLabel = (status?: string) => labels[status ?? ""] ?? "وضعیت نامشخص";
const pending = (a: ParentAgreement) => a.status === "awaiting_parent_approval" && a.requires_parent_approval !== false;
const active = (a: ParentAgreement) => ["awaiting_employer_payment", "scheduled", "in_progress"].includes(a.status);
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
}) { const tone = value === "approved" || value === "completed" || value === "in_progress" ? green : value?.includes("rejected") || value?.includes("cancelled") ? "bg-error-soft text-error" : "bg-warning-soft text-warning"; return <span className={`inline-flex rounded-full px-3 py-1 text-caption font-medium ${tone}`}>{statusLabel(value)}</span>; }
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
function AgreementCard({ a, child, onOpen }: {
    a: ParentAgreement;
    child?: ParentChild;
    onOpen: () => void;
}) { return <SectionCard><div className="flex items-start justify-between gap-2"><Mark>{a.opportunity_type === "internship" ? <GraduationCap size={23}/> : <BriefcaseBusiness size={23}/>}</Mark><Status value={a.status}/></div><h3 className="mt-3 text-card-title font-bold">{a.title || "همکاری"}</h3><p className="mt-1 text-label text-text-secondary">{name(child)} · {a.opportunity_type === "internship" ? "کارآموزی" : "کار"}</p><div className="my-4 flex flex-wrap justify-between gap-2 border-y border-border-soft py-3 text-caption text-text-secondary"><span>{money(a.amount_toman)}</span><span>شروع: {date(a.terms?.start_date ?? a.starts_at)}</span></div><Button fullWidth variant={pending(a) ? "primary" : "secondary"} color="green" endIcon={<ArrowLeft size={16}/>} onClick={onOpen}>{pending(a) ? "بررسی و تصمیم‌گیری" : "مشاهده همکاری"}</Button></SectionCard>; }
function ChildCard({ child, agreements, open, countsReady, actionLabel = "مشاهده پروفایل فرزند" }: {
    child: ParentChild;
    agreements: ParentAgreement[];
    open: () => void;
    countsReady: boolean;
    actionLabel?: string;
}) { return <SectionCard><div className="flex items-center gap-3"><Mark><UsersRound size={22}/></Mark><div className="min-w-0 flex-1"><h3 className="font-bold">{name(child)}</h3><Status value={child.signup_status}/></div></div><div className="my-4 grid grid-cols-3 gap-2 text-center"><Stat label="همکاری‌ها" value={countsReady ? agreements.length.toLocaleString("fa-IR") : "—"}/><Stat label="در جریان" value={countsReady ? agreements.filter(active).length.toLocaleString("fa-IR") : "—"}/><Stat label="پایان‌یافته" value={countsReady ? agreements.filter(a => a.status === "completed").length.toLocaleString("fa-IR") : "—"}/></div><Button variant="secondary" color="green" fullWidth onClick={open}>{actionLabel}</Button></SectionCard>; }

function AgreementDetail({ id, initial, child, parentId, back, openDecision }: {
    id: number;
    initial: ParentAgreement;
    child?: ParentChild;
    parentId: number;
    back: () => void;
    openDecision: (a: ParentAgreement, d: "approve" | "reject") => void;
}) {
    const q = useQuery({ queryKey: ["parent-dashboard", parentId, "agreement", id], queryFn: () => getAgreement(id), retry: false, refetchInterval: 15000, refetchOnWindowFocus: true, refetchOnMount: "always" });
    const a = q.data ?? initial;
    const t = a.terms;
    const phases = ["توافق", "پرداخت", "انجام همکاری", "تحویل", "پایان"];
    const step = a.status === "completed" ? 4 : a.status === "in_progress" ? (a.delivery_status ? 3 : 2) : a.status === "scheduled" ? 2 : a.status === "awaiting_employer_payment" ? 1 : 0;
    return <div className="space-y-4"><Button variant="text" color="green" onClick={back} startIcon={<ArrowLeft size={17}/>}>بازگشت به همکاری‌ها</Button><div className="flex flex-wrap items-center justify-between gap-2"><h1 className="text-page-title font-bold">{a.title}</h1><Status value={a.status}/></div><SectionCard><div className="grid grid-cols-5 gap-1 text-center">{phases.map((p, i) => <div key={p} className="flex flex-col items-center gap-2"><span className={`grid size-8 place-items-center rounded-full ${i <= step ? green : "bg-background-page text-text-secondary"}`}>{i < step ? <CheckCircle2 size={17}/> : i + 1}</span><span className="text-caption">{p}</span></div>)}</div></SectionCard>{q.isError ? <LoadError retry={() => void q.refetch()}/> : null}<div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1fr)_18rem]"><div className="space-y-4">{pending(a) && <SectionCard><div className="flex items-center gap-3"><Mark><ShieldCheck size={23}/></Mark><div><h2 className="font-bold">این همکاری نیاز به تصمیم شما دارد</h2><p className="text-caption text-text-secondary">شرایط توافق را بررسی کنید و سپس تصمیم بگیرید.</p></div></div><p className="mt-3 text-caption">مهلت پاسخ: {date(a.parent_decision_deadline)}</p><div className="mt-4 flex flex-wrap gap-2"><Button color="green" disabled={!q.data || q.isError || !q.isFetchedAfterMount || !a.active_version_id} onClick={() => openDecision(a, "approve")}>تأیید همکاری</Button><Button color="error" variant="secondary" disabled={!q.data || q.isError || !q.isFetchedAfterMount || !a.active_version_id} onClick={() => openDecision(a, "reject")}>رد همکاری</Button></div></SectionCard>}<SectionCard><h2 className="mb-4 font-bold">شرایط توافق</h2><p className="whitespace-pre-wrap break-words text-label leading-7">{t?.description ?? a.description ?? "—"}</p><dl className="mt-4 grid gap-4 sm:grid-cols-2 text-label"><div><dt className="text-caption text-text-secondary">مبلغ توافق</dt><dd>{money(a.amount_toman)}</dd></div><div><dt className="text-caption text-text-secondary">تاریخ شروع</dt><dd>{date(t?.start_date ?? t?.internship?.start_date ?? a.starts_at)}</dd></div><div><dt className="text-caption text-text-secondary">تاریخ تحویل / پایان</dt><dd>{date(t?.delivery_deadline ?? a.delivery_deadline ?? a.ends_at)}</dd></div><div><dt className="text-caption text-text-secondary">نحوه همکاری</dt><dd>{({ online: "دورکاری", onsite: "حضوری", hybrid: "ترکیبی" } as Record<string, string>)[t?.work_mode ?? ""] ?? "—"}</dd></div></dl>{t?.deliverables?.length ? <div className="mt-4 border-t border-border-soft pt-3"><h3 className="mb-2 font-bold text-label">خروجی‌های مورد انتظار</h3>{t.deliverables.map((d, i) => <p key={i} className="text-label break-words">• {d}</p>)}</div> : null}</SectionCard>{a.workflow?.versions?.length ? <SectionCard><h2 className="mb-3 font-bold">نسخه‌های قرارداد</h2>{a.workflow.versions.map(v => <div key={v.id} className="flex flex-wrap justify-between gap-2 border-t border-border-soft py-3 text-label"><span>نسخه {v.id.toLocaleString("fa-IR")}{v.id === a.active_version_id ? " · فعال" : ""}</span><span>{date(v.created_at)}</span></div>)}</SectionCard> : null}{a.workflow?.change_requests?.length ? <SectionCard><h2 className="mb-3 font-bold">درخواست‌های تغییر</h2>{a.workflow.change_requests.map(r => <div key={r.id} className="border-t border-border-soft py-3 text-label"><p>{r.reason || "تغییر شرایط توافق"}</p><p className="text-caption text-text-secondary">{statusLabel(r.status)}</p></div>)}</SectionCard> : null}{a.workflow?.deliveries?.length ? <SectionCard><h2 className="mb-3 font-bold">تحویل‌ها</h2>{a.workflow.deliveries.map(d => <div key={d.id} className="border-t border-border-soft py-3 text-label"><p className="break-words">{d.description || "تحویل خروجی"}</p><p className="text-caption text-text-secondary">{date(d.created_at)}</p></div>)}</SectionCard> : null}</div><aside className="space-y-4"><SectionCard><div className="flex items-center gap-3"><Mark><UsersRound size={22}/></Mark><div><p className="text-caption text-text-secondary">فرزند</p><strong>{name(child)}</strong></div></div></SectionCard><SectionCard><h2 className="mb-3 font-bold">وضعیت همکاری</h2><Status value={a.status}/>{a.delivery_overdue ? <p className="mt-3 text-label text-warning">مهلت تحویل گذشته است.</p> : null}{a.reason ? <p className="mt-3 text-label break-words">{a.reason}</p> : null}</SectionCard></aside></div></div>;
}
export function ParentWorkspace({ parent, onLogout, isLoggingOut }: {
    parent: ParentAccount;
    onLogout: () => void | Promise<void>;
    isLoggingOut: boolean;
}) {
    const [params, setParams] = useSearchParams();
    const tab = params.get("tab") ?? "home";
    const page = ["home", "children", "collabs", "chat", "wallet", "support"].includes(tab) ? tab : "home";
    const childId = Number(params.get("child"));
    const contractId = Number(params.get("contract"));
    const [filter, setFilter] = useState("all");
    const [childFilter, setChildFilter] = useState("all");
    const { collapsed, drawerOpen, expanded, toggle, closeDrawer } = useSidebar();
    const qc = useQueryClient();
    const toast = useToastStore(s => s.showToast);
    const key = ["parent-dashboard", parent.id] as const;
    const childrenQ = useQuery({ queryKey: [...key, "children"], queryFn: getChildren, retry: false, refetchInterval: 30000 });
    const invitationsQ = useQuery({ queryKey: [...key, "invitations"], queryFn: getInvitations, retry: false, refetchInterval: 15000 });
    const agreementsQ = useQuery({ queryKey: [...key, "agreements"], queryFn: getAgreements, retry: false, refetchInterval: 15000, refetchOnWindowFocus: true });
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
        decision: "approve" | "reject";
    } | {
        type: "invitation";
        invitation: ParentInvitation;
        decision: "approve" | "reject";
    } | null>(null);
    const [reason, setReason] = useState("");
    const mutation = useMutation({ mutationFn: async () => { if (!confirmation)
            throw new Error("درخواست معتبر نیست."); if (confirmation.type === "agreement")
            return decideAgreement(confirmation.agreement, confirmation.decision, reason); await decideInvitation(confirmation.invitation.job_seeker_id, confirmation.decision === "approve"); }, onSuccess: async () => { setConfirmation(null); setReason(""); toast({ tone: "success", title: "تصمیم شما ثبت شد." }); await qc.invalidateQueries({ queryKey: key }); }, onError: async (e) => { toast({ tone: "error", title: "ثبت تصمیم انجام نشد", description: e instanceof Error && !('response' in e) ? e.message : getApiErrorMessage(e) }); await qc.invalidateQueries({ queryKey: key }); } });
    const ask = (a: ParentAgreement, d: "approve" | "reject") => { setReason(""); setConfirmation({ type: "agreement", agreement: a, decision: d }); };
    const nav: SidebarNavItem[] = [{ key: "home", label: "خانه", icon: "home" }, { key: "children", label: "فرزندان", icon: "user", ...(invitations.length ? { badge: invitations.length } : {}) }, { key: "collabs", label: "همکاری‌ها", icon: "grid", ...(waiting.length ? { badge: waiting.length, badgeTone: "warning" as const } : {}) }, { key: "chat", label: "گفت‌وگوها", icon: "chat" }, { key: "wallet", label: "مالی", icon: "wallet" }, { key: "support", label: "پشتیبانی", icon: "help" }];
    const cards = (items: ParentAgreement[]) => items.length ? <div className="grid gap-3 md:grid-cols-2">{items.map(a => <AgreementCard key={a.id} a={a} child={childName(a.job_seeker_id)} onOpen={() => openAgreement(a.id)}/>)}</div> : <Empty>همکاری‌ای در این بخش وجود ندارد.</Empty>;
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
    const shown = agreements.filter(a => (selectedChildOption.id === "all" || String(a.job_seeker_id) === selectedChildOption.id) && (filter === "all" || (filter === "pending" && pending(a)) || (filter === "active" && active(a)) || (filter === "completed" && a.status === "completed") || (filter === "closed" && !pending(a) && !active(a) && a.status !== "completed")));
    return <div dir="rtl" className="min-h-svh bg-background-page text-text-primary"><Header onMenuToggle={toggle} menuExpanded={expanded} parentSession={{ fullName: name(parent), onLogout, isLoggingOut }}/><div className="mx-auto flex w-full max-w-[1440px] items-start gap-6 p-4 pb-28 lg:p-6"><Sidebar items={nav} bottomItems={nav.filter(item => item.key !== "support")} activeKey={page} onSelect={k => { if (k === "collabs") {
        setChildFilter("all");
        setFilter("all");
    } go(k); }} collapsed={collapsed} drawerOpen={drawerOpen} onDrawerClose={closeDrawer} theme={{ activeBg: "#485037", activeText: "#FFFFFF", hoverBg: "#F0F4E8", pressedBg: "#E1E9D0" }} className="sticky top-6 min-h-[calc(100svh-7.5rem)] self-start" footer={!collapsed ? <div className="rounded-xl bg-[#F0F4E8] p-3 text-caption text-[#485037]"><strong>حساب والد</strong><p className="mt-1 truncate">{name(parent)}</p></div> : undefined}/><main className="min-w-0 flex-1 space-y-5">
 {page === "home" && <><div className="rounded-2xl border border-border-soft bg-white p-5"><div className="flex flex-wrap items-center justify-between gap-3"><div><h1 className="text-page-title font-bold">سلام {parent.first_name}!</h1><p className="mt-2 text-label text-text-secondary">وضعیت فرزندان و همکاری‌هایشان را دنبال کنید.</p></div><Mark><ShieldCheck size={24}/></Mark></div></div><div className="grid gap-3 sm:grid-cols-3"><Stat label="فرزندان" value={childrenQ.isSuccess ? children.length.toLocaleString("fa-IR") : "—"}/><Stat label="نیازمند تأیید شما" value={agreementsQ.isSuccess ? waiting.length.toLocaleString("fa-IR") : "—"}/><Stat label="همکاری در جریان" value={agreementsQ.isSuccess ? agreements.filter(active).length.toLocaleString("fa-IR") : "—"}/></div><SectionCard><div className="mb-4 flex items-center justify-between gap-2"><h2 className="font-bold">همکاری‌های نیازمند تصمیم شما</h2><Button size="sm" variant="text" color="green" onClick={() => { setFilter("pending"); setChildFilter("all"); go("collabs"); }}>مشاهده همه</Button></div>{loading(agreementsQ, cards(waiting))}</SectionCard><SectionCard><div className="mb-4 flex items-center justify-between gap-2"><h2 className="font-bold">فرزندان من</h2><Button variant="text" size="sm" color="green" onClick={() => go("children")}>مشاهده همه</Button></div>{loading(childrenQ, childCards)}</SectionCard></>}
 {page === "children" && (!selectedChild ? <><h1 className="text-page-title font-bold">فرزندان</h1>{loading(childrenQ, childCards)}<SectionCard><h2 className="mb-4 font-bold">دعوت‌های اتصال</h2>{loading(invitationsQ, invitations.length ? invitations.map(inv => <div key={inv.job_seeker_id} className="flex flex-wrap items-center justify-between gap-3 border-t border-border-soft py-3"><div><strong>{name(inv)}</strong><p className="text-caption text-text-secondary">مهلت دعوت: {date(inv.expires_at)}</p></div><div className="flex gap-2"><Button size="sm" color="green" onClick={() => setConfirmation({ type: "invitation", invitation: inv, decision: "approve" })}>پذیرش</Button><Button size="sm" variant="secondary" color="error" onClick={() => setConfirmation({ type: "invitation", invitation: inv, decision: "reject" })}>رد دعوت</Button></div></div>) : <Empty>دعوت جدیدی وجود ندارد.</Empty>)}</SectionCard></> : <><Button variant="text" color="green" onClick={() => go("children")}>بازگشت به فرزندان</Button><ChildCard countsReady={agreementsQ.isSuccess} actionLabel="مشاهده همکاری‌های فرزند" child={selectedChild} agreements={own(selectedChild.id)} open={() => { setChildFilter(String(selectedChild.id)); setFilter("all"); go("collabs"); }}/><SectionCard><div className="mb-4 flex items-center gap-3"><Mark><BookOpen size={22}/></Mark><div><h2 className="font-bold">پاسپورت مهارتی</h2><p className="text-caption text-text-secondary">مهارت‌های درج‌شده در توافق‌های فرزند، نه مهارت‌های تأییدشده پروفایل.</p></div></div>{loading(agreementsQ, (() => { const skills = [...new Set(own(selectedChild.id).flatMap(a => Array.isArray(a.terms?.skills) ? a.terms.skills.filter(s => typeof s === "string" && s.trim()) : []))]; return skills.length ? <div className="flex flex-wrap gap-2">{skills.map(s => <span key={s} className={`rounded-full px-3 py-2 text-label ${green}`}>{s}</span>)}</div> : <Empty>اطلاعات مهارتی قابل نمایش هنوز ثبت نشده است.</Empty>; })())}</SectionCard><SectionCard><h2 className="mb-4 font-bold">همکاری‌های فرزند</h2>{loading(agreementsQ, cards(own(selectedChild.id)))}</SectionCard></>)}
 {page === "collabs" && (selectedAgreement ? <AgreementDetail key={selectedAgreement.id} id={selectedAgreement.id} initial={selectedAgreement} child={childName(selectedAgreement.job_seeker_id)} parentId={parent.id} back={() => go("collabs")} openDecision={ask}/> : <><h1 className="text-page-title font-bold">همکاری‌ها</h1><div className="flex flex-wrap gap-2">{[["all", "همه"], ["pending", "منتظر تأیید من"], ["active", "در جریان"], ["completed", "تمام‌شده"], ["closed", "سایر"]].map(([k, l]) => <Button key={k} size="sm" color="green" variant={filter === k ? "primary" : "secondary"} onClick={() => setFilter(k)}>{l}</Button>)}</div><div className="flex flex-wrap items-center gap-2 text-label"><label htmlFor="parent-child-filter">فرزند</label><div className="w-full min-w-0 sm:w-56"><Dropdown id="parent-child-filter" value={selectedChildOption.label} options={childOptions.map(option => option.label)} onChange={label => setChildFilter(childOptions.find(option => option.label === label)?.id ?? "all")} placeholder={allChildrenLabel} className="h-10 min-h-10 rounded-xl border-border-soft px-3 py-0" colors={{ activeBorder: "#485037", hoverBg: "#F0F4E8", selectedBg: "#E1E9D0", selectedText: "#485037", checkColor: "#485037" }}/></div></div>{loading(agreementsQ, cards(shown))}{contractId > 0 && agreementsQ.isSuccess && !selectedAgreement ? <Empty>این همکاری در فهرست قابل دسترسی شما نیست.</Empty> : null}</>)}
 {page === "chat" && <><h1 className="text-page-title font-bold">گفت‌وگوها</h1><SectionCard><Empty>امکان مشاهده گفت‌وگوهای فرزندان هنوز در دسترس نیست.</Empty></SectionCard></>}
 {page === "wallet" && <ParentFinance key={parent.id} parentId={parent.id}/>}
 {page === "support" && <><h1 className="text-page-title font-bold">پشتیبانی</h1><SectionCard><p className="mb-4 text-label text-text-secondary">برای راهنمایی و پیگیری مشکلات حساب از بخش پشتیبانی زد‌لنسر استفاده کنید.</p><ButtonLink to="/support" color="green" variant="secondary">ورود به پشتیبانی</ButtonLink></SectionCard></>}
 </main></div><Dialog isOpen={!!confirmation} title={confirmation?.decision === "approve" ? "تأیید درخواست" : "رد درخواست"} onClose={() => { if (!mutation.isPending)
        setConfirmation(null); }} isDismissible={!mutation.isPending}><div className="space-y-4"><p className="text-label leading-7">{confirmation?.type === "agreement" ? `آیا از ${confirmation.decision === "approve" ? "تأیید" : "رد"} همکاری «${confirmation.agreement.title}» مطمئن هستید؟` : "آیا از ثبت تصمیم درباره دعوت اتصال فرزند مطمئن هستید؟"}</p>{confirmation?.type === "agreement" && confirmation.decision === "reject" ? <label className="block text-label">دلیل رد (اختیاری)<textarea maxLength={1000} rows={3} value={reason} onChange={e => setReason(e.target.value)} className="mt-2 w-full rounded-xl border border-border-soft p-3"/></label> : null}<div className="grid grid-cols-2 gap-2"><Button variant="secondary" disabled={mutation.isPending} onClick={() => setConfirmation(null)}>انصراف</Button><Button color={confirmation?.decision === "reject" ? "error" : "green"} disabled={mutation.isPending} loading={mutation.isPending} onClick={() => mutation.mutate()}>ثبت تصمیم</Button></div></div></Dialog><ToastViewport /></div>;
}
