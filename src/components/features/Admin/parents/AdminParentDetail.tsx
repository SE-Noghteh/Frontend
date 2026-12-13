import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";

import { Button } from "@/components/ui/Button";

import {
  getAdminParentById,
  getAdminParentDocument,
  reviewAdminParent,
} from "@/services/Admin/adminReviewService";

import type { AdminParent } from "@/types/Admin/adminParent";

import type {
  AdminReviewActionResponse,
} from "@/types/Admin/adminJobSeeker";

import {
  formatDateTime,
  formatParentRelationship,
  formatReviewStatus,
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

export function AdminParentDetail() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [data, setData] = useState<AdminParent | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchData = useCallback(async () => {
    if (!id || !Number.isFinite(Number(id))) {
      setError("شناسه والد معتبر نیست");
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setError(null);

      const result = await getAdminParentById(Number(id));
      setData(result);
    } catch {
      setError("خطا در دریافت اطلاعات والد");
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    void fetchData();
  }, [fetchData]);

  const handleReviewSuccess = (
    response: AdminReviewActionResponse<AdminParent>,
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
          emptyMessage="اطلاعات والد یافت نشد"
          onRetry={fetchData}
        />
      </AdminPageContainer>
    );
  }

  const children = data.child_ids ?? [];

  return (
    <AdminPageContainer>
      <AdminPageHeader
        title={`${data.first_name} ${data.last_name}`}
        description="تمام اطلاعات و مدارک والد"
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
        {/* اطلاعات پایه و شخصی */}
        <AdminDetailSection title="اطلاعات پایه و شخصی">
          <AdminInfoGrid
            items={[
              { label: "شناسه والد", value: data.id },
              { label: "نام", value: data.first_name },
              { label: "نام خانوادگی", value: data.last_name },
              { label: "شماره تماس", value: data.phone },
              {
                label: "نسبت",
                value: formatParentRelationship(data.relationship),
              },
              {
                label: "تاریخ و ساعت ایجاد حساب",
                value: formatDateTime(data.created_at),
              },
            ]}
          />
        </AdminDetailSection>

        {/* اطلاعات فرزندان */}
        <AdminDetailSection title="اطلاعات فرزندان">
          <AdminInfoGrid
            items={[
              { label: "تعداد فرزندان مرتبط", value: children.length },
              { label: "شناسه فرزندان", value: children.join("، ") },
            ]}
          />

          {children.length > 0 && (
            <div className="mt-4 flex flex-wrap gap-3">
              {children.map((childId) => (
                <Link
                  key={childId}
                  to={`/admin/job-seekers/${childId}`}
                  className="text-ocean-4 underline underline-offset-4"
                >
                  مشاهده کارجو #{childId}
                </Link>
              ))}
            </div>
          )}
        </AdminDetailSection>

        {/* وضعیت بررسی */}
        <AdminDetailSection title="وضعیت بررسی">
          <AdminInfoGrid
            items={[
              {
                label: "وضعیت تأیید ادمین",
                value: formatReviewStatus(data.admin_approval_status),
              },
              {
                label: "تاریخ آخرین بررسی",
                value: formatDateTime(data.admin_reviewed_at),
              },
            ]}
          />
        </AdminDetailSection>

        {/* مدارک والد */}
        <AdminDetailSection title="مدارک والد">
          <AdminInfoGrid
            items={[
              {
                label: "دارای مدرک هویتی",
                value: yesNo(data.has_identity_document),
              },
              {
                label: "دارای ویدیوی رضایت",
                value: yesNo(data.has_consent_video),
              },
            ]}
          />

          <div className="mt-4 flex flex-wrap gap-4">
            <AdminDocumentLink
              title="مشاهده مدرک هویتی"
              available={data.has_identity_document}
              fetchDocument={() =>
                getAdminParentDocument(data.id, "identity")
              }
            />

            <AdminDocumentLink
              title="مشاهده ویدیوی رضایت"
              available={data.has_consent_video}
              fetchDocument={() =>
                getAdminParentDocument(data.id, "consent-video")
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
        <AdminReviewPanel<AdminParent>
          entityType="parent"
          status={data.admin_approval_status}
          correctionAttempts={data.correction_attempts}
          message={data.admin_review_message}
          fieldIssues={data.field_issues ?? []}
          onSubmit={(payload) =>
            reviewAdminParent(data.id, payload)
          }
          onSuccess={handleReviewSuccess}
        />
      </div>
    </AdminPageContainer>
  );
}