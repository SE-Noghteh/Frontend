import { useCallback, useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";

import { Button } from "@/components/ui/Button";

import {
  getAdminEmployerById,
  getAdminEmployerDocument,
  reviewAdminEmployer,
} from "@/services/Admin/adminReviewService";

import type {
  AdminEmployerDetail,
  AdminEmployerDocumentKind,
  AdminEmployerReviewRequest,
  AdminEmployerReviewResponse,
} from "@/types/Admin/adminEmployer";

import {
  formatDateTime,
  formatGender,
  formatEmployerType,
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

const documentTitles: Record<AdminEmployerDocumentKind, string> = {
  identity: "مدرک هویتی",
  video: "ویدیوی احراز هویت",
  "business-license": "مجوز کسب‌وکار",
  establishment: "مدرک تأسیس",
  "activity-license": "مجوز فعالیت",
  authorization: "مدرک نمایندگی",
};

const documentKinds = Object.keys(
  documentTitles,
) as AdminEmployerDocumentKind[];

export function AdminEmployerDetail() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [data, setData] = useState<AdminEmployerDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchData = useCallback(async () => {
    if (!id || !Number.isFinite(Number(id))) {
      setError("شناسه کارفرما معتبر نیست");
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setError(null);

      const result = await getAdminEmployerById(Number(id));
      setData(result);
    } catch {
      setError("خطا در دریافت اطلاعات کارفرما");
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    void fetchData();
  }, [fetchData]);

  const handleReviewSuccess = (
    response: AdminEmployerReviewResponse,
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
          emptyMessage="اطلاعات کارفرما یافت نشد"
          onRetry={fetchData}
        />
      </AdminPageContainer>
    );
  }

  const isIndividual = data.employer_type === "individual";

  const employerTitle = isIndividual
    ? data.individual?.business_name ||
      `${data.individual?.first_name ?? ""} ${data.individual?.last_name ?? ""}`
    : data.legal?.company_name ?? "جزئیات کارفرما";

  const availableDocuments = data.available_documents ?? [];

  const validDocuments = documentKinds.filter((kind) =>
    availableDocuments.includes(kind),
  );

  if (isIndividual && !data.individual) {
    return (
      <AdminPageContainer>
        <AdminListState
          loading={false}
          error="اطلاعات پروفایل کارفرمای حقیقی در پاسخ سرور وجود ندارد"
          isEmpty={false}
          onRetry={fetchData}
        />
      </AdminPageContainer>
    );
  }

  if (!isIndividual && !data.legal) {
    return (
      <AdminPageContainer>
        <AdminListState
          loading={false}
          error="اطلاعات پروفایل کارفرمای حقوقی در پاسخ سرور وجود ندارد"
          isEmpty={false}
          onRetry={fetchData}
        />
      </AdminPageContainer>
    );
  }

  // اطلاعات بررسی از پروفایل حقیقی یا حقوقی خوانده می‌شود.
  const reviewStatus = isIndividual
    ? data.individual!.review_status
    : data.legal!.review_status;

  const correctionAttempts = isIndividual
    ? data.individual!.correction_attempts
    : data.legal!.correction_attempts;

  const reviewMessage = isIndividual
    ? data.individual!.admin_review_message
    : data.legal!.admin_review_message;

  const fieldIssues = isIndividual
    ? data.individual!.field_issues ?? []
    : data.legal!.field_issues ?? [];

  const correctionHistory = isIndividual
    ? data.individual!.correction_history ?? []
    : data.legal!.correction_history ?? [];

  return (
    <AdminPageContainer>
      <AdminPageHeader
        title={employerTitle}
        description="تمام اطلاعات و مدارک کارفرما"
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
        {/* اطلاعات اصلی کارفرما */}
        <AdminDetailSection title="اطلاعات اصلی کارفرما">
          <AdminInfoGrid
            items={[
              { label: "شناسه کارفرما", value: data.id },
              {
                label: "نوع کارفرما",
                value: formatEmployerType(data.employer_type),
              },
              {
                label: "تعداد مدارک موجود",
                value: availableDocuments.length,
              },
            ]}
          />
        </AdminDetailSection>

        {/* اطلاعات کارفرمای حقیقی */}
        {isIndividual && data.individual ? (
          <>
            <AdminDetailSection title="اطلاعات شخصی کارفرمای حقیقی">
              <AdminInfoGrid
                items={[
                  { label: "نام", value: data.individual.first_name },
                  {
                    label: "نام خانوادگی",
                    value: data.individual.last_name,
                  },
                  { label: "نام پدر", value: data.individual.father_name },
                  {
                    label: "جنسیت",
                    value: formatGender(data.individual.gender),
                  },
                  { label: "تاریخ تولد", value: data.individual.birth_date },
                  {
                    label: "کد ملی",
                    value: data.individual.national_code,
                  },
                  {
                    label: "دارای قیم قانونی",
                    value: yesNo(data.individual.has_legal_guardian),
                  },
                ]}
              />
            </AdminDetailSection>

            <AdminDetailSection title="اطلاعات کسب‌وکار حقیقی">
              <AdminInfoGrid
                items={[
                  {
                    label: "نام کسب‌وکار",
                    value: data.individual.business_name,
                  },
                  {
                    label: "زمینه فعالیت",
                    value: data.individual.business_activity,
                  },
                  { label: "وب‌سایت", value: data.individual.website },
                ]}
              />
            </AdminDetailSection>

            <AdminDetailSection title="اطلاعات تماس و نشانی">
              <AdminInfoGrid
                items={[
                  { label: "شماره تماس", value: data.individual.phone },
                  { label: "ایمیل", value: data.individual.email },
                  { label: "استان", value: data.individual.province },
                  { label: "شهر", value: data.individual.city },
                  { label: "آدرس", value: data.individual.address },
                  {
                    label: "کد پستی",
                    value: data.individual.postal_code,
                  },
                ]}
              />
            </AdminDetailSection>

            <AdminDetailReview
              message={data.individual.admin_review_message}
              reviewedAt={formatDateTime(
                data.individual.admin_reviewed_at,
              )}
              correctionAttempts={data.individual.correction_attempts}
              fieldIssues={data.individual.field_issues ?? []}
            />

            <AdminDetailSection title="اطلاعات ثبت و بررسی پروفایل">
              <AdminInfoGrid
                items={[
                  {
                    label: "تاریخ ایجاد پروفایل",
                    value: formatDateTime(data.individual.created_at),
                  },
                  {
                    label: "وضعیت بررسی پروفایل",
                    value: formatReviewStatus(
                      data.individual.review_status,
                    ),
                  },
                ]}
              />
            </AdminDetailSection>
          </>
        ) : null}

        {/* اطلاعات کارفرمای حقوقی */}
        {!isIndividual && data.legal ? (
          <>
            <AdminDetailSection title="اطلاعات ثبتی شرکت">
              <AdminInfoGrid
                items={[
                  { label: "نام شرکت", value: data.legal.company_name },
                  {
                    label: "شناسه ملی شرکت",
                    value: data.legal.company_national_id,
                  },
                  {
                    label: "شماره ثبت",
                    value: data.legal.registration_number,
                  },
                  {
                    label: "کد اقتصادی",
                    value: data.legal.economic_code,
                  },
                  {
                    label: "نوع شخصیت حقوقی",
                    value: data.legal.legal_entity_type,
                  },
                ]}
              />
            </AdminDetailSection>

            <AdminDetailSection title="اطلاعات نماینده شرکت">
              <AdminInfoGrid
                items={[
                  {
                    label: "نام نماینده",
                    value: data.legal.representative_first_name,
                  },
                  {
                    label: "نام خانوادگی نماینده",
                    value: data.legal.representative_last_name,
                  },
                  {
                    label: "جنسیت نماینده",
                    value: formatGender(data.legal.representative_gender),
                  },
                  {
                    label: "کد ملی نماینده",
                    value: data.legal.representative_national_code,
                  },
                  {
                    label: "سمت نماینده",
                    value: data.legal.representative_position,
                  },
                ]}
              />
            </AdminDetailSection>

            <AdminDetailSection title="اطلاعات فعالیت شرکت">
              <AdminInfoGrid
                items={[
                  {
                    label: "فعالیت‌ها",
                    value: (data.legal.activities ?? []).join("، "),
                  },
                  {
                    label: "نیازمند مجوز فعالیت",
                    value: yesNo(data.legal.requires_activity_license),
                  },
                  {
                    label: "دارای پرونده مالیاتی",
                    value: yesNo(data.legal.has_tax_file),
                  },
                  { label: "وب‌سایت", value: data.legal.website },
                ]}
              />
            </AdminDetailSection>

            <AdminDetailSection title="اطلاعات تماس و نشانی شرکت">
              <AdminInfoGrid
                items={[
                  { label: "شماره تماس", value: data.legal.phone },
                  { label: "ایمیل", value: data.legal.email },
                  { label: "استان", value: data.legal.province },
                  { label: "شهر", value: data.legal.city },
                  { label: "آدرس", value: data.legal.address },
                  { label: "کد پستی", value: data.legal.postal_code },
                ]}
              />
            </AdminDetailSection>

            <AdminDetailReview
              message={data.legal.admin_review_message}
              reviewedAt={formatDateTime(data.legal.admin_reviewed_at)}
              correctionAttempts={data.legal.correction_attempts}
              fieldIssues={data.legal.field_issues ?? []}
            />

            <AdminDetailSection title="اطلاعات ثبت و بررسی پروفایل">
              <AdminInfoGrid
                items={[
                  {
                    label: "تاریخ ایجاد پروفایل",
                    value: formatDateTime(data.legal.created_at),
                  },
                  {
                    label: "وضعیت بررسی پروفایل",
                    value: formatReviewStatus(data.legal.review_status),
                  },
                ]}
              />
            </AdminDetailSection>
          </>
        ) : null}

        {/* تاریخچه درخواست‌های اصلاح */}
        {reviewStatus !== "rejected" &&
          correctionHistory.length > 0 && (
          <AdminDetailSection title="تاریخچه درخواست‌های اصلاح">
            <div className="space-y-4">
              {correctionHistory.map((item, index) => (
                <div
                  key={`${item.reviewed_at}-${index}`}
                  className="rounded-xl border border-border-decorative bg-surface-card p-4"
                >
                  <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-text-primary">
                      درخواست اصلاح شماره {index + 1}
                    </span>

                    <span className="text-xs text-text-secondary">
                      {formatDateTime(item.reviewed_at)}
                    </span>
                  </div>

                  <p className="mb-3 text-sm text-text-secondary">
                    تعداد دفعات اصلاح تا این مرحله:{" "}
                    <span className="font-semibold text-text-primary">
                      {item.correction_attempts}
                    </span>
                  </p>

                  {item.review_message && (
                    <div className="mb-3 rounded-lg bg-surface-secondary p-3">
                      <p className="mb-1 text-xs font-semibold text-text-primary">
                        پیام مدیر
                      </p>
                      <p className="whitespace-pre-wrap text-sm text-text-secondary">
                        {item.review_message}
                      </p>
                    </div>
                  )}

                  {item.field_issues?.length > 0 && (
                    <div className="space-y-2">
                      <p className="text-xs font-semibold text-text-primary">
                        موارد نیازمند اصلاح
                      </p>

                      {item.field_issues.map((issue, issueIndex) => (
                        <div
                          key={`${issue.field}-${issueIndex}`}
                          className="rounded-lg border border-border-decorative p-3"
                        >
                          <p className="text-sm font-medium text-text-primary">
                            {issue.field}
                          </p>
                          <p className="mt-1 text-sm text-text-secondary">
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

        {/* فهرست مدارک */}
        <AdminDetailSection title="فهرست مدارک موجود">
          {validDocuments.length > 0 ? (
            <div className="mt-4 flex flex-wrap gap-4">
              {validDocuments.map((kind) => (
                <AdminDocumentLink
                  key={kind}
                  title={documentTitles[kind]}
                  available
                  fetchDocument={() =>
                    getAdminEmployerDocument(data.id, kind)
                  }
                />
              ))}
            </div>
          ) : (
            <p className="mt-4 text-sm text-text-secondary">
              مدرکی برای این کارفرما در سرور ثبت نشده است.
            </p>
          )}
        </AdminDetailSection>

        <AdminReviewPanel<
          AdminEmployerDetail,
          AdminEmployerReviewRequest,
          AdminEmployerReviewResponse
        >
          entityType={
            isIndividual
              ? "individual-employer"
              : "legal-employer"
          }
          status={reviewStatus}
          correctionAttempts={correctionAttempts}
          message={reviewMessage}
          fieldIssues={fieldIssues}
          onSubmit={(payload) =>
            reviewAdminEmployer(data.id, payload)
          }
          onSuccess={handleReviewSuccess}
        />
      </div>
    </AdminPageContainer>
  );
}