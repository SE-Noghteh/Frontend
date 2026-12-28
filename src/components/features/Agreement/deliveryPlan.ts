import { isValidISODate } from "@/utils/dateValidation";
export type DeliveryItem = { title: string; output: string; criteria: string; deadline: string; percent: number; stageId?: string };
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
const stageIdPrefix = "stage_id: ";
function isPlanLine(parts: string[]) {
  return (parts.length === 5 || (parts.length === 6 && parts[5].startsWith(stageIdPrefix))) &&
    parts.slice(0, 5).every((part, index) => part.startsWith(labels[index] + ": "));
}
export function encodePlan(items: DeliveryItem[], general = "") { return (general ? generalPrefix + JSON.stringify(general) + "\n" : "") + items.map(m => [m.title,m.output,m.criteria,m.deadline,String(m.percent)].map((v,i)=>labels[i]+": "+v.replace(/\s+/g," ").replace(/｜/g,"| ")).concat(m.stageId ? [stageIdPrefix + m.stageId] : []).join(" ｜ ")).join("\n"); }
export function decodePlan(text: string): DeliveryItem[] { return planLines(text).map(line=>{const parts=line.split(" ｜ "); if(!isPlanLine(parts)) return {...emptyItem(),output:line}; const [title,output,criteria,deadline,percent]=parts.slice(0,5).map((p,i)=>p.slice(labels[i].length+2)); return {title,output,criteria,deadline,percent:Number(percent)||0,stageId:parts[5]?.slice(stageIdPrefix.length)};}); }
export function deliveryFieldErrors(item: DeliveryItem, { start = "", end = "", previous = "", paid = true, work = false } = {}) {
  const title = item.title.trim();
  const output = item.output.trim();
  const criteria = item.criteria.trim();
  return {
    title: !title ? "عنوان نسخه را وارد کنید." : work && [...title].length > 200 ? "عنوان نسخه حداکثر ۲۰۰ نویسه است." : undefined,
    output: !output ? "خروجی مورد انتظار این نسخه را وارد کنید." : work && [...output].length > 5000 ? "شرح خروجی حداکثر ۵٬۰۰۰ نویسه است." : undefined,
    criteria: !criteria ? "معیار تأیید این نسخه را وارد کنید." : work && [...criteria].length > 5000 ? "معیار تأیید حداکثر ۵٬۰۰۰ نویسه است." : undefined,
    deadline: !isValidISODate(item.deadline) ? "مهلت تحویل نسخه را انتخاب کنید."
      : item.deadline < start || (end && item.deadline > end) ? "مهلت تحویل باید در بازه همکاری باشد."
      : item.deadline < previous ? "مهلت این نسخه نباید پیش از مهلت نسخه قبلی باشد." : undefined,
    percent: paid && (!Number.isInteger(item.percent) || item.percent < 1 || item.percent > 100)
      ? "سهم نسخه باید عدد صحیح بین ۱ تا ۱۰۰ باشد." : undefined,
  };
}

export function planError(items: DeliveryItem[], start = "", end = "") {
  if (!items.length) return "حداقل یک مرحله تحویل تعریف کنید.";
  for (const [index, item] of items.entries()) {
    const issue = Object.values(deliveryFieldErrors(item, { start, end, previous: items[index - 1]?.deadline, work: true })).find(Boolean);
    if (issue) return issue;
  }
  return items.reduce((total, item) => total + item.percent, 0) === 100 ? "" : "مجموع سهم مراحل باید ۱۰۰ درصد باشد.";
}

export function hasDeliveryPlan(text: string): boolean {
  const lines=planLines(text);
  return lines.length>0 && lines.every(line=>{const parts=line.split(" ｜ ");return isPlanLine(parts);});
}
