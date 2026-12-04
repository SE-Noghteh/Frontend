import { AlertTriangle, Banknote, CheckCircle2, CircleDollarSign, FileCheck2, FilePenLine, HandCoins, Landmark, ShieldCheck, Timer, XCircle } from "lucide-react";
import { useMemo, useState } from "react";
import { Button } from "@/components/ui/Button";
import { Dialog } from "@/components/ui/Dialog";
import { SectionCard } from "@/components/ui/SectionCard";
import { StatusChip, type StatusTone } from "@/components/ui/StatusChip";
import { CollaborationStepper, type CollaborationStepState } from "@/components/features/Collaboration/CollaborationStepper";
import { CollaborationPartyCard } from "@/components/features/Collaboration/CollaborationPartyCard";
import { AgreementTermsCard } from "./AgreementTermsCard";
import { AgreementVersionList } from "./AgreementVersionList";
import type { AgreementScenario, EmployerAgreement } from "@/types/Agreement/agreement";
import { formatToman } from "@/utils/formatToman";

interface EmployerAgreementDetailProps { agreement: EmployerAgreement; onPay: () => void; onCancel: () => void; }
type PageMeta = { label: string; tone: StatusTone; steps: CollaborationStepState[]; banner?: string; bannerTone?: StatusTone; };
const paymentScenarios: AgreementScenario[] = ["payment", "insufficient-balance", "payment-failed", "payment-cancelled", "payment-held"];
const workScenarios: AgreementScenario[] = ["in-progress", "late", "delivery-review", "revision-requested", "revision-progress", "revision-history", "payout", "completed", "dispute-review", "dispute-split", "dispute-refund", "cancel-settlement", "cancelled-by-seeker", "internship-unpaid", "internship-paid", "internship-completed"];

function metaFor(scenario: AgreementScenario): PageMeta {
  if (scenario === "awaiting-parent") return { label: "منتظر تأیید والد", tone: "warning", steps: ["current", "upcoming", "upcoming", "upcoming", "upcoming"], banner: "سارا زیر ۱۸ سال است. پس از تأیید نهایی، درخواست به‌صورت خودکار برای والد ارسال می‌شود و تا تأیید او، همکاری به مرحله پرداخت نمی‌رود.", bannerTone: "info" };
  if (["editing-terms", "seeker-change-requested", "seeker-counter-offer"].includes(scenario)) return { label: "در توافق", tone: "warning", steps: ["current", "upcoming", "upcoming", "upcoming", "upcoming"], banner: "تغییر شرایط فقط در همین مرحله ممکن است؛ پس از نهایی شدن، نسخه جدید برای تأیید طرف مقابل ثبت می‌شود.", bannerTone: "warning" };
  if (["seeker-change-rejected", "cancelled-by-seeker"].includes(scenario)) return { label: "رد شده", tone: "error", steps: ["failed", "upcoming", "upcoming", "upcoming", "upcoming"], banner: "کارجو شرایط این توافق را نپذیرفته است.", bannerTone: "error" };
  if (paymentScenarios.includes(scenario)) return { label: scenario === "payment-held" ? "پول در امانت" : "منتظر پرداخت", tone: scenario === "payment-held" ? "success" : "warning", steps: ["done", "current", "upcoming", "upcoming", "upcoming"], banner: scenario === "payment-held" ? "پرداخت با موفقیت انجام شد؛ مبلغ تا تأیید تحویل در امانت زدلنسر می‌ماند." : "پس از پرداخت، مبلغ پروژه تا تأیید تحویل به‌صورت امن در امانت نگه‌داری می‌شود.", bannerTone: scenario === "payment-held" ? "success" : "warning" };
  if (scenario === "completed" || scenario === "internship-completed") return { label: "تمام‌شده", tone: "success", steps: ["done", "done", "done", "done", "done"], banner: "همکاری با موفقیت تمام شد.", bannerTone: "success" };
  if (["dispute-refund", "cancel-settlement"].includes(scenario)) return { label: "لغو شده", tone: "error", steps: ["done", "done", "failed", "upcoming", "upcoming"], banner: "تسویه این همکاری بر اساس تصمیم ثبت‌شده انجام می‌شود.", bannerTone: "error" };
  if (["dispute-review", "dispute-split"].includes(scenario)) return { label: "اختلاف در بررسی", tone: "warning", steps: ["done", "done", "done", "current", "upcoming"], banner: "پرونده برای بررسی و تصمیم‌گیری در اختیار پشتیبانی است.", bannerTone: "warning" };
  if (scenario === "late") return { label: "تأخیر در تحویل", tone: "warning", steps: ["done", "done", "current", "upcoming", "upcoming"], banner: "مهلت تحویل گذشته است؛ می‌توانید وضعیت کار را پیگیری یا همکاری را لغو کنید.", bannerTone: "warning" };
  if (["delivery-review", "revision-requested", "revision-progress", "revision-history", "payout"].includes(scenario)) return { label: scenario === "payout" ? "در حال واریز" : "تحویل در بررسی", tone: "info", steps: ["done", "done", "done", "current", "upcoming"], banner: scenario === "payout" ? "تحویل تأیید شده و واریز سهم کارجو در حال انجام است." : "نسخه تحویلی کارجو برای بررسی شما آماده است.", bannerTone: "info" };
  if (workScenarios.includes(scenario)) return { label: "در حال انجام", tone: "info", steps: ["done", "done", "current", "upcoming", "upcoming"], banner: "کارجو در حال انجام همکاری است؛ پیشرفت و تحویل‌ها در همین صفحه ثبت می‌شوند.", bannerTone: "info" };
  return { label: "منتظر پاسخ کارجو", tone: "warning", steps: ["current", "upcoming", "upcoming", "upcoming", "upcoming"], banner: "توافق برای بررسی کارجو ارسال شده است.", bannerTone: "info" };
}

export function EmployerAgreementDetail({ agreement, onPay, onCancel }: EmployerAgreementDetailProps) {
  const [editOpen, setEditOpen] = useState(false); const [cancelOpen, setCancelOpen] = useState(false); const [versionsOpen, setVersionsOpen] = useState(agreement.scenario === "revision-history");
  const meta = useMemo(() => metaFor(agreement.scenario), [agreement.scenario]);
  const canPay = paymentScenarios.includes(agreement.scenario) && agreement.scenario !== "payment-held";
  const canEdit = ["awaiting-jobseeker", "editing-terms", "seeker-change-requested", "seeker-counter-offer"].includes(agreement.scenario);
  const canCancel = ["awaiting-jobseeker", "editing-terms", "cancel-dialog"].includes(agreement.scenario);
  return <div dir="rtl" className="flex min-w-0 flex-col gap-5">
    <CollaborationStepper steps={meta.steps} />
    {meta.banner ? <div className={`flex gap-3 rounded-xl p-4 text-label leading-7 ${meta.bannerTone === "error" ? "bg-error-soft text-error" : meta.bannerTone === "success" ? "bg-success-soft text-success" : meta.bannerTone === "warning" ? "bg-warning-soft text-warning" : "bg-info-soft text-info"}`}><AlertTriangle className="mt-1 shrink-0" size={18} />{meta.banner}</div> : null}
    <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_19rem]">
      <div className="flex min-w-0 flex-col gap-5">
        <SectionCard title={canPay ? "پرداخت امن از کیف پول" : "وضعیت توافق"} icon={canPay ? <ShieldCheck size={16} /> : <FileCheck2 size={16} />}>
          {canPay ? <PaymentPanel agreement={agreement} scenario={agreement.scenario} onPay={onPay} /> : <StatusPanel agreement={agreement} meta={meta} />}
          <div className="mt-4 flex flex-wrap gap-2">{canEdit ? <Button variant="secondary" onClick={() => setEditOpen(true)} startIcon={<FilePenLine size={16} />}>ویرایش شرایط</Button> : null}{canCancel ? <Button variant="secondary" color="error" onClick={() => setCancelOpen(true)}>لغو همکاری</Button> : null}{["delivery-review", "revision-requested"].includes(agreement.scenario) ? <Button>تأیید تحویل</Button> : null}{agreement.scenario === "in-progress" ? <Button variant="secondary">مشاهده پیشرفت کار</Button> : null}{["revision-progress", "revision-history"].includes(agreement.scenario) ? <Button variant="secondary" onClick={() => setVersionsOpen(true)}>تاریخچه اصلاح‌ها</Button> : null}</div>
        </SectionCard>
        {versionsOpen || canEdit ? <AgreementVersionList agreement={agreement} /> : null}
        {workScenarios.includes(agreement.scenario) ? <ProgressPanel scenario={agreement.scenario} /> : null}
      </div>
      <aside className="flex flex-col gap-5"><CollaborationPartyCard title="کارجو" name={agreement.applicantName} initial={agreement.applicantInitial} meta={`${agreement.applicantRole} · ${agreement.applicantAge} ساله`} onChat={() => undefined} /><AgreementTermsCard agreement={agreement} /></aside>
    </div>
    <EditDialog isOpen={editOpen} agreement={agreement} onClose={() => setEditOpen(false)} />
    <Dialog isOpen={cancelOpen} title="لغو همکاری" onClose={() => setCancelOpen(false)}><p className="text-label leading-7">با لغو توافق، کارجو دیگر نمی‌تواند آن را تأیید کند. آیا مطمئن هستید؟</p><div className="mt-5 flex gap-3"><Button variant="secondary" className="flex-1" onClick={() => setCancelOpen(false)}>انصراف</Button><Button color="error" className="flex-1" onClick={() => { setCancelOpen(false); onCancel(); }}>تأیید لغو</Button></div></Dialog>
  </div>;
}

function StatusPanel({ agreement, meta }: { agreement: EmployerAgreement; meta: PageMeta }) { return <div className="flex flex-col gap-3"><div className="flex items-center justify-between rounded-2xl border border-border-soft p-4"><div><p className="font-bold">{meta.label}</p><p className="mt-1 text-caption text-text-secondary">نسخه فعال توافق و وضعیت تصمیم‌ها</p></div><StatusChip tone={meta.tone}>{meta.label}</StatusChip></div>{agreement.requiresParentApproval && <div className="flex items-center justify-between rounded-2xl border border-border-soft p-4"><div><p className="font-bold">تأیید والد {agreement.parentName ? agreement.parentName : ""}</p><p className="mt-1 text-caption text-text-secondary">{agreement.scenario === "awaiting-parent" ? "در انتظار پاسخ والد" : "پس از تأیید کارجو بررسی می‌شود"}</p></div><StatusChip tone={agreement.scenario === "awaiting-parent" ? "warning" : "neutral"}>{agreement.scenario === "awaiting-parent" ? "در انتظار" : "نیازمند تأیید"}</StatusChip></div>}</div>; }
function PaymentPanel({ agreement, scenario, onPay }: { agreement: EmployerAgreement; scenario: AgreementScenario; onPay: () => void }) { const insufficient = scenario === "insufficient-balance"; return <div><dl className="divide-y divide-border-soft text-label"><div className="flex justify-between py-3"><dt>مبلغ پروژه</dt><dd className="font-bold">{formatToman(agreement.amount)}</dd></div><div className="flex justify-between py-3"><dt>موجودی کیف پول</dt><dd className="font-bold">{formatToman(insufficient ? 500_000 : 4_200_000)}</dd></div><div className="flex justify-between py-3"><dt>باقی‌مانده کیف پول بعد از پرداخت</dt><dd className="font-bold">{formatToman(insufficient ? 0 : 1_800_000)}</dd></div></dl>{insufficient ? <p className="mt-4 rounded-xl bg-error-soft p-3 text-caption text-error">موجودی کیف پول برای پرداخت این توافق کافی نیست.</p> : <p className="mt-4 text-caption text-text-secondary">پول تا تأیید تحویل نزد زدلنسر می‌ماند و بعد آزاد می‌شود.</p>}<Button fullWidth className="mt-4" disabled={insufficient} startIcon={<Landmark size={17} />} onClick={onPay}>پرداخت از کیف پول</Button></div>; }
function ProgressPanel({ scenario }: { scenario: AgreementScenario }) { const revision = scenario === "revision-requested"; return <SectionCard title={revision ? "درخواست اصلاح" : "پیشرفت همکاری"} icon={revision ? <FilePenLine size={16} /> : <Timer size={16} />}>{revision ? <p className="text-label leading-7">اصلاح اندازه لوگو و هماهنگی رنگ پس‌زمینه با پالت برند تا ۱۴۰۵/۰۹/۱۵ درخواست شده است.</p> : <div><div className="flex justify-between text-caption"><span>پیشرفت ثبت‌شده</span><b>۷۵٪</b></div><div className="mt-2 h-2 overflow-hidden rounded-full bg-background-page"><div className="h-full w-3/4 rounded-full bg-blue" /></div></div>}</SectionCard>; }
function EditDialog({ isOpen, agreement, onClose }: { isOpen: boolean; agreement: EmployerAgreement; onClose: () => void }) { return <Dialog isOpen={isOpen} title="ویرایش شرایط توافق" onClose={onClose}><div className="flex flex-col gap-4"><p className="text-label text-text-secondary">با ثبت تغییر، نسخه جدید برای تأیید کارجو ارسال می‌شود.</p><label className="text-label font-bold">مبلغ<input defaultValue={agreement.amount.toLocaleString("fa-IR")} className="mt-1.5 h-11 w-full rounded-xl border border-border-soft px-3 font-normal" /></label><label className="text-label font-bold">مهلت تحویل<input defaultValue={agreement.deliveryDate} className="mt-1.5 h-11 w-full rounded-xl border border-border-soft px-3 font-normal" /></label><Button onClick={onClose}>ثبت نسخه جدید</Button></div></Dialog>; }
