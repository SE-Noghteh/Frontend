export type Role = "employer" | "seeker";
export type Payment = "upfront" | "end" | "milestones";
export type Terms = { amount: number; start: string; end: string; payment: Payment };
export type Milestone = { id: string; title: string; output: string; deadline: string; percent: number; status: "pending" | "submitted" | "revision" | "approved"; files: string[]; feedback: string };
export type Comment = { field: string; text: string; revision: number };
export type Draft = { title: string; terms: Terms; milestones: Milestone[]; stage: 0 | 1 | 2 | 3; turn: Role | "parent"; revision: number; comments: Comment[]; signed: Record<Role, boolean>; parentRequired: boolean; parentSigned: boolean; parentApprovals?: [boolean, boolean]; parentFeedback?: string; funded: boolean; ratings: Partial<Record<Role, { score: number; text: string }>> };
export const paymentLabels: Record<Payment,string> = { upfront:"کل مبلغ در شروع کار", end:"کل مبلغ پس از تحویل نهایی", milestones:"پرداخت مرحله‌ای" };
export const fa = (n: number) => n.toLocaleString("fa-IR");
export const today = () => new Intl.DateTimeFormat("en-CA",{timeZone:"Asia/Tehran",year:"numeric",month:"2-digit",day:"2-digit"}).format(new Date());
export function addDays(date: string, days: number) { const d = new Date(date+"T12:00:00Z"); d.setUTCDate(d.getUTCDate()+days); return d.toISOString().slice(0,10); }
export function newMilestone(deadline: string, title = "", output = "", percent = 0): Milestone { return {id:crypto.randomUUID(),title,output,deadline,percent,status:"pending",files:[],feedback:""}; }
export function makeDraft(seed?: {title:string; amount?:number; start?:string; end?:string; deliverables?:string; parentRequired?:boolean; payment?:Payment}): Draft {
  const valid = (v?:string) => v && /^\d{4}-\d{2}-\d{2}$/.test(v.slice(0,10)) && Number.isFinite(Date.parse(v)) ? v.slice(0,10) : undefined;
  const start = valid(seed?.start) ?? today(), end = valid(seed?.end) ?? addDays(start,21);
  const items = seed ? (seed.deliverables ?? "").split(/\n+/).map(s=>s.trim()).filter(Boolean) : ["طرح اولیه و ساختار صفحات","طراحی رابط و نسخه قابل بررسی","فایل‌های نهایی و مستندات تحویل"];
  const count = items.length || 1;
  const milestones = (items.length ? items : [""]).map((output,i)=>newMilestone(end,seed ? (output ? "تحویل "+fa(i+1) : "") : ["پیش‌طرح","نسخه اصلی","تحویل نهایی"][i],output,i===count-1?100-Math.floor(100/count)*(count-1):Math.floor(100/count)));
  return {title:seed?.title ?? "طراحی رابط کاربری فروشگاه آنلاین",terms:{amount:seed?.amount ?? 12000000,start,end,payment:seed?.payment??"milestones"},milestones,stage:0,turn:"employer",revision:1,comments:[],signed:{employer:false,seeker:false},parentRequired:seed?.parentRequired??false,parentSigned:false,parentApprovals:[false,false],funded:false,ratings:{}};
}
export function validation(d: Draft): string {
  if (!Number.isSafeInteger(d.terms.amount) || d.terms.amount<=0) return "مبلغ قرارداد باید عددی صحیح و مثبت باشد.";
  if (!d.terms.start || !d.terms.end || d.terms.end<d.terms.start) return "بازه زمانی قرارداد معتبر نیست.";
  if (d.stage===1) {
    if (!d.milestones.length) return "حداقل یک نسخه اضافه کنید.";
    for (const [i,m] of d.milestones.entries()) { const issue=milestoneIssues(d,m,i); if(issue.length) return `نسخه ${fa(i+1)}: ${issue[0]}`; }
    if(d.terms.payment==="milestones" && d.milestones.reduce((s,m)=>s+m.percent,0)!==100) return "مجموع سهم پرداخت نسخه‌ها باید دقیقاً ۱۰۰٪ باشد.";
  }
  return "";
}
export function released(d: Draft) {
  if(!d.funded) return 0;
  if(d.terms.payment==="upfront") return d.terms.amount;
  const all=d.milestones.every(m=>m.status==="approved");
  if(d.terms.payment==="end") return all?d.terms.amount:0;
  let previous=0, total=0;
  for(const m of d.milestones){const next=previous+m.percent; if(m.status==="approved") total+=Math.floor(d.terms.amount*next/100)-Math.floor(d.terms.amount*previous/100); previous=next;}
  return total;
}
export function isNegotiating(status?: string) { return status==="awaiting_job_seeker_approval"||status==="awaiting_parent_approval"; }

export function milestoneIssues(d:Draft,m:Milestone,i:number):string[] {
 const issues:string[]=[];
 if(!m.title.trim()) issues.push("عنوان نسخه را وارد کنید.");
 if(!m.output.trim()) issues.push("شرح خروجی را وارد کنید.");
 if(!m.deadline || m.deadline<d.terms.start || m.deadline>d.terms.end) issues.push("مهلت تحویل باید در بازه قرارداد باشد.");
 else if(i>0 && m.deadline<d.milestones[i-1].deadline) issues.push("مهلت تحویل نباید قبل از نسخه قبلی باشد.");
 if(d.terms.payment==="milestones" && (!Number.isInteger(m.percent)||m.percent<=0||m.percent>100)) issues.push("سهم پرداخت باید عدد صحیح بین ۱ تا ۱۰۰ باشد.");
 return issues;
}
