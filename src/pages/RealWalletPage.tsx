import { useEffect, useRef, useState } from "react";
import { useInfiniteQuery, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { ArrowUp, ArrowLeftRight, CreditCard, Plus, RefreshCcw, ShieldCheck, Wallet } from "lucide-react";
import { PageHeader } from "@/components/shared/PageHeader/PageHeader";
import { Button } from "@/components/ui/Button";
import { Dialog } from "@/components/ui/Dialog";
import { Input } from "@/components/ui/Input";
import { ValueDropdown } from "@/components/ui/ValueDropdown";
import { seekerDropdownColors } from "@/data/seekerDropdownColors";
import type { DropdownColors } from "@/types/Dropdown/dropdown";
import { WalletBankCard, WalletBankPanel, WalletEmpty, WalletEntry, WalletStats, WalletViewTabs } from "@/components/features/Wallet/WalletUI";
import { FinanceDetailsDialog, WalletAmountDialog, type FinanceDetails } from "@/components/features/Wallet/WalletDialogs";
import { parseDestination } from "@/components/features/SeekerWallet/model";
import { WorkApiError, workToken } from "@/services/Collaboration/workApi";
import {
  addFinanceDestination, cancelFinanceWithdrawal, createFinanceTopUp, createFinanceWithdrawal,
  defaultFinanceDestination, deleteFinanceDestination, financeContract, financeDestinations, financeReport,
  financeSummary, financeTransaction, financeTransactions, financeWithdrawal, financeWithdrawals,
  type FinanceRole, type FinanceTransaction,
} from "@/services/Collaboration/financeApi";
import { formatJalaliDate, formatToman } from "@/utils/formatToman";
import { asciiDigits } from "@/utils/mockFinance";
import "@/components/features/Wallet/wallet.css";

const views = [
  { value: "transactions", label: "تراکنش‌ها" },
  { value: "withdrawals", label: "درخواست‌های برداشت" },
  { value: "invoices", label: "فاکتورها" },
  { value: "cards", label: "حساب‌های بانکی" },
] as const;
type View = typeof views[number]["value"];
const filters = [
  { value: "", label: "همه" }, { value: "withdrawal", label: "برداشت" },
  { value: "escrow", label: "امانت" }, { value: "release", label: "آزادسازی" },
  { value: "top_up", label: "شارژ" }, { value: "publication_fee", label: "هزینه انتشار" }, { value: "refund", label: "عودت" },
];
const employerDropdownColors: DropdownColors = {
  activeBorder: "var(--color-green-3)",
  hoverBg: "var(--color-green-8)",
  selectedBg: "var(--color-green-7)",
  selectedText: "var(--color-green-2)",
  checkColor: "var(--color-green-3)",
};
const statuses: Record<string, string> = {
  pending: "در انتظار", requested: "درخواست‌شده", processing: "در حال پردازش", completed: "تکمیل‌شده",
  paid: "پرداخت‌شده", failed: "ناموفق", cancelled: "لغوشده", rejected: "ردشده", reversed: "برگشت‌خورده",
  refunded: "عودت‌شده", verified: "تأییدشده", requires_reconciliation: "نیازمند بررسی", held: "در امانت",
  released: "آزادشده", funded: "تأمین‌شده", unfunded: "تأمین‌نشده", simulated: "آزمایشی",
};
const statusLabel = (status: string) => Object.hasOwn(statuses, status) ? statuses[status] : status;
const money = (amount?: number) => typeof amount === "number" && Number.isSafeInteger(amount) ? formatToman(amount) : "—";
const date = (value?: string) => value ? formatJalaliDate(value) : "—";

export default function RealWalletPage({ role }: { role: FinanceRole }) {
  const token = workToken(role);
  return <WalletContent key={`${role}:${token ?? ""}`} role={role} token={token} />;
}

function WalletContent({ role, token }: { role: FinanceRole; token: ReturnType<typeof workToken> }) {
  const pageRef = useRef<HTMLElement>(null);
  const scrollTarget = useRef<Window | HTMLElement>(window);
  const [showBackToTop, setShowBackToTop] = useState(false);
  useEffect(() => {
    let parent = pageRef.current?.parentElement;
    while (parent && parent !== document.body) {
      if (/auto|scroll/.test(getComputedStyle(parent).overflowY)) break;
      parent = parent.parentElement;
    }
    const target = parent && parent !== document.body ? parent : window;
    scrollTarget.current = target;
    const update = () => setShowBackToTop((target instanceof Window ? target.scrollY : target.scrollTop) > 500);
    update();
    target.addEventListener("scroll", update, { passive: true });
    return () => target.removeEventListener("scroll", update);
  }, []);
  const client = useQueryClient();
  const employer = role === "employer";
  const dropdownColors = employer ? employerDropdownColors : seekerDropdownColors;
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const contractId = Number(params.get("contract"));
  const requestedAmount = Number(params.get("amount"));
  const fundingContext = employer && Number.isSafeInteger(contractId) && contractId > 0 && Number.isSafeInteger(requestedAmount) && requestedAmount > 0;
  const returnPath = `/employer/collabs/work/${contractId}`;
  const [view, setView] = useState<View>("transactions");
  const [filter, setFilter] = useState("");
  const [modal, setModal] = useState<"withdraw" | "topup" | "card" | null>(fundingContext ? "topup" : null);
  const [detail, setDetail] = useState<FinanceDetails | null>(null);
  const [report, setReport] = useState<string | null>(null);
  const [mutationError, setMutationError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const lock = useRef(false);
  const attempts = useRef(new Map<string, string>());
  const reportFrame = useRef<HTMLIFrameElement>(null);
  const root = ["finance", role, token];
  const summary = useQuery({ queryKey: [...root, "summary"], queryFn: () => financeSummary(role), enabled: !!token, refetchOnWindowFocus: true, refetchInterval: 10000 });
  const banks = useQuery({ queryKey: [...root, "destinations"], queryFn: () => financeDestinations(role), enabled: !!token });
  const listView = view === "invoices" ? "invoices" : "transactions";
  const list = useInfiniteQuery({ queryKey: [...root, listView, filter], initialPageParam: 0, queryFn: ({ pageParam }) => financeTransactions(role, listView, pageParam, filter), getNextPageParam: (last, _pages, offset) => last.has_more && last.items.length ? offset + last.items.length : undefined, enabled: !!token && view === listView, refetchInterval: 10000 });
  const withdrawals = useInfiniteQuery({ queryKey: [...root, "withdrawals"], initialPageParam: 0, queryFn: ({ pageParam }) => financeWithdrawals(role, pageParam), getNextPageParam: (last, _pages, offset) => last.length === 20 ? offset + last.length : undefined, enabled: !!token && view === "withdrawals", refetchInterval: 10000 });
  const totals = summary.data;
  const balance = employer ? totals?.available_toman : totals?.available_to_withdraw_toman;
  const stats = [
    { label: employer ? "موجودی کیف پول" : "موجودی قابل برداشت", value: balance, caption: "تومان", icon: Wallet, tone: employer ? "slate" as const : "pink" as const },
    { label: "در امانت", value: employer ? totals?.held_toman : totals?.held_for_active_contracts_toman, caption: "تومان", icon: ShieldCheck, tone: "ocean" as const },
    { label: employer ? "آزادشده" : "کل درآمد", value: employer ? totals?.released_toman : totals?.earned_total_toman, caption: "تومان", icon: ArrowLeftRight, tone: employer ? "green" as const : "peachLight" as const },
    { label: employer ? "عودت‌شده" : "برداشت در انتظار", value: employer ? totals?.refunded_toman : totals?.pending_withdrawal_toman, caption: "تومان", icon: RefreshCcw, tone: employer ? "olive" as const : "gray" as const },
  ];

  async function run(operation: () => Promise<void>, refresh = false) {
    if (lock.current) return;
    lock.current = true;
    setBusy(true);
    setMutationError("");
    setNotice("");
    try {
      await operation();
      if (refresh) await Promise.all([
        client.invalidateQueries({ queryKey: root }),
        client.invalidateQueries({ queryKey: ["agreement-wallet-balance"] }),
      ]);
    } catch (error) {
      setMutationError(error instanceof Error ? error.message : "عملیات مالی ناموفق بود.");
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }

  function submitAmount(amount: number, destinationId?: string) {
    const topup = modal === "topup";
    const payload = JSON.stringify([modal, amount, destinationId]);
    void run(async () => {
      const key = attempts.current.get(payload) ?? crypto.randomUUID();
      attempts.current.set(payload, key);
      const result = await (topup
        ? createFinanceTopUp(amount, key)
        : createFinanceWithdrawal(role, amount, destinationId ? Number(destinationId) : undefined, key)
      ).catch(error => {
        if (error instanceof WorkApiError && [400, 401, 403, 404, 422].includes(error.status)) attempts.current.delete(payload);
        throw error;
      });
      if (!result?.id || typeof result.status !== "string") throw new Error("نتیجه عملیات مالی از سرور دریافت نشد.");
      attempts.current.delete(payload);
      setNotice(`${topup ? "شارژ" : "درخواست برداشت"}${result.simulated ? " آزمایشی" : ""} · ${statusLabel(result.status)}`);
      setModal(null);
      setFilter("");
      changeView(topup ? "transactions" : "withdrawals");
      if (topup && fundingContext && result.status === "completed") {
        await Promise.all([client.invalidateQueries({queryKey: ["work"]}), client.invalidateQueries({queryKey: root}), client.invalidateQueries({queryKey: ["agreement-wallet-balance"]})]);
        navigate(returnPath);
      }
    }, true);
  }

  function changeView(next: View) {
    setView(next);
  }

  function openDestinationForm() {
    setMutationError("");
    setModal("card");
  }

  function inspect(row: FinanceTransaction) {
    void run(async () => {
      const item = await financeTransaction(role, row.id);
      setDetail({
        title: item.title,
        description: statusLabel(item.status),
        rows: [["مبلغ", money(item.amount_toman)], ["تاریخ", date(item.created_at)], ["مانده پس از تراکنش", money(item.balance_after_toman)],
          ["مرجع", item.reference ?? item.id], ...(item.masked_destination ? [["مقصد", item.masked_destination] as [string, string]] : []),
          ...(item.failure_reason ? [["علت خطا", item.failure_reason] as [string, string]] : [])],
        steps: item.timeline?.map(event => ({ label: statusLabel(event.status), description: `${date(event.created_at)} · ${money(event.amount_toman)}` })),
      });
    });
  }

  function inspectContract(id: number) {
    void run(async () => {
      const item = await financeContract(role, id);
      setDetail({
        title: item.title,
        description: `${statusLabel(item.funding_status)} · ${statusLabel(item.settlement_status)}`,
        rows: [["مبلغ قرارداد", money(item.agreed_total_toman)], ["تأمین‌شده", money(item.funded_toman)],
          ["در امانت", money(item.held_toman)], ["آزادشده", money(item.released_toman)], ["عودت‌شده", money(item.refunded_toman)]],
        steps: item.versions?.map(stage => ({ label: stage.title || `نسخه ${stage.version}`, description: `${stage.share_percent}٪ · ${money(stage.amount_toman)}` })),
      });
    });
  }

  function inspectWithdrawal(id: number) {
    void run(async () => {
      const item = await financeWithdrawal(role, id);
      setDetail({ title: "درخواست برداشت", description: statusLabel(item.status), rows: [
        ["مبلغ", money(item.amount_toman)], ["تاریخ", date(item.created_at)], ["مقصد", item.masked_destination ?? "—"],
        ["شناسه", String(item.id)], ...(item.simulated ? [["نوع", "آزمایشی"] as [string, string]] : []),
      ] });
    });
  }

  const query = view === "cards" ? banks : view === "withdrawals" ? withdrawals : list;
  const paged = view === "withdrawals" ? withdrawals : list;
  const rows = [...new Map((list.data?.pages.flatMap(page => page.items) ?? []).map(row => [row.id, row])).values()];
  const withdrawalRows = [...new Map((withdrawals.data?.pages.flat() ?? []).map(row => [row.id, row])).values()];
  const destinations = (banks.data ?? []).map(bank => ({
    id: String(bank.id), type: bank.kind, label: bank.bank_name || bank.holder_name, last4: bank.last_four, isDefault: bank.is_default,
  }));

  return <main ref={pageRef} dir="rtl" className="finance-page">
    {fundingContext && <Link className="finance-support" to={returnPath}>بازگشت به قرارداد و بررسی تأمین وجه</Link>}
    <PageHeader breadcrumb={[{ label: "مالی" }]} title="مالی" subtitle="کیف پول و سوابق مالی" />
    <WalletStats stats={stats.map(({ value, ...stat }) => ({
      ...stat, amount: value === undefined ? "—" : value.toLocaleString("fa-IR"),
    }))} />
    {summary.isError && <p role="alert">موجودی دریافت نشد. <Button variant="text" onClick={() => void summary.refetch()}>تلاش مجدد</Button></p>}
    {notice && <p role="status" className="finance-message">{notice}</p>}
    {mutationError && !modal && <p role="alert" className="finance-message">{mutationError}</p>}
    <div className="grid min-w-0 items-start gap-3 xl:grid-cols-4">
      <aside className="min-w-0 rounded-2xl border border-border-soft bg-white p-4 shadow-sm xl:col-start-4 xl:row-start-1" aria-labelledby="wallet-actions-title">
        <h2 id="wallet-actions-title" className="mb-4 flex items-center gap-2 text-label font-bold">
          <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-background-page text-blue"><Wallet size={19} aria-hidden="true" /></span>
          عملیات کیف پول
        </h2>
        <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-1">
          {employer && <Button fullWidth disabled={!token || busy} startIcon={<Plus size={16} aria-hidden="true" />}
            onClick={() => { setMutationError(""); setModal("topup"); }}>شارژ کیف پول</Button>}
          <Button fullWidth variant={employer ? "secondary" : "primary"} disabled={!token || busy || balance === undefined || balance <= 0}
            onClick={() => { setMutationError(""); setModal("withdraw"); }}>برداشت</Button>
          <Button fullWidth variant="secondary" disabled={!token || busy} startIcon={<CreditCard size={16} aria-hidden="true" />}
            onClick={openDestinationForm}>افزودن کارت یا شبا</Button>
        </div>
      </aside>
      <div className="flex min-w-0 flex-col gap-4 xl:col-span-3 xl:col-start-1 xl:row-start-1">
        <WalletViewTabs palette={employer ? "green" : "peach"} tabs={views.filter(tab => employer || tab.value !== "invoices")} value={view} onChange={changeView} />
        {view === "transactions" && <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
          <span className="text-label font-medium">نوع تراکنش</span>
          <div className="w-full max-w-48">
            <ValueDropdown label="نوع تراکنش" value={filter} onChange={setFilter} colors={dropdownColors}
              options={filters.filter(item => employer || !["top_up", "publication_fee"].includes(item.value))} />
          </div>
        </div>}
        {!token ? <p role="alert">ابتدا وارد حساب خود شوید.</p> : query.isPending ? <p role="status">در حال دریافت اطلاعات مالی…</p> : query.isError ?
          <p role="alert">دریافت اطلاعات ناموفق بود. <Button variant="text" onClick={() => void query.refetch()}>تلاش مجدد</Button></p> : null}
        {view === "cards" && <WalletBankPanel icon={CreditCard}>
          {banks.isSuccess && !banks.data.length && <p className="col-span-full text-label text-text-secondary">هنوز مقصد بانکی ثبت نشده است.</p>}
          {banks.data?.map(bank => <WalletBankCard key={bank.id} bankName={bank.bank_name} holder={bank.holder_name} number={bank.masked_number}
            kind={bank.kind} isDefault={bank.is_default} status={statusLabel(bank.verification_status)} actions={<>
              {!bank.is_default && <Button size="sm" variant="secondary" disabled={busy} onClick={() => void run(async () => { await defaultFinanceDestination(role, bank.id); }, true)}>انتخاب پیش‌فرض</Button>}
              <Button size="sm" variant="text" color="error" disabled={busy} onClick={() => {
                if (window.confirm("این مقصد بانکی حذف شود؟")) void run(async () => { await deleteFinanceDestination(role, bank.id); }, true);
              }}>حذف</Button>
            </>} />)}
        </WalletBankPanel>}
        {view === "withdrawals" && withdrawalRows.map(item => <WalletEntry key={item.id} title={item.simulated ? "برداشت آزمایشی" : "برداشت"}
          badge={statusLabel(item.status)} description={date(item.created_at)} amount={money(item.amount_toman)}
          action={<div className="flex flex-wrap gap-2">
            <Button size="sm" variant="secondary" disabled={busy} onClick={() => inspectWithdrawal(item.id)}>جزئیات</Button>
            {item.simulated && ["requested", "processing"].includes(item.status) && <Button size="sm" variant="secondary" disabled={busy} onClick={() => {
              if (window.confirm("درخواست برداشت لغو شود؟")) void run(async () => {
                const result = await cancelFinanceWithdrawal(role, item.id);
                setNotice(statusLabel(result.status));
              }, true);
            }}>لغو برداشت</Button>}
          </div>} />)}
        {view === listView && rows.map(row => <WalletEntry key={row.id} title={row.title} badge={statusLabel(row.status)}
          description={date(row.created_at)} amount={`${row.direction === "debit" ? "−" : "+"} ${money(row.amount_toman)}`}
          action={<div className="flex flex-wrap gap-2">
            {view === "transactions" && <Button size="sm" variant="secondary" disabled={busy} onClick={() => inspect(row)}>جزئیات</Button>}
            {!!row.contract_id && <Button size="sm" variant="secondary" disabled={busy} onClick={() => inspectContract(row.contract_id!)}>صورت‌حساب قرارداد</Button>}
            <Button size="sm" variant="secondary" disabled={busy} onClick={() => void run(async () => setReport(await financeReport(role, listView, row.id)))}>گزارش چاپی</Button>
          </div>} />)}
        {(view === listView && list.isSuccess && !rows.length || view === "withdrawals" && withdrawals.isSuccess && !withdrawalRows.length)
          && <WalletEmpty palette={employer ? "green" : "peach"} icon={Wallet} title="سابقه‌ای در این صفحه وجود ندارد" />}
        {view !== "cards" && paged.hasNextPage && <div className="flex justify-center">
          <button type="button" className="inline-flex items-center justify-center gap-2 rounded-full border border-slate-200 bg-slate-50 px-5 py-2 text-sm font-medium text-slate-600 transition-colors hover:border-slate-300 hover:bg-slate-100 hover:text-slate-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-500 disabled:cursor-not-allowed disabled:opacity-50" disabled={paged.isFetching} aria-busy={paged.isFetchingNextPage} onClick={() => void paged.fetchNextPage()}>
            <Plus size={16} strokeWidth={1.7} aria-hidden="true" />
            {paged.isFetchingNextPage ? "در حال بارگذاری…" : "نمایش بیشتر"}
          </button>
        </div>}
      </div>
    </div>
    {(modal === "topup" || modal === "withdraw") && <WalletAmountDialog kind={modal} balance={balance ?? 0} destinations={destinations} dropdownColors={dropdownColors}
      initialAmount={modal === "topup" && fundingContext ? requestedAmount : undefined} presets={totals?.top_up_presets_toman ?? []} busy={busy} serverError={mutationError} onClose={() => { setModal(null); setMutationError(""); }}
      onSubmit={(amount, destination) => submitAmount(amount, destination?.id)} />}
    {modal === "card" && <Dialog isOpen title="افزودن کارت یا شبا" onClose={() => { setModal(null); setMutationError(""); }} isDismissible={!busy}>
      <form className="grid gap-4" onSubmit={event => {
        event.preventDefault();
        const values = new FormData(event.currentTarget);
        const number = asciiDigits(String(values.get("number"))).replace(/[\s-]/g, "").toUpperCase();
        const parsed = parseDestination(number);
        const holder = String(values.get("holder")).trim();
        if (!holder || !parsed) { setMutationError("نام دارنده و شماره کارت یا شبای معتبر وارد کنید."); return; }
        void run(async () => {
          const saved = await addFinanceDestination(role, parsed.type === "iban" && !number.startsWith("IR") ? "IR" + number : number, holder);
          if (!Number.isSafeInteger(saved?.id) || saved.id < 1) throw new Error("ثبت مقصد بانکی در پاسخ سرور تأیید نشد.");
          setModal(null);
          changeView("cards");
          setNotice("مقصد بانکی ثبت شد.");
        }, true);
      }}>
        <Input label="نام دارنده" name="holder" maxLength={120} required disabled={busy} />
        <Input label="شماره کارت یا شبا" name="number" dir="ltr" maxLength={48} autoComplete="off" required disabled={busy} />
        {mutationError && <p role="alert">{mutationError}</p>}
        <Button type="submit" loading={busy}>ذخیره مقصد</Button>
      </form>
    </Dialog>}
    {detail && <FinanceDetailsDialog detail={detail} palette={employer ? "green" : "peach"} onClose={() => setDetail(null)} />}
    {report !== null && <Dialog isOpen title="گزارش مالی" onClose={() => setReport(null)} className="md:max-w-3xl">
      <iframe ref={reportFrame} title="پیش‌نمایش گزارش مالی" sandbox="allow-same-origin allow-modals"
        srcDoc={`<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; img-src data:">${report}`}
        className="h-[55vh] w-full border" />
      <Button variant="secondary" onClick={() => reportFrame.current?.contentWindow?.print()}>چاپ گزارش</Button>
    </Dialog>}
    {showBackToTop && !modal && !detail && report === null && <button
      type="button" aria-label="بازگشت به بالای صفحه" title="بازگشت به بالای صفحه"
      className="fixed bottom-6 left-6 z-30 inline-flex h-11 w-11 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-600 shadow-md transition-colors hover:bg-slate-100 hover:text-slate-900 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-500"
      onClick={() => scrollTarget.current.scrollTo({ top: 0, behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" })}>
      <ArrowUp size={20} strokeWidth={1.8} aria-hidden="true" />
    </button>}
  </main>;
}
