import { useEffect, useRef, useState } from "react";
import { Check, FileText, Upload, X } from "lucide-react";
import { ATTACHMENT_ACCEPT, validateAttachments } from "@/utils/employerAdFields";

// Local selection only; the existing submit action uploads the files to the server.
function DeliveryFilePreview({file}: {file: File}) {
 const [url,setUrl]=useState("");
 const image=/\.(png|jpe?g)$/i.test(file.name);
 useEffect(()=>{if(!image)return;const next=URL.createObjectURL(file);setUrl(next);return ()=>URL.revokeObjectURL(next);},[file,image]);
 return <span className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-border-decorative bg-surface-card">{image&&url?<img src={url} alt="پیش‌نمایش فایل" className="h-full w-full object-cover"/>:<FileText size={28}/>}</span>;
}
export function DeliveryFilePicker({files,onChange,disabled,label="فایل خروجی"}: {files: File[];onChange:(files:File[])=>void;disabled:boolean;label?:string}) {
 const input=useRef<HTMLInputElement>(null);
 const [error,setError]=useState("");
 const [dragging,setDragging]=useState(false);
 function add(next:File[]) {
  if(disabled||!next.length)return;
  const combined=[...files];
  for(const file of next)if(!combined.some(f=>f.name===file.name&&f.size===file.size&&f.lastModified===file.lastModified))combined.push(file);
  const issue=validateAttachments(combined);setError(issue??"");if(!issue)onChange(combined);
 }
 return <div className="space-y-2" dir="rtl">
  <input ref={input} type="file" multiple accept={ATTACHMENT_ACCEPT} className="hidden" disabled={disabled} aria-label={`انتخاب ${label}`} onChange={e=>{add(Array.from(e.target.files??[]));e.target.value="";}}/>
  <div className={`rounded-xl border p-4 transition-colors ${dragging?"border-action-primary bg-brand-peach-soft":"border-dashed border-border-decorative bg-surface-card"}`} onDragOver={e=>{e.preventDefault();if(!disabled)setDragging(true);}} onDragLeave={()=>setDragging(false)} onDrop={e=>{e.preventDefault();setDragging(false);add(Array.from(e.dataTransfer.files));}}>
   <div className="flex flex-col items-center gap-2 text-center">
    <Upload size={28} className="text-text-secondary"/>
    <strong className="text-label">{dragging?"فایل‌ها را اینجا رها کنید":files.length?`افزودن ${label}`:`انتخاب ${label}`}</strong>
    <span className="text-caption text-text-secondary">فایل‌ها را انتخاب کنید یا به اینجا بکشید</span>
    <button type="button" className="ag-btn outline" disabled={disabled} onClick={()=>input.current?.click()}>{files.length?"افزودن فایل":"انتخاب فایل"}</button>
   </div>
   {files.length>0&&<div className="mt-4 space-y-2">
    <p className="flex items-center gap-2 text-label font-medium" role="status"><Check size={17}/>{files.length.toLocaleString("fa-IR")} فایل آماده ارسال است</p>
    {files.map((file,i)=><div key={`${file.name}-${file.lastModified}-${i}`} className="flex min-w-0 items-center gap-3 rounded-lg border border-border-decorative bg-surface-card p-2">
     <DeliveryFilePreview file={file}/><div className="min-w-0 flex-1"><p dir="auto" className="break-all text-label font-medium">{file.name}</p><p className="text-caption text-text-secondary">{(file.size/1024/1024).toLocaleString("fa-IR",{maximumFractionDigits:2})} مگابایت</p></div>
     <button type="button" className="shrink-0 rounded-md p-2 text-text-secondary hover:bg-surface-hover" disabled={disabled} aria-label={`حذف ${file.name}`} onClick={()=>{onChange(files.filter((_,j)=>j!==i));setError("");}}><X size={18}/></button>
    </div>)}
   </div>}
  </div>
  <p className="text-caption text-text-secondary">حداکثر ۵ فایل، هر فایل تا ۱۰ مگابایت · PDF، PNG، JPG</p>
  {error&&<p role="alert" className="ag-comment">{error}</p>}
 </div>;
}
