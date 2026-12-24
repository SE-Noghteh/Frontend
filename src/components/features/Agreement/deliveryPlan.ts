import { isValidISODate } from "@/utils/dateValidation";
export type DeliveryItem = { title: string; output: string; criteria: string; deadline: string; percent: number };
export const emptyItem = (): DeliveryItem => ({title:"",output:"",criteria:"",deadline:"",percent:0});
// Existing API accepts textual deliverables. Keep each entry readable and reversible.
const labels = ["عنوان", "خروجی", "معیار تأیید", "مهلت", "سهم درصدی"];
const generalPrefix = "خروجی کلی پروژه: ";
const planLines = (text: string) => text.split(/\n+/).filter(v => v.trim() && !v.startsWith(generalPrefix));
export function generalOutput(text: string): string {
  if (!hasDeliveryPlan(text)) return text;
  const line = text.split("\n").find(v => v.startsWith(generalPrefix));
  if (!line) return "";
  try { const value: unknown = JSON.parse(line.slice(generalPrefix.length)); return typeof value === "string" ? value : ""; } catch { return ""; }
}
export function encodePlan(items: DeliveryItem[], general = "") { return (general ? generalPrefix + JSON.stringify(general) + "\n" : "") + items.map(m => [m.title,m.output,m.criteria,m.deadline,String(m.percent)].map((v,i)=>labels[i]+": "+v.replace(/\s+/g," ").replace(/｜/g,"| ")).join(" ｜ ")).join("\n"); }
export function decodePlan(text: string): DeliveryItem[] { return planLines(text).map(line=>{const parts=line.split(" ｜ "); if(parts.length!==5 || !parts.every((p,i)=>p.startsWith(labels[i]+": "))) return {...emptyItem(),output:line}; const [title,output,criteria,deadline,percent]=parts.map((p,i)=>p.slice(labels[i].length+2)); return {title,output,criteria,deadline,percent:Number(percent)||0};}); }
export function planError(items: DeliveryItem[],start="",end="") { if(!items.length)return "حداقل یک مرحله تحویل تعریف کنید."; for(const [i,m] of items.entries()){if(!m.title.trim()||!m.output.trim()||!m.criteria.trim()||!isValidISODate(m.deadline)||!Number.isInteger(m.percent)||m.percent<=0||m.percent>100)return `اطلاعات مرحله ${i+1} را کامل کنید.`; if((start&&m.deadline<start)||(end&&m.deadline>end)||(i>0&&m.deadline<items[i-1].deadline))return "مهلت مراحل باید مرتب و در بازه همکاری باشد.";} return items.reduce((a,m)=>a+m.percent,0)===100?"":"مجموع سهم مراحل باید ۱۰۰ درصد باشد."; }

export function hasDeliveryPlan(text: string): boolean {
  const lines=planLines(text);
  return lines.length>0 && lines.every(line=>{const parts=line.split(" ｜ ");return parts.length===5&&parts.every((p,i)=>p.startsWith(labels[i]+": "));});
}
