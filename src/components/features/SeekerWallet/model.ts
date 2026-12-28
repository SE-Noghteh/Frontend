export type Destination = {
  id: string;
  type: "card" | "iban";
  label: string;
  last4: string;
  holder?: string;
};

export type Transaction = {
  id: string;
  kind: "deposit" | "withdrawal";
  title: string;
  reference: string;
  date: string;
  amount: number;
  status: "completed" | "pending" | "failed";
  gross?: number;
};

export const MIN_WITHDRAWAL = 100_000;
export const INITIAL_BALANCE = 4_200_000;
export const MOCK_ESCROW = 2_400_000;
export const MOCK_AWAITING_ADMIN = 2_160_000;

export const initialDestinations: Destination[] = [
  { id: "card-1", type: "card", label: "کارت بانک ملی", last4: "1234" },
  { id: "iban-1", type: "iban", label: "شبا · بانک ملت", last4: "4210" },
];

export const initialTransactions: Transaction[] = [
  { id: "817172905", kind: "deposit", title: "واریز · طراحی پست‌های پاییز", reference: "استودیو سپیدار", date: "1405/09/12", amount: 2_160_000, gross: 2_400_000, status: "completed" },
  { id: "817172904", kind: "withdrawal", title: "برداشت به کارت", reference: "بانک ملی · •••• ۱۲۳۴", date: "1405/09/05", amount: 1_500_000, status: "pending" },
  { id: "817172903", kind: "deposit", title: "کمک‌هزینه · کارآموزی طراحی رابط", reference: "استودیو پیکسل", date: "1405/08/30", amount: 1_500_000, gross: 1_500_000, status: "completed" },
  { id: "817172902", kind: "withdrawal", title: "برداشت به شبا", reference: "IR••••۴۲۱۰", date: "1405/08/18", amount: 900_000, status: "completed" },
  { id: "817172901", kind: "withdrawal", title: "برداشت ناموفق", reference: "کارت •••• ۶۲۱۹", date: "1405/08/10", amount: 700_000, status: "failed" },
];

export type Filter = "all" | "deposit" | "withdrawal" | "pending";

export function matchesFilter(item: Transaction, filter: Filter) {
  return filter === "all" || (filter === "pending" ? item.status === "pending" : item.kind === filter);
}

export function withdrawalError(raw: string, balance: number) {
  if (!/^\d+$/.test(raw) || !Number.isSafeInteger(Number(raw))) return "مبلغ معتبر وارد کنید.";
  const amount = Number(raw);
  if (amount < MIN_WITHDRAWAL) return "حداقل مبلغ برداشت ۱۰۰٬۰۰۰ تومان است.";
  if (amount > balance) return "مبلغ برداشت بیشتر از موجودی قابل برداشت است.";
  return "";
}

export function parseDestination(raw: string): Pick<Destination, "type" | "last4"> | null {
  const clean = raw.replace(/[\s-]/g, "").toUpperCase();
  if (/^\d{16}$/.test(clean)) return { type: "card", last4: clean.slice(-4) };
  if (/^(IR)?\d{24}$/.test(clean)) return { type: "iban", last4: clean.slice(-4) };
  return null;
}
