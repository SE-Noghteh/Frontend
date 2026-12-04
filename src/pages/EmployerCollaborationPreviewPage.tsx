import { useMemo, useState } from "react";
import { Navigate, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { BriefcaseBusiness, GraduationCap } from "lucide-react";
import { PageHeader } from "@/components/shared/PageHeader/PageHeader";
import { StatusChip } from "@/components/ui/StatusChip";
import { EmployerAgreementDetail } from "@/components/features/EmployerAgreement/EmployerAgreementDetail";
import { mockEmployerAgreement } from "@/data/mockEmployerAgreements";
import { useEmployerStore } from "@/store/employer/useEmployerStore";
import { useToastStore } from "@/store/ui/useToastStore";
import { createAgreementPayment, cancelEmployerAgreement } from "@/services/Employer/agreementApi";
import type { AgreementScenario, EmployerAgreement } from "@/types/Agreement/agreement";

const scenarios = new Set<AgreementScenario>(["awaiting-jobseeker", "editing-terms", "awaiting-parent", "payment", "insufficient-balance", "payment-failed", "payment-cancelled", "payment-held", "in-progress", "late", "delivery-review", "revision-requested", "revision-progress", "revision-history", "payout", "completed", "dispute-review", "dispute-split", "dispute-refund", "cancel-dialog", "cancel-settlement", "cancelled-by-seeker", "seeker-change-requested", "seeker-change-rejected", "seeker-counter-offer", "internship-unpaid", "internship-paid", "internship-completed"]);

/** Employer collaboration page. Mock scenarios mirror the delivered Figma states until their API endpoints arrive. */
export default function EmployerCollaborationPreviewPage() {
  const { adId = "" } = useParams(); const [params] = useSearchParams(); const navigate = useNavigate();
  const ad = useEmployerStore((state) => state.ads.find((item) => item.id === adId));
  const showToast = useToastStore((state) => state.showToast); const [busy, setBusy] = useState(false);
  const scenarioParam = params.get("scenario"); const scenario: AgreementScenario = scenarios.has(scenarioParam as AgreementScenario) ? scenarioParam as AgreementScenario : "awaiting-jobseeker";
  const isMock = adId.startsWith("mock-");
  const agreement = useMemo<EmployerAgreement>(() => {
    const item = mockEmployerAgreement(scenario);
    return ad ? { ...item, adId, title: ad.title, amount: ad.budget ?? item.amount, deliveryDate: ad.deliveryDate ?? item.deliveryDate, deliverables: ad.deliverables ?? item.deliverables } : item;
  }, [ad, adId, scenario]);
  if (!ad && isMock) return <Navigate to="/employer/ads" replace />;
  const kind = ad?.kind === "internship" || scenario.startsWith("internship-") ? "internship" : "work";
  const handlePay = async () => {
    if (busy) return; setBusy(true);
    try {
      if (!isMock && /^\d+$/.test(agreement.id)) { const payment = await createAgreementPayment(Number(agreement.id), crypto.randomUUID()); if (payment.payment_url) window.location.assign(payment.payment_url); }
      else showToast({ tone: "success", title: "پرداخت شبیه‌سازی شد", description: "مبلغ توافق با موفقیت در امانت زدلنسر قرار گرفت." });
    } catch { showToast({ tone: "error", title: "پرداخت انجام نشد", description: "وضعیت کیف پول و اتصال به سرور را بررسی کنید." }); } finally { setBusy(false); }
  };
  const handleCancel = async () => {
    try { if (!isMock && /^\d+$/.test(agreement.id)) await cancelEmployerAgreement(Number(agreement.id)); showToast({ tone: "success", title: "همکاری لغو شد", description: "وضعیت توافق به‌روزرسانی شد." }); navigate("/employer/ads"); }
    catch { showToast({ tone: "error", title: "لغو ناموفق بود", description: "این توافق دیگر قابل لغو نیست یا اطلاعات آن به‌روز نیست." }); }
  };
  return <main dir="rtl" className="flex min-w-0 flex-col gap-5 pb-6 lg:gap-6">
    <PageHeader breadcrumb={[{ label: "همکاری‌ها", to: "/employer/ads" }, { label: agreement.title, to: `/employer/ads/${adId}` }, { label: "توافق" }]} title={agreement.title} subtitle={kind === "internship" ? "مدیریت توافق کارآموزی" : "مدیریت توافق همکاری"} eyebrow={<><StatusChip tone="warning">در توافق</StatusChip><StatusChip tone="peach">{kind === "internship" ? <GraduationCap size={13} /> : <BriefcaseBusiness size={13} />}{kind === "internship" ? "کارآموزی" : "کاری"}</StatusChip></>} />
    <EmployerAgreementDetail agreement={agreement} onPay={() => void handlePay()} onCancel={() => void handleCancel()} />
  </main>;
}
