import { useRef, useState, type FormEvent, type ReactNode } from "react";
import { useParams } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import { Button, ButtonLink } from "@/components/ui/Button";
import { Dialog } from "@/components/ui/Dialog";
import { SectionCard } from "@/components/ui/SectionCard";
import { StatusChip } from "@/components/ui/StatusChip";
import { Notice } from "@/components/ui/Notice";
import { PageHeader } from "@/components/shared/PageHeader/PageHeader";
import { CollabStepper } from "@/components/features/SeekerCollabDetail/CollabStepper";
import { AdKindTag } from "@/components/features/SeekerAds/AdKindTag";
import { AgreementChangeTermsDialog } from "@/components/features/EmployerAgreement/AgreementChangeTermsDialog";
import { AgreementVersionList } from "@/components/features/EmployerAgreement/AgreementVersionList";
import { CollaborationRatingForm } from "@/components/features/Collaboration/CollaborationRatingForm";
import { AdFormField } from "@/components/features/EmployerCreateAd/AdFormField";
import { useOpportunity } from "@/hooks/useOpportunity";
import { useSeekerAgreement, useSeekerWorkflow, useSeekerCollaborationCards, seekerAgreementKey, seekerWorkflowKey } from "@/hooks/useSeekerCollaboration";
import { agreementFromApi } from "@/services/Employer/agreementApi";
import { employerRole, type ServerRating, type ServerChange, type ServerTerms } from "@/services/Employer/agreementWorkflowApi";
import * as api from "@/services/Seeker/seekerCollaborationApi";
import { agreementView, serverLabel } from "@/services/Seeker/seekerAgreementView";
import { formatToman, formatJalaliDate } from "@/utils/formatToman";
import { normalizeAdDeadline } from "@/utils/employerAdStatus";
import { useToastStore } from "@/store/ui/useToastStore";
import type { EmployerAgreement } from "@/types/Agreement/agreement";

const liveStatuses = ["awaiting_job_seeker_approval","awaiting_parent_approval","awaiting_employer_payment","scheduled","in_progress"];
const pendingStatuses = ["pending","pending_approval","awaiting_approval","awaiting_job_seeker_approval","awaiting_parent_approval","awaiting_employer_approval","awaiting_payment","awaiting_employer_payment","payment_pending","awaiting_difference_payment"];
const paymentStatuses = ["awaiting_payment","awaiting_employer_payment","payment_pending","awaiting_difference_payment"];
const pendingChange = (c: ServerChange) => pendingStatuses.includes(c.status??"");
const rating = (r?: ServerRating) => r && Number.isInteger(r.score) && r.score >= 1 && r.score <= 5 ? {stars:r.score,comment:r.comment??"",at:r.created_at??""} : undefined;
const expired = (value?: string) => !!value && Number.isFinite(Date.parse(value)) && Date.parse(value)<=Date.now();
const amount = (n?:number) => typeof n === "number" ? formatToman(n) : "—";
const date = (v?:string) => formatJalaliDate(v??"");
const FIELD = "w-full rounded-xl border border-ocean-blue bg-white p-3 text-label";
type Action = {kind:"decision";decision:"approve"|"reject";version:number}|{kind:"cancel"}|{kind:"change";change:ServerChange;decision:"approve"|"reject"}|{kind:"delivery"}|{kind:"report"}|{kind:"dispute"};
function Row({title,children}:{title:string;children:ReactNode}) {return <div className="flex flex-wrap justify-between gap-2 text-label"><span className="text-text-secondary">{title}</span><span className="font-medium break-words">{children}</span></div>;}
function Item({children}:{children:ReactNode}) {return <article className="flex flex-col gap-2 rounded-xl border border-border-soft p-3 text-label">{children}</article>;}
function ErrorNote({error}:{error?:string}) {return error?<Notice tone="error">{error}</Notice>:null;}

export default function SeekerCollabDetailPage() {
  const {collabId} = useParams(); const q=useSeekerAgreement(collabId); const raw=q.data;
  const workflow=useSeekerWorkflow(raw?String(raw.id):undefined, raw?.opportunity_type==="internship");
  const cards=useSeekerCollaborationCards();
  const card=cards.data?.data.find(item=>item.contract_id===raw?.id);
  const opportunity=useOpportunity(raw&&!card?.employer_name?String(raw.job_posting_id):undefined);
  const client=useQueryClient(); const toast=useToastStore(s=>s.showToast);
  const [dialog,setDialog]=useState<Action|null>(null), [editing,setEditing]=useState<EmployerAgreement|null>(null);
  const [description,setDescription]=useState(""), [subject,setSubject]=useState(""), [links,setLinks]=useState(""), [files,setFiles]=useState<File[]>([]), [channel,setChannel]=useState<"platform"|"onsite"|"external">("platform");
  const [busy,setBusy]=useState(false), [error,setError]=useState(""); const lock=useRef(false);
  const close=()=>{if(!lock.current){setDialog(null);setEditing(null);}};
  const open=(action:Action)=>{setDescription("");setSubject("");setLinks("");setFiles([]);setChannel("platform");setError("");setDialog(action);};
  async function refresh(){await Promise.all([client.invalidateQueries({queryKey:seekerAgreementKey}),client.invalidateQueries({queryKey:seekerWorkflowKey})]);}
  async function run(task:()=>Promise<unknown>,done?:()=>void){if(lock.current)return false;lock.current=true;setBusy(true);setError("");try{await task();done?.();toast({tone:"success",title:"عملیات ثبت شد"});await refresh();return true;}catch(e){const msg=api.seekerApiError(e);setError(msg);toast({tone:"error",title:msg});await Promise.allSettled([refresh()]);return false;}finally{lock.current=false;setBusy(false);}}
  if(!collabId||!/^\d+$/.test(collabId))return <SectionCard>شناسه همکاری معتبر نیست.<ButtonLink to="/seeker/collabs" variant="secondary">بازگشت</ButtonLink></SectionCard>;
  if(q.isPending)return <SectionCard>در حال دریافت قرارداد...</SectionCard>;
  if(!raw)return <SectionCard><Notice tone="error">{api.seekerApiError(q.error)}</Notice><Button variant="secondary" onClick={()=>void q.refetch()}>تلاش مجدد</Button><ButtonLink to="/seeker/collabs" variant="text">بازگشت</ButtonLink></SectionCard>;
  const id=String(raw.id), a=agreementFromApi(raw), view=agreementView(raw), w=workflow.data;
  const versions=w?.versions.data??raw.workflow?.versions??[], changes=w?.changes.data??raw.workflow?.change_requests??[], deliveries=w?.deliveries.data??raw.workflow?.deliveries??[], reports=w?.reports.data??raw.workflow?.reports??[], ratings=w?.ratings.data??raw.workflow?.ratings??[];
  const dispute=w?.dispute.data??raw.workflow?.dispute, settlement=w?.settlement.data??raw.workflow?.settlement, schedule=w?.schedule.data??raw.payment_schedule;
  const activeVersion=versions.find(v=>v.id===raw.active_version_id), terms=activeVersion?.terms??a.serverTerms;
  const visible:EmployerAgreement={...a,serverTerms:terms,deliverables:(Array.isArray(terms?.deliverables)?terms.deliverables.join("\n"):a.deliverables)||a.deliverables,versions:versions.map((v,i)=>({id:String(v.id),number:i+1,actor:"unknown",amount:v.terms?.amount_toman??0,deliveryDate:v.terms?.delivery_deadline??"—",isCurrent:v.id===a.activeVersionId}))};
  const active=liveStatuses.includes(raw.status), working=raw.status==="in_progress", ready=!q.isError&&!busy&&!!w;
  const disputeOpen=(!!dispute?.id&&!['resolved','completed','closed','cancelled'].includes(dispute.status??""))||["open","pending","under_review"].includes(raw.dispute_status??"");
  const currentChange=changes.some(c=>pendingChange(c)||(c.status==="approved"&&!!c.financial_reference));
  const latest=[...deliveries].sort((x,y)=>x.id-y.id).at(-1);
  const deliveryWaiting=!!latest&&!latest.decided_at&&(!latest.decision||["pending","submitted","awaiting_review"].includes(latest.decision));
  const canDecide=ready&&raw.status==="awaiting_job_seeker_approval"&&!!raw.active_version_id&&!expired(raw.seeker_decision_deadline)&&!!w?.changes.data&&!currentChange;
  const canChange=ready&&active&&!disputeOpen&&!currentChange&&!!raw.active_version_id&&!!w?.versions.data&&!!w?.changes.data;
  const canDeliver=ready&&working&&!disputeOpen&&!deliveryWaiting&&!!w?.deliveries.data&&(!latest||["request_revision","revision_requested"].includes(latest.decision??""));
  const canCancel=ready&&raw.status==="awaiting_employer_payment"&&expired(raw.payment_deadline);
  const ownRating=ratings.find(r=>r.role==="job_seeker");
  async function submit(event:FormEvent){event.preventDefault(); if(!dialog)return;const d=dialog;
    if(d.kind==="delivery") {if(files.length>5||files.some(f=>!["application/pdf","image/png","image/jpeg"].includes(f.type))){setError("حداکثر ۵ فایل PDF، PNG یا JPEG مجاز است.");return;}if(!description.trim()&&!links.trim()&&!files.length){setError("توضیح، پیوند یا فایل تحویل را وارد کنید.");return;}if(links.split(/\n+/).filter(s=>s.trim()).length>20){setError("حداکثر ۲۰ پیوند مجاز است.");return;}}
    await run(async()=>{const fresh=await api.getSeekerAgreement(id);if(fresh.status!==raw!.status)throw new Error("وضعیت قرارداد تغییر کرده است. دوباره بررسی کنید.");
      switch(d.kind){
        case "decision": if(fresh.active_version_id!==d.version||fresh.status!=="awaiting_job_seeker_approval"||expired(fresh.seeker_decision_deadline))throw new Error("نسخه یا مهلت قرارداد تغییر کرده است.");return api.decideAgreement(id,d.decision,d.version,description.trim());
        case "cancel":if(fresh.status!=="awaiting_employer_payment"||!expired(fresh.payment_deadline))throw new Error("لغو در این وضعیت مجاز نیست.");return api.cancelAgreement(id,description.trim());
        case "change": {const freshWorkflow=await api.getWorkflow(id,fresh.opportunity_type==="internship");const change=freshWorkflow.changes.data?.find(c=>c.id===d.change.id);if(!change||!pendingChange(change)||paymentStatuses.includes(change.status??"")||change.decisions?.some(v=>v.role==="job_seeker"))throw new Error("وضعیت پیشنهاد تغییر کرده است.");return api.decideChange(id,d.change.id,d.decision,description.trim());}
        case "delivery":return api.submitDelivery(id,description.trim(),links.split(/\n+/).map(s=>s.trim()).filter(Boolean),files,channel);
        case "report":return api.reportProblem(id,subject.trim(),description.trim());
        case "dispute":return api.openDispute(id,description.trim());
      }
    },()=>setDialog(null));
  }
  const dialogTitle=dialog?.kind==="decision"?(dialog.decision==="approve"?"تأیید شرایط قرارداد":"رد شرایط قرارداد"):dialog?.kind==="change"?(dialog.decision==="approve"?"تأیید تغییر شرایط":"رد تغییر شرایط"):dialog?.kind==="delivery"?"ثبت تحویل":dialog?.kind==="report"?"گزارش مشکل":dialog?.kind==="dispute"?"ثبت اختلاف":"لغو همکاری";
  return <div className="flex flex-col gap-4 lg:gap-5">
    <PageHeader breadcrumb={[{label:"همکاری‌ها",to:"/seeker/collabs"},{label:"جزئیات همکاری"}]} title={a.title} subtitle={card?.employer_name??opportunity.data?.employerName??`شناسه کارفرما: ${raw.employer_id??"—"}`} eyebrow={<><AdKindTag kind={a.opportunityType==="internship"?"internship":"work"}/><StatusChip tone={view.tone}>{view.label}</StatusChip></>} action={<Button variant="secondary" size="sm" loading={q.isFetching} onClick={()=>void refresh()}>به‌روزرسانی</Button>}/>
    <CollabStepper steps={view.steps}/>
    {q.isError&&<Notice tone="error">{api.seekerApiError(q.error)}</Notice>}
    <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_20rem] lg:gap-5">
      <div className="flex min-w-0 flex-col gap-4">
        <SectionCard title="وضعیت همکاری"><div className="flex flex-col gap-3"><Notice tone={view.tone==="error"?"error":view.tone==="warning"?"warning":view.tone==="success"?"success":"info"}>{view.label}{raw.reason?` — ${raw.reason}`:""}</Notice>
          {raw.status==="scheduled"&&<Row title="تاریخ شروع">{date(raw.starts_at)}</Row>}
          {raw.status==="awaiting_job_seeker_approval"&&<Row title="مهلت تصمیم کارجو">{date(raw.seeker_decision_deadline)}</Row>}
          {raw.status==="awaiting_parent_approval"&&<Row title="مهلت تصمیم والد">{date(raw.parent_decision_deadline)}</Row>}
          {raw.status==="awaiting_employer_payment"&&<Row title="مهلت پرداخت کارفرما">{date(raw.payment_deadline)}</Row>}
          {canDecide&&<div className="flex flex-wrap gap-2"><Button onClick={()=>open({kind:"decision",decision:"approve",version:raw.active_version_id!})}>پذیرش شرایط</Button><Button color="error" variant="secondary" onClick={()=>open({kind:"decision",decision:"reject",version:raw.active_version_id!})}>رد شرایط</Button></div>}
          {canCancel&&<Button color="error" variant="secondary" onClick={()=>open({kind:"cancel"})}>لغو همکاری پس از مهلت پرداخت</Button>}
        </div></SectionCard>
        <SectionCard title="تغییر شرایط و نسخه‌های قرارداد"><div className="flex flex-col gap-3"><ErrorNote error={w?.changes.error??w?.versions.error}/>
          {canChange&&<Button variant="secondary" onClick={()=>setEditing(visible)}>درخواست تغییر شرایط</Button>}
          {changes.map(c=><Item key={c.id}><b>پیشنهاد {serverLabel(c.proposed_by)}</b><Row title="وضعیت">{serverLabel(c.status)}</Row><Row title="مبلغ پیشنهادی">{amount(c.terms?.amount_toman)}</Row><Row title="تحویل">{date(c.terms?.delivery_deadline)}</Row>{c.terms?.start_date&&<Row title="شروع">{date(c.terms.start_date)}</Row>}{c.terms?.duration_months!==undefined&&<Row title="مدت (ماه)">{c.terms.duration_months}</Row>}{c.terms?.payment_mode&&<Row title="شیوه پرداخت">{serverLabel(c.terms.payment_mode)}</Row>}<p className="whitespace-pre-wrap break-words">{Array.isArray(c.terms?.deliverables)?c.terms.deliverables.join("\n"):null}</p>{c.terms?.description&&<p className="whitespace-pre-wrap break-words">{c.terms.description}</p>}{c.reason&&<p className="break-words">{c.reason}</p>}{active&&ready&&!!w?.changes.data&&employerRole(c.proposed_by)&&pendingChange(c)&&!paymentStatuses.includes(c.status??"")&&c.status!=="awaiting_parent_approval"&&c.status!=="awaiting_employer_approval"&&!c.decisions?.some(d=>d.role==="job_seeker")&&<div className="flex gap-2"><Button onClick={()=>open({kind:"change",change:c,decision:"approve"})}>تأیید تغییر</Button><Button variant="secondary" color="error" onClick={()=>open({kind:"change",change:c,decision:"reject"})}>رد تغییر</Button></div>}</Item>)}
          {!changes.length&&!w?.changes.error&&<p className="text-caption text-text-secondary">درخواست تغییر ثبت نشده است.</p>}
        </div></SectionCard>
        {versions.length>0&&<AgreementVersionList agreement={visible}/>}
        {(working||deliveries.length>0)&&<SectionCard title="تحویل کار و اصلاحات"><div className="flex flex-col gap-3"><ErrorNote error={w?.deliveries.error}/>{canDeliver&&<Button onClick={()=>open({kind:"delivery"})}>{latest?"ارسال نسخه اصلاح‌شده":"ثبت تحویل"}</Button>}{deliveries.map(d=><Item key={d.id}><Row title="تاریخ تحویل">{date(d.created_at)}</Row><Row title="ثبت‌کننده">{serverLabel(d.submitted_by)}</Row><Row title="روش تحویل">{serverLabel(d.channel)}</Row><Row title="نتیجه">{serverLabel(d.decision)}</Row>{d.description&&<p className="whitespace-pre-wrap break-words">{d.description}</p>}{d.comment&&<p className="break-words">نظر کارفرما: {d.comment}</p>}{(d as typeof d & {revision_deadline?:string}).revision_deadline&&<Row title="مهلت اصلاح">{date((d as typeof d & {revision_deadline?:string}).revision_deadline)}</Row>}{d.links?.map((link,i)=><p key={i} className="break-all">{link}</p>)}{d.files?.map((name,i)=><p key={i} className="break-all">{name}</p>)}{d.attachments?.map(f=><Button key={f.id} variant="secondary" size="sm" onClick={()=>void api.attachmentUrl(id,d.id,f.id).then(url=>{window.location.assign(url);}).catch(e=>toast({tone:"error",title:api.seekerApiError(e)}))}>دریافت {f.name}</Button>)}</Item>)}{!deliveries.length&&!w?.deliveries.error&&<p className="text-caption text-text-secondary">هنوز تحویلی ثبت نشده است.</p>}</div></SectionCard>}
        {a.opportunityType==="internship"&&<SectionCard title="برنامه کمک‌هزینه کارآموزی"><div className="flex flex-col gap-3"><ErrorNote error={w?.schedule.error}/>{schedule&&<><Row title="شیوه پرداخت">{serverLabel(schedule.mode)}</Row><Row title="کل کمک‌هزینه">{amount(schedule.total_toman)}</Row><Row title="مبلغ تأمین‌شده">{amount(schedule.funded_toman)}</Row><Row title="مبلغ واریزشده">{amount(schedule.paid_out_toman)}</Row>{schedule.installments?.map(p=><Item key={p.id}><b>قسط {p.number.toLocaleString("fa-IR")}</b><Row title="مبلغ">{amount(p.amount_toman)}</Row><Row title="موعد تأمین">{date(p.due_at)}</Row><Row title="موعد واریز">{date(p.payout_due_at)}</Row><Row title="تأمین">{serverLabel(p.funding_status)}</Row><Row title="واریز">{serverLabel(p.payout_status)}</Row></Item>)}</>}</div></SectionCard>}
        {(settlement||raw.settlement_status||raw.status==="completed")&&<SectionCard title="پایان کار و تسویه"><div className="flex flex-col gap-3"><ErrorNote error={w?.settlement.error}/><Row title="وضعیت تسویه">{serverLabel(settlement?.status??raw.settlement_status)}</Row><Row title="سهم کارجو">{amount(settlement?.seeker_amount_toman)}</Row><Row title="سهم کارفرما">{amount(settlement?.employer_amount_toman)}</Row>{settlement?.recorded_at&&<Row title="تاریخ ثبت">{date(settlement.recorded_at)}</Row>}</div></SectionCard>}
        <SectionCard title="پیگیری و پشتیبانی"><div className="flex flex-col gap-3"><ErrorNote error={w?.reports.error??w?.dispute.error}/>{active&&ready&&!!w?.reports.data&&<Button variant="secondary" onClick={()=>open({kind:"report"})}>گزارش مشکل</Button>}{working&&ready&&!disputeOpen&&!w?.dispute.error&&<Button variant="secondary" color="error" onClick={()=>open({kind:"dispute"})}>ثبت اختلاف</Button>}{reports.map(r=><Item key={r.id}><b>{r.subject}</b><Row title="وضعیت">{serverLabel(r.status)}</Row><p className="break-words whitespace-pre-wrap">{r.description}</p></Item>)}{dispute?.id&&<Item><b>اختلاف همکاری</b><Row title="وضعیت">{serverLabel(dispute.status)}</Row><p className="break-words">{dispute.reason}</p>{dispute.decision&&<Row title="نتیجه">{serverLabel(dispute.decision)}</Row>}{dispute.comment&&<p>{dispute.comment}</p>}{dispute.seeker_amount_toman!==undefined&&<Row title="سهم کارجو">{amount(dispute.seeker_amount_toman)}</Row>}{dispute.employer_amount_toman!==undefined&&<Row title="سهم کارفرما">{amount(dispute.employer_amount_toman)}</Row>}</Item>}</div></SectionCard>
        {(raw.status==="completed"||ratings.length>0)&&<SectionCard title="ارزیابی همکاری"><div className="flex flex-col gap-3"><ErrorNote error={w?.ratings.error}/><CollaborationRatingForm title="نظر کارجو درباره کارفرما" value={rating(ownRating)} onSubmit={ready&&!!w?.ratings.data&&raw.status==="completed"&&!ownRating?(score,comment)=>{void run(()=>api.rateAgreement(id,score,comment));return true;}:undefined}/><CollaborationRatingForm title="نظر کارفرما درباره کارجو" value={rating(ratings.find(r=>employerRole(r.role)))}/></div></SectionCard>}
      </div>
      <div className="flex min-w-0 flex-col gap-4"><SectionCard title="شرایط توافق‌شده"><div className="flex flex-col gap-3"><Row title="مبلغ قرارداد">{amount(raw.amount_toman)}</Row><Row title="مبلغ در امانت">{amount(raw.held_amount_toman)}</Row><Row title="وضعیت پرداخت">{serverLabel(raw.payment_status)}</Row><Row title="تاریخ شروع">{date(a.startDate)}</Row><Row title="مهلت تحویل">{date(a.deliveryDate)}</Row>{terms?.duration_months!==undefined&&<Row title="مدت (ماه)">{terms.duration_months}</Row>}{(terms?.payment_mode??raw.payment_mode)&&<Row title="شیوه پرداخت">{serverLabel(terms?.payment_mode??raw.payment_mode)}</Row>}<Row title="نیاز به تأیید والد">{raw.requires_parent_approval?"دارد":"ندارد"}</Row>{terms?.description&&<p className="whitespace-pre-wrap break-words text-label">{terms.description}</p>}<b className="text-label">خروجی‌های مورد انتظار</b><p className="whitespace-pre-wrap break-words text-label">{visible.deliverables}</p></div></SectionCard><SectionCard title="کارفرما"><p className="text-label">{card?.employer_name??opportunity.data?.employerName??`شناسه کارفرما: ${raw.employer_id??"—"}`}</p><ButtonLink to={`/seeker/ads/${raw.job_posting_id}`} variant="secondary" size="sm" className="mt-3">مشاهده آگهی</ButtonLink></SectionCard></div>
    </div>
    {editing&&<AgreementChangeTermsDialog agreement={editing} previous={null} onClose={close} onSubmit={(next,reason)=>run(async()=>{const fresh=await api.getSeekerAgreement(id);if(fresh.active_version_id!==editing.activeVersionId||fresh.status!==raw.status||!editing.activeVersionId)throw new Error("نسخه قرارداد تغییر کرده است. دوباره فرم را باز کنید.");const original=editing.serverTerms;const proposed:ServerTerms={deliverables:next.deliverables.split(/\n+/).map(v=>v.trim()).filter(Boolean),amount_toman:next.amount,delivery_deadline:next.deliveryDate};const start=original?.start_date||normalizeAdDeadline(editing.startDate);if(start)proposed.start_date=start;if(original?.description!==undefined)proposed.description=original.description;else if(editing.description)proposed.description=editing.description;if(original?.duration_months!==undefined)proposed.duration_months=original.duration_months;if(original?.payment_mode!==undefined)proposed.payment_mode=original.payment_mode;else if(editing.paymentMode)proposed.payment_mode=editing.paymentMode;if(!proposed.deliverables.length||proposed.deliverables.length>30)throw new Error("حداکثر ۳۰ خروجی وارد کنید.");return api.proposeChange(id,editing.activeVersionId,proposed,reason);},()=>setEditing(null))}/>}
    {dialog&&<Dialog isOpen title={dialogTitle} onClose={close} isDismissible={!busy}><form className="flex flex-col gap-3" onSubmit={submit}>{dialog.kind==="decision"&&<Notice tone="info">تصمیم شما برای نسخه فعلی قرارداد ثبت می‌شود. وضعیت بعدی را سرور تعیین می‌کند.</Notice>}{dialog.kind==="report"&&<AdFormField label="موضوع" value={subject} onChange={setSubject} required maxLength={200}/>}{dialog.kind==="delivery"&&<><label className="text-label">روش تحویل<select className={FIELD} value={channel} onChange={e=>setChannel(e.target.value as typeof channel)}><option value="platform">در سامانه</option><option value="onsite">حضوری</option><option value="external">خارج از سامانه</option></select></label><label className="text-label">فایل‌های پیوست (حداکثر ۵ فایل PDF، PNG یا JPEG)<input type="file" multiple accept="application/pdf,image/png,image/jpeg" className={FIELD} onChange={e=>setFiles(Array.from(e.target.files??[]))}/></label><AdFormField label="پیوندها (هر پیوند در یک خط)" type="textarea" rows={3} value={links} onChange={setLinks}/></>}
      <AdFormField label={dialog.kind==="delivery"?"توضیحات تحویل":"توضیحات"} type="textarea" rows={4} maxLength={dialog.kind==="delivery"||dialog.kind==="report"?5000:dialog.kind==="decision"?1000:2000} required={dialog.kind==="report"||dialog.kind==="dispute"} value={description} onChange={setDescription}/><ErrorNote error={error}/><div className="flex gap-2"><Button type="submit" loading={busy} disabled={busy||(dialog.kind==="report"&&(!subject.trim()||!description.trim()))||(dialog.kind==="dispute"&&!description.trim())}>ثبت</Button><Button variant="secondary" disabled={busy} onClick={close}>انصراف</Button></div></form></Dialog>}
  </div>;
}
