import { useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Wallet, ShieldCheck, Check, RefreshCcw, FileText, Plus, Info, ArrowLeftRight, ChevronLeft } from "lucide-react";
import { PageHeader } from "@/components/shared/PageHeader/PageHeader";
import { Button } from "@/components/ui/Button";
import { ParentTopUpDialog } from "./ParentTopUpDialog";
import { WithdrawDialog } from "./ParentBankDialogs";
import { loadFinance, storeFinance, topUp, withdraw, addAccount, type ParentFinanceState } from "./parentFinanceModel";
import { useToastStore } from "@/store/ui/useToastStore";
import { formatToman } from "@/utils/formatToman";
import { formatAmount, formatFinanceDate, transactionLabels } from "@/utils/mockFinance";
import { cn } from "@/utils/cn";
import type { WalletTransaction, MockBankCard } from "@/types/Employer/finance";


type Tab = "transactions" | "invoices" | "cards";
const tabs: {id:Tab; label:string}[] = [{id:"transactions",label:"تراکنش‌ها"},{id:"invoices",label:"فاکتورها"},{id:"cards",label:"کارت‌ها"}];
const filters = ["همه","شارژ و برداشت","امانت","آزادسازی","عودت"] as const;
type Filter = typeof filters[number];
const surface = "rounded-2xl bg-white p-4 shadow-sm sm:p-5";
const masked = (card:MockBankCard) => `•••• •••• •••• ${card.last4.replace(/\d/g,d=>"۰۱۲۳۴۵۶۷۸۹"[Number(d)])}`;
function matches(t:WalletTransaction, f:Filter) { return f==="همه" || (f==="شارژ و برداشت" && ["opening","top-up","withdrawal"].includes(t.kind)) || (f==="امانت" && t.kind==="escrow") || (f==="آزادسازی" && t.kind==="release") || (f==="عودت" && t.kind==="refund"); }
function Pill({selected,onClick,children}:{selected:boolean;onClick:()=>void;children:string}) {return <button type="button" aria-pressed={selected} onClick={onClick} className={cn("rounded-lg border px-3 py-2.5 text-caption font-medium transition-colors",selected?"border-green-2 bg-green-2 text-white":"border-border-soft bg-white text-text-primary hover:bg-green-7")}>{children}</button>;}
function TransactionBadge({item}:{item:WalletTransaction}) {const color=item.kind==="escrow"?"bg-warning-soft text-warning":item.kind==="top-up"||item.kind==="release"?"bg-success-soft text-success":item.kind==="withdrawal"?"border border-border-soft text-text-secondary":"bg-ocean-8 text-blue";return <span className={cn("inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-caption",color)}><Info size={12}/>{transactionLabels[item.kind]}</span>;}
function BankCards({cards}:{cards:readonly MockBankCard[]}) {return cards.length?<div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-[repeat(3,minmax(0,1fr))]">{cards.map(card=><article key={card.id} className={cn("flex min-h-36 min-w-0 flex-col justify-between rounded-2xl p-4 shadow-sm",card.isDefault?"bg-green-2 text-white":"bg-green-7 text-text-primary")}><div className="flex items-center justify-between gap-2 text-label font-bold"><span>{card.bank}</span>{card.isDefault&&<span className="rounded-md bg-green-7 px-2 py-1 text-caption text-green-2">پیش‌فرض</span>}</div><strong dir="ltr" className="text-end text-label tracking-wide">{masked(card)}</strong><p className="truncate text-caption opacity-80">{card.holder === "دارنده نمونه" ? "دارنده کارت" : card.holder}</p></article>)}</div>:<p className="text-caption text-text-secondary">کارت بانکی ثبت نشده است.</p>;}
function EmptyState({message,onTopUp}:{message:string;onTopUp?:()=>void}) {return <section className={`${surface} flex min-h-60 flex-col items-center justify-center gap-4 text-center`}><span className="grid size-16 place-items-center rounded-xl bg-green-7 text-green-2"><FileText size={28}/></span><h2 className="font-bold">{message}</h2>{onTopUp&&<><p className="text-caption text-text-secondary">برای افزودن موجودی، کیف پول خود را شارژ کنید.</p><Button startIcon={<Plus size={16}/>} onClick={onTopUp}>شارژ کیف پول</Button></>}</section>;}
function printReceipt(item:WalletTransaction) {
  // Native browser print / Save as PDF. No new dependency or actual bank receipt.
  const popup=window.open("","_blank","width=750,height=700");if(!popup)return false;
  popup.opener=null;const doc=popup.document;doc.title="رسید نمونه";doc.documentElement.lang="fa";doc.documentElement.dir="rtl";doc.body.style.cssText="font-family:Tahoma,Arial,sans-serif;padding:36px;color:#1c3252;line-height:2";
  const h=doc.createElement("h1");h.textContent="رسید مالی نمونه";doc.body.append(h);
  [item.description,`مبلغ: ${formatToman(Math.abs(item.amount))}`,`تاریخ: ${formatFinanceDate(item.createdAt)}`,`شماره تراکنش: ${item.id}`,`مانده پس از تراکنش: ${formatToman(item.balanceAfter)}`,"این رسید صرفاً برای نمایش آزمایشی است و ارزش مالی یا بانکی ندارد."].forEach(value=>{const p=doc.createElement("p");p.textContent=value;doc.body.append(p);});popup.focus();popup.print();return true;
}
function TransactionDetail({item,onBack,onReceipt}:{item:WalletTransaction;onBack:()=>void;onReceipt:()=>void}) {
  const escrow=item.kind==="escrow";const pending=item.status==="pending";
  const steps=escrow?[{title:"ثبت تأمین",subtitle:formatFinanceDate(item.createdAt),state:"انجام شد"},{title:"در امانت",subtitle:"تا تأیید تحویل",state:pending?"اکنون":"انجام شد"},{title:"تأیید تحویل",subtitle:"در انتظار تأیید برای همکاری فعال",state:pending?"در انتظار":"—"},{title:"تسویه امانت",subtitle:"آزادسازی یا عودت",state:pending?"در انتظار":"انجام شد"}]:[{title:"ثبت تراکنش",subtitle:formatFinanceDate(item.createdAt),state:"انجام شد"},{title:pending?"در انتظار بررسی":"ثبت در تاریخچه",subtitle:pending?"در انتظار پردازش":"ثبت شده در تاریخچه",state:pending?"در انتظار":"انجام شد"}];
  return <><PageHeader breadcrumb={[{label:"مالی",to:"/parent/dashboard?tab=wallet"},{label:"جزئیات تراکنش"}]} title="جزئیات تراکنش" subtitle={item.description} action={<Button variant="secondary" onClick={onReceipt}>دریافت رسید</Button>}/><div className="grid items-start gap-4 lg:grid-cols-2"><section className={surface}><h2 className="mb-5 flex items-center gap-2 text-card-title font-bold"><FileText size={20}/>خلاصه پرداخت</h2><dl className="flex flex-col gap-4 text-label">{[["مبلغ تراکنش",formatToman(Math.abs(item.amount))],["پرداخت از / به",item.reference??"کیف پول"],["شماره تراکنش",item.id],["وضعیت",pending?"در انتظار":"انجام شد"],["مانده پس از تراکنش",formatToman(item.balanceAfter)]].map(([label,value])=><div key={label} className="flex flex-wrap justify-between gap-2"><dt className="text-text-secondary">{label}</dt><dd className="break-all font-bold">{value}</dd></div>)}</dl>{item.note && item.note !== "تراکنش نمونه؛ بدون انتقال وجه واقعی." && <p className="mt-4 text-caption text-text-secondary">{item.note}</p>}</section><section className={surface}><h2 className="mb-4 flex items-center gap-2 text-card-title font-bold"><ArrowLeftRight size={20}/>مسیر پول</h2><div className="flex flex-col gap-3">{steps.map(step=><div key={step.title} className="flex items-center justify-between gap-3 rounded-2xl border border-border-soft p-4"><div><strong className="text-label">{step.title}</strong><p className="mt-1 text-caption text-text-secondary">{step.subtitle}</p></div><span className={cn("rounded-full px-2 py-1 text-caption",step.state==="انجام شد"?"bg-success-soft text-success":step.state==="اکنون"?"bg-ocean-8 text-blue":"border border-border-soft text-text-secondary")}>{step.state}</span></div>)}</div></section></div><Button variant="secondary" onClick={onBack}>بازگشت به مالی</Button></>;
}
export function ParentFinance({parentId}:{parentId:number}) {
  const [params,setParams]=useSearchParams();
  const [state,setState]=useState(()=>loadFinance(parentId));
  const latest=useRef(state);
  const commit=(next:ParentFinanceState|null)=>{if(!next)return false;latest.current=next;setState(next);storeFinance(parentId,next);return true;};
  const {balance,transactions,cards,accounts}=state;
  const toast=useToastStore(s=>s.showToast);
  const [tab,setTab]=useState<Tab>("transactions");const [filter,setFilter]=useState<Filter>("همه");const [modal,setModal]=useState<"topup"|"withdraw"|null>(null);
  const nextId=()=>`sample-${crypto.randomUUID()}`;
  const selected=transactions.find(t=>t.id===params.get("transaction"));const empty=params.get("state")==="empty";
  const close=()=>setModal(null);const openTopUp=()=>setModal("topup");
  const invoices=transactions.filter(t=>["release","escrow"].includes(t.kind));
  const escrow=transactions.filter(t=>t.kind==="escrow"&&t.status==="pending");const total=(items:WalletTransaction[])=>items.reduce((n,t)=>n+Math.abs(t.amount),0);
  const stats=[{label:"موجودی کیف پول",value:balance,detail:"قابل برداشت",icon:Wallet,bg:"bg-[#D1D6DD]",stroke:"#455B76"},{label:"در امانت",value:total(escrow),detail:`${formatAmount(escrow.length)} همکاری`,icon:ShieldCheck,bg:"bg-[#D8E5EB]",stroke:"#36617A"},{label:"درآمد واریزشده فرزندان",value:total(transactions.filter(t=>t.kind==="release")),detail:"همکاری‌های تمام‌شده",icon:Check,bg:"bg-[#D1DEB7]",stroke:"#6B8056"},{label:"عودت‌شده",value:total(transactions.filter(t=>t.kind==="refund")),detail:`${formatAmount(transactions.filter(t=>t.kind==="refund").length)} مورد`,icon:RefreshCcw,bg:"bg-[#E0E8CF]",stroke:"#6B8056"}];
  function receipt(t:WalletTransaction){if(!printReceipt(t))toast({tone:"error",title:"پنجره رسید باز نشد",description:"اجازه باز شدن پنجره را بررسی کنید."});}
  return <div dir="rtl" className="flex min-w-0 flex-col gap-5">
    {selected?<><TransactionDetail item={selected} onBack={()=>setParams({tab:"wallet"})} onReceipt={()=>receipt(selected)}/></>:<>
      <PageHeader breadcrumb={[{label:"مالی"},{label:empty?"خالی":tabs.find(t=>t.id===tab)?.label??"تراکنش‌ها"}]} title="مالی" subtitle="کیف پول، درآمد فرزندان، امانت‌ها و فاکتورها" action={<div className="flex flex-wrap gap-2">{!empty&&<Button variant="secondary" onClick={()=>setModal("withdraw")}>برداشت</Button>}<Button startIcon={<Plus size={17}/>} onClick={openTopUp}>شارژ کیف پول</Button></div>}/>

      {empty?<EmptyState message="هنوز تراکنشی ندارید" onTopUp={openTopUp}/>:<>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">{stats.map(({label,value,detail,icon:Icon,bg,stroke})=><article key={label} className={cn("flex min-h-36 min-w-0 flex-col justify-between gap-4 rounded-2xl p-4",bg)}><div className="flex items-center justify-between gap-2"><h2 className="text-caption font-bold">{label}</h2><span className="grid size-9 shrink-0 place-items-center rounded-xl bg-white" style={{color:stroke}}><Icon size={19}/></span></div><strong className="break-words text-xl font-bold sm:text-2xl">{formatAmount(value)}</strong><div className="flex items-end justify-between gap-2"><span className="text-caption text-text-secondary">{detail}</span><svg aria-hidden="true" viewBox="0 0 90 26" className="h-7 w-20 shrink-0" fill="none"><path d="M2 24 L19 16 L35 20 L51 8 L69 12 L88 2" stroke={stroke} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"/></svg></div></article>)}</div>
      <nav aria-label="بخش مالی" className="flex flex-wrap gap-1.5">{tabs.map(t=><Pill key={t.id} selected={tab===t.id} onClick={()=>setTab(t.id)}>{t.label}</Pill>)}</nav>
      {tab==="transactions"&&<>
        <div className="flex flex-wrap gap-1.5">{filters.map(f=><Pill key={f} selected={filter===f} onClick={()=>setFilter(f)}>{f}</Pill>)}</div>
        {!transactions.some(t=>matches(t,filter))&&<EmptyState message="تراکنشی در این دسته وجود ندارد"/>}
        {transactions.filter(t=>matches(t,filter)).map(t=><article key={t.id} className={`${surface} flex min-w-0 flex-col gap-3`}><div className="flex flex-wrap items-center gap-2"><TransactionBadge item={t}/><h3 className="min-w-0 break-words text-label font-bold">{t.description}</h3>{t.status==="pending"&&<span className="text-caption text-text-secondary">در انتظار</span>}</div>{t.reference&&<p className="text-caption text-text-secondary">{t.reference}</p>}<div className="flex flex-wrap items-center justify-between gap-3"><Button variant="secondary" size="sm" className="min-w-32" endIcon={<ChevronLeft size={14}/>} onClick={()=>setParams({tab:"wallet",transaction:t.id})}>جزئیات</Button><div className="flex flex-wrap items-center gap-3"><strong className={cn("text-label",t.amount>0&&t.kind!=="escrow"?"text-success":"text-text-primary")} dir="rtl">{t.kind==="escrow"?"":t.amount>0?"+":"−"}{formatToman(Math.abs(t.amount))}</strong><span className="text-caption text-text-secondary">{formatFinanceDate(t.createdAt)}</span></div></div></article>)}
      </>}
      {tab==="invoices"&&<>{invoices.length===0&&<EmptyState message="هنوز فاکتوری ندارید"/>}{invoices.map(t=><article key={t.id} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border-soft bg-white p-4"><div className="flex min-w-0 items-center gap-3"><span className="grid size-10 shrink-0 place-items-center rounded-xl bg-green-7 text-green-2"><FileText size={19}/></span><div className="min-w-0"><h3 className="break-words text-label font-bold">فاکتور {t.description}</h3><p className="mt-1 text-caption text-text-secondary">{formatFinanceDate(t.createdAt)} · {formatToman(Math.abs(t.amount))}</p></div></div><Button size="sm" variant="secondary" onClick={()=>receipt(t)}>چاپ / PDF</Button></article>)}</>}
      {tab==="cards"&&<BankCards cards={cards}/>}
      </>}
    </>}
    <ParentTopUpDialog isOpen={modal==="topup"} onClose={close} onTopUp={amount=>{const next=topUp(latest.current,amount,nextId(),new Date().toISOString());if(!next||!commit(next))return null;if(empty)setParams({tab:"wallet"});return next.balance;}}/>
    {modal==="withdraw"&&<WithdrawDialog onClose={close} balance={balance} accounts={accounts} withdraw={(amount,id)=>commit(withdraw(latest.current,amount,id,nextId(),new Date().toISOString()))} add={account=>commit(addAccount(latest.current,{...account,id:nextId()}))}/>}

  </div>;
}
