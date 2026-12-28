import type { ParentAgreement, ParentChild } from "@/services/Parent/dashboardApi";
import type { ServerInstallment, ServerSchedule, ServerSettlement } from "@/services/Employer/agreementWorkflowApi";

/** Financial fields returned by the shared contract API for an associated parent. */
export interface ParentFinanceInstallment extends ServerInstallment {
  contract_id?: number;
  payout_reference?: string;
}
export interface ParentFinanceSchedule extends ServerSchedule {
  installments?: ParentFinanceInstallment[];
}
export interface ParentFinanceSettlement extends ServerSettlement {
  recorded_by?: string;
}
export interface ParentWorkRelease {
  version: number;
  released_toman?: number;
  approved_at?: string;
}
export interface ParentFinanceAgreement extends ParentAgreement {
  versioned_work?: boolean;
  funded_at?: string;
  payment_deadline?: string;
  updated_at?: string;
  payment_schedule?: ParentFinanceSchedule;
  work?: {
    stage?: string;
    released_toman?: number;
    funding_shortfall_toman?: number;
    completed_at?: string;
    current_version?: number;
    terms?: { amount_toman?: number };
    deliveries?: ParentWorkRelease[];
  };
}
/** Read-only projection of a finance statement, scoped to a linked contract. */
export interface ParentFinanceStatement {
  contract_id: number;
  agreed_total_toman?: number;
  approved_amount_toman?: number;
  funded_toman?: number;
  held_toman?: number;
  released_toman?: number;
  refunded_toman?: number;
  remaining_to_fund_toman?: number;
  disputed_toman?: number;
  funding_status?: string;
  settlement_status?: string;
}
export interface ParentFinanceEvent {
  amount_toman?: number;
  created_at?: string;
  kind?: string;
  status?: string;
}
export interface ParentFinanceTransaction {
  id: string;
  contract_id: number;
  type: "release" | "withdrawal";
  direction: "credit" | "debit";
  amount_toman: number;
  status?: string;
  created_at?: string;
  settled_at?: string;
  timeline?: ParentFinanceEvent[];
}
export interface ParentFinanceContract {
  agreement: ParentFinanceAgreement;
  schedule?: ParentFinanceSchedule;
  settlement?: ParentFinanceSettlement;
  statement?: ParentFinanceStatement;
  transactions?: ParentFinanceTransaction[];
  /** Detail/resource unavailable; never silently treat missing fields as zero. */
  incomplete: boolean;
}
export interface ParentFinanceData {
  children: ParentChild[];
  contracts: ParentFinanceContract[];
}
export type FinanceFilter = "all" | "paid" | "released" | "held" | "pending" | "simulated" | "withdrawal";
export type FinanceRowKind = "release" | "installment" | "payout" | "held" | "settlement" | "shortfall" | "funding" | "simulated" | "transaction";
export interface FinanceRow {
  key: string;
  contract: ParentFinanceContract;
  kind: FinanceRowKind;
  filter: Exclude<FinanceFilter, "all"> | "other";
  label: string;
  status: string;
  tone: "success" | "warning" | "info" | "error" | "neutral";
  amount?: number;
  date?: string;
  installment?: ParentFinanceInstallment;
  release?: ParentWorkRelease;
  transaction?: ParentFinanceTransaction;
}
