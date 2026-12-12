import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";

import {
  getAdminParentById,
  getAdminParentDocument,
} from "@/services/Admin/adminReviewService";

import type { AdminParent } from "@/types/Admin/adminParent";

import {
  formatDateTime,
  formatParentRelationship,
  formatReviewStatus,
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
      setData(await getAdminParentById(Number(id)));
    } catch {
      setError("خطا در دریافت اطلاعات والد");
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
        action={<button onClick={() => navigate(-1)}>بازگشت</button>}
      />

      <div className="space-y-6">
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
                  className="text-blue underline"
                >
                  مشاهده کارجو #{childId}
                </Link>
              ))}
            </div>
          )}
        </AdminDetailSection>

        <AdminDetailSection title="وضعیت بررسی">
          {/* <div className="mb-4">
            <AdminStatusBadge status={data.admin_approval_status} />
          </div> */}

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