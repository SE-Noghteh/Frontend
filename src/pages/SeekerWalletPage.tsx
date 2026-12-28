import { useEffect, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { AlertCircle, CheckCircle, Clock, Info, ShieldCheck, Wallet } from "lucide-react";
import { PageHeader } from "@/components/shared/PageHeader/PageHeader";
import { Button } from "@/components/ui/Button";
import { Dialog } from "@/components/ui/Dialog";
import { TabPills } from "@/components/ui/TabPills";
import { AddDestinationDialog, destinationNumber, WithdrawDialog } from "@/components/features/SeekerWallet/WalletDialogs";
import { INITIAL_BALANCE, MIN_WITHDRAWAL, MOCK_AWAITING_ADMIN, MOCK_ESCROW, initialDestinations, initialTransactions, matchesFilter, withdrawalError, type Destination, type Filter, type Transaction } from "@/components/features/SeekerWallet/model";
import { useToastStore } from "@/store/ui/useToastStore";
import { useAuthStore } from "@/store/auth/useAuthStore";
import { cn } from "@/utils/cn";
import { formatJalaliDate, formatToman } from "@/utils/formatToman";
import { formatAmount } from "@/utils/mockFinance";

const filters: { value: Filter; label: string }[] = [
  { value: "all", label: "همه" },
  { value: "deposit", label: "واریزی‌ها" },
  { value: "withdrawal", label: "برداشت‌ها" },
  { value: "pending", label: "در حال انجام" },
];

function statusInfo(item: Transaction) {
  if (item.status === "failed") return { label: "ناموفق", icon: AlertCircle, style: "bg-error-soft text-error" };
  if (item.status === "pending") return { label: "در حال انجام", icon: Info, style: "bg-info-soft text-info" };
  if (item.kind === "deposit") return { label: "واریز شد", icon: CheckCircle, style: "bg-success-soft text-success" };
  return { label: "انجام شد", icon: Clock, style: "bg-background-page text-text-secondary" };
}

function TransactionCard({ item, onDetails }: { item: Transaction; onDetails: () => void }) {
  const { label, icon: Icon, style } = statusInfo(item);
  const isDeposit = item.kind === "deposit";
  return (
    <article className="flex min-w-0 flex-col gap-5 rounded-2xl bg-white p-4 shadow-sm sm:p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="break-words text-label font-bold">{item.title}</h2>
          <p className="mt-2 break-words text-caption text-text-secondary">{item.reference} · {formatJalaliDate(item.date)}</p>
        </div>
        <span className={cn("inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-caption", style)}><Icon size={14} />{label}</span>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3 sm:justify-end sm:gap-6">
        <strong className={cn("text-label", isDeposit && "text-success")}>{item.status === "failed" ? "" : isDeposit ? "+ " : "− "}{formatToman(item.amount)}</strong>
        <Button size="sm" variant="secondary" className="min-w-32 sm:min-w-44" onClick={onDetails}>جزئیات</Button>
      </div>
    </article>
  );
}

function detailRows(item: Transaction): [string, string][] {
  return [
    ...(item.kind === "deposit" ? [
      ["مبلغ قرارداد / کمک‌هزینه", formatToman(item.gross ?? item.amount)] as [string, string],
      [`کارمزد پلتفرم ${formatAmount(Math.round(((item.gross ?? item.amount) - item.amount) / (item.gross ?? item.amount) * 100))}٪`, formatToman((item.gross ?? item.amount) - item.amount)] as [string, string],
    ] : [["مقصد برداشت", item.reference] as [string, string], ["وضعیت", statusInfo(item).label] as [string, string]]),
    ["شماره تراکنش", item.id],
    [item.kind === "deposit" ? "تاریخ واریز" : "تاریخ ثبت", formatJalaliDate(item.date)],
  ];
}

function printReceipt(item: Transaction) {
  const popup = window.open("", "_blank", "width=750,height=700");
  if (!popup) return false;
  popup.opener = null;
  const doc = popup.document;
  doc.title = "رسید آزمایشی مالی کارجو";
  doc.documentElement.lang = "fa";
  doc.documentElement.dir = "rtl";
  doc.body.style.cssText = "font-family:Tahoma,Arial,sans-serif;padding:32px;color:#1d3557;line-height:2";
  const heading = doc.createElement("h1");
  heading.textContent = "رسید آزمایشی — فاقد اعتبار بانکی";
  doc.body.append(heading);
  const rows = [item.title, ...detailRows(item).map(([label, value]) => `${label}: ${value}`), `مبلغ: ${formatToman(item.amount)}`];
  rows.forEach(value => { const p = doc.createElement("p"); p.textContent = value; doc.body.append(p); });
  popup.focus();
  popup.print();
  return true;
}

function TransactionDetails({ item, onClose }: { item: Transaction; onClose: () => void }) {
  const toast = useToastStore(s => s.showToast);
  return (
    <Dialog isOpen title={item.kind === "deposit" ? "جزئیات واریز" : "جزئیات برداشت"} onClose={onClose} className="md:max-w-[30rem]">
      <div className="flex flex-col gap-5">
        <p className="text-caption text-text-secondary">{item.title} · {item.reference}</p>
        <dl className="flex flex-col gap-4">
          {detailRows(item).map(([label, value]) => <div key={label} className="flex items-start justify-between gap-3 text-label"><dt className="text-text-secondary">{label}</dt><dd className="min-w-0 break-words text-left font-bold">{value}</dd></div>)}
        </dl>
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border-soft pt-5 font-bold">
          <span>{item.kind === "deposit" ? "دریافتی خالص" : "مبلغ برداشت"}</span><strong className="text-blue">{formatToman(item.amount)}</strong>
        </div>
        {item.status === "completed" ? <Button fullWidth onClick={() => { if (!printReceipt(item)) toast({ tone: "error", title: "پنجره چاپ باز نشد" }); }}>دریافت رسید آزمایشی</Button> : <p className="text-caption text-text-secondary">{item.status === "failed" ? "برداشت ناموفق بوده و مبلغی کسر نشده است." : "درخواست در انتظار بررسی است."}</p>}
      </div>
    </Dialog>
  );
}

function WalletContent({ empty, fail, holderName }: { empty: boolean; fail: boolean; holderName: string }) {
  const [balance, setBalance] = useState(empty ? 0 : INITIAL_BALANCE);
  const [transactions, setTransactions] = useState<Transaction[]>(empty ? [] : initialTransactions);
  const [destinations, setDestinations] = useState<Destination[]>(empty ? [] : initialDestinations);
  const [filter, setFilter] = useState<Filter>("all");
  const [modal, setModal] = useState<"withdraw" | "destination" | null>(null);
  const [raw, setRaw] = useState("");
  const [selected, setSelected] = useState(destinations[0]?.id ?? "");
  const [busy, setBusy] = useState(false);
  const [detail, setDetail] = useState<Transaction | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const toast = useToastStore(s => s.showToast);
  useEffect(() => () => { if (timer.current !== null) clearTimeout(timer.current); }, []);

  function submitWithdrawal() {
    if (timer.current !== null || withdrawalError(raw, balance)) return;
    const destination = destinations.find(d => d.id === selected);
    if (!destination) return;
    const amount = Number(raw);
    setBusy(true);
    timer.current = setTimeout(() => {
      timer.current = null;
      const item: Transaction = {
        id: String(Date.now()), kind: "withdrawal", amount,
        title: fail ? "برداشت ناموفق" : destination.type === "card" ? "برداشت به کارت" : "برداشت به شبا",
        reference: `${destination.label} · ${destinationNumber(destination)}`,
        date: new Date().toISOString(), status: fail ? "failed" : "pending",
      };
      setTransactions(previous => [item, ...previous]);
      if (!fail) setBalance(previous => previous - amount);
      setBusy(false);
      setModal(null);
      setFilter("all");
      toast(fail ? { tone: "error", title: "برداشت ناموفق بود", description: "مبلغی از موجودی کسر نشد؛ دوباره تلاش کنید." } : { tone: "success", title: "درخواست برداشت ثبت شد", description: "در انتظار بررسی (آزمایشی)" });
    }, 850);
  }

  const stats = [
    { label: "موجودی قابل برداشت", amount: balance, detail: "تومان", icon: Wallet, bg: "bg-peach-7", stroke: "var(--color-peach-3)", path: "M2 24 L16 16 L30 16 L44 10 L58 10 L88 2" },
    { label: "در امانت", amount: empty ? 0 : MOCK_ESCROW, detail: "تا تأیید تحویل", icon: ShieldCheck, bg: "bg-ocean-8", stroke: "var(--color-ocean-4)", path: "M2 24 L17 24 L31 13 L45 13 L60 2 L88 2" },
    { label: "در انتظار واریز ادمین", amount: empty ? 0 : MOCK_AWAITING_ADMIN, detail: "تا ۴۸ ساعت (نمونه)", icon: Clock, bg: "bg-charcoal-4", stroke: "var(--color-charcoal-2)", path: "M2 24 L17 2 L31 24 L45 2 L60 24 L74 2 L88 24" },
  ];
  const visible = transactions.filter(t => matchesFilter(t, filter));
  return (
    <div dir="rtl" className="flex min-w-0 flex-col gap-6 pb-6">
      <PageHeader breadcrumb={[{ label: "مالی", to: "/seeker/wallet" }, { label: filter === "all" ? "نمای کلی" : filters.find(f => f.value === filter)?.label ?? "نمای کلی" }]}
        title="مالی" subtitle="کیف پول و برداشت · پیش‌نمایش آزمایشی"
        action={<Button className="w-full md:min-w-44" disabled={balance < MIN_WITHDRAWAL} onClick={() => { setRaw(""); setModal("withdraw"); }}>برداشت</Button>} />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        {stats.map(({ label, amount, detail, icon: Icon, bg, stroke, path }) => (
          <article key={label} className={cn("flex min-h-40 min-w-0 flex-col justify-between gap-4 rounded-2xl p-4 sm:p-5", bg)}>
            <div className="flex items-center justify-between gap-2"><h2 className="text-caption font-bold">{label}</h2><span className="grid size-9 shrink-0 place-items-center rounded-xl bg-white" style={{ color: stroke }}><Icon size={19} /></span></div>
            <strong className="break-words text-xl font-bold sm:text-2xl">{formatAmount(amount)}</strong>
            <div className="flex items-end justify-between gap-2"><span className="text-caption text-text-secondary">{detail}</span><svg aria-hidden="true" viewBox="0 0 90 26" className="h-7 w-20 max-w-[35%] shrink-0" fill="none"><path d={amount ? path : "M2 24 L88 24"} stroke={stroke} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" /></svg></div>
          </article>
        ))}
      </div>
      <TabPills tabs={filters} value={filter} onChange={setFilter} ariaLabel="فیلتر تراکنش‌ها" />
      {visible.length ? <div className="flex flex-col gap-4">{visible.map(item => <TransactionCard key={item.id} item={item} onDetails={() => setDetail(item)} />)}</div> : (
        <section className="flex min-h-60 flex-col items-center justify-center gap-4 rounded-2xl bg-white p-6 text-center shadow-sm">
          <span className="grid size-16 place-items-center rounded-xl bg-peach-7 text-peach-2"><Wallet size={28} /></span>
          <h2 className="font-bold">{transactions.length ? "تراکنشی در این دسته وجود ندارد" : "هنوز تراکنشی نداری"}</h2>
          {!transactions.length && <p className="text-caption text-text-secondary">بعد از اولین همکاری موفق درآمدت اینجا دیده می‌شود.</p>}
        </section>
      )}
      {modal === "withdraw" && <WithdrawDialog balance={balance} destinations={destinations} selected={selected} raw={raw} busy={busy} onSelect={setSelected} onAmount={setRaw} onAdd={() => setModal("destination")} onClose={() => setModal(null)} onSubmit={submitWithdrawal} />}
      {modal === "destination" && <AddDestinationDialog destinations={destinations} holderName={holderName} onClose={() => setModal("withdraw")} onSave={destination => {
        setDestinations(previous => [...previous, destination]); setSelected(destination.id); setModal("withdraw"); toast({ tone: "success", title: "مقصد برداشت اضافه شد" });
      }} />}
      {detail && <TransactionDetails item={detail} onClose={() => setDetail(null)} />}
    </div>
  );
}

export default function SeekerWalletPage() {
  const [params] = useSearchParams();
  const user = useAuthStore(s => s.user);
  const demo = params.get("demo");
  const holderName = user && "fullName" in user ? user.fullName : "";
  return <WalletContent key={`${user && "id" in user ? user.id : "seeker"}-${demo ?? "default"}`} empty={demo === "empty"} fail={demo === "failed"} holderName={holderName} />;
}
