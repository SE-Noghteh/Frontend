import { useState } from "react";
import { useQueries,useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { Wallet, ShieldCheck, ArrowLeftRight, CreditCard, FileText, Plus, RefreshCcw, ChevronLeft } from "lucide-react";
import { PageHeader } from "@/components/shared/PageHeader/PageHeader";
import { Button } from "@/components/ui/Button";
import { TabPills } from "@/components/ui/TabPills";
import { WalletBankPanel, WalletEmpty, WalletEntry, WalletStats, WalletViewTabs, type WalletStat } from "@/components/features/Wallet/WalletUI";
import { FinanceDetailsDialog, WalletAmountDialog, type FinanceDetails } from "@/components/features/Wallet/WalletDialogs";
import { AddDestinationDialog, destinationNumber } from "@/components/features/SeekerWallet/WalletDialogs";
import type { Destination } from "@/components/features/SeekerWallet/model";
import "@/components/features/Wallet/wallet.css";
import { getPublicationQuote } from "@/services/Employer/postingApi";
import { listWork,getWork,workKey,workToken,workLabel } from "@/services/Collaboration/workApi";
import { formatJalaliDate, formatToman } from "@/utils/formatToman";
import { listSeekerAgreements } from "@/services/Seeker/seekerCollaborationApi";
import { getSchedule } from "@/services/Employer/agreementWorkflowApi";
import { getWorkflow } from "@/services/Seeker/seekerCollaborationApi";
import { getEmployerAgreements } from "@/services/Employer/agreementApi";
type Role="employer"|"seeker";
type View = "transactions" | "invoices" | "cards";
type Filter = "all" | "released" | "held" | "withdrawals" | "publication" | "refund";
const views = [
  { value: "transactions", label: "تراکنش‌ها" },
  { value: "invoices", label: "فاکتورها" },
  { value: "cards", label: "کارت‌ها" },
] satisfies { value: View; label: string }[];

const money = (amount?: number) => typeof amount === "number" ? formatToman(amount) : "—";
const number = new Intl.NumberFormat("fa-IR");
const supportPath = (role: Role) => `/${role}/tickets?category=wallet`;

type LocalEntry = {
  id: string;
  kind: "topup" | "withdraw";
  amount: number;
  balanceAfter: number;
  date: string;
  destination?: Destination;
};

export default function RealWalletPage({ role }: { role: Role }) {
  const token = workToken(role);
  return <WalletContent key={`${role}:${token ?? ""}`} role={role} token={token} />;
}

function WalletContent({ role, token }: { role: Role; token: ReturnType<typeof workToken> }) {
 const quote=useQuery({queryKey:["publication-wallet",role,token],queryFn:()=>getPublicationQuote(token??undefined),enabled:!!token&&role==="employer",retry:false,refetchInterval:10000});
 const q=useQuery({queryKey:workKey(role,"collaborations"),queryFn:()=>listWork(role,"collaborations"),enabled:!!token,retry:false,refetchInterval:10000});
 const details=useQueries({queries:(q.data??[]).map(x=>({queryKey:[...workKey(role,"collaborations"),x.id],queryFn:()=>getWork(role,"collaborations",x.id),retry:false,refetchInterval:10000}))});
 const internships=useQuery({queryKey:["wallet-internships",role,token],queryFn:async()=>role==="employer"?(await getEmployerAgreements()).filter(a=>a.opportunityType==="internship").map(a=>({id:a.id,adId:a.adId,title:a.title,status:a.status,schedule:a.paymentSchedule})):(await listSeekerAgreements()).filter(a=>a.opportunity_type==="internship").map(a=>({id:String(a.id),adId:String(a.job_posting_id),title:a.title,status:a.status,schedule:a.payment_schedule})),enabled:!!token,retry:false,refetchInterval:15000});
 const internshipSchedules=useQueries({queries:(internships.data??[]).map(a=>({queryKey:["wallet-internship-schedule",role,token,a.id],queryFn:async()=>role==="employer"?getSchedule(a.id):(await getWorkflow(a.id,true)).schedule.data,retry:false}))});

 const employer = role === "employer";
 const [view, setView] = useState<View>("transactions");
 const [filter, setFilter] = useState<Filter>("all");
 const [modal, setModal] = useState<"withdraw" | "topup" | "card" | "withdraw-card" | null>(null);
 const [destinations, setDestinations] = useState<Destination[]>([]);
 const [withdrawDraft, setWithdrawDraft] = useState("");
 const [localEntries, setLocalEntries] = useState<LocalEntry[]>([]);
 const [detail, setDetail] = useState<FinanceDetails | null>(null);
 const [notice, setNotice] = useState("");
 const demoBalance = localEntries[0]?.balanceAfter ?? 0;

 function sum(field: "held_toman" | "released_toman") {
   if (!q.isSuccess || !details.every(result => result.isSuccess && typeof result.data?.[field] === "number")) {
     return undefined;
   }
   return details.reduce((total, result) => total + (result.data?.[field] ?? 0), 0);
 }

 function addOperation(amount: number, destination?: Destination) {
   const kind = destination ? "withdraw" : "topup";
   const balanceAfter = demoBalance + (destination ? -amount : amount);
   if (!Number.isSafeInteger(balanceAfter) || balanceAfter < 0) {
     setNotice("مبلغ با موجودی آزمایشی سازگار نیست.");
     return;
   }
   setLocalEntries(entries => [{ id: crypto.randomUUID(), kind, amount, balanceAfter, date: new Date().toISOString(), destination }, ...entries]);
   setNotice(destination ? "درخواست برداشت آزمایشی ثبت شد." : "شارژ آزمایشی ثبت شد.");
   setModal(null);
   setView("transactions");
   setFilter("all");
 }

 const metrics: (Omit<WalletStat, "amount"> & { value?: number })[] = [
   { label: employer ? "موجودی کیف پول" : "موجودی قابل برداشت", value: employer ? quote.data?.wallet_balance_toman : undefined, caption: employer && quote.data ? `هزینه انتشار · ${money(quote.data.fee_toman)}` : "تومان", icon: Wallet, tone: employer ? "slate" : "pink" },
   { label: "در امانت", value: sum("held_toman"), caption: "تا تأیید تحویل", icon: ShieldCheck, tone: "ocean" },
   { label: employer ? "آزادشده برای کارجوها" : "آزادشده از امانت", value: sum("released_toman"), caption: "بر اساس قراردادهای کاری", icon: ArrowLeftRight, tone: employer ? "green" : "gray" },
 ];
 if (employer) metrics.push({ label: "عودت‌شده", icon: RefreshCcw, tone: "olive", caption: "گزارش عودت در دسترس نیست" });

 const filters: { value: Filter; label: string }[] = [
   { value: "all", label: "همه" },
   { value: "withdrawals", label: employer ? "شارژ و برداشت" : "برداشت‌ها" },
   ...(employer ? [{ value: "publication" as const, label: "هزینه انتشار" }] : []),
   { value: "held", label: employer ? "امانت" : "در حال انجام" },
   { value: "released", label: "آزادسازی" },
   ...(employer ? [{ value: "refund" as const, label: "عودت" }] : []),
 ];
 const collaborations = (q.data ?? []).map((work, index) => ({ work, detail: details[index] }));
 const visibleCollaborations = collaborations.filter(({ detail }) => {
   if (filter === "all") return true;
   const field = filter === "held" ? "held_toman" : "released_toman";
   return (detail?.data?.[field] ?? 0) > 0;
 });
 const allowances = (internships.data ?? []).map((agreement, index) => ({
   agreement,
   schedule: internshipSchedules[index]?.data ?? agreement.schedule,
 }));
 const visibleAllowances = allowances.filter(({ schedule }) => {
   if (filter === "all") return true;
   const paid = schedule?.paid_out_toman ?? 0;
   return filter === "released" ? paid > 0 : (schedule?.funded_toman ?? 0) > paid;
 });
 const loading = q.isPending || internships.isPending || details.some(result => result.isPending) ||
   internshipSchedules.some(result => result.isPending);
 const failed = q.isError || internships.isError || details.some(result => result.isError) ||
   internshipSchedules.some((result, index) => result.isError && !internships.data?.[index]?.schedule);
 const pageLabel = employer ? views.find(item => item.value === view)?.label : "نمای کلی";
 const visibleLocalEntries = localEntries.filter(entry => filter === "all" ||
   (filter === "withdrawals" && (employer || entry.kind === "withdraw")));
 const detailsButton = (entry: FinanceDetails) => (
   <Button variant="secondary" size="sm" className="min-w-32 rounded-xl shadow-sm"
     endIcon={<ChevronLeft size={16} />} onClick={() => setDetail(entry)}>جزئیات</Button>
 );
 const bankPanel = <WalletBankPanel icon={CreditCard} action={
   <Button variant="secondary" size="sm" startIcon={<Plus size={14} />} onClick={() => setModal("card")}>افزودن کارت</Button>
 }>
   {destinations.length ? <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
     {destinations.map((destination, index) => (
       <article className={`grid min-h-32 gap-2 rounded-2xl p-4 ${index ? "bg-green-7 text-text-primary" : "bg-blue text-white"}`} key={destination.id}>
         <h3 className="font-bold">{destination.label}</h3>
         <strong dir="ltr" className="text-right">{destinationNumber(destination)}</strong>
         <p className="text-caption">{destination.holder}</p>
       </article>
     ))}
   </div> : <p className="text-caption text-text-secondary">هنوز کارت یا حسابی اضافه نشده است.</p>}
 </WalletBankPanel>;

 return (
   <main dir="rtl" className="finance-page">
     <PageHeader breadcrumb={[{ label: "مالی" }, { label: pageLabel ?? "نمای کلی" }]}
       title="مالی" subtitle={employer ? "کیف پول، امانت‌ها و فاکتورها" : "کیف پول و برداشت"}
       action={<div className="flex flex-wrap gap-2">
         <Button variant="secondary" onClick={() => { setWithdrawDraft(""); setModal("withdraw"); }}>برداشت</Button>
         <Button startIcon={<Plus size={16} />} onClick={() => setModal("topup")}>شارژ کیف پول</Button>
       </div>}
     />
     <WalletStats employer={employer} stats={metrics.map(({ value, ...metric }) => ({ ...metric, amount: value === undefined ? "—" : number.format(value) }))} />
     <p className="text-label text-text-secondary">موجودی آزمایشی برای شارژ و برداشت · <strong>{money(demoBalance)}</strong></p>
     {notice && <p className="finance-message" role="status">{notice}</p>}

     {employer && <WalletViewTabs tabs={views} value={view} onChange={setView} />}
     {employer && view === "invoices" ? (
       <WalletEmpty icon={FileText} title="فاکتورها"><p>دریافت فاکتور از سامانه در دسترس نیست.</p></WalletEmpty>
     ) : employer && view === "cards" ? (
       bankPanel
     ) : (
       <>
         {bankPanel}
         <TabPills variant="filter" filterColor={employer ? "green" : "peach"} tabs={filters} value={filter} onChange={setFilter} ariaLabel="فیلتر سوابق مالی" />
         {visibleLocalEntries.map(entry => {
           const topup = entry.kind === "topup";
           const title = topup ? "شارژ آزمایشی کیف پول" : "درخواست برداشت آزمایشی";
           const status = topup ? "ثبت شد" : "در انتظار (آزمایشی)";
           const date = formatJalaliDate(entry.date);
           return <WalletEntry key={entry.id} title={title} badge={status} tone={topup ? "success" : "warning"}
             description={date} amount={`${topup ? "+" : "−"} ${money(entry.amount)}`}
             action={detailsButton({ title, description: "ثبت‌شده در کیف پول آزمایشی", rows: [
               ["شناسه", entry.id], ["مبلغ", money(entry.amount)], ["وضعیت", status], ["تاریخ ثبت", date],
               ["مانده آزمایشی پس از ثبت", money(entry.balanceAfter)],
               ...(entry.destination ? [["مقصد", destinationNumber(entry.destination)] as [string, string]] : []),
             ] })} />;
         })}
         {filter === "withdrawals" || filter === "publication" || filter === "refund" ? (
           !visibleLocalEntries.length && <WalletEmpty icon={filter === "withdrawals" ? CreditCard : FileText} title={filters.find(item => item.value === filter)?.label ?? "سوابق مالی"}>
             <p className="text-caption text-text-secondary">دریافت سوابق این دسته از سامانه در دسترس نیست.</p>
           </WalletEmpty>
         ) : (
           <>
             {failed && <div className="finance-message" role="alert">
               بخشی از سوابق مالی دریافت نشد.
               <Button size="sm" variant="secondary" onClick={() => {
                 if (q.isError) void q.refetch();
                 if (internships.isError) void internships.refetch();
                 [...details, ...internshipSchedules].filter(result => result.isError).forEach(result => void result.refetch());
               }}>تلاش مجدد</Button>
             </div>}
             {loading && <p className="finance-message" role="status">در حال دریافت سوابق مالی…</p>}
             {visibleCollaborations.map(({ work, detail }) => (
               <WalletEntry key={work.id} title={work.title} badge={workLabel(detail?.data?.status ?? work.status)}
                 tone={filter === "released" ? "success" : filter === "held" ? "warning" : "info"}
                 description={filter === "all" ? `در امانت · ${money(detail?.data?.held_toman)}` : undefined}
                 amount={`${filter === "held" ? "در امانت" : "آزادشده"} · ${money(filter === "held" ? detail?.data?.held_toman : detail?.data?.released_toman)}`}
                 action={detailsButton({
                   title: work.title, description: "خلاصه مالی قرارداد کاری",
                   rows: [
                     ["عنوان آگهی", work.title],
                     ["وضعیت همکاری", workLabel(detail?.data?.status ?? work.status)],
                     ["مبلغ قرارداد", money(detail?.data?.terms?.amount_toman)],
                     ["در امانت", money(detail?.data?.held_toman)],
                     ["آزادشده", money(detail?.data?.released_toman)],
                     ["تاریخ شروع", formatJalaliDate(detail?.data?.terms?.start_date ?? "")],
                   ],
                   steps: detail?.data?.deliveries?.map(delivery => ({
                     label: `تحویل ${number.format(delivery.version)} · ${delivery.approved ? "تأییدشده" : "در انتظار تأیید"}`,
                     description: `آزادشده · ${money(delivery.released_toman)}`,
                   })),
                   to: `/${role}/collabs/work/${work.id}`,
                 })}
               />
             ))}
             {visibleAllowances.map(({ agreement, schedule }) => (
               <WalletEntry key={`internship-${agreement.id}`} title={agreement.title} badge="کمک‌هزینه کارآموزی"
                 description={`کل · ${money(schedule?.total_toman)} | تأمین‌شده · ${money(schedule?.funded_toman)}`}
                 amount={`${filter === "held" ? "باقی‌مانده از تأمین‌شده" : "واریزشده"} · ${money(filter === "held" && schedule?.funded_toman !== undefined && schedule.paid_out_toman !== undefined
                   ? Math.max(0, schedule.funded_toman - schedule.paid_out_toman)
                   : filter === "held" ? undefined : schedule?.paid_out_toman)}`}
                 action={detailsButton({
                   title: agreement.title, description: "خلاصه مالی کمک‌هزینه کارآموزی",
                   rows: [
                     ["شناسه توافق", agreement.id], ["مبلغ کل", money(schedule?.total_toman)],
                     ["تأمین‌شده", money(schedule?.funded_toman)], ["واریزشده", money(schedule?.paid_out_toman)],
                   ],
                 })}
               />
             ))}
             {!loading && !failed && !visibleCollaborations.length && !visibleAllowances.length && !visibleLocalEntries.length &&
               <WalletEmpty icon={Wallet} title={filter === "all" ? "هنوز سابقه مالی ثبت نشده است" : "سابقه‌ای در این دسته وجود ندارد"} />}
           </>
         )}
       </>
     )}

     <Link className="finance-support" to={supportPath(role)}>پشتیبانی مالی</Link>

     {(modal === "topup" || modal === "withdraw") &&
       <WalletAmountDialog kind={modal} balance={demoBalance} destinations={destinations} initialAmount={withdrawDraft}
         onAdd={raw => { setWithdrawDraft(raw); setModal("withdraw-card"); }} onClose={() => setModal(null)} onSubmit={addOperation} />}
     {(modal === "card" || modal === "withdraw-card") &&
       <AddDestinationDialog destinations={destinations} holderName="" holderHint={employer ? "نام دارنده کارت یا حساب را وارد کنید." : undefined}
         onClose={() => setModal(modal === "withdraw-card" ? "withdraw" : null)}
         onSave={destination => {
           setDestinations(items => [destination, ...items]);
           setNotice("مقصد بانکی آزمایشی اضافه شد.");
           setModal(modal === "withdraw-card" ? "withdraw" : null);
         }} />}
     {detail && <FinanceDetailsDialog detail={detail} onClose={() => setDetail(null)} />}
   </main>
 );
}
