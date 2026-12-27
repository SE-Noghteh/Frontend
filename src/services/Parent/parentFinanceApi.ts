import { getAgreements, getChildren } from "./dashboardApi";
import { getParentAccessToken } from "@/services/Auth/Parent/parentToken";
import { checkSessionToken, expireSession } from "@/services/api/session";
import type { ParentFinanceAgreement, ParentFinanceContract, ParentFinanceData, ParentFinanceSchedule, ParentFinanceSettlement } from "@/types/Parent/finance";

/* Shared contract endpoints are documented for the associated parent. Never
 * send a job-seeker/employer token or call their role-specific routes. */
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
  const response = await fetch(`${apiBase()}/contracts/${validId(id)}${resource ? "/" + resource : ""}`, {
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
  return { agreement, schedule, settlement, incomplete };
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
