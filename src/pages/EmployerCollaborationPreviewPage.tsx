import { ExecutionHero } from "@/components/features/Agreement/ExecutionHero";
import { InternshipAgreementHero } from "@/components/features/Agreement/InternshipAgreementHero";
import { isNegotiating } from "@/components/features/Agreement/model";
import { parentPaymentAllowed, parentPaymentError } from "@/utils/contractParentApproval";
import { Notice } from "@/components/ui/Notice";
import { internshipAgreementUrl, internshipInWorkspace, internshipUsesAgreement, internshipWorkspaceUrl, isUnpaidInternship } from "@/features/internship/workspaceRoute";
import { useRef, useState } from "react";
import { Navigate, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Button, ButtonLink } from "@/components/ui/Button";
import { SectionCard } from "@/components/ui/SectionCard";
import { getEmployerAccessToken, getPublicationQuote, PostingApiError } from "@/services/Employer/postingApi";
import { getEmployerApplications, applicationToApplicant } from "@/services/Employer/applicationApi";
import { EmployerAgreementDetail } from "@/components/features/EmployerAgreement/EmployerAgreementDetail";
import { useToastStore } from "@/store/ui/useToastStore";
import { createAgreementPayment, cancelEmployerAgreement, getEmployerAgreement, getPaymentAttemptKey, markPaymentAttemptFailed, paymentCheckoutUrl } from "@/services/Employer/agreementApi";
import type { AgreementStatus } from "@/types/Agreement/agreement";

const backendStatusLabels: Record<AgreementStatus, string> = {
  awaiting_work_terms: "آماده‌سازی شرایط",
  awaiting_work_terms_approval: "بررسی شرایط",
  awaiting_work_delivery_plan: "تنظیم نسخه‌ها",
  awaiting_work_delivery_plan_review: "بررسی نسخه‌ها",
  awaiting_work_final_approval: "امضای نهایی",
  awaiting_work_funding: "تأمین وجه",

  awaiting_revisions: "در انتظار اصلاح کارفرما", awaiting_signatures: "در انتظار امضای قرارداد",
  awaiting_job_seeker_approval: "منتظر تأیید کارجو", awaiting_parent_approval: "منتظر تأیید والد",
  awaiting_employer_payment: "منتظر پرداخت کارفرما", scheduled: "منتظر شروع همکاری", in_progress: "در حال انجام",
  job_seeker_rejected: "رد توسط کارجو", parent_rejected: "رد توسط والد", cancelled_by_employer: "لغو توسط کارفرما", cancelled_by_job_seeker: "لغو توسط کارجو",
  expired: "منقضی شده", completed: "تکمیل شده", cancelled: "لغو شده",
};

export default function EmployerCollaborationPreviewPage({agreementRoute=false}:{agreementRoute?:boolean}={}) {
  const { adId = "" } = useParams();
  const [params] = useSearchParams();
  if (adId.startsWith("mock-")) return <Navigate replace to={agreementRoute ? "/employer/agreements" : "/employer/collabs"}/>;
  return <BackendAgreement key={`${adId}:${params.get("contractId")}`} adId={adId} contractId={params.get("contractId") ?? ""} agreementRoute={agreementRoute} />;
}

export function BackendAgreement({ adId, contractId, agreementRoute, embedded=false }: { adId: string; contractId: string; agreementRoute:boolean; embedded?:boolean }) {
  const token = getEmployerAccessToken();
  const navigate = useNavigate();
  const client = useQueryClient();
  const showToast = useToastStore(state => state.showToast);
  const lock = useRef(false);
  const [busy, setBusy] = useState<"pay" | "cancel" | null>(null);
  const [notice, setNotice] = useState("");
  const [noticeTone, setNoticeTone] = useState<"info" | "warning">("info");
  const [paymentBlocked, setPaymentBlocked] = useState(false);
  const applications = useQuery({ queryKey: ["employer-applications", adId, token], queryFn: ({signal}) => getEmployerApplications(Number(adId), token, signal), retry: false });
  const fromList = applications.data?.find(item => item.contract_id && item.contract_status && ["awaiting_job_seeker_approval", "awaiting_parent_approval", "awaiting_employer_payment", "scheduled", "in_progress", "completed"].includes(item.contract_status));
  const resolvedId = contractId || String(fromList?.contract_id ?? "");
  const validId = /^\d+$/.test(resolvedId) && Number.isSafeInteger(Number(resolvedId)) && Number(resolvedId) > 0;
  const queryKey = ["employer-agreement", resolvedId, token];
  const query = useQuery({ queryKey, enabled: validId, queryFn: () => getEmployerAgreement(Number(resolvedId)), retry: false, refetchOnMount: "always", refetchOnWindowFocus: "always", refetchInterval: 8000 });
  const quote = useQuery({ queryKey: ["agreement-wallet-balance", token], enabled: !!token && query.data?.opportunityType!=="internship" && query.data?.status === "awaiting_employer_payment" && parentPaymentAllowed(query.data), queryFn: () => getPublicationQuote(token ?? undefined), retry: false });

  const adUrl = `/employer/ads/${encodeURIComponent(adId)}?source=backend&kind=${query.data?.opportunityType ?? "work"}`;
  if ((!validId && applications.isPending) || (validId && query.isPending)) return <p role="status">در حال دریافت توافق...</p>;
  if (!validId || !query.data || query.data.adId !== adId) return <SectionCard title="اطلاعات توافق دریافت نشد"><p role="alert" className="text-error text-label">{query.error?.message || applications.error?.message || "توافق معتبر برای این آگهی پیدا نشد."}</p><div className="mt-4 flex gap-2"><Button variant="secondary" onClick={() => { void applications.refetch(); if (validId) void query.refetch(); }}>تلاش مجدد</Button><ButtonLink to={adUrl}>بازگشت به آگهی</ButtonLink></div></SectionCard>;
  // Real agreement state is authoritative and comes only from the backend.
  const agreement = query.data;
  if(agreement.opportunityType!=="internship")return <Navigate replace to={`/employer/${isNegotiating(agreement.status)?"agreements":"collabs"}/work/${agreement.id}`}/>;
  const applicant = applications.data?.find(item => String(item.contract_id) === agreement.id);
  const name = applicant ? applicationToApplicant(applicant).name : agreement.applicantName;
  const displayAgreement = { ...agreement, applicantName: name, applicantInitial: name.charAt(0) };
  const refresh = async () => {
    const fresh = await query.refetch();
    await Promise.all([client.invalidateQueries({queryKey: ["employer-applications", adId]}), client.invalidateQueries({queryKey: ["agreement-wallet-balance", token]}), client.invalidateQueries({queryKey: ["finance", "employer", token]}), client.invalidateQueries({queryKey: ["employer-agreements", token]}), client.invalidateQueries({queryKey:["employer-posting"]}), client.invalidateQueries({queryKey:["internship-progress-contract","employer",token,agreement.id]})]);
    return fresh;
  };
  const handlePay = async () => {
    if (lock.current || paymentBlocked || agreement.status !== "awaiting_employer_payment" || agreement.paymentStatus === "requires_reconciliation") return;
    if (!parentPaymentAllowed(agreement)) { showToast({tone:"error", title:parentPaymentError}); return; }
    lock.current = true; setBusy("pay"); setNotice(""); setNoticeTone("info");
    let paymentRequested = false;
    try {
      // Recheck before creating/resuming an attempt; never pay against a stale state.
      const before = await query.refetch();
      if (before.isError || before.data?.id !== agreement.id || before.data.adId !== adId) throw new Error("وضعیت توافق دریافت نشد؛ دوباره تلاش کنید.");
      if (before.data.status !== "awaiting_employer_payment" || before.data.paymentStatus === "requires_reconciliation") { showToast({tone:"info", title:"وضعیت توافق تغییر کرده است"}); return; }
      if (!parentPaymentAllowed(before.data)) throw new Error(parentPaymentError);
      const key = getPaymentAttemptKey(agreement.employerId, agreement.id);
      paymentRequested = true;
      const result = await createAgreementPayment(Number(agreement.id), key);
      if (result.status === "failed") {
        markPaymentAttemptFailed(agreement.employerId, agreement.id, key);
        showToast({tone:"error",title:"پرداخت ناموفق بود. می‌توانید یک تلاش جدید انجام دهید."});
      } else if (result.status === "requires_reconciliation") {
        setPaymentBlocked(true);
        setNoticeTone("warning");
        setNotice("پرداخت نیازمند بررسی است؛ پرداخت مجدد انجام ندهید.");
      } else if (result.status === "pending") {
        const url = paymentCheckoutUrl(result.payment_url);
        if (url) { window.location.assign(url); return; }
        showToast({tone:"info", title:"نتیجه پرداخت در حال بررسی است"});
      } else {
        setPaymentBlocked(true);
        setNotice(result.status==="simulated"?"پرداخت آزمایشی در سامانه ثبت شد.":"پاسخ پرداخت دریافت شد. در انتظار به‌روزرسانی وضعیت توافق.");
      }
      const fresh = await refresh();
      if (fresh.isError && result.status !== "failed") showToast({tone:"error",title:"ارتباط برقرار نشد. لطفاً چند لحظه دیگر تلاش کنید."});
      if (!fresh.isError && fresh.data && ["scheduled", "in_progress"].includes(fresh.data.status)) showToast({tone:"success", title:fresh.data.paymentStatus==="held"?"پرداخت ثبت شد":"وضعیت توافق به‌روزرسانی شد"});
    } catch (e) {
      // A failed or ambiguous payment request never advances the agreement locally.
      // Re-read the backend in case it processed the request before the error.
      const fresh = await refresh().catch(() => undefined);
      if (paymentRequested && fresh && !fresh.isError && fresh.data?.id === agreement.id && fresh.data.adId === adId
          && ["scheduled", "in_progress"].includes(fresh.data.status)) {
        setNotice("");
        showToast({tone:"success", title:fresh.data.paymentStatus==="held"?"پرداخت ثبت شد":"وضعیت توافق به‌روزرسانی شد"});
      } else {
        showToast({tone:"error",title:e instanceof PostingApiError && e.status === 503 ? "امکان پرداخت در حال حاضر وجود ندارد. لطفاً دوباره تلاش کنید." : e instanceof Error ? e.message : "درخواست پرداخت ناموفق بود."});
      }
      // Retain the original key on all ambiguous failures.
    } finally { lock.current = false; setBusy(null); }
  };
  const handleCancel = async () => {
    if (lock.current || agreement.status !== "awaiting_job_seeker_approval") return;
    lock.current = true; setBusy("cancel");
    try {
      const cancelled = await cancelEmployerAgreement(Number(agreement.id));
      client.setQueryData(queryKey, cancelled);
      await refresh();
      showToast({tone:"success", title:"توافق لغو شد"});
      navigate(adUrl, {replace:true});
    } catch (e) { showToast({tone:"error",title:e instanceof Error ? e.message : "لغو توافق ناموفق بود."}); await refresh().catch(() => undefined); }
    finally { lock.current = false; setBusy(null); }
  };
  const unpaid = isUnpaidInternship(agreement.paymentMode, agreement.amount);
  const internshipWorkspace = internshipInWorkspace(agreement.status, unpaid);
  const internshipNegotiation = internshipUsesAgreement(agreement.status, unpaid);
  if (!busy && !agreementRoute && internshipNegotiation) return <Navigate replace to={internshipAgreementUrl("employer", adId, agreement.id)} />;
  if (!busy && !embedded && internshipWorkspace) return <Navigate replace to={internshipWorkspaceUrl("employer", adId, agreement.id)} />;
  return <main dir="rtl" className={`ag-collaboration ag-studio ag-employer ${internshipNegotiation?"ag-negotiation":"ag-workspace"}`}>
    {internshipNegotiation?<InternshipAgreementHero title={agreement.title} role="employer"/>:!embedded&&<ExecutionHero title={agreement.title} role="employer" internship/>}

    {query.isError && <Notice tone="error">ارتباط برقرار نشد. لطفاً چند لحظه صبر کنید.</Notice>}
    <EmployerAgreementDetail key={`${agreement.employerId ?? "owner"}:${agreement.id}`} agreement={displayAgreement} onRefresh={refresh} onPay={() => void handlePay()} onCancel={() => void handleCancel()} cancelBusy={busy === "cancel"} payment={{mode:"checkout", walletBalance:quote.isError ? undefined : quote.data?.wallet_balance_toman, walletLoading:quote.isPending, busy:busy === "pay", disabled:paymentBlocked || query.isError || !!busy, notice, noticeTone}} />
  </main>;
}
