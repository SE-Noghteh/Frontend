import { useEffect, useState } from "react";
import { CheckCircle } from "lucide-react";
import { Navigate, useLocation, useParams, useSearchParams } from "react-router-dom";

import { PageHeader } from "@/components/shared/PageHeader/PageHeader";
import { ButtonLink } from "@/components/ui/Button";
import { AdKindTag } from "@/components/features/SeekerAds/AdKindTag";
import { EmployerAdStatus } from "@/components/features/EmployerAds/EmployerAdStatus";
import { useEmployerStore } from "@/store/employer/useEmployerStore";
import type { EmployerAd } from "@/types/Employer/employer";
import { formatAdDeadline } from "@/utils/employerAdStatus";
import {
  getEmployerAccessToken,
  getPostingById,
  postingApiErrorMessage,
  type PostingReview,
} from "@/services/Employer/postingApi";
import { postingToForm } from "@/services/Employer/postingForm";

export default function EmployerAdPublishedPage() {
  const { adId } = useParams<{ adId: string }>();
  const { state } = useLocation();
  const [searchParams] = useSearchParams();
  const rawKind = searchParams.get("kind");
  const kindHint = rawKind === "work" || rawKind === "internship" ? rawKind : undefined;
  const backend = searchParams.get("source") === "backend" || state?.backendPublication === true;
  const local = state?.localPublication === true;
  const draftId = typeof state?.backendDraftId === "number" ? state.backendDraftId : undefined;
  const ad = useEmployerStore(store => store.ads.find(item => item.id === adId));

  if (backend) {
    return (
      <ServerPublishedAd
        adId={adId ?? ""}
        kindHint={kindHint}
        attachmentWarning={typeof state?.attachmentWarning === "string" ? state.attachmentWarning : ""}
      />
    );
  }

  if (local && !ad) return <Navigate to="/employer/ads" replace />;
  if (ad) {
    return (
      <LocalPublishedAd
        ad={ad}
        local={local}
        draftId={draftId}
      />
    );
  }

  return (
    <ServerPublishedAd
      adId={adId ?? ""}
      kindHint={kindHint}
      attachmentWarning={typeof state?.attachmentWarning === "string" ? state.attachmentWarning : ""}
    />
  );
}

function LocalPublishedAd({
  ad,
  local,
  draftId,
}: {
  ad: EmployerAd;
  local: boolean;
  draftId?: number;
}) {
  return (
    <div className="flex flex-col gap-5">
      <PageHeader
        breadcrumb={[
          { label: "آگهی‌ها", to: "/employer/ads" },
          { label: local ? "ثبت آگهی" : "انتشار موفق" },
        ]}
        title={local ? (draftId !== undefined ? "پیش‌نویس ذخیره شد" : "ثبت آگهی") : "آگهی منتشر شد"}
        subtitle={local ? undefined : "آگهی شما با موفقیت ثبت شده است."}
        action={
          <div className="flex flex-wrap gap-2">
            {!local && <ButtonLink to={`/employer/ads/${ad.id}/edit`} variant="secondary">ویرایش آگهی</ButtonLink>}
            <ButtonLink to="/employer/ads" variant="secondary">بازگشت به آگهی‌ها</ButtonLink>
          </div>
        }
      />

      {(!local || draftId !== undefined) && (
        <div className="flex items-center gap-3 rounded-xl bg-success-soft p-4 text-success">
          <CheckCircle size={20} />
          <p className="text-label">
            {local ? "پیش‌نویس آگهی شما ذخیره شد." : "آگهی شما منتشر شد و کارجویان می‌توانند آن را مشاهده کنند."}
          </p>
        </div>
      )}

      {draftId !== undefined && (
        <ButtonLink to={`/employer/ads/drafts?kind=${ad.kind}&id=${draftId}`} variant="secondary">
          مشاهده پیش‌نویس
        </ButtonLink>
      )}

      <section className="flex flex-col gap-4 rounded-2xl border border-border-soft bg-white p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-card-title font-bold">{ad.title}</h2>
          {local
            ? <span className="rounded-lg bg-green-7 px-2 py-1 text-caption">{draftId !== undefined ? "پیش‌نویس" : "منتشر نشده"}</span>
            : <EmployerAdStatus status={ad.status} />}
        </div>

        <div className="flex flex-wrap gap-2">
          <AdKindTag kind={ad.kind} />
          {ad.skills?.map(skill => (
            <span key={skill} className="rounded-lg bg-green-7 px-2 py-1 text-caption">{skill}</span>
          ))}
        </div>

        <p className="whitespace-pre-wrap text-label text-text-secondary">{ad.description}</p>

        <div className="flex flex-col gap-3 border-t border-border-soft pt-4 text-label">
          <p>بودجه: {Number(ad.budget ?? 0).toLocaleString("fa-IR")} تومان</p>
          <p>مهلت درخواست: {ad.deadline}</p>
          <p>نحوه همکاری: {ad.collaborationMode}</p>
          <p>بازه سنی: {ad.ageRange}</p>
        </div>
      </section>
    </div>
  );
}

function ServerPublishedAd({ adId, kindHint, attachmentWarning }: { adId: string; kindHint?: "work" | "internship"; attachmentWarning: string }) {
  const [posting, setPosting] = useState<PostingReview | null>(null);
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
      setError("برای مشاهده آگهی منتشرشده، دوباره وارد حساب کارفرما شوید.");
      setLoading(false);
      return;
    }

    setPosting(null);
    setLoading(true);
    getPostingById(id, token, kindHint)
      .then(result => { if (active) setPosting(result); })
      .catch(reason => { if (active) setError(postingApiErrorMessage(reason)); })
      .finally(() => { if (active) setLoading(false); });

    return () => { active = false; };
  }, [adId, kindHint]);

  if (loading) {
    return <div role="status" className="rounded-2xl border border-border-soft bg-white p-8 text-center text-label text-text-secondary">
      در حال دریافت اطلاعات آگهی منتشرشده…
    </div>;
  }

  if (!posting) {
    return (
      <div dir="rtl" className="flex flex-col items-center gap-4 rounded-2xl border border-border-soft bg-white p-8 text-center">
        <h1 className="text-card-title font-bold">اطلاعات آگهی دریافت نشد</h1>
        <p role="alert" className="text-label text-error">{error || "آگهی در سرور پیدا نشد."}</p>
        <ButtonLink to="/employer/ads" variant="secondary">بازگشت به آگهی‌ها</ButtonLink>
      </div>
    );
  }

  const form = postingToForm(posting);
  const budgetLabel = form.kind === "internship" && !form.hasAllowance
    ? "بدون کمک‌هزینه"
    : `${Number(form.budget || 0).toLocaleString("fa-IR")} تومان`;

  return (
    <div className="flex flex-col gap-5">
      <PageHeader
        breadcrumb={[{ label: "آگهی‌ها", to: "/employer/ads" }, { label: "انتشار موفق" }]}
        title="آگهی منتشر شد"
        subtitle="آگهی شما با موفقیت در سرور ثبت و منتشر شده است."
        action={
          <div className="flex flex-wrap gap-2">
            <ButtonLink to={`/employer/ads/${posting.id}/edit?source=backend&kind=${posting.details.opportunity_type}`}>ویرایش آگهی</ButtonLink>
            <ButtonLink to="/employer/ads" variant="secondary">بازگشت به آگهی‌ها</ButtonLink>
          </div>
        }
      />

      <div className="flex items-center gap-3 rounded-xl bg-success-soft p-4 text-success">
        <CheckCircle size={20} />
        <p className="text-label">آگهی منتشر شده و هزینه انتشار توسط سرور کسر شده است.</p>
      </div>

      {attachmentWarning && (
        <p role="alert" className="rounded-xl border border-warning bg-warning-soft p-4 text-label text-warning">
          {attachmentWarning}
        </p>
      )}

      <section className="flex flex-col gap-4 rounded-2xl border border-border-soft bg-white p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-card-title font-bold">{posting.title}</h2>
          <EmployerAdStatus status="published" />
        </div>

        <div className="flex flex-wrap gap-2">
          <AdKindTag kind={form.kind as "work" | "internship"} />
          {form.skills.map(skill => (
            <span key={skill} className="rounded-lg bg-green-7 px-2 py-1 text-caption">{skill}</span>
          ))}
        </div>

        <p className="whitespace-pre-wrap text-label text-text-secondary">{posting.description}</p>

        <div className="flex flex-col gap-3 border-t border-border-soft pt-4 text-label">
          <p>{form.kind === "internship" ? "کمک‌هزینه ماهانه" : "بودجه"}: {budgetLabel}</p>
          <p>مهلت درخواست: {formatAdDeadline(form.deadline)}</p>
          <p>{form.kind === "internship" ? "تاریخ شروع دوره" : "مهلت تحویل"}: {formatAdDeadline(form.deliveryDate)}</p>
          <p>نحوه همکاری: {form.collaborationMode || "—"}</p>
          <p>بازه سنی: {form.ageRange || "—"}</p>
          {posting.attachments.length > 0 && (
            <p>تعداد پیوست‌ها: {posting.attachments.length.toLocaleString("fa-IR")}</p>
          )}
        </div>
      </section>
    </div>
  );
}
