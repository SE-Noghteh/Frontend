import { CheckCircle2, FileText, Upload, X } from "lucide-react";
import { useRef, useState } from "react";
import { Button } from "@/components/ui/Button";

const extensions = ["jpg", "jpeg", "png", "webp", "pdf", "doc", "docx", "ppt", "pptx", "xls", "xlsx", "mp4", "zip"];
export const PORTFOLIO_ACCEPT = extensions.map(ext => `.${ext}`).join(",");
export const PORTFOLIO_MAX_BYTES = 50 * 1024 * 1024;
export function portfolioFileError(file: File): string | undefined {
  const extension = file.name.split(".").pop()?.toLowerCase();
  if (!file.name.includes(".") || !extension || !extensions.includes(extension)) return "فرمت فایل مجاز نیست. یکی از فرمت‌های زیر را انتخاب کنید.";
  if (!file.size) return "فایل خالی است.";
  if (file.size > PORTFOLIO_MAX_BYTES) return "حجم فایل نباید بیشتر از ۵۰ مگابایت باشد.";
}
export function PortfolioFileUpload({file,onChange,disabled=false,replacement=false}: {file?:File;onChange:(file?:File)=>void;disabled?:boolean;replacement?:boolean}) {
  const input=useRef<HTMLInputElement>(null);
  const [error,setError]=useState("");
  const [dragging,setDragging]=useState(false);
  function select(next?:File) {
    if (!next || disabled) return;
    const issue=portfolioFileError(next);
    setError(issue??"");
    if(!issue)onChange(next);
  }
  return <div className="space-y-2">
    <label className="block text-label font-medium">{replacement ? "فایل جایگزین (اختیاری)" : "فایل نمونه‌کار *"}</label>
    <input ref={input} type="file" accept={PORTFOLIO_ACCEPT} className="hidden" disabled={disabled} aria-label="انتخاب فایل نمونه‌کار" onChange={e=>{select(e.target.files?.[0]);e.target.value="";}}/>
    <div onDragOver={e=>{e.preventDefault();if(!disabled)setDragging(true);}} onDragLeave={()=>setDragging(false)} onDrop={e=>{e.preventDefault();setDragging(false);select(e.dataTransfer.files[0]);}} className={`flex flex-col items-center gap-4 rounded-lg border-2 p-5 transition-colors ${error?"border-error":dragging?"border-action-primary bg-brand-peach-soft":file?"border-border-decorative bg-surface-card":"border-dashed border-border-decorative bg-surface-card"}`}>
      {file?<><div className="flex w-full min-w-0 items-center gap-3"><span className="grid size-14 shrink-0 place-items-center rounded-lg border border-border-decorative bg-background-page"><FileText size={28} className="text-text-secondary"/></span><div className="min-w-0 flex-1"><p dir="ltr" className="break-all text-start text-label font-medium">{file.name}</p><p className="text-caption text-text-secondary">{(file.size/1024/1024).toLocaleString("fa-IR",{maximumFractionDigits:2})} مگابایت</p><p className="mt-1 flex items-center gap-1 text-caption text-success"><CheckCircle2 size={14}/> فایل انتخاب شد؛ برای ارسال، نمونه‌کار را ثبت کنید.</p></div></div><div className="flex flex-wrap gap-2"><Button size="sm" variant="secondary" disabled={disabled} onClick={()=>input.current?.click()}>جایگزینی فایل</Button><Button size="sm" variant="text" color="error" disabled={disabled} startIcon={<X size={15}/>} onClick={()=>{onChange(undefined);setError("");}}>حذف فایل</Button></div></>:<><Upload size={30} className="text-text-secondary"/><p className="text-center text-label">{dragging?"فایل را اینجا رها کنید":"فایل را انتخاب کنید یا اینجا بکشید"}</p><Button size="sm" variant="secondary" disabled={disabled} onClick={()=>input.current?.click()}>انتخاب فایل</Button></>}
    </div>
    <p className="text-caption leading-6 text-text-secondary">حداکثر ۵۰ مگابایت · فرمت‌های مورد قبول: <span dir="ltr" className="inline-block break-words">{extensions.map(ext=>ext.toUpperCase()).join(", ")}</span></p>
    {error&&<p role="alert" className="text-caption text-error">{error}</p>}
  </div>;
}
