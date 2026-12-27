import { useState } from "react";
import { Link } from "react-router-dom";
import { CalendarDays, ChevronDown } from "lucide-react";
import { JalaliDatePicker } from "@/components/ui/JalaliDatePicker";
import { formatJalaliDate } from "@/utils/formatToman";
import { normalizeAdDeadline } from "@/utils/employerAdStatus";

export function InternshipExtensionCard({deadline, role, agreementId}: {deadline:string;role:"employer"|"seeker";agreementId:string|number}) {
  const [proposed,setProposed]=useState("");
  const [reason,setReason]=useState("");
  const current=normalizeAdDeadline(deadline);
  const valid=!!current && !!proposed && proposed>current && !!reason.trim();
  return <details className="ag-management-card"><summary><span className="ag-management-icon"><CalendarDays size={17}/></span><span>درخواست تمدید مهلت</span><ChevronDown className="ag-management-chevron" size={17}/></summary><div className="ag-management-form"><div className="ag-management-current"><span>مهلت فعلی کارآموزی</span><strong>{formatJalaliDate(deadline)}</strong></div><div className="flex flex-wrap gap-2"><button type="button" className="ag-btn" aria-pressed="true">کل دوره</button></div><label className="ag-management-field">مهلت پیشنهادی<JalaliDatePicker value={proposed} onChange={setProposed}/></label><label className="ag-management-field">دلیل تمدید<textarea value={reason} onChange={e=>setReason(e.target.value)}/></label><p className="ag-management-help">مهلت پیشنهادی را همراه با دلیل تمدید برای پشتیبانی بفرستید.</p>{valid?<Link className="ag-btn secondary" to={`/${role}/tickets?category=internship&agreement=${agreementId}`} state={{draftMessage:`درخواست تمدید کل دوره کارآموزی تا ${proposed}\nدلیل: ${reason.trim()}`}}>ادامه به ثبت تیکت</Link>:<button type="button" className="ag-btn secondary" disabled>ادامه به ثبت تیکت</button>}</div></details>;
}
