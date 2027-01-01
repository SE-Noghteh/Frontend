import { monitorFetch } from "@/monitoring/api";
import { getAgreements, getChildren } from "./dashboardApi";
import { getParentAccessToken } from "@/services/Auth/Parent/parentToken";
import { checkSessionToken, expireSession } from "@/services/api/session";
import type { ParentFinanceAgreement, ParentFinanceContract, ParentFinanceData, ParentFinanceSchedule, ParentFinanceSettlement, ParentFinanceStatement, ParentFinanceTransaction } from "@/types/Parent/finance";

/* Shared contract endpoints are documented for the associated parent. Optional
 * finance reads below are strictly contract-scoped, with the parent bearer only.
 * A role denial is final; never switch accounts, infer a child wallet or retry with another token. */
const apiBase = () => import.meta.env.DEV ? "/api/v1" : ((import.meta.env.VITE_API_BASE_URL as string | undefined)?.replace(/\/+$/, "") || "https://senoghteh.fpna.ir/v1");
function validId(id: number) {
  if (!Number.isSafeInteger(id) || id < 1) throw new Error("شناسه قرارداد معتبر نیست.");
  return id;
}
function ensureSession(token: string) {
  if (getParentAccessToken() !== token || !checkSessionToken("parent", token)) throw new Error("نشست ورود تغییر کرده است. دوباره وارد شوید.");
}
async function readContract<T>(id: number, token: string, signal?: AbortSignal, resource?: "settlement" | "payment-schedule"): Promise<T | undefined> {
  ensureSession(token);
  const timeout = AbortSignal.timeout(20_000);
  const response = await monitorFetch(`${apiBase()}/contracts/${validId(id)}${resource ? "/" + resource : ""}`, {
    headers: { Accept: "application/json", Authorization: `Bearer ${token}` },
    cache: "no-store", credentials: "omit", signal: signal ? AbortSignal.any([signal, timeout]) : timeout,
  });
  if (response.status === 401) {
    expireSession("parent", token);
    throw new Error("نشست ورود معتبر نیست.");
  }
  ensureSession(token);
  // An optional resource can be absent until the payment workflow has begun.
  if (resource && [404, 409].includes(response.status)) return undefined;
  if (!response.ok) throw new Error("دریافت اطلاعات مالی قرارداد ناموفق بود.");
  const value: unknown = await response.json();
  if (resource && value == null) return undefined;
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new Error("پاسخ مالی سرور معتبر نیست.");
  return value as T;
}
/** These new finance routes are optional for parents: Swagger does not guarantee
 * parent access. Only request a contract already confirmed in the linked-child list. */
async function readOptionalFinance(path: string, token: string, signal?: AbortSignal): Promise<unknown> {
  ensureSession(token);
  const timeout = AbortSignal.timeout(20_000);
  const response = await monitorFetch(apiBase() + path, {
    headers: { Accept: "application/json", Authorization: `Bearer ${token}` },
    cache: "no-store", credentials: "omit", signal: signal ? AbortSignal.any([signal, timeout]) : timeout,
  });
  ensureSession(token);
  // The role-specific endpoint can reject a valid parent token. Treat that as
  // unavailable; shared authenticated routes handle genuine session expiry.
  if (!response.ok) return undefined;
  const value: unknown = await response.json();
  ensureSession(token);
  signal?.throwIfAborted();
  return value;
}
const asObject = (value: unknown): Record<string, unknown> | undefined => value && typeof value === "object" && !Array.isArray(value) ? value as Record<string, unknown> : undefined;
const money = (value: unknown) => typeof value === "number" && Number.isSafeInteger(value) && value >= 0 ? value : undefined;
const string = (value: unknown) => typeof value === "string" ? value : undefined;
async function readStatement(id: number, token: string, signal?: AbortSignal): Promise<ParentFinanceStatement | undefined> {
  const value = asObject(await readOptionalFinance(`/job-seekers/finance/contracts/${validId(id)}`, token, signal));
  if (!value || value.contract_id !== id) return undefined;
  return { contract_id: id, agreed_total_toman: money(value.agreed_total_toman), approved_amount_toman: money(value.approved_amount_toman),
    funded_toman: money(value.funded_toman), held_toman: money(value.held_toman), released_toman: money(value.released_toman),
    refunded_toman: money(value.refunded_toman), remaining_to_fund_toman: money(value.remaining_to_fund_toman), disputed_toman: money(value.disputed_toman),
    funding_status: string(value.funding_status), settlement_status: string(value.settlement_status) };
}
async function readTransactions(id: number, token: string, signal?: AbortSignal): Promise<ParentFinanceTransaction[] | undefined> {
  const rows: ParentFinanceTransaction[] = [];
  const seen = new Set<string>();
  const limit = 100;
  for (let offset = 0; offset < 5000; offset += limit) {
    const query = new URLSearchParams({ contract_id: String(validId(id)), limit: String(limit), offset: String(offset) });
    const page = asObject(await readOptionalFinance(`/job-seekers/finance/transactions?${query}`, token, signal));
    if (!page || !Array.isArray(page.items) || typeof page.has_more !== "boolean") return undefined;
    if (page.items.length > limit || (page.has_more && page.items.length !== limit)) return undefined;
    for (const raw of page.items) {
      const item = asObject(raw);
      // Reject the entire result if the backend ignores the contract filter;
      // no account-level or unrelated transaction can be assigned to a child.
      if (!item || item.contract_id !== id || typeof item.id !== "string" || !item.id || seen.has(item.id)) return undefined;
      seen.add(item.id);
      const type = item.type, direction = item.direction;
      if (!((type === "release" && direction === "credit") || (type === "withdrawal" && direction === "debit"))) continue;
      const amount = money(item.amount_toman);
      if (amount === undefined) return undefined;
      rows.push({ id: item.id, contract_id: id, type, direction, amount_toman: amount, status: string(item.status), created_at: string(item.created_at), settled_at: string(item.settled_at),
        timeline: Array.isArray(item.timeline) ? item.timeline.flatMap((rawEvent: unknown) => {
          const event = asObject(rawEvent);
          return event ? [{ kind: string(event.kind), status: string(event.status), created_at: string(event.created_at), amount_toman: money(event.amount_toman) }] : [];
        }) : undefined });
    }
    if (!page.has_more) return rows;
  }
  return undefined;
}
function embeddedSettlement(a: ParentFinanceAgreement): ParentFinanceSettlement | undefined {
  return a.workflow?.settlement;
}
async function hydrate(summary: ParentFinanceAgreement, token: string, signal?: AbortSignal): Promise<ParentFinanceContract> {
  let agreement = summary;
  let incomplete = false;
  try {
    const detail = await readContract<ParentFinanceAgreement>(summary.id, token, signal);
    if (!detail || detail.id !== summary.id || detail.job_seeker_id !== summary.job_seeker_id || !detail.status) throw new Error("پاسخ قرارداد معتبر نیست.");
    agreement = detail;
  } catch {
    ensureSession(token);
    signal?.throwIfAborted();
    incomplete = true;
  }
  const isInternship = agreement.opportunity_type === "internship";
  // Financial endpoints are read separately even when embedded data exists;
  // an embedded server response is the fallback if access/resource is absent.
  const [scheduleResult, settlementResult] = await Promise.allSettled([
    isInternship ? readContract<ParentFinanceSchedule>(agreement.id, token, signal, "payment-schedule") : Promise.resolve(undefined),
    readContract<ParentFinanceSettlement>(agreement.id, token, signal, "settlement"),
  ]);
  ensureSession(token);
  signal?.throwIfAborted();
  const schedule = scheduleResult.status === "fulfilled" ? scheduleResult.value ?? agreement.payment_schedule : agreement.payment_schedule;
  const settlement = settlementResult.status === "fulfilled" ? settlementResult.value ?? embeddedSettlement(agreement) : embeddedSettlement(agreement);
  if (scheduleResult.status === "rejected" || settlementResult.status === "rejected") incomplete = true;
  // Only ask the new endpoints with the parent's own token, and only after
  // verifying the contract is linked. A denied read preserves shared API data.
  const [statementResult, transactionResult] = await Promise.allSettled([
    readStatement(agreement.id, token, signal), readTransactions(agreement.id, token, signal),
  ]);
  ensureSession(token);
  signal?.throwIfAborted();
  const statement = statementResult.status === "fulfilled" ? statementResult.value : undefined;
  const transactions = transactionResult.status === "fulfilled" ? transactionResult.value : undefined;
  return { agreement, schedule, settlement, statement, transactions, incomplete };
}
export async function fetchParentFinance(signal?: AbortSignal): Promise<ParentFinanceData> {
  const token = getParentAccessToken();
  if (!token) throw new Error("لطفاً وارد حساب والد شوید.");
  ensureSession(token);
  const [children, listed] = await Promise.all([getChildren(), getAgreements()]);
  ensureSession(token);
  signal?.throwIfAborted();
  const linked = new Set(children.map(child => child.id));
  const authorized = [...new Map(listed.filter(a => linked.has(a.job_seeker_id)).map(a => [validId(a.id), a])).values()];
  const contracts: ParentFinanceContract[] = [];
  // Keep requests bounded; one inaccessible optional resource cannot hide the rest.
  for (let offset = 0; offset < authorized.length; offset += 4) {
    const batch = await Promise.all(authorized.slice(offset, offset + 4).map(a => hydrate(a, token, signal)));
    ensureSession(token);
    signal?.throwIfAborted();
    contracts.push(...batch);
  }
  return { children, contracts };
}
