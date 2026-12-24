import { Plus, Trash2, Layers, PackageCheck } from "lucide-react";
import { AdFormField } from "@/components/features/EmployerCreateAd/AdFormField";
import { decodePlan, encodePlan, emptyItem, generalOutput, hasDeliveryPlan, type DeliveryItem } from "./deliveryPlan";

export function DeliveryPlanEditor({value,onChange,error,budget=0,showPlainOutput=true}:{value:string;onChange:(v:string)=>void;error?:string;budget?:number;showPlainOutput?:boolean}) {
  const enabled=hasDeliveryPlan(value);
  const items=enabled?decodePlan(value):[];
  const general=generalOutput(value);
  const save=(next:DeliveryItem[])=>onChange(encodePlan(next,general));
  const total=items.reduce((sum,m)=>sum+m.percent,0);
  const update=(i:number,patch:Partial<DeliveryItem>)=>save(items.map((m,j)=>i===j?{...m,...patch}:m));
  return <section className="flex min-w-0 flex-col gap-3" dir="rtl">
    <h3 className="text-label font-bold">نحوه تحویل خروجی پروژه</h3>
    <p className="text-caption text-text-secondary">مشخص کنید خروجی پروژه یک‌باره تحویل داده می‌شود یا در چند مرحله قابل بررسی.</p>
    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2" role="group" aria-label="نحوه تحویل">
      {[{active:!enabled,title:"بدون نسخه‌بندی",desc:"یک خروجی نهایی",Icon:PackageCheck},{active:enabled,title:"با نسخه‌بندی",desc:"چند خروجی با مهلت و سهم بودجه",Icon:Layers}].map(({active,title,desc,Icon},i)=><button key={title} type="button" aria-pressed={active} onClick={()=>{if(active)return;onChange(i===1?encodePlan([emptyItem()],general):general);}} className={`flex cursor-pointer items-center gap-3 rounded-xl border p-3 text-start transition-colors ${active?"border-blue bg-green-7":"border-ocean-blue bg-white"}`}><Icon size={20} className="shrink-0 text-blue"/><span className="min-w-0 flex-1"><span className="block text-label font-bold">{title}</span><span className="block text-caption text-text-secondary">{desc}</span></span><span className={`size-4 shrink-0 rounded-full border ${active?"border-blue bg-blue ring-2 ring-white ring-inset":"border-ocean-blue"}`}/></button>)}
    </div>
    {!enabled?(showPlainOutput?<AdFormField compact label="خروجی مورد انتظار" type="textarea" rows={3} value={value} onChange={onChange} error={error} placeholder="مثلاً فایل نهایی طراحی سایت به همراه مستندات"/>:<p className="text-caption text-text-secondary">خروجی و مهلت کلی پروژه مبنای تحویل خواهد بود.</p>):<>
      <div className="flex flex-wrap items-center justify-between gap-2 text-caption"><span className="text-text-secondary">برای هر نسخه، خروجی، معیار پذیرش، مهلت و سهم بودجه را مشخص کنید.</span><strong className={total===100?"text-green-2":"text-error"}>سهم کل: {total.toLocaleString("fa-IR")}٪ از ۱۰۰٪</strong></div>
      <div className="h-1.5 overflow-hidden rounded-full bg-background-page"><div className="h-full rounded-full bg-blue transition-all" style={{width:`${Math.max(0,Math.min(total,100))}%`}}/></div>
      <div className="grid min-w-0 grid-cols-1 items-start gap-3 lg:grid-cols-2">
        {items.map((m,i)=><article key={i} className="flex min-w-0 flex-col gap-2 rounded-lg border border-border-soft bg-background-page p-2.5">
          <header className="flex items-center justify-between gap-2 border-b border-border-soft pb-1.5"><div className="flex items-center gap-2"><span className="grid size-6 place-items-center rounded-lg bg-green-7 text-caption font-bold text-blue">{(i+1).toLocaleString("fa-IR")}</span><strong className="text-label">نسخه {(i+1).toLocaleString("fa-IR")}</strong></div><button type="button" title="حذف نسخه" aria-label={`حذف نسخه ${i+1}`} disabled={items.length===1} onClick={()=>save(items.filter((_,j)=>i!==j))} className="cursor-pointer rounded-lg p-1.5 text-error hover:bg-background-page disabled:cursor-not-allowed disabled:opacity-30"><Trash2 size={16}/></button></header>
          <AdFormField compact label="عنوان نسخه" value={m.title} onChange={title=>update(i,{title})} placeholder="مثلاً طراحی فیگما"/>
          <AdFormField compact label="خروجی مورد انتظار" type="textarea" rows={1} value={m.output} onChange={output=>update(i,{output})} placeholder="چه چیزی باید تحویل داده شود؟"/>
          <AdFormField compact label="معیار تأیید" type="textarea" rows={1} value={m.criteria} onChange={criteria=>update(i,{criteria})} placeholder="خروجی با چه شرایطی پذیرفته می‌شود؟"/>
          <div className="grid min-w-0 grid-cols-1 gap-2 sm:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]"><AdFormField compact label="مهلت تحویل" type="date" value={m.deadline} onChange={deadline=>update(i,{deadline})}/><AdFormField compact label="سهم بودجه (٪)" type="number" min={1} max={100} value={m.percent?String(m.percent):""} onChange={v=>update(i,{percent:Number(v)})}/></div>
          <p className="text-caption text-text-secondary">مبلغ این نسخه: {(budget*m.percent/100).toLocaleString("fa-IR")} تومان</p>
        </article>)}
        <button type="button" onClick={()=>save([...items,emptyItem()])} className="flex min-h-16 cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-ocean-blue text-label font-bold text-blue hover:bg-green-7"><Plus size={18}/> افزودن نسخه</button>
      </div>{error&&<p role="alert" className="text-caption text-error">{error}</p>}
    </>}
  </section>;
}
