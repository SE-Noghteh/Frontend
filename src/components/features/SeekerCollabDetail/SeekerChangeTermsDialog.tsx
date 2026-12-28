import { TOMAN_STEP } from "@/utils/stepToman";
import { useRef, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/Button";
import { Dialog } from "@/components/ui/Dialog";
import { Notice } from "@/components/ui/Notice";
import { AdFormField } from "@/components/features/EmployerCreateAd/AdFormField";
import type { EmployerAgreement } from "@/types/Agreement/agreement";
import type { ServerTerms } from "@/services/Employer/agreementWorkflowApi";
import { isValidISODate } from "@/utils/dateValidation";
import { normalizeAdDeadline } from "@/utils/employerAdStatus";
import { formatToman, formatJalaliDate } from "@/utils/formatToman";

const normalizedDigits=(s:string)=>s.replace(/[۰-۹]/g,c=>String("۰۱۲۳۴۵۶۷۸۹".indexOf(c))).replace(/[٠-٩]/g,c=>String("٠١٢٣٤٥٦٧٨٩".indexOf(c))).replace(/[٬,\s]/g,"");
export function SeekerChangeTermsDialog({agreement,requiresParent,onClose,onSubmit}:{agreement:EmployerAgreement;requiresParent:boolean;onClose:()=>void;onSubmit:(terms:ServerTerms,reason:string)=>Promise<boolean>}){
  const original=agreement.serverTerms;
  const base={amount:original?.amount_toman??agreement.amount,start:normalizeAdDeadline(original?.start_date??agreement.startDate),delivery:normalizeAdDeadline(original?.delivery_deadline??agreement.deliveryDate),description:original?.description??agreement.description,deliverables:(original?.deliverables??agreement.deliverables.split(/\n+/)).join("\n")};
  const [amount,setAmount]=useState(String(base.amount)),[start,setStart]=useState(base.start),[delivery,setDelivery]=useState(base.delivery),[description,setDescription]=useState(base.description),[deliverables,setDeliverables]=useState(base.deliverables),[reason,setReason]=useState("");
  const [error,setError]=useState(""),[busy,setBusy]=useState(false);const lock=useRef(false);
  async function submit(e:FormEvent){e.preventDefault();if(lock.current)return;setError("");
    const input=normalizedDigits(amount),n=Number(input),outputs=deliverables.split(/\n+/).map(v=>v.trim()).filter(Boolean);
    if(!/^\d+$/.test(input)||!Number.isSafeInteger(n)||n<(base.amount===0?0:1)){setError("مبلغ معتبر وارد کنید.");return;}
    if(!isValidISODate(start)||!isValidISODate(delivery)||delivery<start){setError("تاریخ شروع و تحویل باید معتبر باشند و تحویل پیش از شروع نباشد.");return;}
    if(!description.trim()||description.length>50000||!outputs.length||outputs.length>30||reason.length>2000){setError("شرح همکاری و ۱ تا ۳۰ خروجی معتبر وارد کنید. توضیحات تغییر حداکثر ۲۰۰۰ نویسه است.");return;}
    if(n===base.amount&&start===base.start&&delivery===base.delivery&&description.trim()===base.description.trim()&&outputs.join("\n")===base.deliverables.split(/\n+/).map(v=>v.trim()).filter(Boolean).join("\n")){setError("حداقل یکی از شرایط همکاری را تغییر دهید.");return;}
    const terms:ServerTerms={...original,amount_toman:n,start_date:start,delivery_deadline:delivery,description:description.trim(),deliverables:outputs};
    lock.current=true;setBusy(true);try{const ok=await onSubmit(terms,reason.trim());if(!ok)setError("درخواست تغییر ثبت نشد. پیام خطای سرور را بررسی کنید.");}finally{lock.current=false;setBusy(false);}
  }
  return <Dialog isOpen title="درخواست تغییر شرایط همکاری" onClose={onClose} isDismissible={!busy}><form className="flex flex-col gap-4" noValidate onSubmit={submit}>
    <Notice tone="info">تا تأیید و اعمال نسخه جدید توسط سرور، شرایط فعلی معتبر است.{requiresParent?" پس از توافق طرفین، تأیید مجدد والد هم لازم است.":""}</Notice>
    <div className="rounded-lg bg-background-page p-3 text-caption leading-7"><b>شرایط فعلی</b><p>مبلغ: {formatToman(base.amount)}</p><p>شروع: {formatJalaliDate(base.start)} · تحویل: {formatJalaliDate(base.delivery)}</p><p className="whitespace-pre-wrap break-words">{base.description}</p><p className="whitespace-pre-wrap break-words">خروجی‌ها: {base.deliverables}</p></div>
    <div className="grid gap-3 sm:grid-cols-2"><AdFormField label="مبلغ پیشنهادی (تومان)" value={amount} onChange={setAmount} type="number" min={0} step={TOMAN_STEP} inputMode="numeric" disabled={busy} required/><AdFormField label="تاریخ شروع پیشنهادی" type="date" value={start} onChange={setStart} disabled={busy}/><AdFormField label="مهلت تحویل پیشنهادی" type="date" value={delivery} onChange={setDelivery} disabled={busy}/></div>
    <AdFormField label="شرح همکاری پیشنهادی" type="textarea" rows={4} value={description} onChange={setDescription} disabled={busy} maxLength={50000} required/>
    <AdFormField label="خروجی‌های مورد انتظار (هر مورد در یک خط)" type="textarea" rows={4} value={deliverables} onChange={setDeliverables} disabled={busy} required/>
    <AdFormField label="دلیل درخواست تغییر (اختیاری)" type="textarea" rows={3} value={reason} onChange={setReason} disabled={busy} maxLength={2000}/>
    {error&&<Notice tone="error">{error}</Notice>}
    <div className="flex gap-2"><Button variant="secondary" className="flex-1" disabled={busy} onClick={onClose}>انصراف</Button><Button type="submit" className="flex-1" disabled={busy} loading={busy}>ثبت درخواست تغییر</Button></div>
  </form></Dialog>;
}
