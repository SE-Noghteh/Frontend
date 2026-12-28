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
export interface ParentFinanceContract {
  agreement: ParentFinanceAgreement;
  schedule?: ParentFinanceSchedule;
  settlement?: ParentFinanceSettlement;
  /** Detail/resource unavailable; never silently treat missing fields as zero. */
  incomplete: boolean;
}
export interface ParentFinanceData {
  children: ParentChild[];
  contracts: ParentFinanceContract[];
}
export type FinanceFilter = "all" | "paid" | "released" | "held" | "pending" | "simulated";
export type FinanceRowKind = "release" | "installment" | "payout" | "held" | "settlement" | "shortfall" | "funding" | "simulated";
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
}
