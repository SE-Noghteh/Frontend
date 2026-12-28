import { decodePlan, generalOutput, hasDeliveryPlan } from "./deliveryPlan";
import { isValidISODate } from "@/utils/dateValidation";
export type Role = "employer" | "seeker";
export type Payment = "end" | "milestones";
export type Terms = { amount: number; start: string; end: string; payment: Payment; hours?:number };
export type DeliveryRecord = { at:string; files:string[]; note:string; external:boolean; review?:{at:string; approved:boolean; feedback:string} };
export type Extension = {id:string; actor:Role; target:string; old:string; next:string; reason:string; status:"pending"|"accepted"|"rejected"; at:string};
export type Milestone = { id: string; title: string; output: string; criteria?: string; deadline: string; percent: number; status: "pending" | "submitted" | "revision" | "approved"; files: string[]; feedback: string; history?:DeliveryRecord[] };
export type Comment = { id: string; field: string; label: string; text: string; revision: number; original: string; status?: "accepted" | "rejected"; reason?: string };
export type Draft = {
  internship?: { unpaid:boolean; mode?:string; onsite?:Record<string,string> }; title: string; generalOutput: string; versioned: boolean; cancelled?: boolean; cancelledBy?: Role; cancelReason?: string;
  messages?: {role:Role;text:string}[]; terms: Terms; milestones: Milestone[];
  stage: 0 | 2 | 3; turn: Role | "parent"; revision: number; comments: Comment[];
  termsAccepted: boolean; signed: Record<Role, boolean>; parentRequired: boolean; parentSigned: boolean; parentFeedback?: string;
  extensions?:Extension[]; tickets?:{id:string; actor:Role; kind:string; text:string; at:string}[];
  closedEarly?: {at:string;reason:string;released:number};
  funded: boolean; ratings: Partial<Record<Role, { score: number; text: string }>>;
};
export type DraftSeed = {title:string; amount?:number; start?:string; end?:string; deliverables?:string; parentRequired?:boolean; payment?:Payment};
export const paymentLabels: Record<Payment,string> = { end:"کل مبلغ پس از تحویل نهایی", milestones:"پرداخت مرحله‌ای" };
export const fa = (n: number) => n.toLocaleString("fa-IR");
export const today = () => new Intl.DateTimeFormat("en-CA",{timeZone:"Asia/Tehran",year:"numeric",month:"2-digit",day:"2-digit"}).format(new Date());
export function addDays(date: string, days: number) { const d = new Date(date+"T12:00:00Z"); d.setUTCDate(d.getUTCDate()+days); return d.toISOString().slice(0,10); }
export function newMilestone(deadline: string, title = "", output = "", percent = 0): Milestone { return {id:crypto.randomUUID(),title,output,deadline,percent,status:"pending",files:[],feedback:""}; }
export function makeDraft(seed?: DraftSeed): Draft {
  const valid = (v?:string) => v && isValidISODate(v.slice(0,10)) ? v.slice(0,10) : undefined;
  const start = valid(seed?.start) ?? today(), end = valid(seed?.end) ?? addDays(start,21);
  const versioned = seed ? hasDeliveryPlan(seed.deliverables??"") : true;
  const output = seed ? generalOutput(seed.deliverables??"") : "طراحی رابط کاربری فروشگاه آنلاین و تحویل فایل‌های نهایی.";
  const milestones = seed && versioned
    ? decodePlan(seed.deliverables??"").map(m=>({...newMilestone(m.deadline,m.title,m.output,m.percent),criteria:m.criteria}))
    : seed ? [newMilestone(end,"تحویل نهایی",output,100)]
    : ["طرح اولیه و ساختار صفحات","طراحی رابط و نسخه قابل بررسی","فایل‌های نهایی و مستندات تحویل"].map((item,i)=>({...newMilestone(addDays(start,7*(i+1)),["پیش‌طرح","نسخه اصلی","تحویل نهایی"][i],item,[30,40,30][i]),criteria:["ساختار صفحات طبق نیازمندی‌ها","رابط قابل بررسی و مطابق طرح تأییدشده","تحویل همه فایل‌های توافق‌شده"][i]}));
  return {title:seed?.title ?? "طراحی رابط کاربری فروشگاه آنلاین",generalOutput:output,versioned,terms:{amount:seed?.amount ?? 12000000,start,end,payment:versioned?(seed?.payment??"milestones"):"end"},milestones,stage:0,turn:"employer",revision:1,comments:[],termsAccepted:false,signed:{employer:false,seeker:false},parentRequired:seed?.parentRequired??false,parentSigned:false,funded:false,ratings:{}};
}
export function validation(d: Draft): string {
  if (!d.title.trim()) return "عنوان پروژه الزامی است.";
  if (!d.internship?.unpaid && (!Number.isSafeInteger(d.terms.amount) || d.terms.amount<=0)) return "مبلغ قرارداد باید عددی صحیح و مثبت باشد.";
  if(d.internship && (!Number.isInteger(d.terms.hours)||Number(d.terms.hours)<1||Number(d.terms.hours)>168||!d.generalOutput.trim())) return "اهداف دوره و ساعت هفتگی معتبر را وارد کنید.";
  if (!isValidISODate(d.terms.start) || !isValidISODate(d.terms.end) || d.terms.end<d.terms.start) return "بازه زمانی قرارداد معتبر نیست.";
  if (!d.generalOutput.trim() && !d.versioned) return "خروجی کلی پروژه را وارد کنید.";
  if (!d.milestones.length || (!d.versioned && d.milestones.length!==1)) return "برنامه تحویل معتبر نیست.";
  for (const [i,m] of d.milestones.entries()) { const issue=milestoneIssues(d,m,i); if(issue.length) return d.versioned ? `نسخه ${fa(i+1)}: ${issue[0]}` : issue[0]; }
  if(d.versioned && !d.internship?.unpaid && d.milestones.reduce((s,m)=>s+m.percent,0)!==100) return "مجموع سهم پرداخت نسخه‌ها باید دقیقاً ۱۰۰٪ باشد.";
  return "";
}
export function milestoneIssues(d:Draft,m:Milestone,i:number):string[] {
 const issues:string[]=[];
 if(!m.title.trim()) issues.push("عنوان نسخه را وارد کنید.");
 if(!d.internship?.unpaid&&!m.output.trim()) issues.push("شرح خروجی را وارد کنید.");
 if(d.versioned && !d.internship?.unpaid && !m.criteria?.trim()) issues.push("معیار تأیید را وارد کنید.");
 if(!isValidISODate(m.deadline) || m.deadline<d.terms.start || m.deadline>d.terms.end) issues.push("مهلت تحویل باید در بازه قرارداد باشد.");
 else if(i>0 && m.deadline<d.milestones[i-1].deadline) issues.push("مهلت تحویل نباید قبل از نسخه قبلی باشد.");
 if(d.versioned && !d.internship?.unpaid && (!Number.isInteger(m.percent)||m.percent<=0||m.percent>100)) issues.push("سهم پرداخت باید عدد صحیح بین ۱ تا ۱۰۰ باشد.");
 return issues;
}
export function canCollaborate(d: Draft) {
  return d.stage===3 && !d.cancelled && d.termsAccepted && d.signed.employer && d.signed.seeker && (!d.parentRequired || d.parentSigned);
}
export function milestoneAmount(d:Draft,index:number) {
  const previous=d.milestones.slice(0,index).reduce((s,m)=>s+m.percent,0);
  const next=previous+d.milestones[index].percent;
  if(!Number.isSafeInteger(d.terms.amount)||!Number.isSafeInteger(previous)||!Number.isSafeInteger(next)) return 0;
  return Number(BigInt(d.terms.amount)*BigInt(next)/100n-BigInt(d.terms.amount)*BigInt(previous)/100n);
}
export function released(d: Draft) {
  if(!canCollaborate(d)||!d.funded) return 0;
  if(d.closedEarly)return d.closedEarly.released;
  if(d.terms.payment==="end") return d.milestones.every(m=>m.status==="approved")?d.terms.amount:0;
  return d.milestones.reduce((sum,m,i)=>sum+(m.status==="approved"?milestoneAmount(d,i):0),0);
}
export function isNegotiating(status?: string) { return status==="awaiting_job_seeker_approval"||status==="awaiting_parent_approval"||status==="awaiting_revisions"||status==="awaiting_signatures"||["awaiting_work_terms","awaiting_work_terms_approval","awaiting_work_delivery_plan","awaiting_work_delivery_plan_review","awaiting_work_final_approval"].includes(status??""); }
export function fieldValue(d: Draft, field: string): string {
  if(field.startsWith("onsite:"))return d.internship?.onsite?.[field.slice(7)]??"";
  if(field==="title") return d.title;
  if(field==="generalOutput") return d.generalOutput;
  if(field==="versioned") return String(d.versioned);
  if(field in d.terms) return String(d.terms[field as keyof Terms]);
  const [id,key]=field.split(":");
  const m=d.milestones.find(x=>x.id===id);
  if(!m) return "حذف شده";
  return String(m[key as keyof Milestone]??"");
}
export function openComments(d: Draft) { return d.comments.filter(c=>!c.status); }
function must(ok: boolean, message: string): asserts ok { if(!ok) throw new Error(message); }
export function offer(d:Draft, actor:Role):Draft {
  must(!d.cancelled&&d.stage===0&&d.turn==="employer"&&actor==="employer","ارسال پیش‌نویس در این وضعیت مجاز نیست.");
  must(!openComments(d).length,"ابتدا به همه درخواست‌های اصلاح پاسخ دهید.");
  must(!d.comments.some(c=>c.status==="accepted"&&c.revision===d.revision-1&&fieldValue(d,c.field)===c.original),"یکی از اصلاحیه‌های پذیرفته‌شده دوباره به مقدار قبلی برگشته است.");
  const issue=validation(d); must(!issue,issue);
  return {...d,turn:"seeker",termsAccepted:false,signed:{employer:false,seeker:false},parentSigned:false};
}
export function addComment(d:Draft,actor:Role,field:string,label:string,text:string):Draft {
  must(!d.cancelled&&d.stage===0&&d.turn==="seeker"&&actor==="seeker"&&!!text.trim(),"ثبت درخواست اصلاح در این وضعیت مجاز نیست.");
  return {...d,comments:[...d.comments,{id:crypto.randomUUID(),field,label,text:text.trim(),revision:d.revision,original:fieldValue(d,field)}]};
}
export function sendComments(d:Draft,actor:Role):Draft {
  must(!d.cancelled&&d.stage===0&&d.turn==="seeker"&&actor==="seeker"&&openComments(d).length>0,"ابتدا درخواست اصلاح ثبت کنید.");
  return {...d,turn:"employer",revision:d.revision+1};
}
export function resolveComment(d:Draft,actor:Role,id:string,status:"accepted"|"rejected",reason:string):Draft {
  const c=d.comments.find(x=>x.id===id);
  must(!d.cancelled&&d.stage===0&&d.turn==="employer"&&actor==="employer"&&!!c&&!c.status,"پاسخ به این درخواست مجاز نیست.");
  must(status==="accepted"?fieldValue(d,c.field)!==c.original:!!reason.trim(),status==="accepted"?"ابتدا تغییر موردنظر را روی فیلد اعمال کنید.":"دلیل رد درخواست را بنویسید.");
  return {...d,comments:d.comments.map(x=>x.id===id?{...x,status,reason:reason.trim()}:x)};
}
export function acceptTerms(d:Draft,actor:Role):Draft {
  must(!d.cancelled&&d.stage===0&&d.turn==="seeker"&&actor==="seeker","تأیید پیش‌نویس در این وضعیت مجاز نیست.");
  must(!openComments(d).length,"درخواست‌های اصلاح را ارسال یا حذف کنید.");
  const issue=validation(d); must(!issue,issue);
  return {...d,termsAccepted:true,stage:d.parentRequired?0:2,turn:d.parentRequired?"parent":"employer",parentSigned:false,signed:{employer:false,seeker:false}};
}
export function parentDecision(d:Draft,approve:boolean,reason=""):Draft {
  must(!d.cancelled&&d.stage===0&&d.turn==="parent"&&d.parentRequired&&d.termsAccepted,"پیش‌نویس هنوز در انتظار تأیید والد نیست.");
  if(approve) return {...d,stage:2,turn:"employer",parentSigned:true};
  must(!!reason.trim(),"دلیل مخالفت والد را بنویسید.");
  return {...d,turn:"employer",termsAccepted:false,parentSigned:false,parentFeedback:reason.trim(),revision:d.revision+1,signed:{employer:false,seeker:false}};
}
export function signContract(d:Draft,actor:Role,accepted:boolean):Draft {
  must(!d.cancelled&&d.stage===2&&d.termsAccepted&&(!d.parentRequired||d.parentSigned)&&!d.signed[actor]&&accepted,"ابتدا متن قرارداد را مطالعه و تأیید کنید.");
  const signed={...d.signed,[actor]:true};
  return {...d,signed,stage:signed.employer&&signed.seeker?3:2};
}
export function fund(d:Draft,actor:Role):Draft {
  must(canCollaborate(d)&&actor==="employer"&&!d.funded,"تأمین وجه در این وضعیت مجاز نیست.");
  return {...d,funded:true};
}
export function submitDelivery(d:Draft,actor:Role,id:string,files:string[],note="",external=false):Draft {
  const m=d.milestones.find(x=>x.status!=="approved");
  must(canCollaborate(d)&&!d.closedEarly&&d.funded&&d.terms.start<=today()&&actor==="seeker"&&m?.id===id&&["pending","revision"].includes(m.status)&&(files.length>0||(external||!!d.internship)&&!!note.trim()),"ارسال خروجی در این وضعیت مجاز نیست.");
  return {...d,milestones:d.milestones.map(x=>x.id===id?{...x,status:"submitted",files:[...files],history:[...(x.history??[]),{at:new Date().toISOString(),files:[...files],note,external}]}:x)};
}
export function reviewDelivery(d:Draft,actor:Role,id:string,approve:boolean,feedback:string):Draft {
  const m=d.milestones.find(x=>x.status!=="approved");
  must(canCollaborate(d)&&!d.closedEarly&&d.funded&&actor==="employer"&&m?.id===id&&m.status==="submitted"&&(approve||!!feedback.trim()),"بررسی خروجی در این وضعیت مجاز نیست.");
  return {...d,milestones:d.milestones.map(x=>x.id===id?{...x,status:approve?"approved":"revision",feedback,history:x.history?.map((h,i,a)=>i===a.length-1?{...h,review:{at:new Date().toISOString(),approved:approve,feedback}}:h)}:x)};
}

export function effectiveDeadline(d:Draft,target:string){return [...(d.extensions??[])].reverse().find(e=>e.target===target&&e.status==="accepted")?.next??(target==="project"?d.terms.end:d.milestones.find(m=>m.id===target)?.deadline??"");}
export function requestExtension(d:Draft,actor:Role,target:string,next:string,reason:string):Draft {
 const old=effectiveDeadline(d,target), i=d.milestones.findIndex(m=>m.id===target);
 must(canCollaborate(d)&&!d.closedEarly&&d.milestones.some(m=>m.status!=="approved")&&(target==="project"||i>=0&&d.milestones[i].status!=="approved")&&isValidISODate(next)&&next>old&&!!reason.trim()&&!(d.extensions??[]).some(e=>e.status==="pending"),"درخواست تمدید معتبر نیست یا درخواست دیگری در انتظار بررسی است.");
 must(target==="project"||next<=effectiveDeadline(d,"project")&&(i===d.milestones.length-1||next<=effectiveDeadline(d,d.milestones[i+1].id)),"ابتدا مهلت پروژه یا نسخه بعدی را تمدید کنید.");
 return {...d,extensions:[...(d.extensions??[]),{id:crypto.randomUUID(),actor,target,old,next,reason:reason.trim(),status:"pending",at:new Date().toISOString()}]};
}
export function decideExtension(d:Draft,actor:Role,id:string,approve:boolean):Draft {
 const e=d.extensions?.find(x=>x.id===id);must(canCollaborate(d)&&!d.closedEarly&&!!e&&e.status==="pending"&&e.actor!==actor&&d.milestones.some(m=>m.status!=="approved")&&(e.target==="project"||d.milestones.some(m=>m.id===e.target&&m.status!=="approved")),"بررسی تمدید مجاز نیست.");
 return {...d,extensions:d.extensions?.map(x=>x.id===id?{...x,status:approve?"accepted":"rejected"}:x)};
}

// Preview only. Financial settlement must be calculated and authorized by the backend.
export function closeAfterDeadline(d:Draft,actor:Role,reason:string):Draft{
 must(canCollaborate(d)&&d.funded&&!d.closedEarly&&actor==="employer"&&today()>=effectiveDeadline(d,"project")&&d.milestones.some(m=>m.status!=="approved")&&!!reason.trim(),"پایان پیش از تکمیل فقط پس از مهلت نهایی و با دلیل مجاز است.");
 must(!d.milestones.some(m=>m.status==="submitted"),"ابتدا خروجی در انتظار بررسی را تعیین تکلیف کنید.");
 must(!(d.extensions??[]).some(e=>e.status==="pending"),"ابتدا درخواست تمدید در انتظار را تعیین تکلیف کنید.");
 const released=d.internship?.unpaid?0:d.milestones.reduce((sum,m,i)=>sum+(m.status==="approved"?milestoneAmount(d,i):0),0);
 return {...d,closedEarly:{at:new Date().toISOString(),reason:reason.trim(),released}};
}
