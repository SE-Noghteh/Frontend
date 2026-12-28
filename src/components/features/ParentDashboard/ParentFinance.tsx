import { ArrowDownLeft, LockKeyhole, Wallet, UserRound } from "lucide-react";
import { useSearchParams } from "react-router-dom";
import { PageHeader } from "@/components/shared/PageHeader/PageHeader";
import { SectionCard } from "@/components/ui/SectionCard";
import { Notice } from "@/components/ui/Notice";
import { TabPills } from "@/components/ui/TabPills";
import { Button } from "@/components/ui/Button";
import { StatusChip } from "@/components/ui/StatusChip";
import { useParentFinance } from "@/hooks/useParentFinance";
import { formatToman } from "@/utils/formatToman";
import { childName, financeDate, financeRows, heldAmount, matchesFinanceFilter, paidAmount, releasedAmount, sumMetric } from "./parentFinanceView";
import { ParentFinanceDetail } from "./ParentFinanceDetail";
import type { FinanceFilter } from "@/types/Parent/finance";
import type { ReactNode } from "react";

const filters: { value: FinanceFilter; label: string }[] = [
  { value: "all", label: "همه" },
  { value: "paid", label: "پرداخت‌های ثبت‌شده" },
  { value: "released", label: "واریزها و آزادسازی‌ها" },
  { value: "withdrawal", label: "برداشت‌های مرتبط" },
  { value: "held", label: "در امانت" },
  { value: "pending", label: "در انتظار" },
  { value: "simulated", label: "پرداخت‌های آزمایشی" },
];

function FinanceMetric({label, result, icon, className}: {
  label: string; result: ReturnType<typeof sumMetric>; icon: ReactNode; className: string;
}) {
  return <section className={`flex min-h-32 min-w-0 flex-col justify-between gap-3 rounded-2xl p-4 md:min-h-36 md:p-5 ${className}`}>
    <div className="flex items-center justify-between gap-2"><h2 className="text-label font-semibold">{label}</h2><span className="grid size-9 shrink-0 place-items-center rounded-xl bg-white">{icon}</span></div>
    <p className="break-words text-card-title font-bold md:text-section-title">{result.value === undefined ? "—" : formatToman(result.value)}</p>
    {result.missing > 0 && <p className="text-caption">{result.value === undefined ? "اطلاعات در دسترس نیست" : "جمع اطلاعات موجود؛ ناقص"}</p>}
  </section>;
}

export function ParentFinance({ parentId }: { parentId: number }) {
  const query = useParentFinance(parentId);
  const [params, setParams] = useSearchParams();
  const data = query.data;
  const rawChild = params.get("financeChild");
  const selectedChild = data?.children.some(c => String(c.id) === rawChild) ? rawChild! : "all";
  const selectedFilter = filters.find(f => f.value === params.get("financeFilter"))?.value ?? "all";
  const recordId = params.get("financeRecord");
  const update = (values: Record<string, string | null>) => {
    const next = new URLSearchParams(params);
    for (const [key, val] of Object.entries(values)) val === null ? next.delete(key) : next.set(key, val);
    next.set("tab", "wallet");
    setParams(next);
  };
  const backParams = new URLSearchParams(params);
  backParams.delete("financeRecord");
  backParams.set("tab", "wallet");
  const backHref = "/parent/dashboard?" + backParams.toString();
  const selected = (data?.contracts ?? []).filter(c => selectedChild === "all" || String(c.agreement.job_seeker_id) === selectedChild);
  const rows = financeRows(selected);
  const visible = rows.filter(r => matchesFinanceFilter(r, selectedFilter));
  const record = rows.find(row => row.key === recordId);
  const childFor = (id: number) => data?.children.find(c => c.id === id);
  const incomplete = selected.some(c => c.incomplete);
  const ledgerUnavailable = selected.some(c => c.transactions === undefined);
  const header = <PageHeader breadcrumb={[{label:"داشبورد",to:"/parent/dashboard"},{label:"مالی"}]} title="مالی" subtitle="اطلاعات مالی همکاری‌های فرزندان؛ فقط مشاهده"/>;

  if (!data) return <div className="flex flex-col gap-5">
    {header}
    {query.isError ? <Notice tone="error"><div className="flex flex-wrap items-center justify-between gap-3"><span>دریافت اطلاعات مالی با خطا مواجه شد.</span><Button variant="secondary" color="green" size="sm" onClick={()=>void query.refetch()}>تلاش مجدد</Button></div></Notice> :
      <SectionCard><p role="status" className="py-10 text-center text-label text-text-secondary">در حال دریافت اطلاعات مالی فرزندان...</p></SectionCard>}
  </div>;
  const refreshError = query.isError && <Notice tone="warning"><div className="flex flex-wrap items-center justify-between gap-3"><span>به‌روزرسانی ناموفق بود. اطلاعات آخرین دریافت نمایش داده می‌شود.</span><Button variant="secondary" color="green" size="sm" onClick={()=>void query.refetch()}>تلاش مجدد</Button></div></Notice>;
  if (recordId) return <div className="flex min-w-0 flex-col gap-5">
    {refreshError}
    {record ? <ParentFinanceDetail row={record} child={childFor(record.contract.agreement.job_seeker_id)} backHref={backHref} onBack={()=>update({financeRecord:null})}/> :
      <>{header}<Notice tone="warning">این رکورد مالی در اطلاعات فعلی موجود نیست.</Notice><div><Button color="green" variant="secondary" onClick={()=>update({financeRecord:null})}>بازگشت به مالی</Button></div></>}
  </div>;

  const childTabs = [{value:"all",label:"همه فرزندان"}, ...data.children.map(child => ({
    value:String(child.id),
    label:childName(child),
  }))];
  return <div dir="rtl" className="flex min-w-0 flex-col gap-5">
    {header}
    {refreshError}
    <div className="grid gap-3 sm:grid-cols-3">
      <FinanceMetric label="پرداخت‌های ثبت‌شده" result={sumMetric(selected, paidAmount)} icon={<Wallet size={19}/>} className="bg-green-7 text-green-2"/>
      <FinanceMetric label="مبلغ در امانت" result={sumMetric(selected, heldAmount)} icon={<LockKeyhole size={19}/>} className="bg-info-soft text-info"/>
      <FinanceMetric label="آزادشده همکاری‌های کاری" result={sumMetric(selected, releasedAmount)} icon={<ArrowDownLeft size={19}/>} className="bg-background-page text-text-primary border border-border-soft"/>
    </div>
    {incomplete && <Notice tone="warning"><div className="flex flex-wrap items-center justify-between gap-3"><span>بخشی از اطلاعات مالی همکاری‌ها در دسترس نیست. جمع‌ها ممکن است ناقص باشند.</span><Button color="green" variant="secondary" size="sm" loading={query.isFetching} onClick={()=>void query.refetch()}>به‌روزرسانی</Button></div></Notice>}
    <div className="flex flex-col gap-3">
      <TabPills tabs={childTabs} value={selectedChild} onChange={v=>update({financeChild:v==="all"?null:v,financeRecord:null})} ariaLabel="انتخاب فرزند" variant="filter" filterColor="green"/>
      <TabPills tabs={filters} value={selectedFilter} onChange={v=>update({financeFilter:v==="all"?null:v,financeRecord:null})} ariaLabel="نوع رکورد مالی" variant="filter" filterColor="green"/>
      {selectedFilter === "withdrawal" && <p className="text-caption text-text-secondary">{ledgerUnavailable ? "دسترسی به بخشی از برداشت‌های مرتبط برقرار نیست. " : ""}فقط برداشت‌های دارای قرارداد مرتبط قابل نمایش هستند؛ تاریخچه کامل کیف پول فرزند در دسترس نیست.</p>}
    </div>
    {visible.length ? <div className="flex flex-col gap-3">
      {visible.map(row => {
        const agreement = row.contract.agreement;
        const date = financeDate(row.date);
        return <SectionCard key={row.key} className="min-w-0">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0">
              <h3 className="break-words text-body font-bold">{row.label} · {agreement.title}</h3>
              <div className="mt-2 flex flex-wrap items-center gap-2 text-caption text-text-secondary">
                <StatusChip tone="employer" icon={<UserRound size={12}/>}>{childName(childFor(agreement.job_seeker_id))}</StatusChip>
                {date && <span>{row.filter==="pending" ? "تاریخ / موعد: " : ""}{date}</span>}
              </div>
            </div>
            <div className="flex shrink-0 flex-col items-start gap-2 sm:items-end">
              <StatusChip tone={row.tone}>{row.status}</StatusChip>
              <div className="flex flex-wrap items-center gap-3"><span className="text-label font-bold">{row.amount === undefined ? "مبلغ نامشخص" : formatToman(row.amount)}</span><Button color="green" variant="secondary" size="sm" onClick={()=>update({financeRecord:row.key})}>جزئیات</Button></div>
            </div>
          </div>
        </SectionCard>;
      })}
    </div> : <SectionCard><div className="flex flex-col items-center gap-3 py-12 text-center">
      <span className="grid size-14 place-items-center rounded-2xl bg-green-7 text-green-2"><Wallet size={26}/></span>
      <h2 className="text-body font-bold">{selectedFilter === "withdrawal" && ledgerUnavailable ? "اطلاعات برداشت در دسترس نیست" : incomplete ? "رکورد مالی قابل نمایش دریافت نشد" : !data.children.length ? "هنوز فرزندی متصل نیست" : "هنوز رکورد مالی قابل نمایش نیست"}</h2>
      {selectedChild !== "all" || selectedFilter !== "all" ? <Button color="green" variant="text" onClick={()=>update({financeFilter:null,financeChild:null})}>پاک کردن فیلترها</Button> : null}
    </div></SectionCard>}
  </div>;
}
