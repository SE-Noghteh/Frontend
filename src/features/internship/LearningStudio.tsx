import { Notice } from "@/components/ui/Notice";
import { internshipDropdownColors } from "./palette";
import { ValueDropdown } from "@/components/ui/ValueDropdown";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { BookOpen, Video, FileText, File, Link2, Plus, ChevronDown, ChevronUp, ChevronLeft, ChevronRight, UploadCloud, CheckCircle2, Trash2, Pencil, Eye, X, Download, List, Bold, Heading2, Code, AlignRight, ExternalLink, FolderOpen, Search, PlayCircle } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { uid, type Course, type Material, type LearningSection, type MediaRef } from "./model";
import { scope, type Role } from "./storage";
import { getMedia, putMedia, removeMedia, validateMedia } from "./mediaStore";
import "./learningStudio.css";

const kinds=[{id:"mixed",label:"درس آموزشی",Icon:BookOpen},{id:"text",label:"درس آموزشی",Icon:FileText},{id:"video",label:"درس آموزشی",Icon:Video},{id:"pdf",label:"درس آموزشی",Icon:File},{id:"file",label:"درس آموزشی",Icon:FolderOpen},{id:"link",label:"درس آموزشی",Icon:Link2}] as const;
type Kind=Material["kind"];
type ResourceKind="video"|"pdf"|"file";
type Resource={kind:ResourceKind;media:MediaRef};
const resourcesOf=(m?:Material):Resource[]=>m?.resources??(m?.media?[{kind:m.kind==="video"?"video":m.kind==="pdf"?"pdf":"file",media:m.media}]:[]);
const linksOf=(m?:Material)=>m?.links??(m?.url?[m.url]:[]);
type LearningCourse=Pick<Course,"sections"|"materials">;
type Change=(fn:(c:LearningCourse)=>void)=>boolean|Promise<boolean>;
type LessonFiles={uploads:File[];removed:MediaRef[]};
type RemoteMedia={url:(id:string)=>Promise<string>;save:(lesson:Material,files:LessonFiles)=>Promise<boolean>};
const fallbackId="general";
const groups=(c:LearningCourse):LearningSection[]=>{const sections=c.sections??[];return sections.some(s=>s.id===fallbackId)?sections:[{id:fallbackId,title:"منابع و درس‌های دوره"},...sections];};
const inSection=(m:Material,id:string,sections:LearningSection[])=>m.sectionId===id||id===fallbackId&&(!m.sectionId||!sections.some(s=>s.id===m.sectionId));
const fa=(n:number)=>n.toLocaleString("fa-IR");
const safeLink=(url:string)=>{try{return ["https:","http:"].includes(new URL(url).protocol);}catch{return false;}};
const kindOf=(k:Kind)=>kinds.find(x=>x.id===k)??kinds[0];
function IButton({title,children,onClick,disabled=false}:{title:string;children:ReactNode;onClick:()=>void;disabled?:boolean}){return <button type="button" className="ls-icon" title={title} aria-label={title} onClick={onClick} disabled={disabled}>{children}</button>}
function useMedia(scopeKey:string|null,ref?:MediaRef,remoteUrl?:RemoteMedia["url"]){
 const [state,setState]=useState<{id:string;url?:string;error?:string}>({id:""});
 useEffect(()=>{let active=true,url:string|undefined;if(!ref)return;
 if(remoteUrl){
  remoteUrl(ref.id).then(url=>{if(active)setState({id:ref.id,url});}).catch(error=>{if(active)setState({id:ref.id,error:error.message});});
  return()=>{active=false;};
 }
 if(!scopeKey)return;getMedia(scopeKey,ref.id).then(blob=>{if(!active)return;if(!blob){setState({id:ref.id,error:"فایل در این مرورگر موجود نیست."});return;}url=URL.createObjectURL(blob);setState({id:ref.id,url});}).catch(()=>{if(active)setState({id:ref.id,error:"خواندن فایل ناموفق بود."});});return()=>{active=false;if(url)URL.revokeObjectURL(url);};},[scopeKey,ref?.id,remoteUrl]);
 return ref&&state.id===ref.id?state:{id:ref?.id??""};
}
// React escapes all user content; only a small, explicit formatting grammar is supported.
function InlineText({text}:{text:string}){return <>{text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g).map((part,i)=>part.startsWith("**")&&part.endsWith("**")?<strong key={i}>{part.slice(2,-2)}</strong>:part.startsWith("`")&&part.endsWith("`")?<code key={i}>{part.slice(1,-1)}</code>:part)}</>}
function LessonText({text}:{text:string}){
 const lines=text.split("\n");const nodes:ReactNode[]=[];let i=0;
 while(i<lines.length){const line=lines[i],key=i;
 if(line.startsWith("```")){const code:string[]=[];i++;while(i<lines.length&&!lines[i].startsWith("```"))code.push(lines[i++]);i++;nodes.push(<pre key={key} dir="ltr"><code>{code.join("\n")}</code></pre>);continue;}
 if(/^[-*] /.test(line)){const items:string[]=[];while(i<lines.length&&/^[-*] /.test(lines[i]))items.push(lines[i++].slice(2));nodes.push(<ul key={key}>{items.map((v,j)=><li key={j}><InlineText text={v}/></li>)}</ul>);continue;}
 if(line.startsWith("## "))nodes.push(<h3 key={key}><InlineText text={line.slice(3)}/></h3>);else if(line.trim())nodes.push(<p key={key}><InlineText text={line}/></p>);i++;
 }
 return <div className="ls-prose">{nodes}</div>;
}
function FileDownload({url,name}:{url:string;name:string}){return <a className="ls-download" href={url} download={name} title="دانلود فایل" aria-label={`دانلود ${name}`}><Download size={17}/></a>}
function PrivateFileDownload({media,loadUrl}:{media:MediaRef;loadUrl:RemoteMedia["url"]}){
 const [pending,setPending]=useState(false),[error,setError]=useState("");
 async function download(){
  setPending(true);
  setError("");
  try{window.location.assign(await loadUrl(media.id));}
  catch(issue){setError(issue instanceof Error?issue.message:"دریافت فایل ناموفق بود.");}
  finally{setPending(false);}
 }
 return <><button type="button" className="ls-download" disabled={pending} aria-busy={pending} title="دانلود فایل" aria-label={`دانلود ${media.name}`} onClick={()=>void download()}><Download size={17}/></button>{error&&<small className="ls-resource-error" role="alert">{error}</small>}</>;
}
function LessonVideo({media,scopeKey,subtitle,remoteUrl}:{media:MediaRef;scopeKey:string|null;subtitle?:MediaRef;remoteUrl?:RemoteMedia["url"]}){
 const video=useMedia(scopeKey,media,remoteUrl);
 const captions=useMedia(scopeKey,subtitle,remoteUrl);
 return (
  <div className="ls-video">
   {video.url?<video aria-label={media.name} crossOrigin={remoteUrl&&subtitle?"anonymous":undefined} controls playsInline preload="metadata" src={video.url}>
    {captions.url&&<track kind="subtitles" src={captions.url} srcLang="fa" label="فارسی" default/>}
   </video>:<div className="ls-media-empty" role={video.error?"alert":"status"}><PlayCircle size={36}/><span>{video.error??"در حال آماده‌سازی ویدیو…"}</span></div>}
  </div>
 );
}
function ResourceRow({item,scopeKey,remoteUrl}:{item:Resource;scopeKey:string|null;remoteUrl?:RemoteMedia["url"]}){
 const media=useMedia(scopeKey,remoteUrl?undefined:item.media);
 const Icon=item.kind==="video"?Video:FileText;
 return (
  <li className="ls-resource">
   <Icon className="ls-resource-icon" size={18} aria-hidden="true"/>
   <div className="ls-resource-name">
    <strong title={item.media.name}><bdi>{item.media.name}</bdi></strong>
    <small>{(item.media.size/1024/1024).toLocaleString("fa-IR",{maximumFractionDigits:2})} مگابایت</small>
   </div>
   {remoteUrl?<PrivateFileDownload media={item.media} loadUrl={remoteUrl}/>:media.url&&<FileDownload url={media.url} name={item.media.name}/>}
   {media.error&&<small className="ls-resource-error" role="alert">{media.error}</small>}
  </li>
 );
}
function LessonViewer({lesson,scopeKey,remoteUrl}:{lesson:Material;scopeKey:string|null;remoteUrl?:RemoteMedia["url"]}){
 const resources=resourcesOf(lesson);
 const videos=resources.filter(resource=>resource.kind==="video");
 return (
  <div className="ls-reader">
   <header className="ls-reader-header"><h2 dir="auto">{lesson.title}</h2></header>
   {videos.map((resource,index)=><LessonVideo key={resource.media.id} media={resource.media} scopeKey={scopeKey} remoteUrl={remoteUrl} subtitle={index===0?lesson.subtitles:undefined}/>)}
   {lesson.description&&<p className="ls-caption">{lesson.description}</p>}
   {lesson.content&&<LessonText text={lesson.content}/>}
   {(resources.length>0||lesson.file)&&(
    <section className="ls-resources" aria-label="فایل‌های درس">
     <h3>فایل‌های درس</h3>
     <ul className="ls-resource-list">
      {resources.map(resource=><ResourceRow key={resource.media.id} item={resource} scopeKey={scopeKey} remoteUrl={remoteUrl}/>)}
      {lesson.file&&<li className="ls-resource">
       <FileText className="ls-resource-icon" size={18} aria-hidden="true"/>
       <div className="ls-resource-name"><strong title={lesson.file.name}><bdi>{lesson.file.name}</bdi></strong></div>
       <FileDownload url={lesson.file.data} name={lesson.file.name}/>
      </li>}
     </ul>
    </section>
   )}
   {linksOf(lesson).filter(safeLink).map((url,i)=><a key={i} className="it-btn it-secondary break-all" href={url} target="_blank" rel="noopener noreferrer"><ExternalLink size={16}/> {url}</a>)}
  </div>
 );
}
const uploadGroups:{kind:ResourceKind;label:string;hint:string;accept:string;Icon:typeof Video}[]=[
 {kind:"video",label:"ویدیوهای آموزشی",hint:"MP4، WebM، Ogg · تا ۱۰۰ مگابایت برای هر فایل",accept:"video/mp4,video/webm,video/ogg,.mp4,.webm,.ogv",Icon:Video},
 {kind:"pdf",label:"جزوه‌ها و PDF",hint:"PDF · تا ۲۵ مگابایت",accept:".pdf,application/pdf",Icon:FileText},
 {kind:"file",label:"فایل‌های تکمیلی",hint:"Word، PowerPoint، Excel، تصویر و سایر فایل‌ها · تا ۲۵ مگابایت",accept:"",Icon:FolderOpen}
];
const onlineAccept:Record<ResourceKind,string>={video:".mp4,.mov,.webm",pdf:".pdf",file:".docx,.pptx,.xlsx,.png,.jpg,.jpeg"};
function validateOnlineMedia(file:File,kind:ResourceKind){
 const extension=file.name.slice(file.name.lastIndexOf(".")).toLowerCase();
 if(!onlineAccept[kind].split(",").includes(extension))return "نوع فایل برای این بخش پشتیبانی نمی‌شود.";
 const max=kind==="video"?100:25;
 if(!file.size||file.size>max*1024*1024)return `حجم فایل باید بیشتر از صفر و حداکثر ${fa(max)} مگابایت باشد.`;
 return "";
}
function Editor({initial,sectionId,sections,scopeKey,online,onSave,onClose}:{online?:boolean;initial?:Material;sectionId:string;sections:LearningSection[];scopeKey:string|null;onSave:(m:Material,files?:LessonFiles)=>boolean|Promise<boolean>;onClose:()=>void}){
 const [title,setTitle]=useState(initial?.title??""),[description,setDescription]=useState(initial?.description??""),[text,setText]=useState(initial?.content??""),[links,setLinks]=useState<string[]>(linksOf(initial)),[section,setSection]=useState(initial?.sectionId??sectionId),[existing,setExisting]=useState<Resource[]>(resourcesOf(initial)),[files,setFiles]=useState<{kind:ResourceKind;file:File}[]>([]),[subtitle,setSubtitle]=useState<File>(),[keepSubtitle,setKeepSubtitle]=useState(!!initial?.subtitles),[keepLegacy,setKeepLegacy]=useState(!!initial?.file),[preview,setPreview]=useState(false),[busy,setBusy]=useState(false),[error,setError]=useState("");
 const area=useRef<HTMLTextAreaElement>(null),lock=useRef(false);
 function choose(kind:ResourceKind,selected:File[]){if(lock.current)return;const issue=selected.map(f=>online?validateOnlineMedia(f,kind):validateMedia(f,kind)).find(Boolean);if(issue){setError(issue);return;}setFiles(prev=>[...prev,...selected.filter(f=>!prev.some(p=>p.kind===kind&&p.file.name===f.name&&p.file.size===f.size&&p.file.lastModified===f.lastModified)).map(file=>({kind,file}))]);setError("");}
 const addFormat=(before:string,after="")=>{const a=area.current;if(!a)return;const start=a.selectionStart,end=a.selectionEnd;setText(t=>t.slice(0,start)+before+t.slice(start,end)+after+t.slice(end));requestAnimationFrame(()=>{a.focus();a.setSelectionRange(start+before.length,end+before.length);});};
 async function save(){
 if(lock.current||(!online&&!scopeKey))return;setError("");
 if(!title.trim())return setError("عنوان درس را وارد کنید.");
 const cleanLinks=links.map(x=>x.trim()).filter(Boolean);
 if(online&&cleanLinks.length>30)return setError("حداکثر ۳۰ لینک برای هر درس مجاز است.");
 if(cleanLinks.some(x=>!safeLink(x)))return setError("نشانی همه لینک‌ها باید معتبر و با http یا https باشد.");
 if(!text.trim()&&!description.trim()&&!existing.length&&!files.length&&!cleanLinks.length&&!keepLegacy)return setError("حداقل یک محتوای آموزشی وارد کنید.");
 const hasVideo=[...existing,...files].some(x=>x.kind==="video");
 if(subtitle&&!hasVideo)return setError("برای زیرنویس باید ویدیو هم اضافه کنید.");
 lock.current=true;setBusy(true);const uploaded:Resource[]=[];let uploadedSubtitle:MediaRef|undefined;
 try{
 const draft:Material={id:initial?.id??uid(),title:title.trim(),description:description.trim(),content:text.trim(),kind:"mixed",sectionId:section,links:cleanLinks};
 if(online){
  const retained=new Set(existing.map(r=>r.media.id));
  const removed=resourcesOf(initial).filter(r=>!retained.has(r.media.id)).map(r=>r.media);
  if(initial?.subtitles&&(!keepSubtitle||subtitle||!hasVideo))removed.push(initial.subtitles);
  await onSave(draft,{uploads:[...files.map(f=>f.file),...(subtitle?[subtitle]:[])],removed});
  return;
 }
 if(!scopeKey)return;
 for(const f of files)uploaded.push({kind:f.kind,media:await putMedia(scopeKey,f.file,f.kind)});
 if(subtitle)uploadedSubtitle=await putMedia(scopeKey,subtitle,"subtitles");
 const resources=[...existing,...uploaded],subtitles=hasVideo?(uploadedSubtitle??(keepSubtitle?initial?.subtitles:undefined)):undefined;
 if(!await onSave({...draft,resources,subtitles,file:keepLegacy?initial?.file:undefined}))throw new Error("ثبت محتوای دوره ناموفق بود.");
 const retained=new Set(resources.map(r=>r.media.id));for(const r of resourcesOf(initial))if(!retained.has(r.media.id))void removeMedia(scopeKey,r.media.id).catch(()=>{});
 if(initial?.subtitles&&initial.subtitles.id!==subtitles?.id)void removeMedia(scopeKey,initial.subtitles.id).catch(()=>{});
 }catch(err){if(scopeKey){for(const r of uploaded)void removeMedia(scopeKey,r.media.id).catch(()=>{});if(uploadedSubtitle)void removeMedia(scopeKey,uploadedSubtitle.id).catch(()=>{});}setError(err instanceof Error?err.message:"ذخیره فایل ناموفق بود.");}finally{lock.current=false;setBusy(false);}
 }
 return <div className="ls-editor"><header className="ls-editor-top"><div><h3>{initial?"ویرایش درس":"ساخت درس جدید"}</h3><p className="text-caption">متن، ویدیو، جزوه و منابع را در یک درس کنار هم قرار دهید.</p></div><IButton title="بستن ویرایشگر" onClick={onClose} disabled={busy}><X size={20}/></IButton></header>
 <fieldset disabled={busy} className="space-y-4 min-w-0"><div className="ls-formgrid"><label className="ls-field">عنوان درس<input maxLength={online?255:undefined} value={title} onChange={e=>setTitle(e.target.value)}/></label><label className="ls-field">فصل<ValueDropdown colors={internshipDropdownColors("employer")} label="فصل" value={section} onChange={setSection} options={sections.map(s=>({value:s.id,label:s.title}))}/></label></div>
 <label className="ls-field">توضیحات و کپشن<textarea maxLength={online?5000:undefined} rows={3} value={description} onChange={e=>setDescription(e.target.value)} placeholder="توضیحات کوتاه درس"/></label>
 <div className="ls-editor-text"><header><strong>متن درسنامه</strong><button type="button" className="it-link" onClick={()=>setPreview(!preview)}><Eye size={16}/>{preview?"بازگشت به ویرایش":"پیش‌نمایش متن"}</button></header>{preview?<div className="ls-text-preview"><LessonText text={text}/></div>:<><div className="ls-tools"><IButton title="عنوان بخش" onClick={()=>addFormat("\n## ")}><Heading2 size={18}/></IButton><IButton title="پررنگ" onClick={()=>addFormat("**","**")}><Bold size={18}/></IButton><IButton title="فهرست" onClick={()=>addFormat("\n- ")}><List size={18}/></IButton><IButton title="قطعه کد" onClick={()=>addFormat("\n```\n","\n```\n")}><Code size={18}/></IButton></div><textarea ref={area} aria-label="متن درس" rows={6} maxLength={online?30000:undefined} value={text} onChange={e=>setText(e.target.value)}/></>}</div>
 <div className="grid gap-3 md:grid-cols-2">{uploadGroups.map(({kind,label,hint,accept,Icon})=><section key={kind} className="rounded-xl border border-border-soft p-3 space-y-3"><h4 className="flex items-center gap-2 font-bold"><Icon size={19}/>{label}</h4><label className="ls-drop" onDragOver={e=>e.preventDefault()} onDrop={e=>{e.preventDefault();choose(kind,Array.from(e.dataTransfer.files));}}><UploadCloud size={24}/><strong>انتخاب یا کشیدن فایل‌ها</strong><small>{online?onlineAccept[kind]:hint}</small><input type="file" multiple accept={online?onlineAccept[kind]:accept||undefined} aria-label={label} onChange={e=>{choose(kind,Array.from(e.target.files??[]));e.target.value="";}}/></label>
 {existing.filter(x=>x.kind===kind).map(r=><div key={r.media.id} className="ls-fileline"><span className="min-w-0 break-all">{r.media.name}</span><IButton title="حذف فایل" onClick={()=>setExisting(a=>a.filter(x=>x.media.id!==r.media.id))}><Trash2 size={16}/></IButton></div>)}
 {files.map((f,i)=>f.kind===kind?<div key={i} className="ls-fileline"><span className="min-w-0 break-all">{f.file.name}</span><IButton title="حذف فایل" onClick={()=>setFiles(a=>a.filter((_,j)=>i!==j))}><Trash2 size={16}/></IButton></div>:null)}</section>)}
 <section className="rounded-xl border border-border-soft p-3"><label className="ls-field">زیرنویس ویدیوی اول (اختیاری)<input type="file" accept=".vtt,text/vtt" onChange={e=>{const f=e.target.files?.[0];if(f){const issue=validateMedia(f,"subtitles");if(issue)setError(issue);else{setSubtitle(f);setError("");}}}}/><small>{subtitle?.name??(keepSubtitle?initial?.subtitles?.name:"")}</small></label>{(subtitle||keepSubtitle)&&<IButton title="حذف زیرنویس" onClick={()=>{setSubtitle(undefined);setKeepSubtitle(false);}}><Trash2 size={16}/></IButton>}</section></div>
 {keepLegacy&&initial?.file&&<div className="ls-fileline">{initial.file.name}<IButton title="حذف فایل قبلی" onClick={()=>setKeepLegacy(false)}><Trash2 size={16}/></IButton></div>}
 <section className="rounded-xl border border-border-soft p-3 space-y-2"><h4 className="flex items-center gap-2 font-bold"><Link2 size={18}/> لینک‌های آموزشی</h4>{links.map((url,i)=><div key={i} className="flex items-center gap-2"><input className="min-w-0 flex-1 rounded-lg border p-2" dir="ltr" type="url" aria-label={"لینک "+(i+1)} value={url} onChange={e=>setLinks(a=>a.map((v,j)=>j===i?e.target.value:v))} placeholder="https://..."/><IButton title="حذف لینک" onClick={()=>setLinks(a=>a.filter((_,j)=>j!==i))}><Trash2 size={16}/></IButton></div>)}<button type="button" className="it-btn it-secondary" onClick={()=>setLinks(a=>[...a,""])}><Plus size={16}/> افزودن لینک</button></section>
 </fieldset>{error&&<Notice tone="error">{error}</Notice>}<footer><button type="button" className="it-btn it-secondary" disabled={busy} onClick={onClose}>انصراف</button><button type="button" className="it-btn" disabled={busy} onClick={()=>void save()}>{busy?"در حال ذخیره...":initial?"ذخیره تغییرات":"ثبت درس"}<CheckCircle2 size={18}/></button></footer></div>;
}
export function LearningStudio({course,edit=false,role,change,read=[],mark,remote,busy=false}:{course:LearningCourse;edit?:boolean;role:Role;change?:Change;read?:string[];mark?:(id:string)=>void;remote?:RemoteMedia;busy?:boolean}){
 const sections=groups(course), [selected,setSelected]=useState<string|undefined>(course.materials[0]?.id),[collapsed,setCollapsed]=useState<string[]>([]),[query,setQuery]=useState(""),[editor,setEditor]=useState<{section:string;lesson?:Material}|null>(null),[newSection,setNewSection]=useState(false),[sectionTitle,setSectionTitle]=useState(""),[renaming,setRenaming]=useState<string|null>(null),[confirm,setConfirm]=useState<string|null>(null),[previewMode,setPreviewMode]=useState(false);
 const canEdit=edit&&!previewMode,sc=remote?null:scope(role);const ordered=sections.flatMap(s=>course.materials.filter(m=>inSection(m,s.id,sections)));const lesson=ordered.find(m=>m.id===selected)??ordered[0];const current=lesson?ordered.findIndex(m=>m.id===lesson.id):-1;
 function move(section:string,id:string,offset:number){change?.(c=>{const arr=c.materials.filter(x=>inSection(x,section,sections)),i=arr.findIndex(x=>x.id===id),j=i+offset;if(j<0||j>=arr.length)return;const a=c.materials.findIndex(x=>x.id===arr[i].id),b=c.materials.findIndex(x=>x.id===arr[j].id);[c.materials[a],c.materials[b]]=[c.materials[b],c.materials[a]];});}
 function moveSection(id:string,offset:number){change?.(c=>{const all=groups(c),i=all.findIndex(s=>s.id===id),j=i+offset;if(i<=0||j<=0||j>=all.length)return;[all[i],all[j]]=[all[j],all[i]];c.sections=all;});}
 function removeSection(id:string){if(id===fallbackId||!window.confirm("فصل حذف شود؟ درس‌های آن به بخش عمومی منتقل می‌شوند."))return;change?.(c=>{c.sections=groups(c).filter(s=>s.id!==id);c.materials=c.materials.map(m=>m.sectionId===id?{...m,sectionId:fallbackId}:m);});}
 async function saveSection(){if(!sectionTitle.trim())return;if(await change?.(c=>{const all=groups(c);c.sections=renaming?all.map(s=>s.id===renaming?{...s,title:sectionTitle.trim()}:s):[...all,{id:uid(),title:sectionTitle.trim()}];})){setNewSection(false);setRenaming(null);setSectionTitle("");}}
 async function erase(m:Material){if(!await change?.(c=>{c.materials=c.materials.filter(x=>x.id!==m.id);}))return;if(sc)for(const r of resourcesOf(m))void removeMedia(sc,r.media.id).catch(()=>{});if(sc&&m.subtitles)void removeMedia(sc,m.subtitles.id).catch(()=>{});setConfirm(null);}
 return <fieldset disabled={busy} className="ls-shell min-w-0" aria-busy={busy}><div className="ls-banner"><div className="ls-banner-content"><span className="ls-banner-icon"><BookOpen size={24}/></span><div><h2>{canEdit?"استودیوی محتوای آموزشی":"کلاس آموزشی"}</h2><p>{canEdit?"درس‌ها را فصل‌بندی کنید و محتوای دوره را منتشر کنید.":"درس‌ها را به ترتیب دلخواه مطالعه کنید."}</p></div></div><div className="ls-banner-actions">{edit&&<button type="button" className="it-btn it-secondary" onClick={()=>{setPreviewMode(!previewMode);setEditor(null);}}><Eye size={17}/>{previewMode?"بازگشت به مدیریت":"نمای کارآموز"}</button>}{canEdit&&<button type="button" className="it-btn" onClick={()=>setEditor({section:sections[0].id})}><Plus size={18}/> درس جدید</button>}</div></div>
 <div className="ls-layout"><aside className="ls-outline"><header><div><h3>سرفصل‌های دوره</h3><span>{fa(sections.length)} فصل · {fa(ordered.length)} درس</span></div>{canEdit&&<IButton title="افزودن فصل" onClick={()=>{setNewSection(true);setRenaming(null);setSectionTitle("");}}><Plus size={20}/></IButton>}</header>
 {!canEdit&&<div className="ls-progress"><div><span>مطالعه شده</span><strong>{fa(ordered.filter(m=>read.includes(m.id)).length)} از {fa(ordered.length)}</strong></div><div className="it-meter"><i style={{width:(ordered.length?ordered.filter(m=>read.includes(m.id)).length/ordered.length*100:0)+"%"}}/></div></div>}
 <label className="ls-search"><Search size={16}/><input aria-label="جستجوی درس" placeholder="جستجو در درس‌ها" value={query} onChange={e=>setQuery(e.target.value)}/></label>
 {canEdit&&newSection&&<div className="ls-new-section"><input aria-label="نام فصل" placeholder="نام فصل" maxLength={remote?255:undefined} value={sectionTitle} onChange={e=>setSectionTitle(e.target.value)}/><button type="button" className="it-btn" onClick={saveSection}>{renaming?"ذخیره":"افزودن"}</button><IButton title="انصراف" onClick={()=>{setNewSection(false);setRenaming(null);}}><X size={16}/></IButton></div>}
 <div className="ls-sections">{sections.map((s,i)=>{const lessons=ordered.filter(m=>inSection(m,s.id,sections));const filtered=lessons.filter(m=>m.title.includes(query));if(query&&!filtered.length)return null;return <section className="ls-section" key={s.id}><div className="ls-sectionhead"><button type="button" aria-expanded={!collapsed.includes(s.id)} onClick={()=>setCollapsed(p=>p.includes(s.id)?p.filter(x=>x!==s.id):[...p,s.id])}><span className="ls-chapter-num">{fa(i+1)}</span><span><strong>{s.title}</strong><small>{fa(lessons.length)} درس</small></span>{collapsed.includes(s.id)?<ChevronLeft size={17}/>:<ChevronDown size={17}/>}</button>{canEdit&&s.id!==fallbackId&&<><IButton title="انتقال فصل به بالا" disabled={i<=1} onClick={()=>moveSection(s.id,-1)}><ChevronUp size={14}/></IButton><IButton title="انتقال فصل به پایین" disabled={i===sections.length-1} onClick={()=>moveSection(s.id,1)}><ChevronDown size={14}/></IButton><IButton title="حذف فصل" onClick={()=>removeSection(s.id)}><Trash2 size={14}/></IButton></>}{canEdit&&(!remote||s.id!==fallbackId)&&<IButton title="ویرایش نام فصل" onClick={()=>{setRenaming(s.id);setSectionTitle(s.title);setNewSection(true);}}><Pencil size={15}/></IButton>}</div>
 {!collapsed.includes(s.id)&&<div className="ls-lessons">{filtered.map(m=>{const K=kindOf(m.kind).Icon;return <div className={"ls-lesson "+(lesson?.id===m.id?"active":"")} key={m.id}><button className="ls-lesson-main" type="button" aria-current={lesson?.id===m.id?"true":undefined} onClick={()=>{setSelected(m.id);setEditor(null);}}>{read.includes(m.id)?<CheckCircle2 size={17}/>:<K size={17}/>}<span><strong>{m.title}</strong><small>{kindOf(m.kind).label}</small></span></button>{canEdit&&<div className="ls-lesson-controls"><IButton title="انتقال درس به بالا" disabled={lessons.indexOf(m)===0} onClick={()=>move(s.id,m.id,-1)}><ChevronUp size={14}/></IButton><IButton title="انتقال درس به پایین" disabled={lessons.indexOf(m)===lessons.length-1} onClick={()=>move(s.id,m.id,1)}><ChevronDown size={14}/></IButton></div>}</div>})}{canEdit&&<button type="button" className="ls-add-lesson" onClick={()=>setEditor({section:s.id})}><Plus size={16}/> افزودن درس به فصل</button>}{!canEdit&&!lessons.length&&<p className="ls-empty-small">درسی منتشر نشده</p>}</div>}</section>})}</div>
 </aside><div className="ls-content"><AnimatePresence mode="wait"><motion.div key={editor?"editor-"+(editor.lesson?.id??editor.section):lesson?.id??"empty"} initial={{opacity:0,y:6}} animate={{opacity:1,y:0}} exit={{opacity:0}} transition={{duration:.18}}>
 {canEdit&&editor?<Editor initial={editor.lesson} sectionId={editor.section} sections={sections} scopeKey={sc} online={!!remote} onClose={()=>setEditor(null)} onSave={async(m,files)=>{const ok=remote&&files?await remote.save(m,files):await change?.(c=>{const i=c.materials.findIndex(x=>x.id===m.id);if(i>=0)c.materials[i]=m;else c.materials.push(m);})??false;if(ok){setSelected(m.id);setEditor(null);setCollapsed(p=>p.filter(x=>x!==m.sectionId));}return ok;}}/>:lesson?<><div className="ls-reader-toolbar"><span>درس {fa(current+1)} از {fa(ordered.length)}</span>{canEdit&&<div><IButton title="ویرایش درس" onClick={()=>setEditor({section:lesson.sectionId??fallbackId,lesson})}><Pencil size={18}/></IButton><IButton title="حذف درس" onClick={()=>setConfirm(lesson.id)}><Trash2 size={18}/></IButton></div>}</div>{confirm===lesson.id&&canEdit&&<div className="ls-delete"><span>این درس از دوره حذف شود؟</span><button className="it-btn it-danger" onClick={()=>erase(lesson)}>حذف درس</button><button className="it-btn it-secondary" onClick={()=>setConfirm(null)}>انصراف</button></div>}<LessonViewer lesson={lesson} scopeKey={sc} remoteUrl={remote?.url}/></>:<div className="ls-empty"><BookOpen size={48}/><h3>هنوز درسی منتشر نشده است</h3><p>{canEdit?"با ساخت اولین درس، محتوای دوره را در اختیار کارآموزان بگذارید.":"درس‌ها پس از انتشار در همین بخش نمایش داده می‌شوند."}</p>{canEdit&&<button type="button" className="it-btn" onClick={()=>setEditor({section:sections[0].id})}><Plus size={18}/> ایجاد اولین درس</button>}</div>}
 </motion.div></AnimatePresence></div>
 {lesson&&!(canEdit&&editor)&&(
  <footer className="ls-reader-footer">
   <button type="button" className="it-btn it-secondary" disabled={current<=0} onClick={()=>setSelected(ordered[current-1].id)}>
    <ChevronRight size={18}/> درس قبلی
   </button>
   {mark&&!canEdit&&(
    <button type="button" className="it-btn ls-read-action" disabled={read.includes(lesson.id)} onClick={()=>mark(lesson.id)}>
     <CheckCircle2 size={18}/>{read.includes(lesson.id)?"مطالعه شد":"اتمام مطالعه"}
    </button>
   )}
   <button type="button" className="it-btn it-secondary" disabled={current>=ordered.length-1} onClick={()=>setSelected(ordered[current+1].id)}>
    درس بعدی <ChevronLeft size={18}/>
   </button>
  </footer>
 )}
 </div></fieldset>
}
