import { useCallback, useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";

import {
  getAdminJobSeekerById,
  getAdminJobSeekerIdentityDocument,
  getAdminJobSeekerVideoDocument,
} from "@/services/Admin/adminReviewService";

import type { AdminJobSeeker } from "@/types/Admin/adminJobSeeker";

import {
  formatDateTime,
  formatGender,
  formatSignupStatus,
  formatParentRelationship,
} from "@/utils/Admin/adminFormatters";

import { AdminPageHeader } from "@/components/features/Admin/shared/AdminPageHeader";
import { AdminPageContainer } from "@/components/features/Admin/shared/AdminPageContainer";
import { AdminListState } from "@/components/features/Admin/shared/AdminListState";
import { AdminStatusBadge } from "@/components/features/Admin/shared/AdminStatusBadge";
import { AdminDetailSection } from "@/components/features/Admin/shared/AdminDetailSection";
import { AdminInfoGrid } from "@/components/features/Admin/shared/AdminInfoGrid";
import { AdminDocumentLink } from "@/components/features/Admin/shared/AdminDocumentLink";
import { AdminDetailReview } from "@/components/features/Admin/shared/AdminDetailReview";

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
      setData(await getAdminJobSeekerById(Number(id)));
    } catch {
      setError("خطا در دریافت اطلاعات کارجو");
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    void fetchData();
  }, [fetchData]);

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

  return (
    <AdminPageContainer>
      <AdminPageHeader
        title={`${data.first_name} ${data.last_name}`}
        description="تمام اطلاعات و مدارک کارجو"
        action={<button onClick={() => navigate(-1)}>بازگشت</button>}
      />

      <div className="space-y-6">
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

        <AdminDetailSection title="وضعیت تأیید">
          {/* <div className="mb-4">
            <AdminStatusBadge status={data.admin_approval_status} />
          </div> */}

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

        <AdminDetailReview
          message={data.admin_review_message}
          reviewedAt={formatDateTime(data.admin_reviewed_at)}
          correctionAttempts={data.correction_attempts}
          fieldIssues={data.field_issues ?? []}
        />
      </div>
    </AdminPageContainer>
  );
}