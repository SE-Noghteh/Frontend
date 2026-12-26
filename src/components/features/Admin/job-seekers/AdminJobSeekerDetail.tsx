import { useCallback, useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";

import { Button } from "@/components/ui/Button";

import {
  getAdminJobSeekerById,
  getAdminJobSeekerIdentityDocument,
  getAdminJobSeekerVideoDocument,
  reviewAdminJobSeeker,
} from "@/services/Admin/adminReviewService";

import type {
  AdminJobSeeker,
  AdminReviewActionResponse,
  AdminReviewRequest,
} from "@/types/Admin/adminJobSeeker";

import {
  formatDateTime,
  formatGender,
  formatParentRelationship,
} from "@/utils/Admin/adminFormatters";

import { AdminPageHeader } from "@/components/features/Admin/shared/AdminPageHeader";
import { AdminPageContainer } from "@/components/features/Admin/shared/AdminPageContainer";
import { AdminListState } from "@/components/features/Admin/shared/AdminListState";
import { AdminDetailSection } from "@/components/features/Admin/shared/AdminDetailSection";
import { AdminInfoGrid } from "@/components/features/Admin/shared/AdminInfoGrid";
import { AdminDocumentLink } from "@/components/features/Admin/shared/AdminDocumentLink";
import { AdminDetailReview } from "@/components/features/Admin/shared/AdminDetailReview";
import { AdminReviewPanel } from "@/components/features/Admin/shared/AdminReviewPanel";

const yesNo = (value: boolean) => (value ? "بله" : "خیر");

export function AdminJobSeekerDetail() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [data, setData] = useState<AdminJobSeeker | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchData = useCallback(async () => {
    if (!id || !Number.isFinite(Number(id))) {
      setError("شناسه کارجو معتبر نیست");
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setError(null);

      const result = await getAdminJobSeekerById(Number(id));
      setData(result);
    } catch {
      setError("خطا در دریافت اطلاعات کارجو");
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    void fetchData();
  }, [fetchData]);

  const handleReviewSuccess = (
    response: AdminReviewActionResponse<AdminJobSeeker>,
  ) => {
    if (!response.data && response.status === "rejected") {
      navigate(-1);
      return;
    }

    void fetchData();
  };

  if (loading || error || !data) {
    return (
      <AdminPageContainer>
        <AdminListState
          loading={loading}
          error={error}
          isEmpty={!data && !loading && !error}
          emptyMessage="اطلاعات کارجو یافت نشد"
          onRetry={fetchData}
        />
      </AdminPageContainer>
    );
  }

  const disabledReviewReason =
    data.parent_approval_required && !data.parent_connected
      ? "این کارجو نیازمند اتصال به والد است. تا زمانی که والد ثبت‌نام خود را تکمیل نکرده و به حساب کارجو متصل نشده باشد، امکان بررسی و ثبت تصمیم وجود ندارد."
      : undefined;

  // جلوگیری از خطا در صورت نبود تاریخچه یا فیلدهای اختیاری آن
  const correctionHistory = data.correction_history ?? [];

  return (
    <AdminPageContainer>
      <AdminPageHeader
        title={`${data.first_name} ${data.last_name}`}
        description="اطلاعات حساب، مدارک و وضعیت بررسی کارجو"
        action={
          <Button
            type="button"
            color="blue"
            variant="secondary"
            size="sm"
            onClick={() => navigate(-1)}
          >
            بازگشت
          </Button>
        }
      />

      <div className="space-y-4">
        <AdminDetailSection title="اطلاعات پایه">
          <AdminInfoGrid
            items={[
              { label: "شناسه کارجو", value: data.id },
              { label: "نام", value: data.first_name },
              { label: "نام خانوادگی", value: data.last_name },
              {
                label: "تاریخ و ساعت ایجاد حساب",
                value: formatDateTime(data.created_at),
              },
            ]}
          />
        </AdminDetailSection>

        <AdminDetailSection title="اطلاعات شخصی و هویتی">
          <AdminInfoGrid
            items={[
              { label: "تاریخ تولد", value: data.birth_date },
              { label: "جنسیت", value: formatGender(data.gender) },
              { label: "کد ملی", value: data.national_code },
              { label: "شماره تماس", value: data.phone },
            ]}
          />
        </AdminDetailSection>

        <AdminDetailSection title="اطلاعات محل سکونت">
          <AdminInfoGrid
            items={[
              { label: "استان", value: data.province },
              { label: "شهر", value: data.city },
              { label: "آدرس", value: data.address },
              { label: "کد پستی", value: data.postal_code },
            ]}
          />
        </AdminDetailSection>

        <AdminDetailSection title="علاقه‌مندی‌ها">
          <AdminInfoGrid
            items={[
              {
                label: "علاقه‌مندی‌ها",
                value: (data.interests ?? []).join("، "),
              },
            ]}
          />
        </AdminDetailSection>

        {data.parent_approval_required ? (
          <AdminDetailSection
            title="اطلاعات والد"
            description="اطلاعات اتصال والد و وضعیت تأیید مرتبط با این کارجو"
          >
            <AdminInfoGrid
              items={[
                { label: "شناسه والد", value: data.parent_id },
                {
                  label: "نسبت با والد",
                  value: formatParentRelationship(data.parent_relationship),
                },
                {
                  label: "اتصال به والد",
                  value: yesNo(data.parent_connected),
                },
              ]}
            />
          </AdminDetailSection>
        ) : (
          <div className="rounded-xl border border-status-info/20 bg-surface-info px-4 py-3">
            <p className="text-label font-medium leading-6 text-status-info">
              این کارجو به دلیل داشتن سن قانونی، نیازی به تأیید والد ندارد.
            </p>
          </div>
        )}

        <AdminDetailSection title="وضعیت تأیید">
          <AdminInfoGrid
            items={[
              {
                label: "تأیید کارجو توسط ادمین",
                value: yesNo(data.admin_approved),
              },
              ...(data.parent_approval_required
                ? [
                    {
                      label: "تأیید والد توسط ادمین",
                      value: yesNo(data.admin_approved_parent),
                    },
                  ]
                : []),
            ]}
          />
        </AdminDetailSection>

        <AdminDetailSection
          title="مدارک کارجو"
          description="برای مشاهده هر مدرک، لینک اختصاصی آن را دریافت کنید."
        >
          <div className="flex flex-wrap gap-3">
            <AdminDocumentLink
              title="مدرک هویتی"
              available={data.has_identity_document}
              fetchDocument={() =>
                getAdminJobSeekerIdentityDocument(data.id)
              }
            />

            <AdminDocumentLink
              title="ویدیوی احراز هویت"
              available={data.has_verification_video}
              fetchDocument={() =>
                getAdminJobSeekerVideoDocument(data.id)
              }
            />
          </div>
        </AdminDetailSection>

        <AdminDetailReview
          message={data.admin_review_message}
          reviewedAt={formatDateTime(data.admin_reviewed_at)}
          correctionAttempts={data.correction_attempts}
          fieldIssues={data.field_issues ?? []}
        />

        {/* تاریخچه درخواست‌های اصلاح */}
        {data.admin_approval_status !== "rejected" &&
         correctionHistory.length > 0 && (
          <AdminDetailSection
            title="تاریخچه درخواست‌های اصلاح"
            description="سوابق درخواست‌های اصلاح ثبت‌شده توسط مدیر برای این کارجو"
          >
            <div className="space-y-3">
              {correctionHistory.map((item, index) => {
                const itemFieldIssues = item.field_issues ?? [];

                return (
                  <div
                    key={`${item.reviewed_at}-${index}`}
                    className="rounded-xl border border-border-soft bg-white p-3 md:p-4"
                  >
                    <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                      <span className="text-label font-bold text-ocean-3">
                        درخواست اصلاح شماره {item.correction_attempts}
                      </span>

                      <span className="text-caption text-charcoal-2">
                        {formatDateTime(item.reviewed_at)}
                      </span>
                    </div>

                    {item.review_message && (
                      <div className="mb-3 rounded-lg bg-brand-peach-pale p-3">
                        <p className="mb-1 text-caption font-semibold text-charcoal">
                          پیام مدیر
                        </p>
                        <p className="whitespace-pre-wrap text-caption leading-6 text-charcoal-1">
                          {item.review_message}
                        </p>
                      </div>
                    )}

                    {itemFieldIssues.length > 0 && (
                      <div className="space-y-2">
                        <p className="text-caption font-semibold text-charcoal">
                          موارد اعلام‌شده برای اصلاح
                        </p>

                        {itemFieldIssues.map((issue, issueIndex) => (
                          <div
                            key={`${issue.field}-${issueIndex}`}
                            className="rounded-lg border border-border-soft px-3 py-2"
                          >
                            <p className="text-caption font-semibold text-ocean-3">
                              {issue.field}
                            </p>
                            <p className="mt-1 whitespace-pre-wrap text-caption leading-6 text-charcoal-1">
                              {issue.message}
                            </p>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </AdminDetailSection>
        )}

        <AdminReviewPanel<
          AdminJobSeeker,
          AdminReviewRequest,
          AdminReviewActionResponse<AdminJobSeeker>
        >
          entityType="job-seeker"
          status={data.admin_approval_status}
          correctionAttempts={data.correction_attempts}
          message={data.admin_review_message}
          fieldIssues={data.field_issues ?? []}
          disabledReason={disabledReviewReason}
          onSubmit={(payload) =>
            reviewAdminJobSeeker(data.id, payload)
          }
          onSuccess={handleReviewSuccess}
        />
      </div>
    </AdminPageContainer>
  );
}