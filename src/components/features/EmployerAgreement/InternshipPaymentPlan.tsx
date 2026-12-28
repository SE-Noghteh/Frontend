import { TOMAN_STEP } from "@/utils/stepToman";
import { useEffect, useState } from "react";
import { hasFieldErrors, internshipErrors } from "./validation";
import { CalendarDays, Wallet } from "lucide-react";
import { SectionCard } from "@/components/ui/SectionCard";
import { Button } from "@/components/ui/Button";
import { Dialog } from "@/components/ui/Dialog";
import { AdFormField } from "@/components/features/EmployerCreateAd/AdFormField";
import { Notice } from "@/components/ui/Notice";
import { formatJalaliDate, formatToman } from "@/utils/formatToman";
import { fundedInternshipAmount, internshipInstallments, internshipModeLabels, internshipModes, nextInternshipFunding, tehranDay, type InternshipPaymentMode } from "@/services/Employer/internshipPlan";
import type { AgreementWorkflow } from "@/services/Employer/agreementWorkflow";
import type { WorkflowDispatch } from "./AgreementWorkflowPanel";

export function InternshipPaymentPlan({flow,dispatch}: {flow:AgreementWorkflow;dispatch:WorkflowDispatch}) {
  const plan=flow.internship!;
  const [edit,setEdit]=useState(false), [confirm,setConfirm]=useState(false);
  const [mode,setMode]=useState(plan.mode), [amount,setAmount]=useState(String(plan.total)), [months,setMonths]=useState(String(plan.months));
  const [submitted,setSubmitted]=useState(false);
  const errors: Partial<ReturnType<typeof internshipErrors>> = submitted ? internshipErrors(mode!=="unpaid",amount,months):{};
  const [today,setToday]=useState(tehranDay);
  useEffect(()=>{const timer=window.setInterval(()=>setToday(tehranDay()),30000);return ()=>window.clearInterval(timer);},[]);
  const installments=internshipInstallments(plan);
  const due=nextInternshipFunding(plan,flow.phase,today);
  const dueAmount=due.reduce((sum,p)=>sum+p.amount,0);
  const funded=fundedInternshipAmount(plan);
  const notes:Record<InternshipPaymentMode,string>={unpaid:"این دوره بدون کمک‌هزینه است و نیازی به پرداخت ندارد.",monthly:"کل کمک‌هزینه بین ماه‌های دوره تقسیم می‌شود. در ابتدای هر ماه سهم همان ماه تأمین و در پایان آن پس از تأیید، به کارآموز واریز می‌شود.","upfront-monthly":"کل کمک‌هزینه در ابتدا تأمین می‌شود و سهم هر ماه در پایان همان ماه پس از تأیید واریز خواهد شد.",upfront:"کل کمک‌هزینه در ابتدای دوره تأمین می‌شود و برای واریز یک‌جای آن اقدام خواهد شد؛ اقساط ماهانه ندارد.",end:"کل کمک‌هزینه پس از پایان دوره و تأیید تحویل نهایی پرداخت می‌شود."};
  return <SectionCard title="برنامه کمک‌هزینه کارآموزی" icon={<Wallet size={16}/>}><div className="flex flex-col gap-4 text-label">
    <dl className="grid grid-cols-2 gap-3"><dt className="text-text-secondary">روش پرداخت</dt><dd className="font-bold">{internshipModeLabels[plan.mode]}</dd><dt className="text-text-secondary">مدت دوره</dt><dd>{plan.months.toLocaleString("fa-IR")} ماه</dd><dt className="text-text-secondary">کل کمک‌هزینه</dt><dd className="font-bold">{plan.mode==="unpaid"?"بدون کمک‌هزینه":formatToman(plan.total)}</dd><dt className="text-text-secondary">پایان دوره</dt><dd>{formatJalaliDate(plan.endDate)}</dd></dl>
    <div className="leading-7 text-text-secondary">{notes[plan.mode]}</div>
    {plan.mode!=="unpaid" && <><dl className="grid grid-cols-2 gap-3 border-t border-border-soft pt-3"><dt>مبلغ تأمین‌شده</dt><dd className="font-bold">{formatToman(funded)}</dd><dt>مانده تأمین کمک‌هزینه</dt><dd className="font-bold">{formatToman(plan.total-funded)}</dd></dl><div className="flex items-center gap-2 font-bold"><CalendarDays size={17}/>برنامه پرداخت</div>{installments.map(p=><div key={p.index} className="rounded-xl border border-border-soft p-3"><div className="flex items-start justify-between gap-2"><b>{installments.length===1?"کل دوره":`ماه ${p.index.toLocaleString("fa-IR")}`}</b><b>{formatToman(p.amount)}</b></div><div className="mt-2 grid gap-1 text-caption text-text-secondary"><span>موعد تأمین: {formatJalaliDate(p.due)}</span><span>موعد واریز: {formatJalaliDate(p.release)}</span><span className={plan.funded.includes(p.index)?"text-green-2":""}>{plan.released?.includes(p.index)?"واریز شده":plan.funded.includes(p.index)?"تأمین شده؛ در انتظار واریز":plan.mode==="end"&&flow.phase!=="settlement"?"پس از تأیید پایان دوره":p.due<=today?"سررسید پرداخت":"در انتظار موعد"}</span></div></div>)}</>}
    {flow.phase==="agreement" && <Button fullWidth variant="secondary" onClick={()=>{setMode(plan.mode);setAmount(String(plan.total));setMonths(String(plan.months));setSubmitted(false);setEdit(true);}}>تغییر برنامه کمک‌هزینه</Button>}
    {due.length>0 && <><Notice tone="warning">مبلغ قابل پرداخت: {formatToman(dueAmount)}</Notice><Button fullWidth onClick={()=>setConfirm(true)}>پرداخت {formatToman(dueAmount)}</Button></>}
  </div>{edit&&<Dialog isOpen title="شرایط کمک‌هزینه" onClose={()=>setEdit(false)}><form noValidate className="flex flex-col gap-4" onSubmit={e=>{e.preventDefault();setSubmitted(true);if(hasFieldErrors(internshipErrors(mode!=="unpaid",amount,months)))return;const n=Number(amount),m=Number(months);if(dispatch({type:"internshipPlan",mode,total:mode==="unpaid"?0:n,months:m}))setEdit(false);}}><AdFormField
      label="نحوه پرداخت" type="select"
      value={internshipModeLabels[mode]}
      options={internshipModes.map(item => internshipModeLabels[item])}
      onChange={label => {
        const selected = internshipModes.find(item => internshipModeLabels[item] === label);
        if (selected) setMode(selected);
      }}
    />
    {mode !== "unpaid" && <AdFormField label="کل کمک‌هزینه (تومان)" type="number" min={0} step={TOMAN_STEP} inputMode="numeric" required value={amount} onChange={setAmount} error={errors.amount} />}
    <AdFormField label="مدت دوره (ماه)" type="number" min={1} max={24} step={1} required value={months} onChange={setMonths} error={errors.months} />
    <Button type="submit" fullWidth>ثبت شرایط پیشنهادی</Button></form></Dialog>}{confirm&&<Dialog showCloseButton={false} isOpen title="تأیید پرداخت کمک‌هزینه" onClose={()=>setConfirm(false)}><div className="flex flex-col gap-4 text-label"><div>مبلغ: <b>{formatToman(dueAmount)}</b></div><div className="flex gap-2"><Button variant="secondary" className="flex-1" onClick={()=>setConfirm(false)}>انصراف</Button><Button className="flex-1" onClick={()=>{if(dispatch({type:"fundInternship"}))setConfirm(false);}}>تأیید پرداخت</Button></div></div></Dialog>}</SectionCard>;
}
