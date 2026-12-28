import { useState, type FormEvent } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { FileText, Pencil, Trash2 } from "lucide-react";
import { Dialog } from "@/components/ui/Dialog";
import { Button } from "@/components/ui/Button";
import { Dropdown } from "@/components/ui/Dropdown";
import { MultiSelectDropdown } from "@/components/ui/MultiSelectDropdown";
import { Input } from "@/components/ui/Input";
import { PortfolioFileUpload, portfolioFileError } from "./PortfolioFileUpload";
import { TabPills } from "@/components/ui/TabPills";
import { passportKey, usePassportQuery } from "@/hooks/useSeekerPassport";
import { getRoleToken } from "@/services/api/session";
import { seekerApiError } from "@/services/Seeker/seekerCollaborationApi";
import * as api from "@/services/Seeker/seekerPassportApi";
import { projectFromEvidence, saveLocalProject, removeLocalProject, type CompletionEvidence } from "@/services/Seeker/passportCompletion";
import { DataState, Empty, FilesAndLinks, Stars, fa, kindLabel } from "./PassportSections";

const TEXTAREA_BASE="block w-full resize-y rounded-xl border bg-white px-3 py-2 text-label leading-7 outline-none focus:ring-1 disabled:opacity-60";
const TEXTAREA=`${TEXTAREA_BASE} border-border-decorative focus:ring-focus-ring`;
export function AboutDialog({initial,onClose}: {initial:string;onClose:()=>void}) {
  const [text,setText]=useState(initial);const [busy,setBusy]=useState(false);const [error,setError]=useState("");
  const client=useQueryClient();const token=getRoleToken("jobseeker");
  async function save(e:FormEvent) { e.preventDefault();if(busy)return;setBusy(true);setError("");try{await api.updateAboutMe(text);if(getRoleToken("jobseeker")===token){await client.invalidateQueries({queryKey:[...passportKey(token),"about"]});onClose();}}catch(e){setError(seekerApiError(e));}finally{setBusy(false);} }
  return <Dialog isOpen title="ویرایش درباره من" onClose={onClose} isDismissible={!busy}><form className="space-y-4" onSubmit={save}><label className="block text-label font-medium" htmlFor="passport-about">درباره من</label><textarea id="passport-about" value={text} onChange={e=>setText(e.target.value)} maxLength={5000} rows={6} disabled={busy} className={TEXTAREA}/><p className="text-caption text-text-secondary">{fa(text.length,0)} / ۵٬۰۰۰ نویسه</p>{error&&<p role="alert" className="text-error text-label">{error}</p>}<div className="flex gap-2"><Button type="submit" loading={busy} disabled={busy}>ذخیره تغییرات</Button><Button variant="secondary" disabled={busy} onClick={onClose}>انصراف</Button></div></form></Dialog>;
}
export function PortfolioEditor({item,onClose,existing,accountId,evidence,evidenceLoading,evidenceFailed,retryEvidence}: {item?:api.PortfolioItem;onClose:()=>void;existing:api.PortfolioItem[];accountId?:number;evidence:CompletionEvidence[];evidenceLoading:boolean;evidenceFailed:boolean;retryEvidence:()=>void}) {
  const [source,setSource]=useState<"personal"|"project">(item?.source??"personal");
  const [title,setTitle]=useState(item?.title??"");const [description,setDescription]=useState(item?.description??"");const [skills,setSkills]=useState<string[]>(item?.skills??[]);const [file,setFile]=useState<File>();const [projectId,setProjectId]=useState<number|undefined>(item?.project?.contract_id);
  const [busy,setBusy]=useState(false);const [error,setError]=useState("");const client=useQueryClient();const token=getRoleToken("jobseeker");
  const [submitted,setSubmitted]=useState(false);
  const descriptionError=submitted&&!description.trim()?"توضیحات نمونه‌کار را وارد کنید.":undefined;
  const titleError=submitted&&source==="personal"&&!title.trim()?"عنوان نمونه‌کار را وارد کنید.":undefined;
  const fileError=submitted&&source==="personal"?(!item&&!file?"فایل نمونه‌کار را انتخاب کنید.":file?portfolioFileError(file):undefined):undefined;
  const catalog=usePassportQuery("catalog",api.getPassportSkillCatalog,source==="personal");
  const projects=usePassportQuery("projects",api.getPassportProjects,source==="project"&&(!item||!!item.browserOnly),true);
  const used=new Set(existing.filter(i=>i.source==="project"&&i.id!==item?.id).map(i=>i.project?.contract_id));
  const serverProjects=projects.data??[];
  const serverIds=new Set(serverProjects.map(p=>p.contract_id));
  const candidates=[...serverProjects.map(p=>({project:p,local:false})),...evidence.filter(e=>e.previewKey&&!serverIds.has(e.detail.id)).map(e=>({project:projectFromEvidence(e),local:true}))];
  const options=candidates.filter(({project:p})=>!used.has(p.contract_id)).map(({project:p,local})=>({id:p.contract_id,local,label:`${p.title} · ${kindLabel(p.opportunity_type)} · ${fa(p.contract_id,0)}`}));
  const choice=options.find(p=>p.id===projectId);
  const selected=choice?.label??"";
  const localEvidence=evidence.find(e=>e.detail.id===projectId);
  const localChoice=choice?.local===true;
  const publishExisting=!!item?.browserOnly&&projects.isSuccess&&projectId!=null&&serverIds.has(projectId)&&!used.has(projectId);
  const preview=usePassportQuery(`project-${projectId}`,signal=>api.getPassportProject(projectId!,signal),source==="project"&&projectId!=null&&((!item&&!!choice&&!localChoice)||publishExisting));
  const previewData=localChoice&&localEvidence?projectFromEvidence(localEvidence):preview.data;
  const canAddProject=!!choice&&!!previewData&&(localChoice?!!accountId&&!!token&&!projects.isPending:projects.isSuccess&&preview.isSuccess);
  async function submit(e:FormEvent) {
    e.preventDefault();if(busy)return;setError("");setSubmitted(true);
    if(!description.trim()||(source==="personal"&&(!title.trim()||(!item&&!file)||(file&&portfolioFileError(file)))))return;
    if(source==="project"&&!item&&!canAddProject){setError("یک همکاری تکمیل‌شده را انتخاب و جزئیات آن را بررسی کنید.");return;}
    if(!token||getRoleToken("jobseeker")!==token){setError("نشست کاربری تغییر کرده است.");return;}
    setBusy(true);
    try{
      if(source==="personal"){const input={title,description,skills,file};if(item)await api.updatePersonalPortfolio(item.id,input);else await api.addPersonalPortfolio(input);}
      else if(item?.browserOnly){
        if(!accountId||!localEvidence)throw new Error("جزئیات همکاری هنوز دریافت نشده است.");
        if(publishExisting){
          if(!preview.isSuccess)throw new Error("جزئیات نمونه‌کار را بررسی کنید.");
          await api.addProjectPortfolio(projectId!,description);
          try{removeLocalProject(accountId,token,projectId!);}catch{/* Server copy takes precedence. */}
        }else await saveLocalProject(accountId,token,localEvidence,description,true);
      }else if(item)await api.updateProjectPortfolio(item.id,description);
      else if(localChoice){if(!accountId||!localEvidence)throw new Error("جزئیات همکاری هنوز دریافت نشده است.");await saveLocalProject(accountId,token,localEvidence,description);}
      else await api.addProjectPortfolio(projectId!,description);
      if(getRoleToken("jobseeker")===token){await client.invalidateQueries({queryKey:passportKey(token)});onClose();}
    }catch(e){setError(seekerApiError(e));}finally{setBusy(false);}
  }
  return <Dialog isOpen title={item?"ویرایش نمونه‌کار":"افزودن نمونه‌کار"} onClose={onClose} isDismissible={!busy} className="md:max-w-[42rem]"><form noValidate onSubmit={submit} className="space-y-4" dir="rtl">
    {!item&&<TabPills<"personal"|"project"> tabs={[{value:"personal",label:"نمونه‌کار شخصی"},{value:"project",label:"از همکاری‌های قبلی"}]} value={source} onChange={v=>{setSource(v);setError("");setSubmitted(false);}} disabled={busy} ariaLabel="منبع نمونه‌کار"/>}
    {source==="personal"?<><Input label="عنوان نمونه‌کار" isRequired required error={titleError} aria-invalid={!!titleError} value={title} onChange={e=>setTitle(e.target.value)} disabled={busy}/><div className="space-y-2"><label htmlFor="portfolio-skills" className="text-label font-medium">مهارت‌ها (اختیاری)</label><DataState query={catalog}><MultiSelectDropdown id="portfolio-skills" options={[...new Set([...(catalog.data??[]),...skills])]} value={skills} onChange={setSkills} disabled={busy} placeholder="انتخاب مهارت‌ها"/></DataState></div>{item&&<><p className="text-label font-medium">فایل فعلی</p><FilesAndLinks files={item.files}/></>}<div className="flex flex-col gap-2"><PortfolioFileUpload file={file} onChange={setFile} disabled={busy} replacement={!!item}/>{fileError&&<p role="alert" className="text-caption text-error">{fileError}</p>}</div></>:item?<p className="rounded-lg bg-info-soft p-3 text-label">{item.title} · {kindLabel(item.project?.opportunity_type)}</p>:<div className="space-y-3"><label htmlFor="passport-project" className="text-label font-medium">انتخاب همکاری تکمیل‌شده *</label>{(projects.isPending||evidenceLoading)&&<p role="status" className="text-caption text-text-secondary">در حال دریافت همکاری‌ها...</p>}{projects.isError&&<DataState query={projects}>{null}</DataState>}{evidenceFailed&&<div role="alert" className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-error-soft p-2 text-caption text-error"><span>دریافت بعضی همکاری‌ها ناموفق بود.</span><Button size="sm" variant="secondary" onClick={retryEvidence}>تلاش مجدد</Button></div>}{options.length>0?<Dropdown id="passport-project" value={selected} options={options.map(p=>p.label)} onChange={label=>setProjectId(options.find(p=>p.label===label)?.id)} disabled={busy}/>:!projects.isPending&&!evidenceLoading&&!projects.isError&&!evidenceFailed&&<Empty>همکاری تکمیل‌شده‌ای برای افزودن به نمونه‌کار وجود ندارد.</Empty>}{projectId!=null&&choice&&!localChoice&&!preview.isSuccess&&<DataState query={preview}>{null}</DataState>}{previewData&&choice&&<div className="space-y-2 rounded-xl border border-border-soft p-3"><b className="text-label">{previewData.title}</b><div><Stars value={previewData.rating}/></div><div className="flex flex-wrap gap-1">{(previewData.skills??[]).map(skill=><span key={skill} className="rounded-md bg-success-soft px-2 py-1 text-caption text-success">{skill}</span>)}</div><FilesAndLinks files={previewData.files} links={previewData.links}/></div>}</div>}
    
    <div className="flex flex-col gap-2">
      <label htmlFor="portfolio-description" className="text-label font-medium">توضیحات <span className="text-error">*</span></label>
      <textarea id="portfolio-description" required rows={4} maxLength={5000} className={descriptionError?`${TEXTAREA_BASE} border-error focus:ring-error`:TEXTAREA} aria-invalid={!!descriptionError} aria-describedby={descriptionError?"portfolio-description-error":undefined} value={description} onChange={e=>setDescription(e.target.value)} disabled={busy}/>
      {descriptionError&&<p id="portfolio-description-error" role="alert" className="text-caption text-error">{descriptionError}</p>}
    </div>
    {error&&<p role="alert" className="text-error text-label">{error}</p>}<div className="flex gap-2"><Button type="submit" loading={busy} disabled={busy||(source==="project"&&!item&&!canAddProject)||(publishExisting&&!preview.isSuccess)}> {publishExisting?"ثبت در پاسپورت":"ثبت نمونه‌کار"}</Button><Button variant="secondary" disabled={busy} onClick={onClose}>انصراف</Button></div>
  </form></Dialog>;
}
export function PortfolioDetails({item,onClose,onEdit,accountId}: {item:api.PortfolioItem;onClose:()=>void;onEdit:()=>void;accountId?:number}) {
  const [confirm,setConfirm]=useState(false);const [busy,setBusy]=useState(false);const [error,setError]=useState("");const client=useQueryClient();const token=getRoleToken("jobseeker");
  async function remove(){if(busy)return;setBusy(true);setError("");try{if(item.browserOnly){if(!accountId||!token||!item.project)throw new Error("نشست کاربری معتبر نیست.");removeLocalProject(accountId,token,item.project.contract_id);}else await api.deletePortfolio(item.id);if(getRoleToken("jobseeker")===token){await client.invalidateQueries({queryKey:passportKey(token)});onClose();}}catch(e){setError(seekerApiError(e));}finally{setBusy(false);}}
  return <Dialog isOpen title="جزئیات نمونه‌کار" onClose={onClose} isDismissible={!busy}><div className="space-y-4"><div className="grid h-32 place-items-center rounded-xl bg-peach-7"><FileText size={32} className="text-text-secondary"/></div><h3 className="text-card-title font-bold">{item.title}</h3><div className="flex flex-wrap gap-3 text-caption text-text-secondary"><span>{item.source==="personal"?"نمونه‌کار شخصی":kindLabel(item.project?.opportunity_type)}</span>{item.source==="project"&&<Stars value={item.project?.rating}/>}</div><p className="whitespace-pre-wrap break-words text-label leading-7">{item.description||"بدون توضیحات"}</p><div className="flex flex-wrap gap-2">{(item.skills??[]).map(skill=><span className="rounded-md bg-background-page px-2 py-1 text-caption" key={skill}>{skill}</span>)}</div><FilesAndLinks files={item.files} links={item.links}/>{error&&<p role="alert" className="text-label text-error">{error}</p>}{confirm?<div className="space-y-3 rounded-xl bg-error-soft p-3"><p className="text-label text-error">نمونه‌کار از پاسپورت حذف شود؟ خود قرارداد یا همکاری حذف نمی‌شود.</p><div className="flex gap-2"><Button color="error" loading={busy} disabled={busy} onClick={()=>void remove()}>حذف نمونه‌کار</Button><Button variant="secondary" disabled={busy} onClick={()=>setConfirm(false)}>انصراف</Button></div></div>:<div className="flex flex-wrap gap-2"><Button variant="secondary" startIcon={<Pencil size={15}/>} onClick={onEdit}>ویرایش نمونه‌کار</Button><Button color="error" variant="text" startIcon={<Trash2 size={15}/>} onClick={()=>setConfirm(true)}>حذف</Button></div>}</div></Dialog>;
}
