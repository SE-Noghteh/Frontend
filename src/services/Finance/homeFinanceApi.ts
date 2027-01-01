import { monitorFetch } from "@/monitoring/api";
import { checkSessionToken, expireSession, getRoleToken } from "@/services/api/session";

const endpoints = {
  employer: { path: "/employer/finance/summary", field: "available_toman" },
  jobseeker: { path: "/job-seekers/finance/summary", field: "available_to_withdraw_toman" },
} as const;

type FinanceRole = keyof typeof endpoints;

/** Read only the wallet balance for the signed-in dashboard role. */
export async function getHomeWalletBalance(role: FinanceRole, token: string | null, signal?: AbortSignal): Promise<number> {
  const ensureSession = () => {
    if (!token || getRoleToken(role) !== token || !checkSessionToken(role, token)) {
      throw new Error("نشست ورود معتبر نیست.");
    }
  };
  ensureSession();
  const { path, field } = endpoints[role];
  const base = import.meta.env.DEV ? "/api/v1" : ((import.meta.env.VITE_API_BASE_URL as string | undefined)?.replace(/\/+$/, "") || "https://senoghteh.fpna.ir/v1");
  const timeout = AbortSignal.timeout(20_000);
  const response = await monitorFetch(base + path, {
    headers: { Accept: "application/json", Authorization: `Bearer ${token}` },
    cache: "no-store", credentials: "omit",
    signal: signal ? AbortSignal.any([signal, timeout]) : timeout,
  });
  if (response.status === 401 && token) expireSession(role, token);
  ensureSession();
  if (!response.ok) throw new Error("دریافت موجودی کیف پول ناموفق بود.");
  const data: unknown = await response.json();
  ensureSession();
  signal?.throwIfAborted();
  const amount = data && typeof data === "object" && !Array.isArray(data) ? (data as Record<string, unknown>)[field] : undefined;
  if (typeof amount !== "number" || !Number.isSafeInteger(amount) || amount < 0) throw new Error("موجودی دریافتی معتبر نیست.");
  return amount;
}
