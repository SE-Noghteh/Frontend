import { SectionCard } from "@/components/ui/SectionCard";
import { ButtonLink } from "@/components/ui/Button";
import { formatToman, formatJalaliDate } from "@/utils/formatToman";
import type { SettlementPreview } from "@/services/Collaboration/settlementPreview";
export interface PreviewPayout {id:string;title:string;to:string;preview:SettlementPreview}
/** Isolated display ledger; never modifies balances or produces a bank receipt. */
export function PreviewPayouts({items,title="مبالغ همکاری‌های تأییدشده"}:{items:PreviewPayout[];title?:string}) {
  const payments=items.filter(item=>!item.preview.unpaid&&item.preview.amount>0);
  if(!payments.length)return null;
  return <SectionCard title={title}><div className="flex flex-col gap-3"><p className="text-caption text-text-secondary">مبالغ زیر تا تأیید واریز در موجودی کیف پول محاسبه نمی‌شوند.</p><p className="font-bold text-green-2">جمع مبالغ در انتظار واریز: {formatToman(payments.reduce((sum,item)=>sum+item.preview.amount,0))}</p>{payments.map(item=><article key={item.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border-soft p-3"><div className="min-w-0"><p className="break-words text-label font-bold">{item.title}</p><p className="text-caption text-text-secondary">{formatJalaliDate(item.preview.at)} · در انتظار تأیید واریز</p></div><span className="font-bold text-green-2">{formatToman(item.preview.amount)}</span><ButtonLink to={item.to} size="sm" variant="secondary">مشاهده همکاری</ButtonLink></article>)}</div></SectionCard>;
}
