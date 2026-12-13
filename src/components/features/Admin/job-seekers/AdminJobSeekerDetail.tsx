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
} from "@/types/Admin/adminJobSeeker";

import {
  formatDateTime,
  formatGender,
  formatSignupStatus,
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
    // اگر پاسخ نهایی رد حساب باشد و سرور داده‌ای برنگرداند،
    // به صفحه قبلی برمی‌گردیم.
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

  // تا زمانی که والد به حساب کارجو متصل نشده باشد،
  // امکان بررسی و تغییر وضعیت کارجو وجود ندارد.
  const disabledReviewReason =
    data.parent_approval_required && !data.parent_connected
      ? "این کارجو نیازمند اتصال به والد است. تا زمانی که والد ثبت‌نام خود را تکمیل نکرده و به حساب کارجو متصل نشده باشد، امکان بررسی و ثبت تصمیم وجود ندارد."
      : undefined;

  return (
    <AdminPageContainer>
      <AdminPageHeader
        title={`${data.first_name} ${data.last_name}`}
        description="تمام اطلاعات و مدارک کارجو"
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

      <div className="space-y-6">
        {/* اطلاعات پایه */}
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
              {
                label: "وضعیت ثبت‌نام",
                value: formatSignupStatus(data.signup_status),
              },
            ]}
          />
        </AdminDetailSection>

        {/* اطلاعات شخصی و هویتی */}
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

        {/* اطلاعات محل سکونت */}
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

        {/* علاقه‌مندی‌ها */}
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

        {/* اطلاعات والد */}
        <AdminDetailSection title="اطلاعات والد">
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
              {
                label: "نیازمند تأیید والد",
                value: yesNo(data.parent_approval_required),
              },
            ]}
          />
        </AdminDetailSection>

        {/* وضعیت تأیید */}
        <AdminDetailSection title="وضعیت تأیید">
          <AdminInfoGrid
            items={[
              {
                label: "وضعیت تأیید ادمین",
                value: yesNo(data.admin_approved),
              },
              {
                label: "وضعیت تأیید والد توسط ادمین",
                value: yesNo(data.admin_approved_parent),
              },
            ]}
          />
        </AdminDetailSection>

        {/* مدارک کارجو */}
        <AdminDetailSection title="مدارک کارجو">
          <AdminInfoGrid
            items={[
              {
                label: "دارای مدرک هویتی",
                value: yesNo(data.has_identity_document),
              },
              {
                label: "دارای ویدیوی احراز هویت",
                value: yesNo(data.has_verification_video),
              },
            ]}
          />

          <div className="mt-4 flex flex-wrap gap-4">
            <AdminDocumentLink
              title="مشاهده مدرک هویتی"
              available={data.has_identity_document}
              fetchDocument={() =>
                getAdminJobSeekerIdentityDocument(data.id)
              }
            />

            <AdminDocumentLink
              title="مشاهده ویدیوی احراز هویت"
              available={data.has_verification_video}
              fetchDocument={() =>
                getAdminJobSeekerVideoDocument(data.id)
              }
            />
          </div>
        </AdminDetailSection>

        {/* سابقه بررسی */}
        <AdminDetailReview
          message={data.admin_review_message}
          reviewedAt={formatDateTime(data.admin_reviewed_at)}
          correctionAttempts={data.correction_attempts}
          fieldIssues={data.field_issues ?? []}
        />

        {/* پنل تصمیم مدیر */}
        <AdminReviewPanel<AdminJobSeeker>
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