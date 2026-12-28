import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { financeContract, financeSummary, type FinanceRole } from "@/services/Collaboration/financeApi";
import { WorkApiError, workToken } from "@/services/Collaboration/workApi";
import { formatToman } from "@/utils/formatToman";
import { ContractFacts, contractRow } from "./ContractNegotiationUI";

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
    return <div className="flex items-center justify-between gap-2 text-label">
      <span>موجودی قابل برداشت</span>
      <b aria-live="polite">{balance.isError ? "دریافت ناموفق" : balance.isPending ? "در حال دریافت…" : money(balance.data?.available_to_withdraw_toman)}</b>
    </div>;
  }
  const data = statement.data;
  const mode = data?.payment_mode;
  const unpaid = mode === "unpaid";
  return <section className={embedded ? "min-w-0 space-y-3 border-t border-border-soft pt-3 text-label" : "ag-panel space-y-3"}>
    <h2 className="font-bold">{embedded ? "وضعیت مالی قرارداد" : `صورت‌حساب ${internship ? "کارآموزی" : "همکاری"}`}</h2>
    {statement.isError && <p role="status">{
      statement.error instanceof WorkApiError && statement.error.status === 404
        ? "صورت‌حساب این قرارداد هنوز در دسترس نیست."
        : "به‌روزرسانی صورت‌حساب ناموفق بود."
    } <button type="button" className="underline" onClick={() => void statement.refetch()}>دریافت دوباره</button></p>}
    {statement.isPending && <p role="status">در حال دریافت صورت‌حساب…</p>}
    {data && <>
      {unpaid ? <p>دوره بدون کمک‌هزینه است.</p> : <ContractFacts>
        {contractRow("مبلغ توافق‌شده", money(data.agreed_total_toman))}
        {contractRow("تأمین‌شده", money(data.funded_toman))}
        {contractRow("باقی‌مانده برای تأمین", money(data.remaining_to_fund_toman))}
        {contractRow("در امانت", money(data.held_toman))}
        {contractRow("سهم تأییدشده", money(data.approved_amount_toman))}
        {contractRow("آزادشده از امانت", money(data.released_toman))}
        {contractRow("برگشت‌خورده", money(data.refunded_toman))}
      </ContractFacts>}
      {mode === "end" && <p className="text-caption">سهم نسخه‌های تأییدشده تا تسویهٔ پایان قرارداد در امانت می‌ماند.</p>}
      {(mode === "per_version" || mode === "per_stage") && <p className="text-caption">آزادسازی سهم هر نسخه بعد از تأیید آن در صورت‌حساب ثبت می‌شود.</p>}
      {!!data.versions?.length && <ul className="grid gap-2 text-caption">
        {data.versions.map(version => <li key={version.version} className={embedded ? "flex flex-col gap-1 rounded-xl border border-border-soft p-3" : "flex flex-wrap justify-between gap-2"}>
          <span>{(version.title && !/^\d+$/.test(version.title) ? version.title : undefined) || `نسخه ${version.version.toLocaleString("fa-IR")}`}</span>
          <span>{version.share_percent.toLocaleString("fa-IR")}٪ · {money(version.amount_toman)} · {version.approved ? "تأییدشده" : "در انتظار تأیید"}</span>
        </li>)}
      </ul>}
    </>}
    {role === "seeker" && !unpaid && <Link className="ag-btn secondary" to="/seeker/wallet">مشاهدهٔ موجودی قابل برداشت</Link>}
  </section>;
}
