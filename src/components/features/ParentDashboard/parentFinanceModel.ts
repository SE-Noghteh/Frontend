import type { MockBankAccount, MockBankCard, WalletTransaction, WalletTransactionKind } from "@/types/Employer/finance";

// A separate, illustrative ledger. Never use real agreements or payment endpoints here.
export interface ParentFinanceState {
  balance: number;
  transactions: WalletTransaction[];
  readonly cards: readonly MockBankCard[];
  accounts: MockBankAccount[];
}
export const positiveAmount = (n: number) => Number.isSafeInteger(n) && n > 0;
export function initialFinance(): ParentFinanceState {
  const rows: WalletTransaction[] = [
    {id:"sample-1003",kind:"escrow",amount:1200000,balanceAfter:650000,description:"کمک‌هزینه همکاری در جریان",status:"pending",createdAt:"2026-11-30T09:00:00Z",note:"در امانت؛ قابل برداشت نیست."},
    {id:"sample-1002",kind:"release",amount:650000,balanceAfter:650000,description:"دستمزد همکاری تکمیل‌شده",status:"completed",createdAt:"2026-11-25T09:00:00Z"},
  ];
  return {balance:650000, transactions:rows, cards:[{id:"sample-card-1",bank:"بانک ملی",last4:"4037",holder:"دارنده کارت",isDefault:true},{id:"sample-card-2",bank:"بانک ملت",last4:"6104",holder:"دارنده کارت",isDefault:false}],accounts:[{id:"sample-account-1",label:"شبا ···· ۴۵۲۱",last4:"4521"}]};
}
export const storageKey = (parentId: number) => `noghteh.parent.finance.sample.v1:${parentId}`;
export function loadFinance(parentId: number): ParentFinanceState {
  try {
    const s = JSON.parse(localStorage.getItem(storageKey(parentId)) ?? "null") as ParentFinanceState | null;
    if (s && Number.isSafeInteger(s.balance) && s.balance >= 0 && Array.isArray(s.transactions) && Array.isArray(s.cards) && Array.isArray(s.accounts)) return s;
  } catch { /* storage unavailable */ }
  return initialFinance();
}
export function storeFinance(parentId: number, state: ParentFinanceState) {
  try { localStorage.setItem(storageKey(parentId),JSON.stringify(state)); } catch { /* remain usable in memory */ }
}
function append(s: ParentFinanceState, kind: WalletTransactionKind, amount: number, id: string, now: string, description: string, reference?: string): ParentFinanceState {
  const balance = s.balance+amount;
  return {...s,balance,transactions:[{id,kind,amount,balanceAfter:balance,createdAt:now,description,reference,status:kind==="withdrawal"?"pending":"completed"},...s.transactions]};
}
export function topUp(s: ParentFinanceState, amount:number,id:string,now:string): ParentFinanceState | null {
  return positiveAmount(amount) && Number.isSafeInteger(s.balance+amount) ? append(s,"top-up",amount,id,now,"شارژ کیف پول") : null;
}
export function withdraw(s: ParentFinanceState, amount:number, accountId:string,id:string,now:string): ParentFinanceState | null {
  const account=s.accounts.find(a=>a.id===accountId);
  return account && positiveAmount(amount) && amount<=s.balance ? append(s,"withdrawal",-amount,id,now,"برداشت از کیف پول",account.label) : null;
}
export function addAccount(s:ParentFinanceState,account:MockBankAccount): ParentFinanceState | null {
  return /^\d{4}$/.test(account.last4)&&!s.accounts.some(a=>a.last4===account.last4)?{...s,accounts:[...s.accounts,account]}:null;
}
