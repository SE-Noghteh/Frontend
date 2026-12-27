import { acceptInternshipApplicant, courseFromAd } from "@/features/internship/courseFactory";
import { readCourses, saveCourses } from "@/features/internship/storage";
import { internshipRoute } from "@/features/internship/model";
import { isNegotiating } from "@/components/features/Agreement/model";
import { settlementPreview } from "@/services/Collaboration/settlementPreview";
import { getEmployerAgreements } from "@/services/Employer/agreementApi";
import { readWorkflow, activePhase, workflowFunded } from "@/services/Employer/agreementWorkflow";
import { useLocalWorkflowRevision } from "@/hooks/useLocalAgreementWorkflow";
import { Notice } from "@/components/ui/Notice";
import { useEffect, useRef, useState } from "react";
import { useLocation, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { applicationToApplicant, decideEmployerApplication, getEmployerApplications } from "@/services/Employer/applicationApi";
import { FileSearch, GraduationCap, ArrowLeft, Pencil, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Dialog } from "@/components/ui/Dialog";
import { AdDetailHeader, type AdDetailTab } from "@/components/features/EmployerAdDetail/AdDetailHeader";
import { AdOverview } from "@/components/features/EmployerAdDetail/AdOverview";
import { AdApplicants, type AdApplicant } from "@/components/features/EmployerAdDetail/AdApplicants";
import { useEmployerStore } from "@/store/employer/useEmployerStore";
import { useToastStore } from "@/store/ui/useToastStore";
import { useAdClock } from "@/hooks/useAdClock";
import { getEffectiveAdStatus, hasOpenDeadline, republishPath, collaborationPath } from "@/utils/employerAdStatus";
import { getPostingById, getEmployerAccessToken, deletePosting, postingApiErrorMessage, downloadPostingAttachments, type PostingAttachment, type PostingKind } from "@/services/Employer/postingApi";
import { reviewToAd } from "@/services/Employer/postingView";
import { downloadAttachment } from "@/utils/employerAdFields";
import type { EmployerAd } from "@/types/Employer/employer";

const EMPTY_APPLICANTS: AdApplicant[] = [];
export default function EmployerAdDetailPage() {
  const { adId = "" } = useParams<{ adId: string }>();
  const [params] = useSearchParams();
  const kind = params.get("kind");
  const kindHint = kind === "work" || kind === "internship" ? kind : undefined;
  const localAd = useEmployerStore(state => state.ads.find(item => item.id === adId));
  const isDemo = adId.startsWith("mock-") && params.get("source") !== "backend";
  if (isDemo) return localAd && localAd.source !== "backend" ? <AdDetailView key={adId} ad={localAd} /> : <NotFound message="آگهی پیدا نشد." />;
  return <BackendDetail key={`${adId}:${kindHint ?? "auto"}`} adId={adId} kindHint={kindHint} />;
}

function NotFound({message, retry}: {message: string; retry?: () => void}) {
  const navigate = useNavigate();
  return <div dir="rtl" className="flex min-h-96 flex-col items-center justify-center gap-4 rounded-xl border border-border-soft bg-white p-6 text-center">
    <div className="flex size-20 items-center justify-center rounded-full bg-green-7"><FileSearch size={36} className="text-blue" /></div>
    <h1 className="text-card-title font-bold">اطلاعات آگهی دریافت نشد</h1>
    <p role="alert" className="text-label text-text-secondary">{message}</p>
    {retry && <Button variant="secondary" onClick={retry}>تلاش مجدد</Button>}
    <Button onClick={() => navigate("/employer/ads")}>بازگشت به آگهی‌ها</Button>
  </div>;
}

function BackendDetail({ adId, kindHint }: {adId: string; kindHint?: PostingKind}) {
  const token = getEmployerAccessToken();
  const postingQuery = useQuery({
    queryKey: ["employer-posting", "detail", adId, kindHint ?? "auto", token],
    queryFn: async () => {
      if (!/^\d+$/.test(adId) || !Number.isSafeInteger(Number(adId)) || Number(adId) < 1) throw new Error("شناسه آگهی معتبر نیست.");
      if (!token) throw new Error("برای مشاهده آگهی وارد حساب کارفرما شوید.");
      return getPostingById(Number(adId), token, kindHint);
    },
    retry: false,
    refetchOnMount: "always",
    refetchOnWindowFocus: "always",
    refetchOnReconnect: "always",
  });
  const posting = postingQuery.data;
  if (postingQuery.isPending) return <div role="status" className="rounded-xl border border-border-soft bg-white p-8 text-center text-label text-text-secondary">در حال دریافت اطلاعات آگهی...</div>;
  if (!posting || postingQuery.isError) return <NotFound message={postingQuery.error ? postingApiErrorMessage(postingQuery.error) : "آگهی پیدا نشد."} retry={() => void postingQuery.refetch()} />;
  return <AdDetailView key={`${posting.details.opportunity_type}:${posting.id}`} ad={reviewToAd(posting)} remoteAttachments={posting.attachments} postingRefreshing={postingQuery.isFetching} />;
}

function AdDetailView({ad, remoteAttachments = [], postingRefreshing = false}: {ad: EmployerAd; remoteAttachments?: PostingAttachment[]; postingRefreshing?: boolean}) {
  const navigate = useNavigate();
  const location = useLocation();
  const [homeParams] = useSearchParams();
  const [activeTab, setActiveTab] = useState<AdDetailTab>(() => homeParams.get("tab") === "applicants" ? "applicants" : "overview");
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState("");
  const deleteLock = useRef(false);
  const isBackend = ad.source === "backend";
  const localApplicants = useEmployerStore(state => isBackend ? EMPTY_APPLICANTS : state.applicantsByAd[ad.id] ?? EMPTY_APPLICANTS);
  const token = isBackend ? getEmployerAccessToken() : null;
  const queryClient = useQueryClient();
  const [applicantSort,setApplicantSort]=useState<"match"|"newest">("match");
  const applicationKey = ["employer-applications", ad.id, token, applicantSort] as const;
  const applicationsQuery = useQuery({ queryKey: applicationKey, enabled: isBackend, queryFn: ({signal}) => getEmployerApplications(Number(ad.id), token, signal, applicantSort==="match"?"best_match":"newest"), retry: false, placeholderData: previous=>previous, refetchOnMount: "always", refetchOnWindowFocus: "always", refetchInterval:8000 });
  useLocalWorkflowRevision();
  const localFlow = isBackend ? null : readWorkflow(ad.id);
  const localLock = !!localFlow && activePhase(localFlow.phase);
  const localFunded = !!localFlow && workflowFunded(localFlow);
  const rawApplicants: AdApplicant[] = isBackend ? (applicationsQuery.data ?? []).map(applicationToApplicant) : localApplicants.map(item=>localFlow && localFlow.applicant?.id===item.id ? {...item,status:localFlow.phase==="cancelled"?"rejected":"accepted"} : localFlow && item.status==="accepted" ? {...item,status:"rejected"} : item);
  const internshipCourse=ad.kind==="internship"&&!isBackend?readCourses("employer").find(c=>c.id==="ad-"+ad.id):undefined;
  const applicants=rawApplicants.map(a=>{
    if(ad.kind!=="internship")return a;
    const en=internshipCourse?.enrollments.find(e=>e.applicantId===a.id&&e.phase!=="cancelled");
    if(en)return {...a,status:"accepted" as const,canDecide:false,contractId:"internship:"+en.id};
    if(internshipCourse?.rejectedApplicantIds?.includes(a.id))return {...a,status:"rejected" as const,canDecide:true};
    return a;
  });

  const contracts = useQuery({queryKey:["employer-agreements",token],queryFn:getEmployerAgreements,enabled:isBackend&&!!token,retry:false,refetchInterval:8000});
  const previewIds=new Set((contracts.data??[]).filter(a=>!!settlementPreview(a)).map(a=>a.id));
  const activeContract = applicationsQuery.data?.find(item => item.contract_id && !previewIds.has(String(item.contract_id)) && item.contract_status && (isNegotiating(item.contract_status)||["awaiting_work_funding","awaiting_employer_payment", "scheduled", "in_progress"].includes(item.contract_status)));
  const collaborationUrl = (id: string, negotiation = isNegotiating(applicationsQuery.data?.find(a=>String(a.contract_id)===id)?.contract_status)) => ad.kind==="work" ? `/employer/${negotiation?"agreements":"collabs"}/work/${encodeURIComponent(id)}` : negotiation ? `/employer/agreements/${encodeURIComponent(ad.id)}?source=backend&kind=internship&contractId=${encodeURIComponent(id)}` : `/employer/internships/${encodeURIComponent(ad.id)}/${encodeURIComponent(id)}`;
  const setApplicantStatus = useEmployerStore(state => state.setApplicantStatus);
  const showToast = useToastStore(state => state.showToast);
  const publicationToastKey = useRef<string | null>(null);
  useEffect(() => {
    if (isBackend && location.state?.publicationSucceeded === true && publicationToastKey.current !== location.key) {
      publicationToastKey.current = location.key;
      showToast({tone:"success", title:"آگهی با موفقیت منتشر شد"});
    }
  }, [isBackend, location.key, location.state?.publicationSucceeded, showToast]);
  const today = useAdClock();
  const completedContract = applicationsQuery.data?.find(item=>item.contract_id && (item.contract_status==="completed"||previewIds.has(String(item.contract_id))));
  const backendFunded = ad.kind==="internship" ? ["closed","collaboration"].includes(ad.status) : !!completedContract || activeContract?.contract_status === "scheduled" || activeContract?.contract_status === "in_progress";
  const hasActiveAgreement = isBackend ? !!(activeContract || completedContract && previewIds.has(String(completedContract.contract_id))) : localLock || (!localFlow && localApplicants.some(item=>item.status==="accepted"));
  const status = backendFunded || localFunded ? "closed" : getEffectiveAdStatus(ad, today);
  const isOpen = status === "published";
  const internshipOpen=ad.kind==="internship"&&["published","collaboration"].includes(ad.status)&&hasOpenDeadline(ad.deadline,today);
  const currentAd = { ...ad, status };
  const moveManagementActions = activeTab === "overview" && isOpen && !hasActiveAgreement;
  const query = isBackend ? `?source=backend&kind=${ad.kind}` : "";
  const warning = typeof location.state?.attachmentWarning === "string" ? location.state.attachmentWarning : "";

  async function handleDeleteAd() {
    if (deleteLock.current) return;
    deleteLock.current = true;
    setDeleting(true);
    setDeleteError("");
    try {
      if (isBackend) {
        const id = Number(ad.id);
        const token = getEmployerAccessToken();
        if (!/^\d+$/.test(ad.id) || !Number.isSafeInteger(id) || id < 1) throw new Error("شناسه آگهی معتبر نیست.");
        if (!token) throw new Error("برای حذف آگهی دوباره وارد حساب کارفرما شوید.");
        await deletePosting(ad.kind, id, token);
        void queryClient.invalidateQueries({ queryKey: ["employer-posting"] });
      } else {
        if (!ad.id.startsWith("mock-")) throw new Error("شناسه آگهی معتبر نیست.");
        useEmployerStore.getState().removeAd(ad.id);
      }
      setDeleteOpen(false);
      showToast({tone:"success", title: "آگهی حذف شد", description: "آگهی با موفقیت حذف شد."});
      navigate("/employer/ads", { replace: true });
    } catch (reason) {
      setDeleteError(postingApiErrorMessage(reason));
    } finally {
      deleteLock.current = false;
      setDeleting(false);
    }
  }
  async function handleRemoteDownload(attachment: PostingAttachment) {
    try {
      if (!isBackend) return;
      // Refresh the signed URL before downloading (it expires after 5 minutes).
      const posting = await getPostingById(Number(ad.id), getEmployerAccessToken() ?? undefined, ad.kind);
      const current = posting.attachments.find(file => file.name === attachment.name && file.size === attachment.size);
      if (!current) throw new Error("پیوست دیگر در آگهی وجود ندارد.");
      const [file] = await downloadPostingAttachments([current]);
      if (file) downloadAttachment(file);
    } catch (reason) {
      showToast({tone:"error",title:"دریافت پیوست ناموفق بود",description:postingApiErrorMessage(reason)});
    }
  }

  const openEdit = () => navigate(`/employer/ads/${ad.id}/edit${query}`);
  const openDelete = () => { setDeleteError(""); setDeleteOpen(true); };

  return <main dir="rtl" className="flex min-w-0 flex-col gap-5 pb-6 lg:gap-6">
    <AdDetailHeader title={ad.title} kind={ad.kind} status={status} activeTab={activeTab} onTabChange={setActiveTab}
      onBack={() => navigate("/employer/ads")} onEdit={openEdit} onDelete={openDelete} moveManagementActions={moveManagementActions}
      canViewCollaboration={isBackend ? !!(activeContract || completedContract) : !!localFlow && localFlow.phase !== "cancelled" || hasActiveAgreement} hasActiveAgreement={hasActiveAgreement}
      republishTo={isBackend ? `${republishPath(ad.id)}&source=backend&kind=${ad.kind}` : republishPath(ad.id)} collaborationTo={(activeContract ?? completedContract)?.contract_id ? collaborationUrl(String((activeContract ?? completedContract)!.contract_id)) : `${localFlow&&["agreement","parent"].includes(localFlow.phase)?"/employer/agreements/"+encodeURIComponent(ad.id):collaborationPath(ad.id)}?flow=1`} />
    {ad.kind==="internship" && <button type="button" onClick={()=>navigate("/employer/internships/"+(isBackend?"":"ad-")+encodeURIComponent(ad.id))} className="group flex w-full cursor-pointer items-center gap-3 rounded-2xl border border-green-6 bg-green-8 p-3.5 text-start transition hover:border-green-3 hover:shadow-sm focus-visible:outline-2 focus-visible:outline-focus-ring sm:gap-4 sm:p-4"><span className="grid size-12 shrink-0 place-items-center rounded-xl bg-white text-green-2 shadow-sm"><GraduationCap size={25}/></span><span className="min-w-0 flex-1"><strong className="block text-body font-bold text-green-2">مدیریت فضای کارآموزی</strong><span className="mt-1 block text-caption leading-6 text-text-secondary">کارآموزان، محتوای آموزشی و اطلاعیه‌های همین آگهی</span></span><span className="flex shrink-0 items-center gap-2 rounded-xl bg-white px-3 py-2.5 text-label font-bold text-blue group-hover:bg-blue group-hover:text-white"><span className="hidden sm:inline">ورود به دوره</span><ArrowLeft size={18}/></span></button>}
    {warning && <Notice tone="warning">{warning}</Notice>}
    {activeTab === "overview" && <AdOverview ad={currentAd} applicantsCount={isBackend ? applicants.length : ad.applicantsCount} newApplicantsCount={isBackend ? applicants.filter(item => item.canDecide).length : ad.newApplicantsCount} applicantsAvailable={!isBackend || applicationsQuery.isSuccess} onViewApplicants={() => setActiveTab("applicants")} remoteAttachments={remoteAttachments} onDownloadRemoteAttachment={file => void handleRemoteDownload(file)}
      managementActions={moveManagementActions ? <div className="grid min-w-0 gap-2">
        <button type="button" onClick={openEdit} className="flex cursor-pointer items-center gap-3 rounded-xl border border-border-soft px-3 py-3 text-label font-medium text-blue transition hover:bg-background-page"><Pencil size={17}/>ویرایش آگهی<ArrowLeft size={15} className="ms-auto"/></button>
        <button type="button" onClick={openDelete} className="flex cursor-pointer items-center gap-3 rounded-xl border border-border-soft px-3 py-3 text-label font-medium text-error transition hover:bg-error-soft"><Trash2 size={17}/>حذف آگهی<ArrowLeft size={15} className="ms-auto"/></button>
      </div> : undefined} />}
    {activeTab === "applicants" && <>
      {ad.kind==="internship"&&<Notice tone="info">انتخاب متقاضی کارآموزی، مراحل تنظیم قرارداد او را آغاز می‌کند. پس از تأیید نهایی، فرد در فهرست کارآموزان دوره قرار می‌گیرد.</Notice>}
      {ad.kind!=="internship" && hasActiveAgreement && isOpen && <Notice tone="info">آگهی برای دریافت درخواست باز است. تا تعیین تکلیف توافق فعلی، انتخاب متقاضی دیگری امکان‌پذیر نیست.</Notice>}
      {ad.kind!=="internship" && (localFunded || backendFunded) && <Notice tone="info">پذیرش درخواست برای این آگهی بسته شده است.</Notice>}
      {isBackend && applicationsQuery.isPending ? <div role="status" className="rounded-xl bg-white p-5 text-center text-label">در حال دریافت متقاضیان...</div> : isBackend && applicationsQuery.isError ? <div role="alert" className="flex flex-col gap-3 rounded-xl bg-white p-5"><p className="text-error">{applicationsQuery.error.message}</p><Button variant="secondary" onClick={() => void applicationsQuery.refetch()}>تلاش مجدد</Button></div> : <AdApplicants key={ad.id} applicants={applicants} serverSort={isBackend?applicantSort:undefined} onSortChange={isBackend?setApplicantSort:undefined} readOnly={(ad.kind==="internship"&&!isBackend? !internshipOpen : hasActiveAgreement || !isOpen) || (isBackend && (postingRefreshing || applicationsQuery.isFetching))}
        onViewAgreement={ad.kind==="internship" ? id=>{
          const en=internshipCourse?.enrollments.find(e=>"internship:"+e.id===id);
          if(en&&internshipCourse)navigate(internshipRoute("employer",internshipCourse.id,en));
          else if(isBackend)navigate(collaborationUrl(id));
        } : isBackend ? id => navigate(collaborationUrl(id)) : undefined}
        onStatusChange={async (id, nextStatus) => {
          if (ad.kind==="internship" && !isBackend) {
            if(!internshipOpen||postingRefreshing)return false;
            try {
              if(nextStatus==="accepted"){
                const result=acceptInternshipApplicant(ad,applicants,id);
                navigate("/employer/agreements/internship/"+encodeURIComponent(result.courseId)+"/"+encodeURIComponent(result.enrollmentId));
                return true;
              }
              if(nextStatus==="rejected"||nextStatus==="reviewing"){
                const courses=readCourses("employer");
                let course=courses.find(c=>c.id==="ad-"+ad.id);
                if(!course){course=courseFromAd(ad,rawApplicants);courses.push(course);}
                const candidate=rawApplicants.find(a=>a.id===id);
                if(!candidate||candidate.contractId||!["new","reviewing","rejected"].includes(candidate.status))return false;
                const current=course.rejectedApplicantIds??[];
                course.rejectedApplicantIds=nextStatus==="rejected"?[...new Set([...current,id])]:current.filter(a=>a!==id);
                saveCourses("employer",courses);return true;
              }return false;
            }catch(err){showToast({tone:"error",title:"عملیات انجام نشد",description:err instanceof Error?err.message:"خطای پیش‌نمایش"});return false;}
          }
          if (hasActiveAgreement || !isOpen || (isBackend && postingRefreshing)) return false;
          if (isBackend) {
            if (nextStatus !== "accepted" && nextStatus !== "rejected") return false;
            try {
              const result = await decideEmployerApplication(Number(id), nextStatus === "accepted" ? "approve" : "reject", token);
              // Decision response omits names; preserve the list's display fields until refetch.
              queryClient.setQueryData<Awaited<ReturnType<typeof getEmployerApplications>>>(applicationKey, previous => previous?.map(item => item.id === result.id ? { ...item, ...result } : item));
              void queryClient.invalidateQueries({ queryKey: ["employer-applications",ad.id,token] });
              void queryClient.invalidateQueries({ queryKey: ["employer-application-summaries",token] });
              void queryClient.invalidateQueries({ queryKey: ["employer-posting"] });
              void queryClient.invalidateQueries({ queryKey: ["employer-agreements", token] });
              void queryClient.invalidateQueries({ queryKey: ["work"] });
              showToast({tone:"success",title:nextStatus === "accepted" ? "متقاضی انتخاب شد" : "متقاضی کنار گذاشته شد"});
              if (nextStatus === "accepted" && result.contract_id && result.contract_id > 0) navigate(collaborationUrl(String(result.contract_id),true));
              return true;
            } catch (reason) {
              showToast({tone:"error",title:"عملیات انجام نشد",description:reason instanceof Error ? reason.message : "ارتباط با سرور ناموفق بود."});
              void queryClient.invalidateQueries({ queryKey: ["employer-applications",ad.id,token] });
              void queryClient.invalidateQueries({ queryKey: ["employer-application-summaries",token] });
              void queryClient.invalidateQueries({ queryKey: ["employer-posting"] });
              void queryClient.invalidateQueries({ queryKey: ["employer-agreements", token] });
              void queryClient.invalidateQueries({ queryKey: ["work"] });
              return false;
            }
          }
          const ok = setApplicantStatus(ad.id, id, nextStatus);
          if (!ok) showToast({tone:"error",title:"عملیات انجام نشد",description:"آگهی دیگر امکان تغییر وضعیت متقاضیان را ندارد."});
          else if (nextStatus === "accepted") { showToast({tone:"success",title:"متقاضی انتخاب شد"}); navigate(`/employer/agreements/${encodeURIComponent(ad.id)}?flow=1`); }
          return ok;
        }} />}
    </>}
    <Dialog showCloseButton={false} isOpen={deleteOpen} title="حذف آگهی" onClose={() => { if (!deleteLock.current) { setDeleteOpen(false); setDeleteError(""); } }} isDismissible={!deleting}>
      <div dir="rtl" className="flex flex-col gap-4">
        <div className="flex flex-col gap-2 text-label leading-7 text-text-secondary">
          <p className="font-medium text-text-primary">آیا از حذف آگهی «{ad.title}» مطمئن هستید؟</p>
          <p>{isBackend ? "این آگهی برای همیشه از حساب شما حذف می‌شود و امکان بازگرداندن آن وجود ندارد." : "این آگهی از حساب شما حذف می‌شود."}</p>
          {isBackend && ad.kind === "work" && <p>پیوست‌های آگهی نیز حذف خواهند شد.</p>}
        </div>
        {deleteError && <Notice tone="error">{deleteError}</Notice>}
        <div className="grid min-w-0 grid-cols-2 gap-3">
          <Button variant="secondary" className="min-w-0 w-full" disabled={deleting} onClick={() => { if (!deleteLock.current) { setDeleteOpen(false); setDeleteError(""); } }}>انصراف</Button>
          <Button color="error" className="min-w-0 w-full" loading={deleting} disabled={deleting} onClick={() => void handleDeleteAd()}>تأیید و حذف</Button>
        </div>
      </div>
    </Dialog>
  </main>;
}
