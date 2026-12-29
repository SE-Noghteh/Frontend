import { workProgressPercent } from "@/utils/collaborationProgress";
import { WorkExtensionCard } from "./WorkExtensionCard";
import { TOMAN_STEP, stepToman } from "@/utils/stepToman";
import { financeSummary, fundWorkContract } from "@/services/Collaboration/financeApi";
import { ContractFinanceStatement } from "./ContractFinanceStatement";
import { CollaborationProgress, FinanceStatementEntry } from "./CollaborationSummaryCards";
import { FinalContractSummary } from "./InternshipContractSummary";
import { ContractAmount, ContractClauses, ContractDeliveryDetails, ContractDeliveryPlan, ContractFacts, ContractNotice, ContractSummary, ContractTermsOverview, FinalContractDocument, contractRow } from "./ContractNegotiationUI";
import { ContractConfirmationDialog } from "./ContractConfirmationDialog";
import { DeliveryActionDialog, DeliveryActionPair, DeliveryAttachment, DeliveryDetails, DeliveryFeedback, DeliveryPrimaryAction, DeliveryReviewActions, DeliverySection, DeliverySubmissionDialog } from "./DeliveryActionDialog";
import { CorrectionRequestForm, isCorrectionReady, type CorrectionDraft } from "./CorrectionRequestForm";
import { RevisionAction, RevisionComment, RevisionEditButton } from "./ContractRevisionControls";
import { ContractDeliveryCards, ContractApprovalCards } from "./ContractFinalCards";
import { getPosting, updatePosting, postingApiErrorMessage } from "@/services/Employer/postingApi";
import { useRef, useState, type ReactNode } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, Navigate, useParams, useNavigate } from "react-router-dom";
import { ArrowRight, ArrowLeft, Check, Clock, FileCheck, Layers, MessageCircle, Wallet, ShieldCheck, X, Star, Lock, CalendarDays, ChevronDown, LifeBuoy } from "lucide-react";
import { motion } from "framer-motion";
import { WorkspaceChat } from "./WorkspaceChat";
import { JalaliDatePicker } from "@/components/ui/JalaliDatePicker";
import { AgreementNegotiationStepper } from "./AgreementNegotiationStepper";
import { CollaborationStepper, type CollaborationStepState } from "@/components/features/Collaboration/CollaborationStepper";
import VersionTimeline from "./VersionTimeline";
import { formatJalaliDate, formatToman } from "@/utils/formatToman";
import { validateAttachments } from "@/utils/employerAdFields";
import { deliveryNoteAttachment } from "./deliveryNoteAttachment";
import { useToastStore } from "@/store/ui/useToastStore";
import { actionPath, downloadEvidence, getWork, getWorkRatings, normalizeWorkPath, performWork, workKey, workLabel, workNegotiating, workToken, type WorkAction, type WorkActionName, type WorkDetail, type WorkPhase, type WorkRole, type WorkVersion } from "@/services/Collaboration/workApi";
import "./agreementStudio.css";
const finalContractClauses=[
  "کارجو متعهد است خروجی‌های مندرج در قرارداد را مطابق معیارهای تأیید و در مهلت مقرر تحویل دهد.",
  "کارفرما متعهد است خروجی‌های تحویل‌شده را مطابق معیارهای همین قرارداد بررسی کند و در صورت نیاز به اصلاح، بازخورد روشن و مرتبط ارائه دهد.",
  "کارفرما پیش از شروع همکاری کل مبلغ قرارداد را نزد سامانه تأمین می‌کند. آزادسازی وجه مطابق روش پرداخت مندرج در این قرارداد انجام می‌شود.",
  "پس از شروع همکاری، درخواست تغییر مهلت تحویل با توافق طرفین بررسی می‌شود؛ سایر شرایط این نسخه از قرارداد ثابت است.",
  "توافق‌های انجام‌شده در گفتگو تنها در صورتی جزو تعهدات قرارداد هستند که در متن نهایی ثبت و به تأیید طرفین رسیده باشند.",
];
const date=(v?:string)=>v?formatJalaliDate(v):"—";
const money=(n?:number)=>typeof n==="number"?formatToman(n):"—";
const ticketUrl = (role: WorkRole, id: number) => `/${role}/support/new?category=collaboration&agreement=${id}`;
const terminal=(s:string)=>["cancelled","cancelled_by_employer","cancelled_by_job_seeker","parent_rejected","job_seeker_rejected","expired"].includes(s);
const fieldLabels={title:"عنوان نسخه",description:"خروجی مورد انتظار",acceptance_criteria:"معیار تأیید",delivery_date:"مهلت تحویل",payment_percent:"سهم پرداخت"} as const;
type FieldKey=keyof typeof fieldLabels;
const correctionFields = [["", "کل نسخه"], ...Object.entries(fieldLabels)] as const;
const emptyCorrection: CorrectionDraft = { field: "", proposal: "", reason: "" };
const hasCorrectionText = (draft: CorrectionDraft | undefined) => !!(draft?.proposal.trim() || draft?.reason.trim());
const message=(e:unknown)=>e instanceof Error?e.message:"عملیات ناموفق بود.";
const row=contractRow;
const Card=({title,children}:{title:string;children:ReactNode})=><section className="ag-panel space-y-3"><h2 className="font-bold">{title}</h2>{children}</section>;
const Btn=({children,onClick,disabled=false,secondary=false}:{children:ReactNode;onClick?:()=>void;disabled?:boolean;secondary?:boolean})=><button type="button" className={"ag-btn"+(secondary?" secondary":"")} disabled={disabled} onClick={onClick}>{children}</button>;
function Field({label,children}:{label:string;children:ReactNode}){return <div className="ag-field"><div className="ag-field-label">{label}</div><div className="ag-field-control">{children}</div></div>;}
export default function RealWorkStudio({role,phase,contractId}:{role:WorkRole;phase:WorkPhase;contractId?:number}){
 const params=useParams();const id=contractId??Number(params.id);
 const q=useQuery({queryKey:[...workKey(role,phase),id],queryFn:()=>getWork(role,phase,id),enabled:Number.isSafeInteger(id)&&id>0&&!!workToken(role),retry:false,refetchInterval:6000,refetchIntervalInBackground:true,refetchOnWindowFocus:"always"});
 if(!Number.isSafeInteger(id)||id<1)return <Card title="شناسه قرارداد معتبر نیست"><Link to={role==="parent"?"/parent/dashboard?tab=collabs":`/${role}/agreements`}>بازگشت</Link></Card>;
 if(!workToken(role))return <Card title="ابتدا وارد حساب خود شوید"><Link to={role==="parent"?"/parent/login":role==="seeker"?"/jobseekerlogin":"/employerlogin"}>ورود</Link></Card>;
 if(q.isPending)return <Card title="در حال دریافت قرارداد…">{null}</Card>;
 if(!q.data)return <Card title="دریافت قرارداد ناموفق بود"><p role="alert">{message(q.error)}</p><Btn onClick={()=>void q.refetch()}>تلاش مجدد</Btn></Card>;
 if(role!=="parent"&&phase==="collaborations"&&workNegotiating(q.data.status))return <Navigate replace to={`/${role}/agreements/work/${id}`}/>;
 if(role!=="parent"&&phase==="agreements"&&q.data.collaboration_path&&!terminal(q.data.status)&&!workNegotiating(q.data.status))return <Navigate replace to={`/${role}/collabs/work/${id}`}/>;
 return <Studio key={role+":"+phase+":"+id+":"+(q.data.delivery_plan?.revision??0)+":"+q.data.status} data={q.data} role={role} phase={phase} stale={q.isError} refresh={()=>q.refetch()}/>;
}
function Studio({data:d,role,phase,stale,refresh}:{data:WorkDetail;role:WorkRole;phase:WorkPhase;stale:boolean;refresh:()=>Promise<unknown>}){
 const collab=phase==="collaborations", plan=d.delivery_plan, versions=plan?.versions??[], revision=plan?.revision??0, t=d.terms;
 const client=useQueryClient();
 const navigate=useNavigate();
 const showToast = useToastStore(state => state.showToast);
 const [busy,setBusy]=useState(false),[error,setError]=useState(""),[chat,setChat]=useState(true),[checked,setChecked]=useState(false);
 const [confirmation,setConfirmation]=useState<"cancel"|"reject"|"posting"|null>(null);
 const [terms,setTerms]=useState({amount_toman:t?.amount_toman??0,start_date:t?.start_date??"",delivery_deadline:t?.delivery_deadline??"",release_mode:t?.release_mode,requires_parent_approval:t?.requires_parent_approval});
 const [editable,setEditable]=useState<WorkVersion[]>(versions.length?versions:[{title:"",description:"",acceptance_criteria:"",delivery_date:t?.delivery_deadline??"",payment_percent:100}]);
 const [comments,setComments]=useState<Record<number,CorrectionDraft>>({}),[opened,setOpened]=useState<Record<number,boolean>>({});
 const [inlineOpen,setInlineOpen]=useState<Record<string,boolean>>({});
 const [savingPlan,setSavingPlan]=useState(false);
 const [showHistory,setShowHistory]=useState(false);
 const [selected,setSelected]=useState<number|null>(null),[files,setFiles]=useState<File[]>([]),[external,setExternal]=useState(false),[feedback,setFeedback]=useState(""),[score,setScore]=useState(5),[rating,setRating]=useState("");
 const [deliveryNote,setDeliveryNote]=useState("");
 const [deliveryDialog,setDeliveryDialog]=useState<"submit"|"revision"|"approve"|null>(null);
 const lock=useRef(false);
 const [shortfall, setShortfall] = useState<number>();
 const wallet = useQuery({queryKey: ["finance", "employer", workToken("employer"), "summary"], queryFn: () => financeSummary("employer"), enabled: role === "employer" && collab && ["awaiting_work_funding", "awaiting_employer_payment"].includes(d.status), refetchOnMount: "always"});
 const requiredShortfall = typeof wallet.data?.available_toman === "number" && typeof t?.amount_toman === "number" ? Math.max(0, t.amount_toman - wallet.data.available_toman) : shortfall ?? d.funding?.shortfall_toman ?? 0;
 const topUpUrl = (amount: number) => `/employer/wallet?contract=${d.id}&amount=${amount}`;

 const waitsForParent = d.status === "awaiting_parent_approval";
 const requiresParentApproval = t?.requires_parent_approval === true;
 const available=(name:WorkActionName)=>d.actions?.find(a=>a.name===name);
 const can=(name:WorkActionName)=>!stale&&!busy&&!!available(name)&&!(waitsForParent&&name==="approve_final");
 const cancelTerms = available("cancel_terms");
 const showCancel = !collab && role !== "parent" && (
  !!cancelTerms || (role === "seeker" && workNegotiating(d.status))
 );
 const submitPlan=available("submit_delivery_plan");
 const reviewing=role==="seeker"&&!!available("review_delivery_plan");
 const hasCorrections = versions.some((_, index) => hasCorrectionText(comments[index]));
 const final=d.status==="awaiting_work_final_approval";
 const finalStage=final||!!available("approve_final")||(waitsForParent&&revision>0);
 const finalAction = role === "parent" ? "decide_parent_approval" : "approve_final";
 const showFinalAction = !!available(finalAction) && (!waitsForParent || role === "parent");
 const funded=collab&&!terminal(d.status)&&!["awaiting_work_funding","awaiting_employer_payment"].includes(d.status);
 const finished=d.status==="completed";
 const maxVersion=Math.min(versions.length,Math.max(1,d.current_version??1));
 const selectedVersion=finished?selected??versions.length:selected===null?maxVersion:Math.min(selected,maxVersion);
 const index=Math.max(0,selectedVersion-1), v=versions[index];
 const delivery=d.deliveries?.find(x=>x.version===index+1);
 const externalDelivered=delivery?.submission?.attachments?.some(a=>a.name==="external-delivery-declaration.pdf");
 const ratingQ=useQuery({queryKey:[...workKey(role,phase),d.id,"ratings"],queryFn:()=>getWorkRatings(role as Exclude<WorkRole,"parent">,d.id),enabled:collab&&finished&&role!=="parent",retry:false});
 const ownRating=ratingQ.data?.some(r=>role==="seeker"?r.role==="job_seeker":r.role==="employer"||r.role==="individual_employer"||r.role==="legal_employer");
 const steps:CollaborationStepState[]=terminal(d.status)?["failed","upcoming","upcoming"]:finished?["done","done","current"]:funded?["done","current","upcoming"]:["current","upcoming","upcoming"];
 async function run(name:WorkActionName,body?:unknown,key?:string){
  const action=available(name);if(!action||lock.current||!can(name))return;
  lock.current=true;setBusy(true);setError("");
  try {
   const fresh = await getWork(role, phase, d.id);
   const current = fresh.actions?.find(item => item.name === name);
   if (!current || current.path !== action.path || current.method !== action.method ||
    fresh.status !== d.status || fresh.delivery_plan?.revision !== d.delivery_plan?.revision) {
    throw new Error("وضعیت یا نسخه قرارداد تغییر کرده است. دوباره بررسی کنید.");
   }
   const result = await performWork(role, phase, d.id, current, body, key);
   if (result?.id !== d.id) throw new Error("پاسخ عملیات معتبر نیست؛ وضعیت را دوباره بررسی کنید.");
   setConfirmation(null);
   setDeliveryDialog(null);
   client.setQueryData([...workKey(role, phase), d.id], result);
   const review = name === "review_delivery_plan" ? body as { decision?: string; version?: number } | undefined : undefined;
   if (name === "submit_delivery_plan") {
    showToast({ tone: "success", title: "نسخهٔ اصلاح‌شده ارسال شد" });
   } else if (review?.decision === "request_changes") {
    showToast({ tone: "success", title: "درخواست اصلاح ارسال شد" });
   } else if (name === "submit_version") {
    showToast({ tone: "success", title: external ? "مدرک تحویل برای کارفرما ارسال شد" : "خروجی نسخه ارسال شد" });
   } else if (confirmation === "cancel" || confirmation === "reject") {
    showToast({ tone: "success", title: confirmation === "cancel" ? "انصراف از قرارداد ثبت شد" : "رد قرارداد ثبت شد" });
   }
   setChecked(false);
   setFiles([]);
   setDeliveryNote("");
   setExternal(false);
   setFeedback("");
   if (!(review?.decision === "approve" && review.version)) {
    setComments({});
    setOpened({});
   }
   await client.invalidateQueries({ queryKey: ["work"] });
   await client.invalidateQueries({ queryKey: ["seeker-passport"] });
   await client.invalidateQueries({ queryKey: ["employer-applications"] });
   await client.invalidateQueries({ queryKey: ["seeker-applications"] });
   await client.invalidateQueries({ queryKey: ["employer-posting"] });
   await client.invalidateQueries({ queryKey: ["agreement-wallet-balance"] });
   if (name === "review_version") await client.invalidateQueries({ queryKey: ["finance"] });
  }
  catch(e){setError(message(e));await refresh().catch(()=>undefined);}
  finally{lock.current=false;setBusy(false);}
 }
 function sendComments(){
  const drafts = versions.flatMap((_, index) => {
   const draft = comments[index];
   return draft && hasCorrectionText(draft) ? [{ version: index + 1, draft }] : [];
  });
  if (!drafts.length || drafts.some(({ draft }) => !isCorrectionReady(draft, "delivery_date"))) {
   setError("پیشنهاد اصلاح و دلیل درخواست را برای تمام نسخه‌های در حال اصلاح کامل کنید.");
   return;
  }
  const requests = drafts.map(({ version, draft }) => {
   const label = correctionFields.find(([field]) => field === draft.field)?.[1];
   // Indent continuation lines so they cannot be mistaken for field headings.
   const body = `پیشنهاد اصلاح: ${draft.proposal.trim()}\nدلیل درخواست: ${draft.reason.trim()}`.replaceAll("\n", "\n  ");
   return { version, comment: `${draft.field && label ? label : "اصلاح کلی نسخه"}: ${body}` };
  });
  if (requests.some(({ comment }) => comment.length > 2000)) {
   setError("پیشنهاد اصلاح و دلیل هر نسخه باید در مجموع در محدودۀ ۲۰۰۰ کاراکتر قرار بگیرند.");
   return;
  }
  void run("review_delivery_plan", { revision, decision: "request_changes", comments: requests });
 }
 function sendPlan(){if(!allCommentsResolved()){setError("ابتدا تمامی درخواست‌های اصلاح را تعیین تکلیف کنید.");return;}if(!editable.length||editable.some((m,i)=>!m.title.trim()||!m.description.trim()||!m.acceptance_criteria?.trim()||!m.delivery_date||m.delivery_date<(t?.start_date??"")||m.delivery_date>(t?.delivery_deadline??"9999")||(i>0&&m.delivery_date<editable[i-1].delivery_date)||!Number.isInteger(m.payment_percent)||m.payment_percent!<0||m.payment_percent!>100)||editable.reduce((a,m)=>a+(m.payment_percent??0),0)!==100){setError("عنوان، خروجی، مهلت مرتب و سهم نسخه‌ها را بررسی کنید؛ مجموع سهم باید ۱۰۰٪ باشد.");return;}void run("submit_delivery_plan",{base_revision:revision,versions:editable});}
 function submitFiles(){
  if(!can("submit_version")||!actionForSelected("submit_version"))return;
  const note = deliveryNote.trim();
  if (!files.length) {setError("حداقل یک فایل انتخاب کنید.");return;}
  if (note && files.length >= 5) {setError("برای افزودن توضیح، حداکثر چهار فایل انتخاب کنید.");return;}
  try {
   const attachments = note ? [...files, deliveryNoteAttachment(note, index + 1)] : files;
   const error = validateAttachments(attachments);
   if(error){setError(error);return;}
   const body=new FormData();
   attachments.forEach(file=>body.append("attachments",file,file.name));
   void run("submit_version",body);
  } catch (error) {setError(message(error));}
 }
 function actionForSelected(name:WorkActionName){const a=available(name);if(!a)return false;try{return actionPath(role,phase,d.id,a).includes("/versions/"+(index+1)+"/");}catch{return false;}}
 async function fund() {
  if (role !== "employer" || stale || lock.current) return;
  lock.current = true;
  setBusy(true);
  setError("");
  try {
   const result = await fundWorkContract(d.id);
   setShortfall(result.shortfall_toman);
   if (result.shortfall_toman > 0) { navigate(topUpUrl(result.shortfall_toman)); return; }
   await Promise.all([
    refresh(),
    client.invalidateQueries({ queryKey: ["finance", "employer"] }),
    client.invalidateQueries({ queryKey: workKey(role, "collaborations"), exact: true }),
    client.invalidateQueries({ queryKey: ["agreement-wallet-balance"] }),
   ]);
   if (result.shortfall_toman <= 0 && result.status !== "funded") {
    setError("وضعیت تأمین وجه را در جزئیات قرارداد بررسی کنید.");
   }
  } catch (error) {
   setError(message(error));
  } finally {
   lock.current = false;
   setBusy(false);
  }
 }
 const postingEdit=(()=>{const a=available("edit_posting");if(!a||role!=="employer"||a.method!=="PUT")return null;try{const p=normalizeWorkPath(a.path),match=p.match(/^\/employer\/job-postings\/([1-9]\d*)$/);return match?Number(match[1]):null;}catch{return null;}})();
 const pendingComments=(plan?.comments??[]).filter(c=>!c.response);
 const canEmployerEdit=role==="employer"&&!collab&&!finalStage&&!terminal(d.status)&&pendingComments.length>0&&!!(postingEdit||submitPlan);
 const canEditVersion=(i:number)=>canEmployerEdit&&pendingComments.some(c=>c.version===i+1);
 const sameField=(k:FieldKey,a:WorkVersion|undefined,b:WorkVersion|undefined)=>k==="payment_percent"?String(a?.[k]??"")===String(b?.[k]??""):String(a?.[k]??"").trim()===String(b?.[k]??"").trim();
 const changed=(i:number,k:FieldKey)=>!sameField(k,editable[i],versions[i]);
 const updateField=(i:number,k:FieldKey,value:string|number)=>{setEditable(x=>x.map((m,j)=>j===i?{...m,[k]:value}:m));};
 async function savePostingPlan(confirmed = false){
  if(stale||busy||savingPlan||lock.current||!canEmployerEdit)return;
  if(!versions.some((_,i)=>(Object.keys(fieldLabels) as FieldKey[]).some(k=>changed(i,k)))){setError("شما هنوز هیچ فیلدی را اصلاح نکرده‌اید.");return;}
  if(submitPlan){sendPlan();return;}
  if(!postingEdit)return;
  if(!allCommentsResolved()){setError("ابتدا تمام اصلاحات درخواستی را اعمال کنید.");return;}
  if(!confirmed){setConfirmation("posting");return;}
  lock.current=true;setSavingPlan(true);setError("");
  try{const fresh=await getWork(role,phase,d.id);if(fresh.status!==d.status||fresh.delivery_plan?.revision!==revision)throw new Error("قرارداد تغییر کرده است؛ دوباره بررسی کنید.");const posting=await getPosting("work",postingEdit);const details=posting.details;if(details.opportunity_type!=="work"||!details.versions||details.versions.length!==versions.length||details.versions.some((m,i)=>(Object.keys(fieldLabels) as FieldKey[]).some(k=>!sameField(k,m,versions[i]))))throw new Error("برنامه آگهی با قرارداد یکسان نیست؛ ثبت متوقف شد.");if(editable.some((m,i)=>!m.title.trim()||!m.description.trim()||!m.acceptance_criteria?.trim()||!m.delivery_date||m.delivery_date<details.start_date||m.delivery_date>details.delivery_deadline||(i>0&&m.delivery_date<editable[i-1].delivery_date)||!Number.isInteger(m.payment_percent)||m.payment_percent!<0||m.payment_percent!>100)||editable.reduce((a,m)=>a+(m.payment_percent??0),0)!==100)throw new Error("فیلدها، تاریخ‌ها و مجموع ۱۰۰ درصد سهم‌ها را بررسی کنید.");await updatePosting("work",postingEdit,{title:posting.title,description:posting.description,details:{...details,versions:editable}});let updated=await getWork(role,phase,d.id);for(let attempt=0;attempt<4&&(updated.delivery_plan?.revision??0)<=revision;attempt++){await new Promise(resolve=>setTimeout(resolve,750));updated=await getWork(role,phase,d.id);}client.setQueryData([...workKey(role,phase),d.id],updated);await client.invalidateQueries({queryKey:["work"]});await client.invalidateQueries({queryKey:["employer-posting"]});if((updated.delivery_plan?.revision??0)<=revision)throw new Error("آگهی ذخیره شد اما سرور هنوز بازبینی جدید قرارداد را برنگردانده است. وضعیت قرارداد را دوباره بررسی کنید.");setConfirmation(null);showToast({ tone: "success", title: "نسخه اصلاح‌شده با موفقیت ارسال شد." });}catch(e){setError(e instanceof TypeError ? e.message : postingApiErrorMessage(e));}finally{lock.current=false;setSavingPlan(false);}
 }
 function downloadSummary(){const text=[d.title,"خلاصه اطلاعات ثبت‌شده قرارداد شماره "+d.id,"مبلغ "+money(t?.amount_toman),"شروع "+date(t?.start_date),"مهلت "+date(t?.delivery_deadline),...versions.map((m,i)=>[i+1,m.title,m.description,m.acceptance_criteria,date(m.delivery_date),m.payment_percent+"٪"].join(" | ")),"این فایل خلاصه داده سرور است؛ سند رسمی امضاشده نیست."].join("\n");const url=URL.createObjectURL(new Blob([text],{type:"text/plain;charset=utf-8"}));const a=document.createElement("a");a.href=url;a.download="contract-"+d.id+".txt";a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
 const contractAmount = money(t?.amount_toman);
 const termsView=<ContractFacts>{row("مبلغ کل",money(t?.amount_toman))}{row("شروع",date(t?.start_date))}{row("پایان",date(t?.delivery_deadline))}{row("نحوه آزادسازی", t?.release_mode === "end" ? "کامل در پایان همکاری" : t?.release_mode === "per_version" ? "به ازای تأیید هر نسخه" : "—")}{row("تأیید والد",t?.requires_parent_approval===undefined?"—":t.requires_parent_approval?"الزامی":"نیاز ندارد")}</ContractFacts>;
 const splitComment=(comment:string)=>{const parts:{field:FieldKey|undefined;body:string}[]=[];for(const line of comment.split("\n")){const field=(Object.keys(fieldLabels) as FieldKey[]).find(k=>line.startsWith(fieldLabels[k]+":")||line.startsWith(fieldLabels[k]+"："));if(line.startsWith("اصلاح کلی نسخه: "))parts.push({field:undefined,body:line.slice("اصلاح کلی نسخه: ".length)});else if(field)parts.push({field,body:line.slice(fieldLabels[field].length+1).trim()});else if(parts.length)parts[parts.length-1].body+="\n"+line;else parts.push({field:undefined,body:line});}return parts;};
 const allCommentsResolved=()=> (plan?.comments??[]).every(c=>c.response?.decision==="reject"||splitComment(c.comment).every(p=>p.field?changed(c.version-1,p.field):(Object.keys(fieldLabels) as FieldKey[]).some(k=>changed(c.version-1,k))));
 const renderComments = (index: number, field: FieldKey | undefined) => {
  const entries = (plan?.comments ?? [])
   .filter(comment => comment.version === index + 1)
   .flatMap(comment => splitComment(comment.comment).filter(part => part.field === field).map(part => ({ comment, body: part.body })));
  const canReply = role === "employer" && !collab && !terminal(d.status) &&
   canEditVersion(index);
  return entries.map(({ comment, body }, position) => {
   return <RevisionComment key={position}>
    <p className="ag-revision-text">{body.replaceAll("\n  ", "\n")}</p>
    {comment.response?.decision === "reject" ? <p className="ag-revision-text"><b>دلیل رد:</b> {comment.response.reason}</p> : canReply && (
     <div className="ag-revision-response">
      <div className="ag-revision-buttons">
       <RevisionAction kind="edit" disabled={stale||busy||savingPlan||(!postingEdit&&!submitPlan)}
        onClick={()=>setInlineOpen(x=>({...x,[index+":"+(field??"title")]:true}))}/>
       <RevisionAction kind="reject"/>
      </div>
     </div>
    )}
   </RevisionComment>;
  });
 };
 function versionRead(version: WorkVersion, index: number, allowComments = false) {
  const number = index + 1;
  const approved = plan?.approved_versions?.includes(number);
  const canEdit = canEditVersion(index);
  const displayed = canEdit ? editable[index] ?? version : version;
  const editingDisabled = stale || busy || savingPlan;
  const reviewDisabled = !can("review_delivery_plan");
  return <article className="ag-panel space-y-3">
   <h3 className="ag-version-head flex justify-between gap-2">
    <strong>نسخه {number.toLocaleString("fa-IR")}</strong>
    {approved && <span className="text-success flex items-center gap-1"><Check size={16}/> تأیید شده</span>}
   </h3>
   <div className="ag-form-grid">
    {(Object.keys(fieldLabels) as FieldKey[]).map(field => {
     const key = index + ":" + field;
     const label = fieldLabels[field];
     const editOpen = canEdit && !!inlineOpen[key];
     const percent = displayed.payment_percent;
     const value = field === "delivery_date" ? date(displayed[field])
      : field === "payment_percent" ? Number.isFinite(percent) ? `${percent}٪` : "—" : displayed[field] || "—";
     return <div className="ag-field" key={field}>
      <div className="ag-field-label">
       {label}
       {canEdit && <RevisionEditButton label={label} open={editOpen} disabled={editingDisabled}
        onClick={() => setInlineOpen(current => ({ ...current, [key]: !editOpen }))}/>}
      </div>
      {editOpen ? <div className="ag-field-control ag-inline-editing">
       {field === "delivery_date" ? <JalaliDatePicker value={displayed.delivery_date} disabled={editingDisabled} onChange={value => updateField(index, field, value)}/>
        : field === "payment_percent" ? <input type="number" min={0} max={100} aria-label={"ویرایش " + label}
          disabled={editingDisabled} value={Number.isFinite(percent) ? percent : ""}
          onChange={event => updateField(index, field, event.target.valueAsNumber)}/>
        : <textarea rows={1} aria-label={"ویرایش " + label} disabled={editingDisabled}
          value={displayed[field] ?? ""} onChange={event => updateField(index, field, event.target.value)}/>}
      </div> : <div className="ag-field-control ag-payment-result whitespace-pre-wrap break-words">{value}</div>}
      {renderComments(index, field)}
     </div>;
    })}
   </div>
   {renderComments(index, undefined)}
   {allowComments && !approved && <>
    <DeliveryActionPair align="end" correction={<button type="button" className="ag-btn secondary" disabled={reviewDisabled} aria-haspopup="dialog" aria-expanded={!!opened[index]}
      onClick={() => setOpened(current => ({ ...current, [index]: !current[index] }))}>
      <MessageCircle size={16}/> درخواست اصلاح نسخه
     </button>} approval={<Btn disabled={reviewDisabled || hasCorrectionText(comments[index]) ||
      !!plan?.comments?.some(comment => comment.version === number && comment.response?.decision !== "reject")}
      onClick={() => void run("review_delivery_plan", { revision, decision: "approve", version: number })}>تأیید این نسخه</Btn>}/>
    {opened[index] && <CorrectionRequestForm fields={correctionFields} draft={comments[index] ?? emptyCorrection}
     dateField="delivery_date" proposalLimit={2000} busy={reviewDisabled} error={error}
     onChange={draft => setComments(current => ({ ...current, [index]: draft }))}
     onCancel={() => {
      setComments(current => ({ ...current, [index]: emptyCorrection }));
      setOpened(current => ({ ...current, [index]: false }));
      setError("");
     }}
     onSubmit={sendComments}/>}
   </>}
  </article>;
 }
 return <main className={`ag-collaboration ag-studio ag-${role==="seeker"?"seeker":"employer"} ${collab?"ag-workspace":"ag-negotiation"}`} dir="rtl">
  <div className="ag-hero"><div><Link className="ag-back" to={role==="parent"?"/parent/dashboard?tab=collabs":`/${role}/${collab?"collabs":"agreements"}`}><ArrowRight size={16}/> بازگشت</Link><h1>{collab?"اجرای همکاری":"تنظیم قرارداد"}</h1><p>{d.title}</p></div><div className="ag-hero-art"><div className="ag-orbit"/><span><FileCheck size={40}/></span><i><Check size={18}/></i></div></div>
   {collab?<CollaborationStepper steps={steps} labels={["تأمین مبلغ همکاری","انجام و تحویل نسخه‌ها","اتمام و تسویه حساب"]}/>:<AgreementNegotiationStepper
    stage={finalStage||waitsForParent?1:0} complete={!!d.collaboration_path} cancelled={terminal(d.status)}
    parentStage={waitsForParent?"waiting":requiresParentApproval?"required":undefined}/>}
   <ContractNotice title={final && requiresParentApproval ? "پذیرش شرایط قرارداد" : workLabel(d.status)}>
    {waitsForParent ? role === "parent" ? "متن و برنامهٔ تحویل را بررسی کنید و تصمیم خود را برای همین نسخه ثبت کنید." : "قرارداد برای بررسی والد در انتظار است. نهایی‌شدن قرارداد به تأیید والد وابسته است."
      : final && requiresParentApproval ? "پذیرش شرایط را ثبت کنید. برای نهایی‌شدن قرارداد، تأیید والد لازم است."
      : reviewing ? "نسخه‌ها را بررسی کنید. در صورت موافقت تأیید کنید یا در پایین همان نسخه درخواست اصلاح بنویسید."
      : d.actions?.length ? "اقدام‌های مجاز در این مرحله در همین صفحه نمایش داده می‌شوند." : "منتظر اقدام طرف مقابل یا به‌روزرسانی وضعیت از سرور باشید."}
   </ContractNotice>
  {stale&&<p role="alert" className="ag-comment">ارتباط با سرور برقرار نیست؛ برای جلوگیری از ثبت تصمیم روی نسخه قدیمی، عملیات غیرفعال شد. <button onClick={()=>void refresh()}>تلاش مجدد</button></p>}
  {error&&<p className="ag-comment" role="alert">{error}</p>}
  <div className="ag-layout">
  <motion.section className="ag-content" initial={{opacity:0,y:8}} animate={{opacity:1,y:0}}>
  {!collab?<>{!finalStage&&<><div className="ag-heading"><Wallet/><div><h2>شرایط اصلی پروژه</h2></div></div>
   <div className="ag-panel">{available("submit_terms")?<div className="ag-form-grid ag-main-terms"><Field label="مبلغ کل (تومان)"><input type="number" min={0} step={TOMAN_STEP} onKeyDown={event => stepToman(event, value => setTerms(current => ({ ...current, amount_toman: Number(value) })))} value={terms.amount_toman||""} onChange={e=>setTerms(x=>({...x,amount_toman:Number(e.target.value)}))}/></Field><Field label="تاریخ شروع"><JalaliDatePicker value={terms.start_date} onChange={v=>setTerms(x=>({...x,start_date:v}))}/></Field><Field label="مهلت نهایی"><JalaliDatePicker value={terms.delivery_deadline} onChange={v=>setTerms(x=>({...x,delivery_deadline:v}))}/></Field><div className="ag-full"><Btn disabled={!can("submit_terms")||terms.amount_toman<=0||!terms.start_date||terms.delivery_deadline<terms.start_date} onClick={()=>void run("submit_terms",terms)}>ثبت شرایط</Btn></div></div>:<ContractTermsOverview amount={contractAmount}>{termsView}</ContractTermsOverview>}
    <ContractDeliveryDetails output={d.expected_output} format={d.delivery_format}/>
   {available("approve_terms")&&<div className="ag-actions mt-4"><Btn disabled={!can("approve_terms")} onClick={()=>void run("approve_terms")}>شرایط را پذیرفتم</Btn></div>}</div>
   <ContractDeliveryPlan>
    <VersionTimeline items={versions.map((m,i)=>({id:String(i),title:m.title,content:versionRead(m,i,reviewing)}))}/>
   </ContractDeliveryPlan>
  {reviewing&&<div className="ag-panel ag-actions"><Btn disabled={!can("review_delivery_plan")||!revision||hasCorrections} onClick={()=>void run("review_delivery_plan",{revision,decision:"approve"})}>تأیید تمام نسخه‌ها</Btn></div>}
  {canEmployerEdit&&<div className="ag-panel ag-actions">{error&&<p className="ag-comment w-full" role="alert">{error}</p>}<Btn disabled={stale||busy||savingPlan} onClick={()=>void savePostingPlan()}><strong>{(savingPlan||busy)?"در حال ارسال اصلاحات…":"ثبت و ارسال اصلاحات"}</strong></Btn></div>}
  </>}
  {(finalStage || showFinalAction) && <FinalContractDocument
   heading={waitsForParent ? "قرارداد در انتظار تأیید والد" : requiresParentApproval ? "پذیرش توافق" : "قرارداد نهایی کاری"}
   title={d.title}
   actions={showFinalAction && <>
    <label className="ag-check">
     <input type="checkbox" checked={checked} disabled={!can(finalAction)||!revision} onChange={event=>setChecked(event.target.checked)}/>
     متن قرارداد، تعهدات طرفین و برنامه تحویل را مطالعه کردم و می‌پذیرم.
    </label>
    <Btn disabled={!can(finalAction)||!checked||!revision}
     onClick={()=>void (role==="parent"?run("decide_parent_approval",{revision,decision:"approve"}):run("approve_final",{revision,accepted:true}))}>
     {role==="parent"?"تأیید والد":requiresParentApproval?"پذیرش شرایط قرارداد":"امضای نهایی"}
    </Btn>
   </>}>
    <ContractFacts>
     {row("مبلغ کل قرارداد",contractAmount)}
     {row("تاریخ شروع",date(t?.start_date))}{row("تاریخ پایان",date(t?.delivery_deadline))}
     {row("نحوه آزادسازی", t?.release_mode === "end" ? "کامل در پایان همکاری" : t?.release_mode === "per_version" ? "به ازای تأیید هر نسخه" : "—")}
     {row("تأیید والد",waitsForParent?"در انتظار":t?.requires_parent_approval===undefined?"—":requiresParentApproval?"الزامی":"نیاز ندارد")}
    </ContractFacts>
   <p className="text-sm leading-7">مبلغ، تاریخ‌ها و برنامه تحویل زیر مبنای نسخه {revision.toLocaleString("fa-IR")} قرارداد است.</p>
   {finalStage && <ContractDeliveryCards items={versions.map((version, index) => ({
    id:String(index),title:version.title,output:version.description,criteria:version.acceptance_criteria,
    deadline:date(version.delivery_date),percent:version.payment_percent,
    amount:typeof t?.amount_toman==="number"&&typeof version.payment_percent==="number"?money(Math.round(t.amount_toman*version.payment_percent/100)):undefined,
   }))}/>}
   {d.final_approvals&&<ContractApprovalCards employer={d.final_approvals.employer} seeker={d.final_approvals.job_seeker}/>}
   <ContractClauses clauses={finalContractClauses}/>
  </FinalContractDocument>}
  </>:<>
  {!funded&&<div className="ag-panel ag-success"><Wallet size={44}/><h2>{workLabel(d.status)}</h2><p>{money(t?.amount_toman)}</p>{role==="employer"&&["awaiting_work_funding","awaiting_employer_payment"].includes(d.status)?<div className="mx-auto flex w-full max-w-sm flex-col items-center gap-3 text-center">
    {requiredShortfall > 0 ? <><p>کسری تأمین وجه · {money(requiredShortfall)}</p><Link className="ag-btn" to={topUpUrl(requiredShortfall)}>شارژ کیف پول و تأمین وجه</Link></> : <Btn disabled={stale || busy} onClick={() => void fund()}>{busy ? "در حال بررسی…" : "تأمین وجه از کیف پول"}</Btn>}
    {error && <p role="alert" className="ag-comment">{error}</p>}
   </div>:!terminal(d.status)&&<p className="ag-wait">پس از تأمین وجه کارفرما، بخش تحویل فعال می‌شود.</p>}</div>}
  {funded&&d.status==="scheduled"&&<div className="ag-panel ag-success"><CalendarDays size={42}/><h2>همکاری زمان‌بندی شده</h2><p>شروع در {date(t?.start_date)}</p></div>}
  {finished&&versions.length>0&&<section className="ag-panel ag-history-header"><h2><button type="button" className="ag-history-toggle" aria-expanded={showHistory} aria-controls="ag-delivered-history" onClick={()=>setShowHistory(x=>!x)}><Layers size={19}/><span>نسخه‌های تحویل‌شده</span><small>{versions.length.toLocaleString("fa-IR")} نسخه</small><ChevronDown size={18}/></button></h2></section>}
  {funded&&d.status!=="scheduled"&&(!finished||showHistory)&&versions.length>0&&<div id={finished?"ag-delivered-history":undefined} className={finished?"ag-history-compact":"ag-active-deliveries"}>{!finished&&<div className="ag-heading"><Layers/><div><h2>انجام و تحویل نسخه‌ها</h2><p>{d.deliveries?.filter(x=>x.approved).length??0} از {versions.length} نسخه تأیید شده</p></div></div>}
  <div className="ag-version-nav" aria-label="ناوبری نسخه‌های تحویل"><div className="ag-nav-top"><span>مسیر تحویل پروژه</span><strong>{(index+1).toLocaleString("fa-IR")} از {versions.length.toLocaleString("fa-IR")}</strong></div><div className="ag-carousel"><button type="button" className="ag-nav-arrow" aria-label="نسخه قبلی" disabled={index===0} onClick={()=>{setSelected(index);setFiles([]);setDeliveryNote("");setExternal(false);setFeedback("");}}><ArrowRight size={20}/></button><div className="ag-nav-track"><div className="ag-nav-line" aria-hidden="true"/>{[index-1,index,index+1].map((i,slot)=>{const item=versions[i];const locked=!finished&&i+1>maxVersion;const active=i===index;const approved=d.deliveries?.some(x=>x.version===i+1&&x.approved);return !item?<span key={`empty-${slot}`} className="ag-carousel-empty"/>:<motion.button type="button" layout="position" transition={{layout:{duration:.32,ease:[.22,1,.36,1]}}} key={i} className={`ag-nav-node ${active?"active":""} ${locked?"locked":""}`} aria-current={active?"step":undefined} disabled={locked} onClick={()=>{setSelected(i+1);setFiles([]);setDeliveryNote("");setExternal(false);setFeedback("");}}><span className="ag-nav-circle">{locked?<Lock size={15}/>:approved&&!active?<Check size={19}/>:(i+1).toLocaleString("fa-IR")}</span><span className="ag-nav-label">نسخه {(i+1).toLocaleString("fa-IR")}</span><small>{locked?"قفل شده":approved?"تأیید شده":active?"در جریان":"قابل مشاهده"}</small></motion.button>})}</div><button type="button" className="ag-nav-arrow" aria-label="نسخه بعدی" disabled={index+1>=(finished?versions.length:maxVersion)} onClick={()=>{setSelected(index+2);setFiles([]);setDeliveryNote("");setExternal(false);setFeedback("");}}><ArrowLeft size={20}/></button></div><div className="ag-nav-caption">{v?.title}</div></div>
  {v&&<div className="ag-panel ag-delivery"><div className="ag-delivery-heading"><div><small>نسخه {(index+1).toLocaleString("fa-IR")}</small><h3>{v.title}</h3></div><span className={`ag-delivery-status ${delivery?.approved?"approved":delivery?.submission?.decision==="request_correction"?"correction":"pending"}`}>{delivery?.approved?<Check size={15}/>:<Clock size={15}/>} {delivery?.approved?"تأیید شده":delivery?.submission?.decision==="request_correction"?"نیازمند اصلاح":delivery?.submission?"در انتظار بررسی":"در انتظار تحویل"}</span></div>
  <dl className="ag-delivery-facts">{row("خروجی مورد انتظار",v.description||"—")}{row("معیار تأیید",v.acceptance_criteria||"—")}{row("مهلت تحویل",date(v.delivery_date))}{typeof v.payment_percent==="number"&&row("سهم پرداخت",v.payment_percent.toLocaleString("fa-IR")+"٪")}{typeof v.payment_percent==="number"&&typeof t?.amount_toman==="number"&&row("مبلغ این نسخه",money(t.amount_toman*v.payment_percent/100))}</dl>
  <DeliverySection>
  {actionForSelected("submit_version")&&<DeliveryPrimaryAction disabled={!can("submit_version")} onClick={()=>{setError("");setDeliveryDialog("submit");}}>
      {delivery?.submission ? "ارسال نسخه اصلاح‌شده" : "ارسال خروجی نسخه"}
  </DeliveryPrimaryAction>}
  {delivery?.submission?<DeliveryDetails label={delivery.approved?"تأیید شده":delivery.submission.decision === "request_correction"?"نیازمند اصلاح":undefined}><div className="ag-delivery-review"><h4>وضعیت بررسی خروجی</h4><dl className="ag-delivery-facts">{row("نوبت ارسال",delivery.submission.attempt)}{row("نتیجه بررسی",delivery.approved?"تأیید شده":delivery.submission.decision==="request_correction"?"نیازمند اصلاح":"در انتظار بررسی")}</dl>{delivery.submission.comment&&<DeliveryFeedback title="نظر کارفرما" comment={delivery.submission.comment} correction={delivery.submission.decision==="request_correction"}/>} </div>{externalDelivered&&<p className="ag-comment" role="status">{delivery.approved?"تحویل خارج از سامانه توسط کارفرما تأیید شد.":delivery.submission.decision==="request_correction"?"تحویل خارج از سامانه ثبت شد؛ نیازمند اصلاح.":"تحویل خارج از سامانه اعلام شد؛ در انتظار تأیید کارفرما."}</p>}{delivery.submission.attachments?.filter(a=>a.name!=="external-delivery-declaration.pdf").map(a=><DeliveryAttachment key={a.id} name={a.name} onDownload={()=>void downloadEvidence(role as Exclude<WorkRole,"parent">,d.id,a).catch(e=>setError(message(e)))}/>)}</DeliveryDetails>:<p>هنوز خروجی این نسخه ثبت نشده است.</p>}
  {actionForSelected("review_version")&&<DeliveryReviewActions disabled={!can("review_version")}
    onCorrection={()=>{setError("");setDeliveryDialog("revision");}}
    onApproval={()=>{setError("");setDeliveryDialog("approve");}}/>}
  {(deliveryDialog==="revision"||deliveryDialog==="approve")&&<DeliveryActionDialog title={deliveryDialog==="revision"?"درخواست اصلاح خروجی":"تأیید خروجی"}
    busy={busy} disabled={!can("review_version")||!actionForSelected("review_version")||(deliveryDialog==="revision"&&!feedback.trim())}
    error={error} submitLabel={deliveryDialog==="revision"?"ارسال درخواست اصلاح":"تأیید خروجی"} onClose={()=>{setDeliveryDialog(null);setError("");}}
    onSubmit={()=>void run("review_version",{decision:deliveryDialog==="revision"?"request_correction":"approve",comment:feedback.trim()})}>
    {deliveryDialog==="revision"&&<p className="text-caption text-text-secondary">برای تغییر مهلت تحویل از بخش درخواست تمدید استفاده کنید.</p>}
    <label className="ag-comment-editor">{deliveryDialog==="revision"?"موارد اصلاح":"بازخورد (اختیاری)"}
      <textarea rows={4} required={deliveryDialog==="revision"} disabled={busy}
        value={feedback} maxLength={2000} onChange={event=>setFeedback(event.target.value)}/>
    </label>
  </DeliveryActionDialog>}</DeliverySection></div>}</div>}
  {finished&&<Card title="اتمام همکاری و ارزیابی"><div className="flex items-center gap-2"><Check size={18} className="text-success"/><p>همکاری تکمیل شد.</p></div><div className="rounded-xl bg-background-page p-4"><p className="text-caption text-text-secondary">مبلغ آزادشده</p><p className="mt-1 text-lg font-bold">{money(d.released_toman)}</p></div>{ratingQ.isError&&<p role="alert">دریافت امتیازها ناموفق بود.</p>}{ratingQ.data?.map((r,i)=>{const seeker=r.role==="job_seeker";const accent=seeker?"#a46a7c":"#718252";const valid=typeof r.score==="number"&&Number.isFinite(r.score)&&r.score>=0&&r.score<=5;return <article key={i} className="rounded-xl p-4 space-y-3" style={{background:seeker?"#fcf0f2":"#f0f3e9",color:"#25282b"}}><div className="flex items-center justify-between gap-3 flex-wrap"><div><h3 className="font-bold" style={{color:accent}}>{seeker?"ارزیابی کارجو":"ارزیابی کارفرما"}</h3><p className="text-caption" style={{color:"#555"}}>{seeker?"نظر کارجو درباره کارفرما":"نظر کارفرما درباره کارجو"}</p></div>{valid&&<div className="flex items-center gap-2" dir="ltr" role="img" aria-label={`${r.score} از ۵ ستاره`}><div className="flex gap-1" aria-hidden="true">{[1,2,3,4,5].map(n=><Star key={n} size={20} fill={r.score>=n?"#eab308":"none"} color={r.score>=n?"#b88716":"#a0a0a0"}/>)}</div><span className="text-sm font-bold" dir="rtl">{r.score.toLocaleString("fa-IR")} از ۵</span></div>}</div><div className="rounded-lg bg-white p-3 space-y-2"><div className="flex items-center gap-2" style={{color:accent}}><MessageCircle size={16}/><span className="font-bold text-sm">{seeker?"نظر کارجو":"نظر کارفرما"}</span></div><p className="whitespace-pre-wrap break-words leading-relaxed" dir="auto">{r.comment?.trim()||"متنی برای این ارزیابی ثبت نشده است."}</p></div></article>;})}{available("rate_work")&&!ownRating&&<><div className="flex gap-2">{[1,2,3,4,5].map(n=><button aria-label={n+" ستاره"} key={n} onClick={()=>setScore(n)}><Star fill={score>=n?"#eab308":"none"} color="#eab308"/></button>)}</div><textarea placeholder="نظر شما درباره همکاری" maxLength={2000} value={rating} onChange={e=>setRating(e.target.value)}/><Btn disabled={!can("rate_work")} onClick={()=>void run("rate_work",{score,comment:rating.trim()})}>ثبت بازخورد</Btn></>}</Card>}
  </>}
  </motion.section>
  <aside className={`ag-summary ${chat?"ag-chat-open":""}`}>
   {role!=="parent"&&<WorkspaceChat onOpenChange={setChat}/>}
   {collab ? <motion.div layout="position" className="ag-summary-details">
   <div className="ag-summary-top"><ShieldCheck size={23}/> {collab?"خلاصه همکاری":"خلاصه قرارداد"}</div><ContractAmount amount={contractAmount}/>
   <span className="ag-status-pill">{workLabel(d.status)}</span><dl>{row("شروع همکاری",date(t?.start_date))}{row("مهلت نهایی",date(t?.delivery_deadline))}{row("نوع تحویل",versions.length.toLocaleString("fa-IR")+" نسخه")}</dl><FinalContractSummary onDownload={downloadSummary}>
    {termsView}
    <ul className="grid gap-2">
     {versions.map((version, index) => {
      const approved = plan?.approved_versions?.includes(index+1);
      return <li key={index}><FinanceStatementEntry
       title={`نسخه ${(index+1).toLocaleString("fa-IR")}`}
       amount={version.payment_percent === undefined ? undefined : version.payment_percent.toLocaleString("fa-IR") + "٪"}
       status={approved ? "تأیید شده" : undefined} approved={approved}>
       <dl className="ag-finance-breakdown">
        {row(fieldLabels.title,version.title || "—")}
        {row(fieldLabels.description,version.description || "—")}
        {row(fieldLabels.acceptance_criteria,version.acceptance_criteria || "—")}
        {row(fieldLabels.delivery_date,date(version.delivery_date))}
       </dl>
      </FinanceStatementEntry></li>;
     })}
    </ul>
   </FinalContractSummary>{role !== "parent" && <ContractFinanceStatement role={role} id={d.id} />}{versions.length>0&&<CollaborationProgress percent={workProgressPercent(versions, finished, d.deliveries ?? [])}/>}<div className="ag-management">{d.status === "in_progress" && role !== "parent" && !stale &&
      <WorkExtensionCard
        key={`${d.id}:${d.current_version ?? 1}`}
        ticket={ticketUrl(role, d.id)}
        deadline={t?.delivery_deadline}
        version={versions[maxVersion - 1] && !d.deliveries?.some(item => item.version === maxVersion && item.approved)
          ? { number: maxVersion, deadline: versions[maxVersion - 1].delivery_date, nextDeadline: versions[maxVersion]?.delivery_date }
          : undefined}
      />}<details className="ag-management-card"><summary><span className="ag-management-icon"><LifeBuoy size={17}/></span><span>پشتیبانی همکاری</span><ChevronDown className="ag-management-chevron" size={17}/></summary><div className="ag-management-form"><p className="ag-management-help">برای پیگیری شرایط همکاری یا گزارش مشکل، درخواست خود را ثبت کنید.</p><Link className="ag-btn secondary" to={`/${role}/support/new?category=collaboration&agreement=${d.id}`}>ثبت تیکت پشتیبانی</Link></div></details></div></motion.div> : <ContractSummary amount={contractAmount} ticket={role!=="parent"?ticketUrl(role,d.id):undefined}>{termsView}</ContractSummary>}
   {!collab&&showFinalAction&&<Btn secondary disabled={!can(finalAction)||!revision} onClick={()=>{
    setError("");setConfirmation("reject");
   }}><X size={16}/> رد قرارداد</Btn>}
   {showCancel && !showFinalAction && <Btn secondary disabled={role !== "seeker" && !can("cancel_terms")} onClick={role === "seeker" ? undefined : () => {
    setError("");setConfirmation("cancel");
   }}><X size={16}/> انصراف از قرارداد</Btn>}
  </aside></div>
  {confirmation && <ContractConfirmationDialog
   title={confirmation==="cancel"?"انصراف از قرارداد":confirmation==="reject"?"رد قرارداد":"ثبت اصلاحات"}
   message={confirmation==="cancel"?"آیا از انصراف از قرارداد مطمئن هستید؟":confirmation==="reject"?"آیا از رد نسخهٔ فعلی قرارداد مطمئن هستید؟":"با ثبت اصلاحات، آگهی اصلی هم تغییر می‌کند. ادامه می‌دهید؟"}
   confirmLabel={confirmation==="cancel"?"تأیید انصراف":confirmation==="reject"?"رد قرارداد":"ثبت اصلاحات"}
   busy={busy||savingPlan} disabled={confirmation==="cancel"?!can("cancel_terms"):confirmation==="reject"?!can(finalAction)||!revision:stale||!canEmployerEdit}
   error={error&&<p role="alert" className="text-label text-error">{error}</p>}
   onClose={()=>{setConfirmation(null);setError("");}}
   onConfirm={()=>{
    if(confirmation==="cancel") void run("cancel_terms");
    else if(confirmation==="posting") void savePostingPlan(true);
    else if(role==="parent") void run("decide_parent_approval",{revision,decision:"reject"});
    else void run("approve_final",{revision,accepted:false});
   }}/>}
  {deliveryDialog==="submit"&&<DeliverySubmissionDialog revised={!!delivery?.submission}
    external={external} onExternalChange={setExternal} files={files} onFilesChange={setFiles}
    note={deliveryNote} onNoteChange={setDeliveryNote}
    busy={busy} disabled={!can("submit_version")||!actionForSelected("submit_version")||!files.length}
    error={error} onSubmit={submitFiles} onClose={()=>{setDeliveryDialog(null);setError("");}}/>}
 </main>;
}
