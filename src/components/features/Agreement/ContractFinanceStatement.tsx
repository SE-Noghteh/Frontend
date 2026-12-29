import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { financeContract, financeSummary, type FinanceRole } from "@/services/Collaboration/financeApi";
import { WorkApiError, workToken } from "@/services/Collaboration/workApi";
import { formatToman } from "@/utils/formatToman";
import { contractRow } from "./ContractNegotiationUI";
import { FinanceStatementAmount, FinanceStatementCard, FinanceStatementEntry } from "./CollaborationSummaryCards";

const money = (value?: number) => typeof value === "number" ? formatToman(value) : "—";

export function ContractFinanceStatement({ role, id, internship = false, embedded = false }: { role: FinanceRole; id: number; internship?: boolean; embedded?: boolean }) {
  const token = workToken(role);
  const compact = internship && embedded;
  const balance = useQuery({
    queryKey: ["finance", role, token, "summary"],
    queryFn: () => financeSummary(role),
    enabled: compact && role === "seeker" && !!token,
    refetchInterval: 10000,
    retry: false,
  });
  const statement = useQuery({
    queryKey: ["finance", role, token, "contract", id],
    queryFn: () => financeContract(role, id),
    enabled: !compact && !!token && Number.isSafeInteger(id) && id > 0,
    refetchInterval: 10000,
    retry: false,
  });
  if (compact) {
    if (role !== "seeker") return null;
    return <FinanceStatementAmount label="موجودی قابل برداشت"
      amount={<span aria-live="polite">{balance.isError ? "دریافت ناموفق" : balance.isPending ? "در حال دریافت…" : money(balance.data?.available_to_withdraw_toman)}</span>}/>;
  }
  const data = statement.data;
  const mode = data?.payment_mode;
  const unpaid = mode === "unpaid";
  return <FinanceStatementCard embedded={embedded} title={embedded ? "وضعیت مالی قرارداد" : `صورت‌حساب ${internship ? "کارآموزی" : "همکاری"}`}>
    {statement.isError && <p className="ag-finance-note" role="status">{
      statement.error instanceof WorkApiError && statement.error.status === 404
        ? "صورت‌حساب این قرارداد هنوز در دسترس نیست."
        : "به‌روزرسانی صورت‌حساب ناموفق بود."
    } <button type="button" className="underline" onClick={() => void statement.refetch()}>دریافت دوباره</button></p>}
    {statement.isPending && <p className="ag-finance-note" role="status">در حال دریافت صورت‌حساب…</p>}
    {data && <>
      {unpaid ? <p className="ag-finance-note">دوره بدون کمک‌هزینه است.</p> : <>
        <FinanceStatementAmount label="مبلغ توافق‌شده" amount={money(data.agreed_total_toman)}/>
        <dl className="ag-finance-breakdown">
        {contractRow("تأمین‌شده", money(data.funded_toman))}
        {contractRow("باقی‌مانده برای تأمین", money(data.remaining_to_fund_toman))}
        {contractRow("در امانت", money(data.held_toman))}
        {contractRow("سهم تأییدشده", money(data.approved_amount_toman))}
        {contractRow("آزادشده از امانت", money(data.released_toman))}
        {contractRow("برگشت‌خورده", money(data.refunded_toman))}
        </dl></>}
      {!!data.versions?.length && <div className="ag-finance-entries">
        <h3>سهم نسخه‌ها</h3>
        {mode === "end" && <p className="ag-finance-note">سهم نسخه‌های تأییدشده تا تسویهٔ پایان قرارداد در امانت می‌ماند.</p>}
        {(mode === "per_version" || mode === "per_stage") && <p className="ag-finance-note">آزادسازی سهم هر نسخه بعد از تأیید آن در صورت‌حساب ثبت می‌شود.</p>}
        <ul className="grid gap-2">
          {data.versions.map(version => <li key={version.version}>
            <FinanceStatementEntry
              title={(version.title?.trim() && !/^[0-9۰-۹٠-٩]+$/.test(version.title.trim()) ? version.title : undefined) || `نسخه ${version.version.toLocaleString("fa-IR")}`}
              amount={money(version.amount_toman)} status={version.approved ? "تأییدشده" : "در انتظار تأیید"} approved={version.approved}>
              <span className="ag-finance-note">سهم از مبلغ قرارداد: {version.share_percent.toLocaleString("fa-IR")}٪</span>
            </FinanceStatementEntry>
          </li>)}
        </ul>
      </div>}
    </>}
    {role === "seeker" && !unpaid && <Link className="ag-btn secondary" to="/seeker/wallet">مشاهدهٔ موجودی قابل برداشت</Link>}
  </FinanceStatementCard>;
}
