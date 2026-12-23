import { Link } from "react-router-dom";
import { ArrowLeft, FlaskConical } from "lucide-react";
import { type Role } from "./model";
import type { EmployerAgreement } from "@/types/Agreement/agreement";

export default function PreviewLaunch({role,agreement}:{role:Role;agreement:EmployerAgreement}) {
  if(agreement.opportunityType==="internship")return null;
  return <div dir="rtl" className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border-soft bg-white p-4">
    <div><h3 className="flex items-center gap-2 font-bold text-blue"><FlaskConical size={18}/> پیش‌نمایش تنظیم قرارداد مرحله‌ای</h3><p className="mt-1 text-caption text-text-secondary">اطلاعات فعلی قرارداد را در محیط آزمایشی بررسی کنید. تغییری در قرارداد اصلی ثبت نمی‌شود.</p></div>
    <Link className="flex cursor-pointer items-center gap-2 rounded-xl bg-blue px-4 py-2.5 text-label font-bold text-white" to={`/${role}/agreements/studio-demo`} state={{seed:{title:agreement.title,amount:agreement.amount,start:agreement.startDate,end:agreement.deliveryDate,deliverables:agreement.deliverables==="—"?"":agreement.deliverables,parentRequired:agreement.requiresParentApproval===true,payment:agreement.paymentMode==="upfront"?"upfront":"end"}}} onClick={()=>{try{sessionStorage.removeItem("zedlancer:agreement-studio:demo:v1");}catch{/* route state still initializes the preview */}}}>بررسی گردش جدید <ArrowLeft size={16}/></Link>
  </div>;
}
