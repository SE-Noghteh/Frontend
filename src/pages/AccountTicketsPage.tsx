import { monitorFetch } from "@/monitoring/api";
import { useState,useRef } from "react";
import { useQuery,useQueryClient } from "@tanstack/react-query";
import { useLocation,useSearchParams } from "react-router-dom";
import { getRoleToken,checkSessionToken,expireSession } from "@/services/api/session";
import { PageHeader } from "@/components/shared/PageHeader/PageHeader";
import { SectionCard } from "@/components/ui/SectionCard";
import { Dropdown } from "@/components/ui/Dropdown";
import { Button } from "@/components/ui/Button";
type Role="employer"|"seeker";
type Category={code:string;title:string;requires_reference:boolean};
type Option={id:number;kind:"agreement"|"posting";title:string;status:string};
type Ticket={id:number;category:string;subject?:string;status:string};
async function request<T>(role:Role,path:string,init:RequestInit={}):Promise<T>{
 const sessionRole=role==="seeker"?"jobseeker":"employer";
 const token=getRoleToken(sessionRole);if(!token||!checkSessionToken(sessionRole,token))throw new Error("نشست ورود معتبر نیست.");
 const r=await monitorFetch("/v1/tickets"+path,{...init,headers:{Accept:"application/json",Authorization:"Bearer "+token,...(init.body&&!(init.body instanceof FormData)?{"Content-Type":"application/json"}:{})},credentials:"omit",cache:"no-store"});
 if(r.status===401)expireSession(sessionRole,token);
 const data=await r.json().catch(()=>null);if(!r.ok||!data)throw new Error(data?.message??"دریافت یا ثبت تیکت ناموفق بود.");return data as T;
}
async function options(role:Role,category:string){const result:Option[]=[];let offset=0;for(;;){const p=await request<{options:Option[];next_offset?:number}>(role,`/options/${category}?limit=100&offset=${offset}`);if(!Array.isArray(p.options))throw new Error("پاسخ گزینه‌ها معتبر نیست.");result.push(...p.options);if(!p.next_offset)return result;if(p.next_offset<=offset)throw new Error("صفحه‌بندی معتبر نیست.");offset=p.next_offset;}}
export default function AccountTicketsPage({role}:{role:Role}){
 const [params]=useSearchParams();const location=useLocation();const token=getRoleToken(role==="employer"?"employer":"jobseeker"), key=["account-tickets",role,token] as const;
 const [category,setCategory]=useState(params.get("category")??"other"),[ref,setRef]=useState(""),[text,setText]=useState(typeof location.state?.draftMessage==="string"?location.state.draftMessage.slice(0,5000):""),[error,setError]=useState(""),[busy,setBusy]=useState(false),[sent,setSent]=useState<number|null>(null);
 const lock=useRef(false),client=useQueryClient();
 const categories=useQuery({queryKey:[...key,"categories"],queryFn:()=>request<{categories:Category[]}>(role,"/categories"),retry:false});
 const cat=categories.data?.categories.find(c=>c.code===category);
 const refs=useQuery({queryKey:[...key,"options",category],queryFn:()=>options(role,category),enabled:!!cat?.requires_reference,retry:false});
 const tickets=useQuery({queryKey:[...key,"list"],queryFn:()=>request<{tickets:Ticket[]}>(role,"?limit=100"),retry:false});
 const chosen=refs.data?.find(x=>ref===x.kind+":"+x.id)??(!ref?refs.data?.find(x=>x.kind==="agreement"&&String(x.id)===params.get("agreement")):undefined);
 async function send(){if(lock.current||!cat||!text.trim()||(cat.requires_reference&&!chosen))return;lock.current=true;setBusy(true);setError("");try{const body=new FormData();body.set("category",category);body.set("message",text.trim());if(chosen){body.set("reference_kind",chosen.kind);body.set("reference_id",String(chosen.id));}const result=await request<{ticket:Ticket}>(role,"",{method:"POST",body});if(!Number.isSafeInteger(result.ticket?.id))throw new Error("پاسخ ثبت تیکت معتبر نیست.");setSent(result.ticket.id);setText("");void client.invalidateQueries({queryKey:key});}catch(e){setError(e instanceof Error?e.message:"خطا در ثبت تیکت");}finally{lock.current=false;setBusy(false);}}
 return <main className="space-y-4" dir="rtl"><PageHeader breadcrumb={[{label:"پشتیبانی"}]} title="پشتیبانی"/><SectionCard title="ثبت درخواست"><div className="space-y-3">{categories.isError&&<p role="alert">دریافت دسته‌بندی‌ها ناموفق بود. <button onClick={()=>void categories.refetch()}>تلاش مجدد</button></p>}<label className="block">موضوع درخواست</label><Dropdown value={cat?.title??""} options={(categories.data?.categories??[]).map(c=>c.title)} onChange={v=>{setCategory(categories.data?.categories.find(c=>c.title===v)?.code??"other");setRef("");}}/>{cat?.requires_reference&&<><label className="block">مورد مربوطه</label><Dropdown value={chosen?chosen.title+" · "+chosen.id:""} options={(refs.data??[]).map(x=>x.title+" · "+x.id)} onChange={v=>{const x=refs.data?.find(x=>x.title+" · "+x.id===v);if(x)setRef(x.kind+":"+x.id);}}/>{refs.isError&&<p role="alert">دریافت گزینه‌ها ناموفق بود.</p>}</>}<textarea aria-label="متن تیکت" className="w-full rounded-xl border border-border-soft p-3" rows={5} value={text} maxLength={5000} onChange={e=>setText(e.target.value)}/>{error&&<p role="alert" className="text-error">{error}</p>}{sent&&<p role="status" className="text-success">تیکت شماره {sent} ثبت شد.</p>}<Button loading={busy} disabled={busy||!cat||!text.trim()||!!cat.requires_reference&&!chosen} onClick={()=>void send()}>ارسال تیکت</Button></div></SectionCard><SectionCard title="تیکت‌های من">{tickets.isError?<p role="alert">دریافت تیکت‌ها ناموفق بود.</p>:tickets.isPending?<p>در حال دریافت…</p>:tickets.data?.tickets?.map(t=><div key={t.id} className="border-t border-border-soft py-3">{t.subject||"تیکت "+t.id} · {({open:"باز",answered:"پاسخ داده شده",closed:"بسته"})[t.status as "open"|"answered"|"closed"]??t.status}</div>)}</SectionCard></main>;
}
