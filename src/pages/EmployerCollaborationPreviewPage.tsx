import PreviewLaunch from "@/components/features/Agreement/PreviewLaunch";
import { isNegotiating } from "@/components/features/Agreement/model";
import { hasDeliveryPlan } from "@/components/features/Agreement/deliveryPlan";
import { reviewToAd } from "@/services/Employer/postingView";
import { settlementPreview, previewLabel } from "@/services/Collaboration/settlementPreview";
import { makeInternshipPlan, internshipModes, internshipInstallments, shiftMonth, tehranDay, type InternshipPaymentMode } from "@/services/Employer/internshipPlan";
import { normalizeAdDeadline } from "@/utils/employerAdStatus";
import { parentPaymentAllowed, parentPaymentError } from "@/utils/contractParentApproval";
import { Notice } from "@/components/ui/Notice";
import { useEffect, useMemo, useRef, useState } from "react";
import { Navigate, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Button, ButtonLink } from "@/components/ui/Button";
import { SectionCard } from "@/components/ui/SectionCard";
import { getEmployerAccessToken, getPublicationQuote, getPostingById, PostingApiError } from "@/services/Employer/postingApi";
import { getEmployerApplications, applicationToApplicant } from "@/services/Employer/applicationApi";
import { BriefcaseBusiness, GraduationCap } from "lucide-react";
import { PageHeader } from "@/components/shared/PageHeader/PageHeader";
import { StatusChip } from "@/components/ui/StatusChip";
import { seedWorkflow, readWorkflow, writeWorkflow, transitionWorkflow, workflowScenario, workflowFunded, type WorkflowAction } from "@/services/Employer/agreementWorkflow";
import { EmployerAgreementDetail } from "@/components/features/EmployerAgreement/EmployerAgreementDetail";
import { mockEmployerAgreement } from "@/data/mockEmployerAgreements";
import { useEmployerStore } from "@/store/employer/useEmployerStore";
import { useToastStore } from "@/store/ui/useToastStore";
import { createAgreementPayment, cancelEmployerAgreement, getEmployerAgreement, getPaymentAttemptKey, markPaymentAttemptFailed, paymentCheckoutUrl } from "@/services/Employer/agreementApi";
import type { AgreementScenario, EmployerAgreement, AgreementStatus } from "@/types/Agreement/agreement";

const scenarios = new Set<AgreementScenario>(["awaiting-jobseeker", "editing-terms", "awaiting-parent", "payment", "insufficient-balance", "payment-failed", "payment-cancelled", "payment-held", "in-progress", "late", "delivery-review", "revision-requested", "revision-progress", "revision-history", "payout", "completed", "dispute-review", "dispute-split", "dispute-refund", "cancel-dialog", "cancel-settlement", "cancelled-by-seeker", "seeker-change-requested", "seeker-change-rejected", "seeker-counter-offer", "internship-unpaid", "internship-paid", "internship-completed"]);
const backendStatusLabels: Record<AgreementStatus, string> = {
  awaiting_job_seeker_approval: "منتظر تأیید کارجو", awaiting_parent_approval: "منتظر تأیید والد",
  awaiting_employer_payment: "منتظر پرداخت کارفرما", scheduled: "منتظر شروع همکاری", in_progress: "در حال انجام",
  job_seeker_rejected: "رد توسط کارجو", parent_rejected: "رد توسط والد", cancelled_by_employer: "لغو توسط کارفرما", cancelled_by_job_seeker: "لغو توسط کارجو",
  expired: "منقضی شده", completed: "تکمیل شده", cancelled: "لغو شده",
};

export default function EmployerCollaborationPreviewPage({agreementRoute=false}:{agreementRoute?:boolean}={}) {
  const { adId = "" } = useParams();
  const [params] = useSearchParams();
  if (!adId.startsWith("mock-") || params.get("source") === "backend") return <BackendAgreement key={`${adId}:${params.get("contractId")}`} adId={adId} contractId={params.get("contractId") ?? ""} agreementRoute={agreementRoute} />;
  return <MockAgreement agreementRoute={agreementRoute} key={`${adId}:${params.get("flow") === "1" || !params.has("scenario") ? "resume" : params.get("scenario")+":"+(params.get("overdue")??"")+":"+(params.get("internship")??"")+":"+(params.get("onsite")??"")+":"+(params.get("months")??"")}`} />;
}

function BackendAgreement({ adId, contractId, agreementRoute }: { adId: string; contractId: string; agreementRoute:boolean }) {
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
  const posting=useQuery({queryKey:["employer-posting","detail",adId,"work",token],enabled:!!token&&!!query.data&&isNegotiating(query.data.status)&&query.data.opportunityType!=="internship"&&!hasDeliveryPlan(query.data.deliverables),queryFn:()=>getPostingById(Number(adId),token!,"work"),retry:false});
  const adUrl = `/employer/ads/${encodeURIComponent(adId)}?source=backend&kind=${query.data?.opportunityType ?? "work"}`;
  if ((!validId && applications.isPending) || (validId && query.isPending)) return <p role="status">در حال دریافت توافق...</p>;
  if (!validId || !query.data || query.data.adId !== adId) return <SectionCard title="اطلاعات توافق دریافت نشد"><p role="alert" className="text-error text-label">{query.error?.message || applications.error?.message || "توافق معتبر برای این آگهی پیدا نشد."}</p><div className="mt-4 flex gap-2"><Button variant="secondary" onClick={() => { void applications.refetch(); if (validId) void query.refetch(); }}>تلاش مجدد</Button><ButtonLink to={adUrl}>بازگشت به آگهی</ButtonLink></div></SectionCard>;
  // Real agreement state is authoritative and comes only from the backend.
  const agreement = query.data;
  const applicant = applications.data?.find(item => String(item.contract_id) === agreement.id);
  const name = applicant ? applicationToApplicant(applicant).name : agreement.applicantName;
  const displayAgreement = { ...agreement, applicantName: name, applicantInitial: name.charAt(0) };
  const refresh = async () => {
    const fresh = await query.refetch();
    await Promise.all([client.invalidateQueries({queryKey: ["employer-applications", adId]}), client.invalidateQueries({queryKey: ["agreement-wallet-balance", token]}), client.invalidateQueries({queryKey: ["employer-agreements", token]}), client.invalidateQueries({queryKey:["employer-posting"]})]);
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
        setNotice(result.status==="simulated"?"مرحله پرداخت ثبت شد.":"پاسخ پرداخت دریافت شد. در انتظار به‌روزرسانی وضعیت توافق.");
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
  if(isNegotiating(agreement.status)&&agreement.opportunityType!=="internship"){
    if(!agreementRoute&&!busy)return <Navigate replace to={`/employer/agreements/${encodeURIComponent(adId)}?source=backend&kind=work&contractId=${encodeURIComponent(agreement.id)}`}/>;
    if(posting.isPending&&posting.fetchStatus==="fetching")return <SectionCard>در حال دریافت برنامه تحویل آگهی...</SectionCard>;
    const adOutput=posting.data?reviewToAd(posting.data).deliverables:undefined;
    return <PreviewLaunch role="employer" agreement={{...displayAgreement,deliverables:adOutput&&(displayAgreement.deliverables==="—"||hasDeliveryPlan(adOutput)&&!hasDeliveryPlan(displayAgreement.deliverables))?adOutput:displayAgreement.deliverables}}/>;
  }
  if(agreementRoute&&!isNegotiating(agreement.status)&&!busy)return <Navigate replace to={`/employer/ads/${encodeURIComponent(adId)}/collaboration?source=backend&kind=${agreement.opportunityType??"work"}&contractId=${encodeURIComponent(agreement.id)}`}/>;
  const preview = settlementPreview(agreement);
  const failed = ["job_seeker_rejected", "parent_rejected", "cancelled_by_employer", "cancelled_by_job_seeker", "expired", "cancelled"].includes(agreement.status);
  return <main dir="rtl" className="flex min-w-0 flex-col gap-5 pb-6 lg:gap-6">
    <PageHeader breadcrumb={[{label:isNegotiating(agreement.status)?"تنظیم قراردادها":"همکاری‌ها",to:isNegotiating(agreement.status)?"/employer/agreements":"/employer/collabs"},{label:"آگهی‌ها",to:"/employer/ads"},{label:agreement.title,to:adUrl},{label:"توافق"}]} title={agreement.title} eyebrow={<>{preview ? <StatusChip tone="success">{previewLabel}</StatusChip> : !["scheduled","in_progress"].includes(agreement.status) && <StatusChip tone={failed ? "error" : agreement.status === "completed" ? "success" : "info"}>{backendStatusLabels[agreement.status]}</StatusChip>}<StatusChip tone="employer">{agreement.opportunityType==="internship"?<><GraduationCap size={13}/>کارآموزی</>:<><BriefcaseBusiness size={13}/>کاری</>}</StatusChip></>} />
    {query.isError && <Notice tone="error">ارتباط برقرار نشد. لطفاً چند لحظه صبر کنید.</Notice>}
    <EmployerAgreementDetail key={`${agreement.employerId ?? "owner"}:${agreement.id}`} agreement={displayAgreement} onRefresh={refresh} onPay={() => void handlePay()} onCancel={() => void handleCancel()} cancelBusy={busy === "cancel"} payment={{mode:"checkout", walletBalance:quote.isError ? undefined : quote.data?.wallet_balance_toman, walletLoading:quote.isPending, busy:busy === "pay", disabled:paymentBlocked || query.isError || !!busy, notice, noticeTone}} />
  </main>;
}

function MockAgreement({agreementRoute}:{agreementRoute:boolean}) {
  const { adId = "" } = useParams(); const [params, setParams] = useSearchParams(); const navigate = useNavigate();
  const ad = useEmployerStore(state => state.ads.find(item => item.id === adId));
  const showToast = useToastStore(state => state.showToast);
  const [demoBalance, setDemoBalance] = useState<number | null>(null);
  const scenarioParam = params.get("scenario"); const initial: AgreementScenario = scenarios.has(scenarioParam as AgreementScenario) ? scenarioParam as AgreementScenario : "awaiting-jobseeker";
  const [flow, setFlow] = useState(() => {
    const stored = params.get("flow") === "1" || !params.has("scenario") ? readWorkflow(adId) : null;
    if(stored && (stored.internship || ad?.kind!=="internship")) return stored.startDate?stored:{...stored,startDate:stored.internship?.startDate??(["work","review","revision","settlement","completed","dispute"].includes(stored.phase)?tehranDay():normalizeAdDeadline(ad?.startDate)||tehranDay())};
    const seeded=stored??seedWorkflow(initial, undefined, params.get("overdue") === "1");
    const today=tehranDay();
    const requested=params.get("internship") as InternshipPaymentMode;
    const isInternship=ad?.kind==="internship" || initial.startsWith("internship-");
    if(isInternship) {
      const mode=internshipModes.includes(requested)?requested:initial==="internship-unpaid"||ad?.hasAllowance===false?"unpaid":"monthly";
      const phase=seeded.phase==="payment"&&["unpaid","end"].includes(mode)?"scheduled":seeded.phase;
      const monthsInput=Number(params.get("months")??ad?.internshipDuration??5);
      const months=Number.isInteger(monthsInput)&&monthsInput>=1&&monthsInput<=24?monthsInput:5;
      const start=["work","review","revision","settlement","completed","dispute"].includes(phase)?shiftMonth(today,phase==="work"||phase==="revision"?-1:-months):(normalizeAdDeadline(ad?.startDate)>today?normalizeAdDeadline(ad?.startDate):shiftMonth(today,1));
      const stipend=ad?.budget && ad.budget>0?ad.budget:1500000; // internship ads store a monthly stipend, not a whole-course amount
      const plan=makeInternshipPlan(mode,stipend*months,months,start);
      const installments=internshipInstallments(plan);
      if(["work","review","revision","settlement","completed","scheduled","dispute"].includes(phase)) {
        plan.funded=phase==="completed"?installments.map(x=>x.index):mode==="monthly"?installments.filter(x=>x.due<today||phase==="scheduled"&&x.index===1).map(x=>x.index):mode==="upfront"||mode==="upfront-monthly"?installments.map(x=>x.index):[];
      }
      plan.released=installments.filter(x=>plan.funded.includes(x.index)&&(phase==="completed"||x.release<today)).map(x=>x.index);
      return {...seeded,phase,internship:plan,startDate:start,versions:seeded.versions.map(v=>({...v,description:v.number===1?"گزارش فعالیت‌ها و خروجی‌های دوره برای بررسی آماده است.":"گزارش دوره مطابق بازخورد اصلاح شد."}))};
    }
    const start=seeded.phase==="scheduled"?(normalizeAdDeadline(ad?.startDate)>today?normalizeAdDeadline(ad?.startDate):new Date(Date.parse(today)+3*86400000).toISOString().slice(0,10)):["work","review","revision","settlement","completed","dispute"].includes(seeded.phase)?today:normalizeAdDeadline(ad?.startDate)||today;
    return {...seeded,startDate:start};
  });
  const seedRef = useRef(false);
  useEffect(() => {
    if (!seedRef.current) {
      seedRef.current=true;
      try { writeWorkflow(adId,flow); if(params.get("flow")!=="1" || params.has("view") || params.has("early")) setParams(old=>{const next=new URLSearchParams(old);next.set("flow","1");next.delete("view");next.delete("early");return next;},{replace:true}); } catch { showToast({tone:"error",title:"ذخیره اطلاعات همکاری انجام نشد"}); }
    }
    const sync=()=>{const value=readWorkflow(adId);if(value)setFlow(value);};
    window.addEventListener("storage",sync);window.addEventListener("local-collaboration-changed",sync);
    return ()=>{window.removeEventListener("storage",sync);window.removeEventListener("local-collaboration-changed",sync);};
  },[adId,flow,showToast,params,setParams]);
  useEffect(()=>{
    if(flow.phase!=="scheduled" || !flow.startDate) return;
    const advance=()=>{const current=readWorkflow(adId);if(current?.phase==="scheduled"&&current.startDate&&current.startDate<=tehranDay()){const next=transitionWorkflow(current,{type:"startWhenDue"});writeWorkflow(adId,next);setFlow(next);}};
    advance();const timer=window.setInterval(advance,30000);return ()=>window.clearInterval(timer);
  },[adId,flow.phase,flow.startDate]);
  const scenario = workflowScenario(flow,initial);
  const agreement = useMemo<EmployerAgreement>(() => {
    const item = mockEmployerAgreement(scenario);
    const amount = flow.internship?.total ?? (ad?.budget ?? item.amount);
    const needsParent = flow.applicant?.age !== undefined ? flow.applicant.age < 18 : flow.requiresParent || scenario === "awaiting-parent" || initial === "awaiting-parent";
    const status = flow.phase === "cancelled" ? "cancelled_by_employer" : item.status;
    return { ...item, status, adId, id:`mock-agreement-${adId}`, applicantName:flow.applicant?.name??item.applicantName, applicantInitial:(flow.applicant?.name??item.applicantName).charAt(0),applicantAge:flow.applicant?.age??(needsParent?16:20),applicantRole:flow.applicant?.title??item.applicantRole,requiresParentApproval:needsParent, amount, heldAmount: flow.internship ? 0 : workflowFunded(flow)&&!["completed","cancelled"].includes(flow.phase)?amount:0, title: ad?.title ?? item.title, startDate: flow.internship?.startDate ?? flow.startDate ?? ad?.startDate, deliveryDate: flow.internship?.endDate ?? (scenario==="late"?new Date(Date.parse(tehranDay())-86400000).toISOString().slice(0,10):flow.startDate&&normalizeAdDeadline(ad?.deliveryDate)<flow.startDate?new Date(Date.parse(flow.startDate)+14*86400000).toISOString().slice(0,10):ad?.deliveryDate ?? item.deliveryDate), workMode: params.get("onsite")==="1" || ad?.collaborationMode==="حضوری" ? "onsite" : ad?.collaborationMode==="ترکیبی" ? "hybrid" : "online", deliverables: ad?.deliverables ?? item.deliverables };
  }, [ad, adId, scenario, flow, initial, params]);
  if (!ad) return <Navigate to="/employer/ads" replace />;
  const kind = flow.internship || ad.kind === "internship" || scenario.startsWith("internship-") ? "internship" : "work";
  const dispatch=(action:WorkflowAction)=>{
    try {
      const current=readWorkflow(adId)??flow;
      const next=transitionWorkflow(current,action);
      writeWorkflow(adId,next); setFlow(next);
      setParams(old=>{const nextParams=new URLSearchParams(old);nextParams.set("flow","1");nextParams.set("scenario",workflowScenario(next,initial));nextParams.delete("overdue");return nextParams;},{replace:true});
      showToast({tone:"success",title:action.type==="recordReceipt"?"دریافت خروجی ثبت شد":action.type==="fundInternship"?"پرداخت کمک‌هزینه ثبت شد":action.type==="internshipPlan"?"شرایط کمک‌هزینه ثبت شد":action.type==="review"?action.decision==="revision"?"درخواست اصلاح ثبت شد":action.decision==="approve"?"تحویل تأیید شد":"بازخورد ثبت شد":action.type==="rate"?"امتیاز و نظر ثبت شد":action.type==="report"?"گزارش ثبت شد":action.type==="cancelAgreement"?"همکاری لغو شد":"وضعیت همکاری تغییر کرد"});
      return true;
    } catch(err){showToast({tone:"error",title:"عملیات انجام نشد",description:err instanceof Error?err.message:"دوباره تلاش کنید."});return false;}
  };
  if(kind==="work"&&isNegotiating(agreement.status)){
    if(!agreementRoute)return <Navigate replace to={`/employer/agreements/${encodeURIComponent(adId)}?flow=1`}/>;
    return <PreviewLaunch role="employer" agreement={agreement}/>;
  }
  if(agreementRoute&&!isNegotiating(agreement.status))return <Navigate replace to={`/employer/ads/${encodeURIComponent(adId)}/collaboration?flow=1`}/>;
  const balance = demoBalance ?? (scenario === "insufficient-balance" ? Math.max(0, agreement.amount - 100_000) : Math.max(4_200_000, agreement.amount));
  const handlePay = () => { if (balance >= agreement.amount && dispatch({type:"fund"})) setDemoBalance(balance-agreement.amount); };
  return <main dir="rtl" className="flex min-w-0 flex-col gap-5 pb-6 lg:gap-6">
    <PageHeader breadcrumb={[{label:"همکاری‌ها",to:"/employer/collabs"},{label:"آگهی‌ها",to:"/employer/ads"},{label:agreement.title,to:`/employer/ads/${adId}`},{label:"توافق"}]} title={agreement.title} eyebrow={<StatusChip tone="employer">{kind === "internship" ? <GraduationCap size={13} /> : <BriefcaseBusiness size={13} />}{kind === "internship" ? "کارآموزی" : "کاری"}</StatusChip>} />
    <EmployerAgreementDetail agreement={agreement} workflow={flow} onWorkflowAction={dispatch} payment={{mode:"mock",walletBalance:balance,onMockTopUp:() => {setDemoBalance(agreement.amount + 100_000); setParams(old=>{const next=new URLSearchParams(old);next.set("scenario","payment");next.set("flow","1");return next;});}}} onPay={handlePay} onCancel={() => {if(dispatch({type:"cancelAgreement"})) navigate(`/employer/ads/${adId}`);}} />
  </main>;
}
