import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";

import { Button } from "@/components/ui/Button";

import {
  getAdminParentById,
  getAdminParentDocument,
  reviewAdminParent,
} from "@/services/Admin/adminReviewService";

import type {
  AdminParentDetail,
  AdminParentReviewRequest,
  AdminParentReviewResponse,
} from "@/types/Admin/adminParent";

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

  const [data, setData] = useState<AdminParentDetail | null>(null);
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
    response: AdminParentReviewResponse,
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

        {/* آخرین سابقه بررسی */}
        <AdminDetailReview
          message={data.admin_review_message}
          reviewedAt={formatDateTime(data.admin_reviewed_at)}
          correctionAttempts={data.correction_attempts}
          fieldIssues={data.field_issues ?? []}
        />

        {/* تاریخچه درخواست‌های اصلاح */}
        {data.admin_approval_status !== "rejected" &&
          data.correction_history &&
          data.correction_history.length > 0 && (
            <AdminDetailSection
              title="تاریخچه درخواست‌های اصلاح"
              description="سوابق درخواست‌های اصلاح ثبت‌شده توسط مدیر برای این والد"
            >
              <div className="space-y-3">
                {data.correction_history.map((item, index) => (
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

                    {item.field_issues.length > 0 && (
                      <div className="space-y-2">
                        <p className="text-caption font-semibold text-charcoal">
                          موارد اعلام‌شده برای اصلاح
                        </p>

                        {item.field_issues.map((issue, issueIndex) => (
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
                ))}
              </div>
            </AdminDetailSection>
          )}

        {/* پنل تصمیم مدیر */}
        <AdminReviewPanel<
          AdminParentDetail,
          AdminParentReviewRequest,
          AdminParentReviewResponse
        >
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