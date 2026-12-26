export type Actor = "employer" | "seeker" | "parent";
export type Payment = "unpaid" | "end" | "stages";
export type Stage = { id: string; title: string; output: string; criteria: string; deadline: string; percent: number };
export type Terms = { title: string; description: string; start: string; end: string; hours: number; payment: Payment; amount: number; versioned: boolean; stages: Stage[] };
export type FileRef = { name: string; data: string };
export type MediaRef = { id:string; name:string; type:string; size:number };
export type Material = { id: string; title: string; description: string; kind: "text"|"link"|"file"|"video"|"pdf"|"mixed"; resources?: { kind:"video"|"pdf"|"file"; media:MediaRef }[]; links?:string[]; url?: string; file?: FileRef; media?:MediaRef; subtitles?:MediaRef; sectionId?:string; content?:string };
export type LearningSection = {id:string;title:string};
export type Notice = { id: string; title: string; body: string; at: string };
export type Remark = { id: string; field: string; body: string; response?: string; accepted?: boolean; revision: number };
export type Submission = { id: string; at: string; text: string; files: FileRef[]; outside: boolean; feedback?: string; accepted?: boolean };
export type Enrollment = { negotiation?: import("@/components/features/Agreement/model").Draft; id: string; applicantId: string; name: string; minor: boolean; terms: Terms; phase: "draft"|"review"|"changes"|"parent"|"sign"|"fund"|"active"|"finish"|"complete"|"cancelled"; revision: number; remarks: Remark[]; signatures: { employer?: string; seeker?: string }; signed?: Terms; funded: number; released: number; stage: number; deliveries: Record<string,Submission[]>; read: string[]; chat: {id:string; actor:Actor; text:string; at:string}[]; ratings: Partial<Record<"employer"|"seeker",{score:number;text:string}>>; completedAt?: string };
export type Course = { id: string; title: string; description: string; category: string; capacity: number; rejectedApplicantIds?:string[]; template: Terms; materials: Material[]; sections?:LearningSection[]; notices: Notice[]; applicants: {id:string;name:string;minor:boolean}[]; enrollments: Enrollment[]; demo: boolean };
export const uid = () => globalThis.crypto?.randomUUID?.() ?? Math.random().toString(36).slice(2);
export const now = () => new Date().toISOString();
export const day = (offset=0) => new Date(Date.now()+offset*86400000+12600000).toISOString().slice(0,10);
export const clone = <T>(v:T):T => JSON.parse(JSON.stringify(v));
export const blankStage = ():Stage => ({id:uid(),title:"",output:"",criteria:"",deadline:"",percent:0});
export const phaseLabel: Record<Enrollment["phase"],string> = {draft:"پیش‌نویس قرارداد",review:"در انتظار تأیید کارآموز",changes:"درخواست اصلاح",parent:"در انتظار تأیید والد",sign:"امضای توافق‌نامه",fund:"در انتظار تأمین کمک‌هزینه",active:"در حال کارآموزی",finish:"در انتظار تأیید پایان",complete:"پایان‌یافته",cancelled:"انصراف داده‌شده"};
export const paymentLabel:Record<Payment,string> = {unpaid:"بدون کمک‌هزینه",end:"پرداخت در پایان دوره",stages:"پرداخت به ازای هر مرحله"};
const validDate=(v:string)=> /^\d{4}-\d{2}-\d{2}$/.test(v)&&Number.isFinite(Date.parse(v))&&new Date(v).toISOString().slice(0,10)===v;
export function validateTerms(t:Terms):string {
  if(!t.title.trim()||!t.description.trim())return "عنوان و اهداف قرارداد را وارد کنید.";
  if(!validDate(t.start)||!validDate(t.end)||t.end<t.start)return "بازه شروع و پایان دوره معتبر نیست.";
  if(!Number.isInteger(t.hours)||t.hours<1||t.hours>168)return "ساعت هفتگی باید بین ۱ تا ۱۶۸ باشد.";
  if(t.payment!=="unpaid"&&(!Number.isSafeInteger(t.amount)||t.amount<=0))return "مبلغ کل کمک‌هزینه باید مثبت باشد.";
  if(t.payment==="stages"&&!t.versioned)return "پرداخت مرحله‌ای به نسخه‌بندی نیاز دارد.";
  if(t.versioned&&!t.stages.length)return "حداقل یک مرحله را وارد کنید.";
  for(const [i,s] of t.stages.entries()) {
    if(!s.title.trim()||!validDate(s.deadline)||(t.payment!=="unpaid"&&(!s.output.trim()||!s.criteria.trim())))return "اطلاعات مرحله "+(i+1).toLocaleString("fa")+" ناقص است.";
    if(s.deadline<t.start||s.deadline>t.end||(i>0&&s.deadline<t.stages[i-1].deadline))return "مهلت مرحله "+(i+1).toLocaleString("fa")+" خارج از ترتیب یا بازه دوره است.";
    if(t.payment!=="unpaid"&&(!Number.isInteger(s.percent)||s.percent<1||s.percent>100))return "سهم هر مرحله باید بین ۱ تا ۱۰۰ باشد.";
  }
  if(t.versioned&&t.payment!=="unpaid"&&t.stages.reduce((a,s)=>a+s.percent,0)!==100)return "مجموع سهم مراحل باید ۱۰۰ درصد باشد.";
  return "";
}
export function stagesOf(t:Terms):Stage[]{return t.versioned?t.stages:[{id:"final",title:"خروجی نهایی دوره",output:t.description,criteria:"تأیید تحقق اهداف دوره توسط کارفرما",deadline:t.end,percent:100}];}
export function addEnrollment(c:Course, applicantId:string) {
  const a=c.applicants.find(x=>x.id===applicantId);
  if(!a||c.enrollments.some(e=>e.applicantId===a.id&&e.phase!=="cancelled")||c.enrollments.filter(e=>e.phase!=="cancelled").length>=c.capacity)return null;
  const e:Enrollment={id:uid(),applicantId:a.id,name:a.name,minor:a.minor,terms:clone(c.template),phase:"review",revision:1,remarks:[],signatures:{},funded:0,released:0,stage:0,deliveries:{},read:[],chat:[],ratings:{}};
  c.enrollments.push(e);return e;
}
export function sendTerms(e:Enrollment, actor:Actor) {
  if(actor!=="employer"||!["draft","changes"].includes(e.phase))return "ارسال پیش‌نویس مجاز نیست.";
  const issue=validateTerms(e.terms);if(issue)return issue;
  if(e.remarks.some(r=>r.revision===e.revision&&(r.accepted===undefined||!r.response?.trim())))return "به همه درخواست‌های اصلاح پاسخ دهید.";
  e.revision++;e.signatures={};e.phase="review";return "";
}
export function requestChanges(e:Enrollment,actor:Actor,remarks:{field:string;body:string}[]) {
  if(!((actor==="seeker"&&e.phase==="review")||(actor==="parent"&&e.phase==="parent"))||!remarks.length||remarks.some(r=>!r.body.trim()))return false;
  e.remarks.push(...remarks.map(r=>({...r,id:uid(),revision:e.revision})));e.phase="changes";return true;
}
export function approveTerms(e:Enrollment,actor:Actor) {
  if(actor==="seeker"&&e.phase==="review"){e.phase=e.minor?"parent":"sign";return true;}
  if(actor==="parent"&&e.phase==="parent"){e.phase="sign";return true;}return false;
}
export function signTerms(e:Enrollment,actor:Actor) {
  if(e.phase!=="sign"||actor==="parent"||e.signatures[actor])return false;
  e.signatures[actor]=now();if(e.signatures.employer&&e.signatures.seeker){e.signed=clone(e.terms);e.phase=e.terms.payment==="unpaid"?"active":"fund";}return true;
}
export function fund(e:Enrollment,actor:Actor) {
  if(actor!=="employer"||e.phase!=="fund"||!e.signed)return false;
  e.funded=e.signed.amount;e.phase="active";return true;
}
export function submit(e:Enrollment,actor:Actor,text:string,files:FileRef[],outside:boolean) {
  if(actor!=="seeker"||e.phase!=="active"||!e.signed||day()<e.signed.start||(!text.trim()&&!files.length&&!outside))return false;
  const s=stagesOf(e.signed)[e.stage];if(!s)return false;
  const history=e.deliveries[s.id]??=[];if(history.length&&history.at(-1)?.accepted===undefined)return false;
  history.push({id:uid(),at:now(),text,files,outside});return true;
}
export function reviewDelivery(e:Enrollment,actor:Actor,accepted:boolean,feedback:string) {
  if(actor!=="employer"||e.phase!=="active"||!e.signed||(!accepted&&!feedback.trim()))return false;
  const stages=stagesOf(e.signed),s=stages[e.stage];if(!s)return false;
  const latest=e.deliveries[s.id]?.at(-1);if(!latest||latest.accepted!==undefined)return false;
  latest.accepted=accepted;latest.feedback=feedback;
  if(accepted){e.stage++;if(e.signed.payment==="stages")e.released=e.stage===stages.length?e.funded:Math.floor(e.funded*stages.slice(0,e.stage).reduce((a,v)=>a+v.percent,0)/100);if(e.stage===stages.length)e.phase="finish";}return true;
}
export function finish(e:Enrollment,actor:Actor) {
  if(actor!=="employer"||e.phase!=="finish"||!e.signed)return false;
  if(e.signed.payment==="end")e.released=e.funded;e.completedAt=now();e.phase="complete";return true;
}
export function hasFinalContract(e:Enrollment){return !!(e.signed&&e.signatures.employer&&e.signatures.seeker&&["fund","active","finish","complete"].includes(e.phase));}
export function needsAgreement(e:Enrollment){return ["draft","review","changes","parent","sign"].includes(e.phase);}
export function internshipRoute(role:"employer"|"seeker",courseId:string,enrollment:Enrollment){return hasFinalContract(enrollment)?"/"+role+"/internships/"+encodeURIComponent(courseId)+(role==="employer"?"/"+encodeURIComponent(enrollment.id):""):"/"+role+"/agreements/internship/"+encodeURIComponent(courseId)+"/"+encodeURIComponent(enrollment.id);}
export function progress(e:Enrollment){return Math.round(e.stage/stagesOf(e.signed??e.terms).length*100);}
export function demoCourses(role:"employer"|"seeker"):Course[]{
  return ["طراحی تجربه کاربری","توسعه فرانت‌اند"].map((title,i)=>{
    const start=day(-2),end=day(28);
    const t:Terms={title,description:i?"تمرین ساخت رابط واکنش‌گرا با React":"یادگیری طراحی محصول از تحقیق تا نمونه اولیه",start,end,hours:12,payment:i?"unpaid":"stages",amount:i?0:6000000,versioned:true,stages:[{id:"one",title:"آشنایی و تمرین اولیه",output:"فایل تمرین و گزارش کوتاه",criteria:"اجرای صحیح تمرین و رعایت نکات آموزش",deadline:day(7),percent:i?0:40},{id:"two",title:"پروژه پایانی",output:"پروژه کامل و مستندات",criteria:"انطباق با اهداف و کیفیت خروجی",deadline:end,percent:i?0:60}]};
    const c:Course={id:"demo-"+i,title,category:i?"برنامه‌نویسی":"طراحی محصول",description:t.description,capacity:4,template:t,sections:[{id:"general",title:"آشنایی با دوره"},{id:"practice-section",title:"تمرین و اجرای پروژه"}],materials:[{id:"intro",title:"راهنمای شروع دوره",description:"با مسیر یادگیری و شیوه تحویل تمرین‌ها آشنا شوید.",kind:"text",sectionId:"general",content:"## از کجا شروع کنیم؟\nاهداف دوره را در قرارداد خود مرور کنید. همه درس‌ها از ابتدای دوره در دسترس هستند.\n## روش استفاده از آموزش‌ها\n- درسنامه را مطالعه کنید.\n- تمرین مربوطه را انجام دهید.\n- خروجی را همراه با توضیح کوتاه در بخش تمرین‌ها تحویل دهید.\n**نکته:** اگر در طول مسیر سوالی داشتید، از گفت‌وگوی خصوصی با کارفرما استفاده کنید."},{id:"practice",title:"تمرین عملی",description:"یک نمونه کوچک بر اساس معیارهای مرحله اول بسازید.",kind:"text",sectionId:"practice-section",content:"## مراحل انجام تمرین\n- معیارهای پذیرش مرحله اول را مرور کنید.\n- فایل تمرین را آماده کنید.\n- خروجی و گزارش کوتاه روش انجام را برای بررسی ارسال کنید.\n## تحویل\nدر بخش تمرین‌ها و پیشرفت، فایل و توضیحات خود را ثبت کنید."}],notices:[{id:"welcome",title:"به دوره خوش آمدید",body:"همه منابع آموزشی در دسترس شما هستند. پرسش‌های خود را در گفت‌وگوی خصوصی مطرح کنید.",at:now()}],applicants:role==="employer"?[{id:"a",name:"آرمان رضایی (نمونه)",minor:false},{id:"b",name:"نیلوفر احمدی (نمونه)",minor:true},{id:"c",name:"سارا محمدی (نمونه)",minor:false}]:[{id:"self",name:"کارآموز نمونه",minor:i===1}],enrollments:[],demo:true};
    const e=addEnrollment(c,c.applicants[0].id)!;e.id="demo-enrollment-"+i;
    if(i===0){approveTerms(e,"seeker");signTerms(e,"employer");signTerms(e,"seeker");fund(e,"employer");}
    return c;
  });
}
