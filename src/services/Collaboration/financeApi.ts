import { requestForRole } from "@/services/Collaboration/workApi";

export type FinanceRole = "employer" | "seeker";
export type TransactionType = "top_up" | "withdrawal" | "publication_fee" | "escrow" | "release" | "refund";
export type FinanceSummary = {
  available_toman?: number;
  available_to_withdraw_toman?: number;
  held_toman?: number;
  held_for_active_contracts_toman?: number;
  released_toman?: number;
  earned_total_toman?: number;
  refunded_toman?: number;
  pending_withdrawal_toman?: number;
  top_up_presets_toman?: number[];
};
export type FinanceDestination = {
  id: number;
  kind: "card" | "iban";
  bank_name?: string;
  holder_name: string;
  last_four: string;
  masked_number: string;
  is_default: boolean;
  verification_status: string;
};
type FinanceEvent = { kind: string; created_at?: string; amount_toman?: number; status: string };
export type FinanceTransaction = FinanceEvent & {
  id: string;
  type: TransactionType;
  title: string;
  direction: "credit" | "debit";
  balance_after_toman?: number;
  contract_id?: number;
  reference?: string;
  masked_destination?: string;
  failure_reason?: string;
  timeline?: FinanceEvent[];
};
type FinancePage = { items: FinanceTransaction[]; has_more: boolean };
export type FinanceWithdrawal = { id: number; status: string; amount_toman: number; simulated: boolean; created_at?: string; masked_destination?: string };
type TopUp = { id: string; status: string; simulated: boolean; balance_after_toman?: number };
type Funding = { status: string; shortfall_toman: number; wallet_balance_toman: number };
type ContractStatement = {
  title: string;
  agreed_total_toman: number;
  approved_amount_toman: number;
  remaining_to_fund_toman: number;
  payment_mode: string;
  funded_toman: number;
  held_toman: number;
  released_toman: number;
  refunded_toman: number;
  funding_status: string;
  settlement_status: string;
  versions?: { version: number; title: string; share_percent: number; amount_toman: number; approved: boolean }[];
};

const base = (role: FinanceRole) => role === "employer" ? "/employer/finance" : "/job-seekers/finance";
function finance<T>(role: FinanceRole, path: string, method = "GET", data?: object, key?: string) {
  return requestForRole<T>(role, base(role) + path, {
    method,
    body: data === undefined ? undefined : JSON.stringify(data),
    headers: key ? { "Idempotency-Key": key } : undefined,
  });
}
export const financeSummary = (role: FinanceRole) => finance<FinanceSummary>(role, "/summary");
export const financeDestinations = (role: FinanceRole) => finance<FinanceDestination[]>(role, "/destinations");
export const addFinanceDestination = (role: FinanceRole, number: string, holder_name: string) =>
  finance<FinanceDestination>(role, "/destinations", "POST", { number, holder_name });
export const defaultFinanceDestination = (role: FinanceRole, id: number) => finance(role, `/destinations/${id}/default`, "PUT");
export const deleteFinanceDestination = (role: FinanceRole, id: number) => finance(role, `/destinations/${id}`, "DELETE");
export const financeTransactions = (role: FinanceRole, view: "transactions" | "invoices", offset: number, type: string) =>
  finance<FinancePage>(role, `/${view}?limit=20&offset=${offset}${view === "transactions" && type ? "&type=" + encodeURIComponent(type) : ""}`);
export const financeTransaction = (role: FinanceRole, id: string) => finance<FinanceTransaction>(role, "/transactions/" + encodeURIComponent(id));
export const financeContract = (role: FinanceRole, id: number) => finance<ContractStatement>(role, `/contracts/${id}`);
export const fundWorkContract = (id: number) => finance<Funding>("employer", `/contracts/${id}/fund`, "POST");
export const createFinanceTopUp = (amount_toman: number, key: string) => finance<TopUp>("employer", "/top-ups", "POST", { amount_toman }, key);
export const financeWithdrawals = (role: FinanceRole, offset: number) => finance<FinanceWithdrawal[]>(role, `/withdrawals?limit=20&offset=${offset}`);
export const createFinanceWithdrawal = (role: FinanceRole, amount_toman: number, destination_id: number | undefined, key: string) =>
  finance<FinanceWithdrawal>(role, "/withdrawals", "POST", { amount_toman, destination_id }, key);
export const financeWithdrawal = (role: FinanceRole, id: number) => finance<FinanceWithdrawal>(role, `/withdrawals/${id}`);
export const cancelFinanceWithdrawal = (role: FinanceRole, id: number) => finance<FinanceWithdrawal>(role, `/withdrawals/${id}/cancel`, "POST");

export function financeReport(role: FinanceRole, view: "transactions" | "invoices", id: string) {
  const suffix = view === "invoices" ? "print" : "report";
  return requestForRole<string>(role, `${base(role)}/${view}/${encodeURIComponent(id)}/${suffix}`, {}, "text/html");
}
