import { useEffect, useRef, useState } from "react";
import { useLocation, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { FileSearch } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Dialog } from "@/components/ui/Dialog";
import { AdDetailHeader, type AdDetailTab } from "@/components/features/EmployerAdDetail/AdDetailHeader";
import { AdOverview } from "@/components/features/EmployerAdDetail/AdOverview";
import { AdApplicants, type AdApplicant } from "@/components/features/EmployerAdDetail/AdApplicants";
import { AdVersions, type AdVersion } from "@/components/features/EmployerAdDetail/AdVersions";
import { useEmployerStore } from "@/store/employer/useEmployerStore";
import { useToastStore } from "@/store/ui/useToastStore";
import { useAdClock } from "@/hooks/useAdClock";
import { getEffectiveAdStatus, republishPath, collaborationPath } from "@/utils/employerAdStatus";
import { getPostingById, getEmployerAccessToken, deletePosting, postingApiErrorMessage, downloadPostingAttachments, type PostingReview, type PostingAttachment, type PostingKind } from "@/services/Employer/postingApi";
import { reviewToAd } from "@/services/Employer/postingView";
import { downloadAttachment } from "@/utils/employerAdFields";
import type { EmployerAd } from "@/types/Employer/employer";

const EMPTY_APPLICANTS: AdApplicant[] = [];
const EMPTY_VERSIONS: AdVersion[] = [];
const DEMO_VERSIONS: AdVersion[] = [
  { id: "v2", version: 2, date: "۱۴۰۵/۰۹/۰۵", description: "شرایط تحویل به‌روزرسانی شد.", changes: ["شرح خروجی‌های مورد انتظار", "مهلت تحویل"], isCurrent: true },
  { id: "v1", version: 1, date: "۱۴۰۵/۰۹/۰۱", description: "ثبت اولیه آگهی.", changes: ["ایجاد آگهی"], isCurrent: false },
];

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
  const [posting, setPosting] = useState<PostingReview | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reload, setReload] = useState(0);
  useEffect(() => {
    let active = true;
    setLoading(true); setError(""); setPosting(null);
    async function load() {
      try {
        if (!/^\d+$/.test(adId) || !Number.isSafeInteger(Number(adId)) || Number(adId) < 1) throw new Error("شناسه آگهی معتبر نیست.");
        if (!token) throw new Error("برای مشاهده آگهی وارد حساب کارفرما شوید.");
        const result = await getPostingById(Number(adId), token, kindHint);
        if (active) setPosting(result);
      } catch (reason) { if (active) setError(postingApiErrorMessage(reason)); }
      finally { if (active) setLoading(false); }
    }
    void load();
    return () => { active = false; };
  }, [adId, kindHint, token, reload]);
  if (loading) return <p role="status" className="rounded-xl border border-border-soft bg-white p-8 text-center text-label text-text-secondary">در حال دریافت اطلاعات آگهی...</p>;
  if (!posting) return <NotFound message={error || "آگهی پیدا نشد."} retry={() => setReload(v => v + 1)} />;
  return <AdDetailView key={`${posting.details.opportunity_type}:${posting.id}`} ad={reviewToAd(posting)} remoteAttachments={posting.attachments} />;
}

function AdDetailView({ad, remoteAttachments = []}: {ad: EmployerAd; remoteAttachments?: PostingAttachment[]}) {
  const navigate = useNavigate();
  const location = useLocation();
  const [activeTab, setActiveTab] = useState<AdDetailTab>("overview");
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState("");
  const deleteLock = useRef(false);
  const [selectedVersion, setSelectedVersion] = useState<AdVersion | null>(null);
  const isBackend = ad.source === "backend";
  const applicants = useEmployerStore(state => isBackend ? EMPTY_APPLICANTS : state.applicantsByAd[ad.id] ?? EMPTY_APPLICANTS);
  const setApplicantStatus = useEmployerStore(state => state.setApplicantStatus);
  const showToast = useToastStore(state => state.showToast);
  const today = useAdClock();
  const status = getEffectiveAdStatus(ad, today);
  const isOpen = status === "published";
  const currentAd = { ...ad, status };
  const versions = ad.id === "mock-1" && !isBackend ? DEMO_VERSIONS : EMPTY_VERSIONS;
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

  return <main dir="rtl" className="flex min-w-0 flex-col gap-5 pb-6 lg:gap-6">
    <AdDetailHeader title={ad.title} kind={ad.kind} status={status} activeTab={activeTab} onTabChange={setActiveTab}
      onBack={() => navigate("/employer/ads")} onEdit={() => navigate(`/employer/ads/${ad.id}/edit${query}`)} onDelete={() => { setDeleteError(""); setDeleteOpen(true); }}
      canViewCollaboration={!isBackend}
      republishTo={isBackend ? `${republishPath(ad.id)}&source=backend&kind=${ad.kind}` : republishPath(ad.id)} collaborationTo={collaborationPath(ad.id)} />
    {isBackend && location.state?.publicationSucceeded === true && <p role="status" className="rounded-xl bg-success-soft p-4 text-label text-success">آگهی با موفقیت منتشر شد.</p>}
    {warning && <p role="alert" className="rounded-xl bg-warning-soft p-3 text-caption text-warning">{warning}</p>}
    {activeTab === "overview" && <AdOverview ad={currentAd} applicantsCount={ad.applicantsCount} newApplicantsCount={ad.newApplicantsCount} onViewApplicants={() => setActiveTab("applicants")} remoteAttachments={remoteAttachments} onDownloadRemoteAttachment={file => void handleRemoteDownload(file)} />}
    {activeTab === "applicants" && <>
      <AdApplicants key={ad.id} applicants={applicants} readOnly={isBackend || !isOpen}
        onStatusChange={(id, nextStatus) => {
          if (isBackend) return false;
          const ok = setApplicantStatus(ad.id, id, nextStatus);
          if (!ok) showToast({tone:"error",title:"عملیات انجام نشد",description:"آگهی دیگر امکان تغییر وضعیت متقاضیان را ندارد."});
          else if (nextStatus === "accepted") showToast({tone:"success",title:"متقاضی انتخاب شد",description:"آگهی وارد مرحله همکاری شد و پذیرش درخواست متوقف شد."});
          return ok;
        }} />
    </>}
    {activeTab === "versions" && <AdVersions versions={versions} onViewVersion={id => setSelectedVersion(versions.find(v => v.id === id) ?? null)} />}
    <Dialog isOpen={selectedVersion !== null} title="جزئیات نسخه" onClose={() => setSelectedVersion(null)}>
      {selectedVersion && <div className="flex flex-col gap-3"><p>{selectedVersion.description}</p><p>{selectedVersion.date}</p><ul className="list-disc ps-5">{selectedVersion.changes.map(change => <li key={change}>{change}</li>)}</ul><Button onClick={() => setSelectedVersion(null)}>بستن</Button></div>}
    </Dialog>
    <Dialog isOpen={deleteOpen} title="حذف آگهی" onClose={() => { if (!deleteLock.current) { setDeleteOpen(false); setDeleteError(""); } }} isDismissible={!deleting}>
      <div dir="rtl" className="flex flex-col gap-4">
        <div className="rounded-xl border border-error/20 bg-error-soft p-4">
          <p className="font-bold text-label text-error">آیا از حذف این آگهی مطمئن هستید؟</p>
          <p className="mt-2 text-label text-text-secondary">{isBackend ? `آگهی «${ad.title}» برای همیشه از حساب شما حذف خواهد شد. این عملیات قابل بازگشت نیست.` : `آگهی «${ad.title}» حذف خواهد شد.`}</p>
          {isBackend && ad.kind === "work" && <p className="mt-2 text-caption text-text-secondary">پیوست‌های مربوط به این آگهی نیز حذف خواهند شد.</p>}
        </div>
        {deleteError && <p role="alert" className="rounded-lg bg-error-soft p-3 text-caption text-error">{deleteError}</p>}
        <div className="grid min-w-0 grid-cols-2 gap-2">
          <Button variant="secondary" size="sm" className="min-w-0 w-full" disabled={deleting} onClick={() => { if (!deleteLock.current) { setDeleteOpen(false); setDeleteError(""); } }}>انصراف</Button>
          <Button color="error" size="sm" className="min-w-0 w-full" loading={deleting} disabled={deleting} onClick={() => void handleDeleteAd()}>تأیید و حذف</Button>
        </div>
      </div>
    </Dialog>
  </main>;
}
