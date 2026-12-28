import { useEffect, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import { PageHeader } from "@/components/shared/PageHeader/PageHeader";
import { Button } from "@/components/ui/Button";
import { Dialog } from "@/components/ui/Dialog";
import { CreateAdStepper } from "@/components/features/EmployerCreateAd/CreateAdStepper";
import { AdKindStep } from "@/components/features/EmployerCreateAd/AdKindStep";
import { AdDetailsStep } from "@/components/features/EmployerCreateAd/AdDetailsStep";
import { AdDeliveryStep } from "@/components/features/EmployerCreateAd/AdDeliveryStep";
import { AdConditionsStep } from "@/components/features/EmployerCreateAd/AdConditionsStep";
import { AdReviewStep } from "@/components/features/EmployerCreateAd/AdReviewStep";
import { useCreateEmployerAd } from "@/hooks/useCreateEmployerAd";
import { useEmployerStore } from "@/store/employer/useEmployerStore";
import { useToastStore } from "@/store/ui/useToastStore";
import { adToForm, formToAdChanges, getChangedFields } from "@/utils/employerAdEdit";
import { getEffectiveAdStatus, canEditAd } from "@/utils/employerAdStatus";
import { useAdClock } from "@/hooks/useAdClock";
import type { EmployerAd } from "@/types/Employer/employer";
import type { CreateAdForm } from "@/types/Employer/createAd";
import { downloadAttachment } from "@/utils/employerAdFields";
import { editDraftInput, sameAttachmentMetadata } from "@/services/Employer/draftReviewForm";
import {
  downloadPostingAttachments,
  getEmployerAccessToken,
  getPostingById,
  postingApiErrorMessage,
  postingAttachmentUrl,
  replacePostingAttachments,
  updatePosting,
  type PostingReview,
  type PostingAttachment,
} from "@/services/Employer/postingApi";
import { changedPostingFields, postingToForm, sameAttachmentFiles } from "@/services/Employer/postingForm";

export default function EmployerEditAdPage() {
  const { adId } = useParams<{ adId: string }>();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const forceBackend = searchParams.get("source") === "backend";
  const rawKind = searchParams.get("kind");
  const kindHint = rawKind === "work" || rawKind === "internship" ? rawKind : undefined;
  const ad = useEmployerStore(state => state.ads.find(item => item.id === adId));
  const today = useAdClock();

  // Keep the existing local/mock edit behavior for ads already in the local store.
  // Newly published backend ads are not inserted into that mock store or its list.
  if (ad && !forceBackend) {
    if (getEffectiveAdStatus(ad, today) !== "published") {
      return (
        <div dir="rtl" className="flex flex-col items-center gap-4 rounded-2xl bg-white p-8 text-center">
          <h2 className="font-bold">ویرایش آگهی امکان‌پذیر نیست</h2>
          <p className="text-label text-text-secondary">فقط آگهی منتشرشده‌ای که هنوز مهلت دارد قابل ویرایش است.</p>
          <Button onClick={() => navigate(`/employer/ads/${ad.id}`)}>بازگشت</Button>
        </div>
      );
    }
    return <LocalEditAdForm key={ad.id} ad={ad} />;
  }

  return <ServerEditAdLoader adId={adId ?? ""} kindHint={kindHint} />;
}

function LocalEditAdForm({ ad }: { ad: EmployerAd }) {
  const navigate = useNavigate();
  const updateAd = useEmployerStore(state => state.updateAd);
  const notifyApplicants = useEmployerStore(state => state.notifyApplicants);
  const showToast = useToastStore(state => state.showToast);
  const { step, form, errors, updateField, validateAllSteps, nextStep, previousStep, goToStep } = useCreateEmployerAd(adToForm(ad), true);
  const [cancelOpen, setCancelOpen] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const changedFields = getChangedFields(ad, form);
  const detailPath = `/employer/ads/${ad.id}`;

  function handleReview() {
    if (!validateAllSteps()) return;
    if (!changedFields.length) { navigate(detailPath); return; }
    setConfirmOpen(true);
  }

  function handleSave() {
    const latestAd = useEmployerStore.getState().ads.find(item => item.id === ad.id);
    if (!latestAd || !canEditAd(latestAd)) {
      setConfirmOpen(false);
      showToast({ tone: "error", title: "ویرایش انجام نشد", description: "آگهی دیگر قابل ویرایش نیست." });
      navigate(detailPath);
      return;
    }
    if (!validateAllSteps()) { setConfirmOpen(false); return; }
    const changes = getChangedFields(latestAd, form);
    if (!changes.length) { navigate(detailPath); return; }
    updateAd(ad.id, formToAdChanges(form));
    notifyApplicants(ad.id, latestAd.applicants.map(a => a.id), changes);
    setConfirmOpen(false);
    showToast({ tone: "success", title: "آگهی به‌روزرسانی شد", description: "تغییرات آگهی با موفقیت ذخیره شد." });
    navigate(detailPath, { replace: true });
  }

  return (
    <div className="flex min-w-0 flex-col gap-4 lg:gap-5">
      <PageHeader breadcrumb={[{ label: "آگهی‌ها", to: "/employer/ads" }, { label: ad.title, to: detailPath }, { label: "ویرایش آگهی" }]} title="ویرایش آگهی" subtitle={`مرحله ${step.toLocaleString("fa-IR")} از ${(5).toLocaleString("fa-IR")}`} />
      <CreateAdStepper isInternship={form.kind === "internship"} step={step} onSelect={goToStep} isEdit />
      <section className="rounded-2xl border border-border-soft bg-white p-4 lg:p-6">
        {step === 1 && <AdKindStep value={form.kind} onChange={() => {}} disabled />}
        {step === 2 && <AdDetailsStep form={form} errors={errors} updateField={updateField} />}
        {step === 3 && <AdConditionsStep form={form} errors={errors} updateField={updateField} />}
        {step === 4 && <AdDeliveryStep form={form} errors={errors} updateField={updateField} />}
        {step === 5 && <AdReviewStep form={form} error={errors.acceptedTerms} onAccept={value => updateField("acceptedTerms", value)} onEdit={goToStep} />}
        <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row">
          <Button variant="secondary" onClick={step > 1 ? previousStep : () => setCancelOpen(true)}>{step > 1 ? "قبل" : "انصراف"}</Button>
          <Button className="flex-1" fullWidth onClick={step === 5 ? handleReview : nextStep}>{step === 5 ? "تأیید و ذخیره تغییرات" : "ادامه"}</Button>
        </div>
      </section>

      <Dialog isOpen={confirmOpen} title="تأیید تغییرات آگهی" onClose={() => setConfirmOpen(false)}>
        <div dir="rtl" className="flex w-full min-w-0 max-w-full flex-col gap-4">
          <p className="text-label">موارد زیر در آگهی شما تغییر کرده‌اند:</p>
          <ul className="list-inside list-disc break-words text-label">{changedFields.map(field => <li key={field}>{field}</li>)}</ul>
          {ad.applicantsCount > 0 && <div className="w-full rounded-xl bg-green-7 p-3 text-caption leading-7">این آگهی دارای {ad.applicantsCount.toLocaleString("fa-IR")} متقاضی است. تغییرات برای اطلاع‌رسانی به متقاضیان ثبت می‌شود.</div>}
          <div className="mt-2 flex w-full min-w-0 flex-col gap-3">
            <Button fullWidth className="w-full" onClick={handleSave}>ذخیره تغییرات</Button>
            <Button variant="secondary" fullWidth className="w-full" onClick={() => setConfirmOpen(false)}>بازگشت</Button>
          </div>
        </div>
      </Dialog>

      <Dialog showCloseButton={false} isOpen={cancelOpen} title="انصراف از ویرایش آگهی" onClose={() => setCancelOpen(false)}>
        <p className="text-label text-text-secondary">تغییرات ذخیره نشده‌اند. آیا از خروج مطمئن هستید؟</p>
        <div className="mt-5 flex flex-col gap-3">
          <Button variant="secondary" fullWidth onClick={() => setCancelOpen(false)}>ادامه ویرایش</Button>
          <Button color="error" fullWidth onClick={() => navigate(detailPath)}>انصراف</Button>
        </div>
      </Dialog>
    </div>
  );
}

interface LoadedPosting {
  posting: PostingReview;
  initialForm: CreateAdForm;
  attachmentsEditable: boolean;
  attachmentLoadError: string;
}

function ServerEditAdLoader({ adId, kindHint }: { adId: string; kindHint?: "work" | "internship" }) {
  const [loaded, setLoaded] = useState<LoadedPosting | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    const id = Number(adId);
    const token = getEmployerAccessToken();
    if (!Number.isSafeInteger(id) || id < 1) {
      setError("شناسه آگهی معتبر نیست.");
      setLoading(false);
      return;
    }
    if (!token) {
      setError("نشست ورود کارفرما پیدا نشد. دوباره وارد حساب شوید.");
      setLoading(false);
      return;
    }

    setLoaded(null);
    setLoading(true);
    setError("");
    getPostingById(id, token, kindHint)
      .then(async posting => {
        if (posting.status !== "published") {
          throw new Error("فقط آگهی منتشرشده از این مسیر قابل ویرایش است.");
        }

        let files: File[] = [];
        let attachmentsEditable = true;
        let attachmentLoadError = "";
        if (posting.details.opportunity_type === "work" && posting.attachments.length > 0) {
          try {
            files = await downloadPostingAttachments(posting.attachments);
          } catch (reason) {
            attachmentsEditable = false;
            attachmentLoadError = postingApiErrorMessage(reason);
          }
        }

        if (active) {
          setLoaded({
            posting,
            initialForm: postingToForm(posting, files),
            attachmentsEditable,
            attachmentLoadError,
          });
        }
      })
      .catch(reason => {
        if (active) setError(postingApiErrorMessage(reason));
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => { active = false; };
  }, [adId, kindHint]);

  if (loading) {
    return <div role="status" className="rounded-2xl border border-border-soft bg-white p-8 text-center text-label text-text-secondary">در حال بارگذاری آگهی…</div>;
  }
  if (!loaded) {
    return (
      <div dir="rtl" className="flex flex-col items-center gap-4 rounded-2xl bg-white p-8 text-center">
        <h2 className="font-bold">آگهی برای ویرایش دریافت نشد</h2>
        <p role="alert" className="text-label text-error">{error || "آگهی پیدا نشد."}</p>
        <Button onClick={() => window.history.back()} variant="secondary">بازگشت</Button>
      </div>
    );
  }

  return <ServerEditAdForm key={`${loaded.posting.id}:${loaded.posting.updated_at}`} {...loaded} />;
}

function ServerEditAdForm({
  posting,
  initialForm,
  attachmentsEditable: initiallyEditable,
  attachmentLoadError: initialAttachmentError,
}: LoadedPosting) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const showToast = useToastStore(state => state.showToast);
  const { step, form, errors, updateField, validateAllSteps, nextStep, previousStep, goToStep, restoreAttachments } = useCreateEmployerAd(initialForm, true);
  const [cancelOpen, setCancelOpen] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState("");
  const [attachmentsEditable, setAttachmentsEditable] = useState(initiallyEditable);
  const [attachmentLoadError, setAttachmentLoadError] = useState(initialAttachmentError);
  const [attachmentBaseline, setAttachmentBaseline] = useState(initialForm.attachments);
  const [retryingAttachments, setRetryingAttachments] = useState(false);
  const retryLock = useRef(false);
  const baselineForm = { ...initialForm, attachments: attachmentBaseline };
  const changedFields = changedPostingFields(baselineForm, form);

  async function retryAttachments() {
    if (retryLock.current || attachmentsEditable || saving) return;
    retryLock.current = true;
    setRetryingAttachments(true);
    try {
      const token = getEmployerAccessToken();
      if (!token) throw new Error("نشست ورود معتبر نیست؛ دوباره وارد حساب کارفرما شوید.");
      const fresh = await getPostingById(posting.id, token, "work");
      if (!sameAttachmentMetadata(posting.attachments, fresh.attachments)) {
        throw new Error("پیوست‌های آگهی تغییر کرده‌اند. برای جلوگیری از حذف فایل‌ها، دوباره وارد ویرایش شوید.");
      }
      const files = await downloadPostingAttachments(fresh.attachments);
      setAttachmentBaseline(files);
      restoreAttachments(files);
      setAttachmentsEditable(true);
      setAttachmentLoadError("");
    } catch (reason) {
      const message = postingApiErrorMessage(reason);
      setAttachmentLoadError(message);
      showToast({ tone: "error", title: "دریافت پیوست ناموفق بود", description: message });
    } finally {
      retryLock.current = false;
      setRetryingAttachments(false);
    }
  }
  const detailPath =
  `/employer/ads/${posting.id}/published?source=backend&kind=${posting.details.opportunity_type}&view=detail`;
  async function openPreservedAttachment(attachment: PostingAttachment, index: number) {
    // Open synchronously from the click so the fresh signed URL can navigate
    // even when cross-origin blob downloads are blocked by storage CORS.
    const tab = window.open("about:blank", "_blank");
    if (tab) tab.opener = null;
    try {
      const fresh = await getPostingById(posting.id, getEmployerAccessToken() ?? undefined, "work");
      const current = fresh.attachments[index];
      if (!current || !sameAttachmentMetadata([attachment], [current])) throw new Error("پیوست تغییر کرده است. دوباره وارد ویرایش آگهی شوید.");
      if (tab && !tab.closed) tab.location.replace(postingAttachmentUrl(current.url));
      else {
        const [file] = await downloadPostingAttachments([current]);
        if (file) downloadAttachment(file);
      }
    } catch (reason) {
      tab?.close();
      showToast({ tone: "error", title: "دریافت پیوست ناموفق بود", description: postingApiErrorMessage(reason) });
    }
  }
  function handleReview() {
    if (!validateAllSteps()) return;
    if (!changedFields.length) {
      navigate(detailPath);
      return;
    }
    setSaveError("");
    setConfirmOpen(true);
  }

  async function handleSave() {
    if (saving || retryLock.current) return;
    if (!validateAllSteps()) return;
    const token = getEmployerAccessToken();
    if (!token) {
      setSaveError("نشست ورود معتبر نیست؛ دوباره وارد حساب کارفرما شوید.");
      return;
    }

    setSaving(true);
    setSaveError("");
    try {
      const input = editDraftInput(form, posting, baselineForm);
      const attachmentsChanged = attachmentsEditable && !sameAttachmentFiles(attachmentBaseline, form.attachments);
      if (attachmentsChanged && posting.details.opportunity_type === "work") {
        const fresh = await getPostingById(posting.id, token, "work");
        if (!sameAttachmentMetadata(posting.attachments, fresh.attachments)) throw new Error("پیوست‌های آگهی تغییر کرده‌اند. برای جلوگیری از حذف فایل‌ها، دوباره وارد ویرایش شوید.");
      }
      if (changedFields.some(field => field !== "پیوست‌ها")) {
        await updatePosting(posting.details.opportunity_type, posting.id, input, token);
        void queryClient.invalidateQueries({ queryKey: ["employer-posting"] });
        void queryClient.invalidateQueries({ queryKey: ["employer-applications", String(posting.id), token] });
      }
      // A failed download never turns the previous list into an empty replacement.
      if (attachmentsChanged && posting.details.opportunity_type === "work") {
        await replacePostingAttachments(posting.id, form.attachments, token);
        void queryClient.invalidateQueries({ queryKey: ["employer-posting"] });
      }

      setConfirmOpen(false);
      showToast({ tone: "success", title: "آگهی به‌روزرسانی شد", description: "تغییرات با موفقیت در سرور ذخیره شد." });
      navigate(detailPath, { replace: true, state: { backendPublication: true } });
    } catch (reason) {
      setSaveError(postingApiErrorMessage(reason));
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="flex min-w-0 flex-col gap-4 lg:gap-5">
      <PageHeader
        breadcrumb={[{ label: "آگهی‌ها", to: "/employer/ads" }, { label: posting.title, to: detailPath }, { label: "ویرایش آگهی" }]}
        title="ویرایش آگهی"
        subtitle={`مرحله ${step.toLocaleString("fa-IR")} از ${(5).toLocaleString("fa-IR")}`}
      />
      <CreateAdStepper isInternship={form.kind === "internship"} step={step} onSelect={goToStep} isEdit />
      <section className="rounded-2xl border border-border-soft bg-white p-4 lg:p-6">
        {step === 1 && <AdKindStep value={form.kind} onChange={() => {}} disabled />}
        {step === 2 && (
          <AdDetailsStep form={form} errors={errors} updateField={updateField} hideAttachments={!attachmentsEditable}
            preservedAttachments={!attachmentsEditable ? posting.attachments : undefined}
            attachmentLoadError={attachmentLoadError} retryingAttachments={retryingAttachments}
            onRetryAttachments={() => void retryAttachments()}
            onOpenPreservedAttachment={(attachment, index) => void openPreservedAttachment(attachment, index)} />
        )}
        {step === 3 && <AdConditionsStep form={form} errors={errors} updateField={updateField} />}
        {step === 4 && <AdDeliveryStep form={form} errors={errors} updateField={updateField} />}
        {step === 5 && <AdReviewStep form={form} error={errors.acceptedTerms} onAccept={value => updateField("acceptedTerms", value)} onEdit={goToStep}
          preservedAttachmentNames={!attachmentsEditable ? posting.attachments.map(file => file.name) : undefined} />}
        {saveError && <p role="alert" className="mt-3 text-label text-error">{saveError}</p>}
        <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row">
          <Button variant="secondary" disabled={saving} onClick={step > 1 ? previousStep : () => setCancelOpen(true)}>{step > 1 ? "قبل" : "انصراف"}</Button>
          <Button className="flex-1" fullWidth loading={saving} disabled={saving || retryingAttachments} onClick={step === 5 ? handleReview : nextStep}>
            {step === 5 ? "تأیید و ذخیره تغییرات" : "ادامه"}
          </Button>
        </div>
      </section>

      <Dialog isOpen={confirmOpen} title="تأیید تغییرات آگهی" onClose={() => { if (!saving) setConfirmOpen(false); }}>
        <div dir="rtl" className="flex w-full min-w-0 max-w-full flex-col gap-4">
          <p className="text-label">موارد زیر در آگهی شما تغییر کرده‌اند:</p>
          <ul className="list-inside list-disc break-words text-label">{changedFields.map(field => <li key={field}>{field}</li>)}</ul>
          {saveError && <p role="alert" className="text-label text-error">{saveError}</p>}
          <div className="mt-2 flex w-full min-w-0 flex-col gap-3">
            <Button fullWidth className="w-full" loading={saving} disabled={saving || retryingAttachments} onClick={() => void handleSave()}>ذخیره تغییرات</Button>
            <Button variant="secondary" fullWidth className="w-full" disabled={saving} onClick={() => setConfirmOpen(false)}>بازگشت</Button>
          </div>
        </div>
      </Dialog>

      <Dialog showCloseButton={false} isOpen={cancelOpen} title="انصراف از ویرایش آگهی" onClose={() => setCancelOpen(false)}>
        <p className="text-label text-text-secondary">تغییرات ذخیره نشده‌اند. آیا از خروج مطمئن هستید؟</p>
        <div className="mt-5 flex flex-col gap-3">
          <Button variant="secondary" fullWidth onClick={() => setCancelOpen(false)}>ادامه ویرایش</Button>
          <Button color="error" fullWidth onClick={() => navigate(detailPath)}>انصراف</Button>
        </div>
      </Dialog>
    </div>
  );
}
