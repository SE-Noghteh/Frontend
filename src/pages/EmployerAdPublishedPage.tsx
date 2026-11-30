import { useEffect, useState } from "react";
import { CheckCircle } from "lucide-react";
import { useLocation, useParams, useSearchParams } from "react-router-dom";

import { PageHeader } from "@/components/shared/PageHeader/PageHeader";
import { ButtonLink } from "@/components/ui/Button";

import { AdKindTag } from "@/components/features/SeekerAds/AdKindTag";
import { EmployerAdStatus } from "@/components/features/EmployerAds/EmployerAdStatus";

import type {
  EmployerAd,
  EmployerAdStatus as AdStatus,
} from "@/types/Employer/employer";

import { getEffectiveAdStatus, formatAdDeadline } from "@/utils/employerAdStatus";

import {
  getEmployerAccessToken,
  getPostingById,
  postingApiErrorMessage,
  type PostingReview,
} from "@/services/Employer/postingApi";

import { postingToForm } from "@/services/Employer/postingForm";

function normalizeStatus(status: string): AdStatus {
  const statuses: AdStatus[] = [
    "published",
    "collaboration",
    "expired",
    "closed",
  ];

  return statuses.includes(status as AdStatus)
    ? (status as AdStatus)
    : "unknown";
}

export default function EmployerAdPublishedPage() {
  const { adId } = useParams<{ adId: string }>();
  const { state } = useLocation();
  const [searchParams] = useSearchParams();

  const rawKind = searchParams.get("kind");

  const kindHint =
    rawKind === "work" || rawKind === "internship"
      ? rawKind
      : undefined;

  const detailView = searchParams.get("view") === "detail";

  const attachmentWarning =
    typeof state?.attachmentWarning === "string"
      ? state.attachmentWarning
      : "";

  return (
    <ServerPublishedAd
      adId={adId ?? ""}
      kindHint={kindHint}
      detailView={detailView}
      attachmentWarning={attachmentWarning}
    />
  );
}

function ServerPublishedAd({
  adId,
  kindHint,
  detailView,
  attachmentWarning,
}: {
  adId: string;
  kindHint?: "work" | "internship";
  detailView: boolean;
  attachmentWarning: string;
}) {
  const [posting, setPosting] = useState<PostingReview | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    async function loadPosting() {
      const id = Number(adId);
      const token = getEmployerAccessToken();

      if (!Number.isSafeInteger(id) || id < 1) {
        setError("شناسه آگهی معتبر نیست.");
        setLoading(false);
        return;
      }

      if (!token) {
        setError("برای مشاهده آگهی دوباره وارد حساب کارفرما شوید.");
        setLoading(false);
        return;
      }

      setLoading(true);
      setError("");
      setPosting(null);

      try {
        const result = await getPostingById(id, token, kindHint);

        if (active) {
          setPosting(result);
        }
      } catch (reason) {
        if (active) {
          setError(postingApiErrorMessage(reason));
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    void loadPosting();

    return () => {
      active = false;
    };
  }, [adId, kindHint]);

  if (loading) {
    return (
      <div
        role="status"
        className="rounded-2xl border border-border-soft bg-white p-8 text-center text-label text-text-secondary"
      >
        در حال دریافت اطلاعات آگهی از سرور...
      </div>
    );
  }

  if (!posting) {
    return (
      <div
        dir="rtl"
        className="flex flex-col items-center gap-4 rounded-2xl border border-border-soft bg-white p-8 text-center"
      >
        <h1 className="text-card-title font-bold">
          اطلاعات آگهی دریافت نشد
        </h1>

        <p role="alert" className="text-label text-error">
          {error || "آگهی پیدا نشد."}
        </p>

        <ButtonLink to="/employer/ads" variant="secondary">
          بازگشت به آگهی‌ها
        </ButtonLink>
      </div>
    );
  }

  const form = postingToForm(posting);

  const backendAd: EmployerAd = {
    id: String(posting.id),
    title: posting.title,
    kind: posting.details.opportunity_type,
    status: normalizeStatus(posting.status),
    createdAt: posting.created_at,
    deadline: form.deadline,
    applicants: [],
    applicantsCount: 0,
    newApplicantsCount: 0,
    source: "backend",
  };

  const status = getEffectiveAdStatus(backendAd);

  const editPath =
    `/employer/ads/${posting.id}/edit` +
    `?source=backend&kind=${posting.details.opportunity_type}`;

  const republishPath =
    `/employer/ads/create?republish=${posting.id}` +
    `&source=backend&kind=${posting.details.opportunity_type}`;

  const budgetLabel =
    form.kind === "internship" && !form.hasAllowance
      ? "بدون کمک‌هزینه"
      : `${Number(form.budget || 0).toLocaleString("fa-IR")} تومان`;

  return (
    <div className="flex flex-col gap-5">

      <PageHeader
        breadcrumb={[
          {
            label: "آگهی‌ها",
            to: "/employer/ads",
          },
          {
            label: detailView ? "جزئیات آگهی" : "انتشار موفق",
          },
        ]}
        title={detailView ? "جزئیات آگهی" : "آگهی منتشر شد"}
        subtitle={
          detailView
            ? "اطلاعات آگهی دریافت‌شده از سرور"
            : "آگهی شما با موفقیت در سرور ثبت و منتشر شده است."
        }
        action={
          <div className="flex flex-wrap gap-2">

            {status === "published" && (
              <ButtonLink to={editPath}>
                ویرایش آگهی
              </ButtonLink>
            )}

            {(status === "expired" || status === "closed") && (
              <ButtonLink to={republishPath}>
                انتشار دوباره
              </ButtonLink>
            )}

            <ButtonLink to="/employer/ads" variant="secondary">
              بازگشت به آگهی‌ها
            </ButtonLink>

          </div>
        }
      />

      {!detailView && (
        <div className="flex items-center gap-3 rounded-xl bg-success-soft p-4 text-success">
          <CheckCircle size={20} />

          <p className="text-label">
            آگهی منتشر شده و هزینه انتشار توسط سرور کسر شده است.
          </p>
        </div>
      )}

      {attachmentWarning && (
        <p
          role="alert"
          className="rounded-xl border border-warning bg-warning-soft p-4 text-label text-warning"
        >
          {attachmentWarning}
        </p>
      )}

      <section className="flex flex-col gap-4 rounded-2xl border border-border-soft bg-white p-5">

        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-card-title font-bold">
            {posting.title}
          </h2>

          <EmployerAdStatus status={status} />
        </div>

        <div className="flex flex-wrap gap-2">

          {form.kind && <AdKindTag kind={form.kind} />}

          {form.skills.map(skill => (
            <span
              key={skill}
              className="rounded-lg bg-green-7 px-2 py-1 text-caption"
            >
              {skill}
            </span>
          ))}

        </div>

        <p className="whitespace-pre-wrap text-label text-text-secondary">
          {posting.description}
        </p>

        <div className="flex flex-col gap-3 border-t border-border-soft pt-4 text-label">

          <p>
            {form.kind === "internship" ? "کمک‌هزینه ماهانه" : "بودجه"}:
            {" "}
            {budgetLabel}
          </p>

          <p>
            مهلت درخواست: {formatAdDeadline(form.deadline)}
          </p>

          <p>
            {form.kind === "internship" ? "تاریخ شروع دوره" : "مهلت تحویل"}:
            {" "}
            {formatAdDeadline(form.deliveryDate)}
          </p>

          <p>
            نحوه همکاری: {form.collaborationMode || "—"}
          </p>

          <p>
            بازه سنی: {form.ageRange || "—"}
          </p>

          {posting.attachments.length > 0 && (
            <p>
              تعداد پیوست‌ها:
              {" "}
              {posting.attachments.length.toLocaleString("fa-IR")}
            </p>
          )}

        </div>
      </section>
    </div>
  );
}