import { useState } from "react";
import { Dropdown } from "@/components/ui/Dropdown";
import { Button } from "@/components/ui/Button";
import { SectionCard } from "@/components/ui/SectionCard";
import { StatusChip, type StatusTone } from "@/components/ui/StatusChip";
import {
  CheckCircle2,
  Plus,
  RotateCcw,
  Trash2,
} from "lucide-react";

import type {
  AdminFieldIssue,
  AdminReviewActionResponse,
  AdminReviewRequest,
} from "@/types/Admin/adminJobSeeker";

type ReviewStatus =
  | "pending"
  | "pending_review"
  | "approved"
  | "rejected";

type ReviewAction = "approved" | "rejected";

type ReviewEntityType =
  | "job-seeker"
  | "parent"
  | "individual-employer"
  | "legal-employer";

interface FieldOption {
  value: string;
  label: string;
}

interface AdminReviewPanelProps<T> {
  status: ReviewStatus;
  correctionAttempts: number;
  entityType: ReviewEntityType;
  message?: string | null;
  fieldIssues?: AdminFieldIssue[];
  disabledReason?: string;
  onSubmit: (
    payload: AdminReviewRequest
  ) => Promise<AdminReviewActionResponse<T>>;
  onSuccess?: (
    response: AdminReviewActionResponse<T>
  ) => void;
}

interface FieldIssueForm {
  field: string;
  message: string;
}

interface ValidationErrors {
  fieldIssues?: string;
}

const FIELD_OPTIONS: Record<ReviewEntityType, FieldOption[]> = {
  "job-seeker": [
    { value: "identity_document", label: "تصویر شناسنامه" },
    { value: "verification_video", label: "ویدئوی احراز هویت" },
    { value: "first_name", label: "نام" },
    { value: "last_name", label: "نام خانوادگی" },
    { value: "national_code", label: "کد ملی" },
    { value: "birth_year", label: "سال تولد" },
    { value: "birth_month", label: "ماه تولد" },
    { value: "birth_day", label: "روز تولد" },
    { value: "gender", label: "جنسیت" },
    { value: "province", label: "استان" },
    { value: "city", label: "شهر" },
    { value: "address", label: "نشانی" },
    { value: "postal_code", label: "کد پستی" },
    { value: "phone", label: "شماره تلفن همراه" },
    { value: "interests", label: "علاقه‌مندی‌ها" },
  ],

  parent: [
    { value: "identity_document", label: "تصویر مدرک هویتی والد" },
    { value: "consent_video", label: "ویدئوی رضایت والد" },
    { value: "relationship", label: "نسبت با کارجو" },
    { value: "consent_accepted", label: "تأیید رضایت و قوانین" },
  ],

  "individual-employer": [
    { value: "identity_document", label: "تصویر مدرک هویتی" },
    { value: "verification_video", label: "ویدئوی احراز هویت" },
    { value: "business_license", label: "جواز کسب" },
    { value: "first_name", label: "نام" },
    { value: "last_name", label: "نام خانوادگی" },
    { value: "father_name", label: "نام پدر" },
    { value: "national_code", label: "کد ملی" },
    { value: "gender", label: "جنسیت" },
    { value: "birth_year", label: "سال تولد" },
    { value: "birth_month", label: "ماه تولد" },
    { value: "birth_day", label: "روز تولد" },
    { value: "province", label: "استان" },
    { value: "city", label: "شهر" },
    { value: "address", label: "نشانی" },
    { value: "postal_code", label: "کد پستی" },
    { value: "business_name", label: "نام کسب‌وکار" },
    { value: "business_activity", label: "زمینه فعالیت کسب‌وکار" },
    { value: "website", label: "وب‌سایت یا صفحه اجتماعی" },
    { value: "has_legal_guardian", label: "وضعیت داشتن قیم قانونی" },
    { value: "phone", label: "شماره تلفن همراه" },
    { value: "email", label: "ایمیل" },
  ],

  "legal-employer": [
    { value: "establishment_document", label: "آگهی تأسیس یا روزنامه رسمی" },
    { value: "identity_document", label: "تصویر مدرک هویتی نماینده" },
    { value: "verification_video", label: "ویدئوی احراز هویت" },
    { value: "activity_license", label: "مجوز فعالیت" },
    { value: "authorization_document", label: "وکالت‌نامه نماینده" },
    { value: "company_name", label: "نام شرکت" },
    { value: "legal_entity_type", label: "نوع شخصیت حقوقی" },
    { value: "company_national_id", label: "شناسه ملی شرکت" },
    { value: "registration_number", label: "شماره ثبت" },
    { value: "economic_code", label: "کد اقتصادی" },
    { value: "province", label: "استان" },
    { value: "city", label: "شهر" },
    { value: "address", label: "نشانی دفتر مرکزی" },
    { value: "postal_code", label: "کد پستی" },
    { value: "representative_first_name", label: "نام نماینده" },
    { value: "representative_last_name", label: "نام خانوادگی نماینده" },
    { value: "representative_position", label: "سمت نماینده" },
    { value: "representative_gender", label: "جنسیت نماینده" },
    { value: "representative_national_code", label: "کد ملی نماینده" },
    { value: "has_tax_file", label: "وضعیت پرونده مالیاتی" },
    { value: "activities", label: "زمینه‌های فعالیت" },
    { value: "website", label: "وب‌سایت یا صفحه اجتماعی" },
    { value: "requires_activity_license", label: "نیاز به مجوز فعالیت" },
    { value: "phone", label: "شماره تلفن نماینده" },
    { value: "email", label: "ایمیل" },
  ],
};

const STATUS_LABELS: Record<ReviewStatus, string> = {
  pending: "در انتظار بررسی",
  pending_review: "در انتظار بررسی",
  approved: "تأیید شده",
  rejected: "درخواست اصلاح ثبت شده",
};

const STATUS_TONES: Record<ReviewStatus, StatusTone> = {
  pending: "warning",
  pending_review: "warning",
  approved: "success",
  rejected: "warning",
};

export function AdminReviewPanel<T>({
  status,
  correctionAttempts,
  entityType,
  message,
  fieldIssues = [],
  disabledReason,
  onSubmit,
  onSuccess,
}: AdminReviewPanelProps<T>) {
  const [managerMessage, setManagerMessage] = useState(
    message ?? ""
  );

  const [issues, setIssues] = useState<FieldIssueForm[]>(
    fieldIssues.length > 0
      ? fieldIssues.map((issue) => ({
          field: issue.field,
          message: issue.message,
        }))
      : []
  );

  const [selectedAction, setSelectedAction] =
    useState<ReviewAction | null>(null);

  const [confirmationAction, setConfirmationAction] =
    useState<ReviewAction | null>(null);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [validationErrors, setValidationErrors] =
    useState<ValidationErrors>({});

  const fieldOptions = FIELD_OPTIONS[entityType];

  const canReview =
    status === "pending" || status === "pending_review";

  const isReviewLocked = !canReview;

  const isFormDisabled =
    loading || !!disabledReason || isReviewLocked;

  const updateIssue = (
    index: number,
    key: keyof FieldIssueForm,
    value: string
  ) => {
    setIssues((previous) =>
      previous.map((issue, issueIndex) =>
        issueIndex === index
          ? { ...issue, [key]: value }
          : issue
      )
    );

    setValidationErrors({});
  };

  const addIssue = () => {
    setIssues((previous) => [
      ...previous,
      {
        field: "",
        message: "",
      },
    ]);

    setValidationErrors({});
  };

  const removeIssue = (index: number) => {
    setIssues((previous) =>
      previous.filter((_, issueIndex) => issueIndex !== index)
    );

    setValidationErrors({});
  };

  const validateCorrectionRequest = () => {
    const errors: ValidationErrors = {};

    if (issues.length === 0) {
      errors.fieldIssues =
        "برای درخواست اصلاح، حداقل یک مورد اصلاح اضافه کنید.";
    } else {
      const hasIncompleteIssue = issues.some(
        (issue) =>
          !issue.field.trim() || !issue.message.trim()
      );

      if (hasIncompleteIssue) {
        errors.fieldIssues =
          "انتخاب نام فیلد و نوشتن توضیح ایراد برای تمام موارد الزامی است.";
      }
    }

    setValidationErrors(errors);

    return Object.keys(errors).length === 0;
  };

  const handleActionSelect = (action: ReviewAction) => {
    if (isFormDisabled) {
      return;
    }

    setError("");
    setSuccess("");
    setValidationErrors({});
    setConfirmationAction(null);

    setSelectedAction(action);

    if (action === "approved") {
      setConfirmationAction("approved");
    }
  };

  const handleCorrectionConfirmation = () => {
    if (isFormDisabled) {
      return;
    }

    setError("");
    setSuccess("");

    if (!validateCorrectionRequest()) {
      return;
    }

    setConfirmationAction("rejected");
  };

  const handleSubmit = async () => {
    if (
      !confirmationAction ||
      loading ||
      isFormDisabled
    ) {
      return;
    }

    if (
      confirmationAction === "rejected" &&
      !validateCorrectionRequest()
    ) {
      setConfirmationAction(null);
      return;
    }

    setLoading(true);
    setError("");
    setSuccess("");

    try {
      let payload: AdminReviewRequest;

      if (confirmationAction === "approved") {
        payload = {
          correction_attempts: correctionAttempts,
          status: "approved",
        };
      } else {
        const completedIssues = issues.map((issue) => ({
          field: issue.field.trim(),
          message: issue.message.trim(),
        }));

        payload = {
          correction_attempts: correctionAttempts,
          status: "rejected",
          field_issues: completedIssues,
          ...(managerMessage.trim()
            ? { message: managerMessage.trim() }
            : {}),
        };
      }

      const response = await onSubmit(payload);

      setSuccess(
        response.message || "عملیات با موفقیت انجام شد."
      );

      setConfirmationAction(null);

      onSuccess?.(response);
    } catch (err: unknown) {
      const errorObject = err as {
        response?: {
          status?: number;
          data?: {
            message?: string;
            detail?: string;
          };
        };
        message?: string;
      };

      if (errorObject.response?.status === 409) {
        setError(
          errorObject.response.data?.message ||
            errorObject.response.data?.detail ||
            "اطلاعات بررسی تغییر کرده یا این حساب قبلاً بررسی شده است. لطفاً اطلاعات را تازه‌سازی کنید."
        );
      } else {
        setError(
          errorObject.response?.data?.message ||
            errorObject.response?.data?.detail ||
            errorObject.message ||
            "خطایی هنگام ثبت بررسی رخ داد."
        );
      }

      setConfirmationAction(null);
    } finally {
      setLoading(false);
    }
  };

  const handleCancelConfirmation = () => {
    if (loading) {
      return;
    }

    setConfirmationAction(null);
  };

  const handleCancelCorrection = () => {
    if (loading) {
      return;
    }

    setSelectedAction(null);
    setConfirmationAction(null);
    setValidationErrors({});
  };

  return (
    <SectionCard>
      <div dir="rtl" className="space-y-4">
        {/* عنوان و وضعیت */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-body font-bold text-ocean-3">
              بررسی و تصمیم مدیر
            </h3>

            <p className="mt-0.5 text-caption text-text-secondary">
              وضعیت نهایی بررسی این حساب را مشخص کنید.
            </p>
          </div>

          <StatusChip
            tone={STATUS_TONES[status]}
            className="rounded-full px-3.5 py-1.5 text-caption font-semibold"
          >
            {STATUS_LABELS[status]}
          </StatusChip>
        </div>

        {/* حساب‌های تعیین تکلیف شده */}
        {isReviewLocked ? (
          <div className="flex items-start gap-2.5 rounded-xl border border-ocean-7/60 bg-ocean-8/40 p-3">
            <CheckCircle2
              size={18}
              className={
                status === "approved"
                  ? "mt-0.5 shrink-0 text-status-success"
                  : "mt-0.5 shrink-0 text-status-warning"
              }
            />

            <p className="text-caption leading-6 text-charcoal-1">
              {status === "approved"
                ? "این حساب قبلاً تأیید شده است و امکان ثبت تصمیم مجدد از این پنل وجود ندارد."
                : "برای این حساب قبلاً درخواست اصلاح ثبت شده است. پس از ارسال مجدد اطلاعات توسط کاربر و بازگشت حساب به وضعیت انتظار بررسی، امکان بررسی دوباره فراهم می‌شود."}
            </p>
          </div>
        ) : (
          <>
            {/* تعداد دفعات اصلاح */}
            <div className="flex items-center justify-between rounded-xl border border-ocean-7/60 bg-ocean-8/40 px-3 py-2.5">
              <span className="text-caption text-charcoal-1">
                تعداد دفعات اصلاح
              </span>

              <span className="text-label font-bold tabular-nums text-ocean-3">
                {correctionAttempts}
              </span>
            </div>

            {/* دلیل غیرفعال بودن بررسی */}
            {disabledReason && (
              <div className="rounded-xl border border-status-warning/30 bg-surface-warning p-3">
                <p className="text-caption leading-6 text-status-warning">
                  {disabledReason}
                </p>
              </div>
            )}

            {/* انتخاب تصمیم */}
            <div className="space-y-3 rounded-xl border border-ocean-7/60 p-3 md:p-4">
              <div>
                <h4 className="text-label font-bold text-charcoal">
                  تصمیم مدیر
                </h4>

                <p className="mt-0.5 text-caption text-charcoal-2">
                  یکی از گزینه‌های زیر را انتخاب کنید.
                </p>
              </div>

              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                <Button
                  type="button"
                  color="green"
                  variant={
                    selectedAction === "approved"
                      ? "primary"
                      : "secondary"
                  }
                  size="md"
                  fullWidth
                  disabled={isFormDisabled}
                  startIcon={<CheckCircle2 size={17} />}
                  onClick={() => handleActionSelect("approved")}
                >
                  تأیید کاربر
                </Button>

                <Button
                  type="button"
                  color="error"
                  variant={
                    selectedAction === "rejected"
                      ? "primary"
                      : "secondary"
                  }
                  size="md"
                  fullWidth
                  disabled={isFormDisabled}
                  startIcon={<RotateCcw size={17} />}
                  onClick={() => handleActionSelect("rejected")}
                >
                  درخواست اصلاح
                </Button>
              </div>
            </div>

            {/* فرم درخواست اصلاح */}
            {selectedAction === "rejected" && (
              <div className="space-y-4 rounded-xl border border-peach-5/70 bg-brand-peach-pale/80 p-3 md:p-4">
                <div>
                  <h4 className="text-label font-bold text-charcoal">
                    اطلاعات درخواست اصلاح
                  </h4>

                  <p className="mt-0.5 text-caption leading-5 text-charcoal-2">
                    برای هر ایراد، فیلد مربوطه را انتخاب و توضیح
                    اصلاح را وارد کنید. پیام کلی مدیر اختیاری است.
                  </p>
                </div>

                {/* پیام مدیر - اختیاری */}
                <div className="space-y-1.5">
                  <label className="block text-caption font-semibold text-charcoal">
                    پیام مدیر
                    <span className="mr-1.5 text-[11px] font-normal text-charcoal-2">
                      (اختیاری)
                    </span>
                  </label>

                  <textarea
                    value={managerMessage}
                    onChange={(event) =>
                      setManagerMessage(event.target.value)
                    }
                    rows={3}
                    disabled={isFormDisabled}
                    placeholder="در صورت نیاز، توضیحات کلی خود را وارد کنید..."
                    className="w-full rounded-lg border border-border-soft bg-white p-2.5 text-caption text-charcoal outline-none transition placeholder:text-charcoal-3 focus:border-ocean-4 focus:ring-2 focus:ring-ocean-4/15 disabled:cursor-not-allowed disabled:bg-surface-disabled"
                  />
                </div>

                {/* موارد اصلاح */}
                <div className="space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h5 className="text-caption font-bold text-charcoal">
                        موارد نیازمند اصلاح
                      </h5>

                      <p className="mt-0.5 text-[11px] text-charcoal-2">
                        عنوان فارسی را انتخاب کنید؛ نام اصلی فیلد
                        به بک‌اند ارسال می‌شود.
                      </p>
                    </div>

                    <Button
                      type="button"
                      color="blue"
                      variant="secondary"
                      size="sm"
                      disabled={isFormDisabled}
                      startIcon={<Plus size={15} />}
                      onClick={addIssue}
                    >
                      افزودن مورد
                    </Button>
                  </div>

                  {issues.map((issue, index) => (
                    <div
                      key={index}
                      className="space-y-3 rounded-xl border border-ocean-7/50 bg-white p-3"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-caption font-bold text-ocean-3">
                          مورد اصلاح {index + 1}
                        </span>

                        <Button
                          type="button"
                          color="error"
                          variant="text"
                          size="sm"
                          disabled={isFormDisabled}
                          startIcon={<Trash2 size={14} />}
                          onClick={() => removeIssue(index)}
                        >
                          حذف
                        </Button>
                      </div>

                      {/* انتخاب نام فیلد */}
                      <div className="space-y-1.5">
                        <label className="block text-caption font-semibold text-charcoal-1">
                          فیلد موردنظر
                          <span className="mr-1 text-status-error">*</span>
                        </label>

                        <Dropdown
                          value={
                            fieldOptions.find(
                              (option) => option.value === issue.field
                            )?.label ?? ""
                          }
                          options={fieldOptions.map((option) => option.label)}
                          placeholder="انتخاب فیلد موردنظر"
                          disabled={isFormDisabled}
                          onChange={(selectedLabel) => {
                            const selectedOption = fieldOptions.find(
                              (option) => option.label === selectedLabel
                            );

                            if (selectedOption) {
                              updateIssue(index, "field", selectedOption.value);
                            }
                          }}
                          className="w-full"
                        />
                      </div>

                      <div className="space-y-1.5">
                        <label className="block text-caption font-semibold text-charcoal-1">
                          توضیح ایراد
                          <span className="mr-1 text-status-error">
                            *
                          </span>
                        </label>

                        <textarea
                          value={issue.message}
                          onChange={(event) =>
                            updateIssue(
                              index,
                              "message",
                              event.target.value
                            )
                          }
                          disabled={isFormDisabled}
                          rows={2}
                          placeholder="توضیح دهید چه چیزی باید اصلاح شود..."
                          className="w-full rounded-lg border border-border-soft bg-white p-2.5 text-caption text-charcoal outline-none transition placeholder:text-charcoal-3 focus:border-ocean-4 focus:ring-2 focus:ring-ocean-4/15 disabled:cursor-not-allowed disabled:bg-surface-disabled"
                        />
                      </div>
                    </div>
                  ))}

                  {validationErrors.fieldIssues && (
                    <p className="text-caption leading-5 text-status-error">
                      {validationErrors.fieldIssues}
                    </p>
                  )}

                  {issues.length === 0 && (
                    <div className="rounded-lg border border-dashed border-peach-5/70 bg-white p-4 text-center">
                      <p className="text-caption text-charcoal-2">
                        هنوز موردی برای اصلاح اضافه نشده است.
                      </p>
                    </div>
                  )}
                </div>

                <div className="flex flex-wrap gap-2 border-t border-peach-5/60 pt-3">
                  <Button
                    type="button"
                    color="error"
                    variant="primary"
                    size="md"
                    disabled={isFormDisabled}
                    onClick={handleCorrectionConfirmation}
                  >
                    ثبت درخواست اصلاح
                  </Button>

                  <Button
                    type="button"
                    color="blue"
                    variant="secondary"
                    size="md"
                    disabled={loading}
                    onClick={handleCancelCorrection}
                  >
                    انصراف
                  </Button>
                </div>
              </div>
            )}
          </>
        )}

        {/* پیام خطا - همان فرم قبلی */}
        {error && (
          <div className="rounded-xl border border-status-error bg-surface-error p-3">
            <p className="text-caption leading-6 text-status-error">
              {error}
            </p>
          </div>
        )}

        {/* پیام موفقیت - همان فرم قبلی */}
        {success && (
          <div className="rounded-xl border border-status-success bg-surface-success p-3">
            <p className="text-caption leading-6 text-status-success">
              {success}
            </p>
          </div>
        )}

        {/* تأیید نهایی عملیات */}
        {confirmationAction && canReview && (
          <div className="space-y-3 rounded-xl border border-ocean-7/60 bg-off-white p-3 md:p-4">
            <div>
              <h4 className="text-label font-bold text-charcoal">
                تأیید نهایی تصمیم
              </h4>

              <p className="mt-1.5 text-caption leading-6 text-charcoal-1">
                {confirmationAction === "approved"
                  ? "آیا از تأیید این حساب اطمینان دارید؟ با تأیید، درخواست بررسی این حساب ثبت خواهد شد."
                  : "آیا از ثبت درخواست اصلاح با موارد واردشده اطمینان دارید؟"}
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                color={
                  confirmationAction === "approved"
                    ? "green"
                    : "error"
                }
                variant="primary"
                size="md"
                loading={loading}
                disabled={isFormDisabled}
                onClick={handleSubmit}
              >
                {confirmationAction === "approved"
                  ? "تأیید و ثبت نهایی"
                  : "ثبت نهایی درخواست اصلاح"}
              </Button>

              <Button
                type="button"
                color="blue"
                variant="secondary"
                size="md"
                disabled={loading}
                onClick={handleCancelConfirmation}
              >
                بازگشت
              </Button>
            </div>
          </div>
        )}
      </div>
    </SectionCard>
  );
}