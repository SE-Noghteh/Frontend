import { Notice } from "@/components/ui/Notice";
import { Landmark, ShieldCheck } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { Dialog } from "@/components/ui/Dialog";
import { formatToman } from "@/utils/formatToman";
import type { EmployerAgreement } from "@/types/Agreement/agreement";

export interface AgreementPaymentView {
  mode: "checkout" | "mock";
  walletBalance?: number;
  walletLoading?: boolean;
  busy?: boolean;
  disabled?: boolean;
  notice?: string;
  noticeTone?: "info" | "warning";
  onMockTopUp?: () => void;
  onMockCancel?: () => void;
}

export function AgreementPaymentPanel({ agreement, payment, onPay }: {
  agreement: EmployerAgreement;
  payment: AgreementPaymentView;
  onPay: () => void;
}) {
  const [confirmOpen, setConfirmOpen] = useState(false);
  const real = payment.mode === "checkout";
  const funding = real && agreement.opportunityType === "internship";
  const balance = payment.walletBalance;
  const insufficient = !real && (agreement.scenario === "insufficient-balance" || (balance !== undefined && balance < agreement.amount));
  const reconciling = real && agreement.paymentStatus === "requires_reconciliation";
  const pending = real && agreement.paymentStatus === "pending";
  const rows = funding ? [
    ["کل کمک‌هزینه", formatToman(agreement.amount)],
  ] : [
    ["مبلغ پروژه", formatToman(agreement.amount)],
    ["موجودی کیف پول", payment.walletLoading ? "…" : balance === undefined ? "—" : formatToman(balance)],
    real ? ["روش پرداخت", "درگاه بانکی"] : ["باقی‌مانده کیف پول بعد از پرداخت", balance === undefined || insufficient ? "—" : formatToman(balance - agreement.amount)],
  ];
  const label = funding ? pending ? "ادامه تأمین وجه" : "تأمین وجه" : real ? pending ? "ادامه پرداخت" : "پرداخت مبلغ توافق" : "پرداخت از کیف پول";
  return <div>
    <dl className="divide-y divide-border-soft text-label">{rows.map(([label, value]) => <div key={label} className="flex items-center justify-between gap-3 py-3"><dt>{label}</dt><dd className="text-end font-bold">{value}</dd></div>)}</dl>
    <div className="mt-4 flex items-start gap-2 text-caption leading-6 text-text-secondary"><ShieldCheck size={17} className="mt-1 shrink-0" /><p>{funding ? "کل کمک‌هزینه باید پیش از شروع دوره تأمین شود." : real ? "مبلغ توافق از طریق درگاه پرداخت می‌شود." : "مبلغ تا تأیید تحویل در امانت باقی می‌ماند."}</p></div>
    {insufficient && <Notice tone="error" className="mt-4">موجودی کیف پول برای پرداخت این توافق کافی نیست.</Notice>}
    {!real && agreement.scenario === "payment-failed" && <Notice tone="error" className="mt-4">پرداخت ناموفق بود. دوباره تلاش کنید.</Notice>}
    {!real && agreement.scenario === "payment-cancelled" && <Notice tone="warning" className="mt-4">پرداخت لغو شد.</Notice>}
    {real && agreement.paymentStatus === "failed" && <Notice tone="error" className="mt-4">آخرین پرداخت ناموفق بوده است.</Notice>}
    {insufficient && payment.onMockTopUp && <Button fullWidth variant="secondary" className="mt-4" onClick={payment.onMockTopUp}>شارژ کیف پول</Button>}
    <Button fullWidth className="mt-4" disabled={insufficient || reconciling || payment.disabled || payment.busy} loading={payment.busy} startIcon={<Landmark size={17} />} onClick={() => setConfirmOpen(true)}>{label}</Button>
    <Dialog showCloseButton={false} isOpen={confirmOpen} title={funding ? "تأیید تأمین وجه کارآموزی" : "تأیید پرداخت توافق"} onClose={() => setConfirmOpen(false)}>
      <p className="text-label leading-7">{funding ? "مبلغ تأمین وجه" : "مبلغ قابل پرداخت"} <b>{formatToman(agreement.amount)}</b></p>
      <p className="mt-2 text-caption leading-6 text-text-secondary">{funding ? "پس از تأیید، درخواست تأمین وجه این قرارداد ثبت می‌شود." : real ? "پس از تأیید، فرایند پرداخت آغاز می‌شود." : "با تأیید، مبلغ از کیف پول شما پرداخت می‌شود."}</p>
      <div className="mt-5 flex gap-3"><Button variant="secondary" className="flex-1" onClick={() => { setConfirmOpen(false); payment.onMockCancel?.(); }}>انصراف</Button><Button className="flex-1" disabled={payment.busy || payment.disabled || reconciling} onClick={() => { setConfirmOpen(false); onPay(); }}>تأیید و ادامه</Button></div>
    </Dialog>
  </div>;
}
