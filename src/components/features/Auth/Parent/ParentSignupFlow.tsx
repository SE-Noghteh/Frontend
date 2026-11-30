import { useMemo, useState } from "react";
import {
  Link,
  useSearchParams,
} from "react-router-dom";

import { AuthField } from "@/components/features/Auth/Parent/AuthField";
import {
  clearParentSignupDraft,
  getParentSignupDraft,
  saveParentSignupDraft,
} from "@/components/features/Auth/Parent/parentSignupDraft";
import { AuthNotice } from "@/components/features/Auth/Parent/AuthNotice";
import { ParentConsentVideo } from "@/components/features/Auth/Parent/ParentConsentVideo";
import { ParentDocumentUpload } from "@/components/features/Auth/Parent/ParentDocumentUpload";
import { ParentOtpDialog } from "@/components/features/Auth/Parent/ParentOtpDialog";
import {
  getParentPasswordChecks,
  isValidParentPassword,
  ParentPasswordCriteria,
} from "@/components/features/Auth/Parent/ParentPasswordCriteria";
import { ParentStepper } from "@/components/features/Auth/Parent/ParentStepper";
import { Button } from "@/components/ui/Button";
import { Dropdown } from "@/components/ui/Dropdown";
import {
  getParentAuthErrorMessage,
  resendParentSignupOtp,
  submitParentSignup,
  validateParentInvitation,
  verifyParentSignupOtp,
} from "@/services/Auth/Parent/parentAuthService";
import type {
  OtpResponse,
  ParentInvitationInfo,
  ParentRelationship,
  ParentSignupResponse,
} from "@/types/Auth/parentAuth";
import { normalizeInvitationCode } from "@/utils/normalizeDigits";
import { toPersianDigits } from "@/utils/toPersianDigits";

const RELATION_LABEL: Record<
  ParentRelationship,
  string
> = {
  father: "پدر",
  mother: "مادر",
  guardian: "سرپرست",
};

const LABEL_TO_RELATION = Object.fromEntries(
  Object.entries(RELATION_LABEL).map(
    ([value, label]) => [label, value],
  ),
) as Record<string, ParentRelationship>;

const MAX_IDENTITY_BYTES = 5 * 1024 * 1024;
const MAX_VIDEO_BYTES = 50 * 1024 * 1024;

interface FormErrors {
  relationship?: string;
  password?: string;
  confirmPassword?: string;
  identity?: string;
  video?: string;
  consent?: string;
  global?: string;
}

function getRemainingInviteDays(
  expiresAt?: string,
): number | null {
  if (!expiresAt) return null;

  const expires = new Date(expiresAt);
  if (Number.isNaN(expires.getTime())) {
    return null;
  }

  const diff = expires.getTime() - Date.now();

  return Math.max(
    0,
    Math.ceil(diff / 86_400_000),
  );
}

function validateIdentityFile(
  file: File | null,
): string | undefined {
  if (!file) {
    return "تصویر مدرک هویتی را انتخاب کن.";
  }

  if (
    !["image/png", "image/jpeg"].includes(
      file.type,
    )
  ) {
    return "فرمت مدرک باید PNG یا JPEG باشد.";
  }

  if (file.size > MAX_IDENTITY_BYTES) {
    return "حجم تصویر نباید بیشتر از ۵ مگابایت باشد.";
  }

  return undefined;
}

function isSupportedVideoFile(
  file: File,
): boolean {
  const normalizedMime = file.type
    .toLowerCase()
    .split(";")[0]
    .trim();

  const supportedMimeTypes = [
    "video/mp4",
    "video/quicktime",
    "video/webm",
  ];

  const hasSupportedMime =
    supportedMimeTypes.includes(normalizedMime);

  const hasSupportedExtension =
    /\.(mp4|mov|webm)$/i.test(file.name);

  return hasSupportedMime || hasSupportedExtension;
}

function validateVideoFile(
  file: File | null,
): string | undefined {
  if (!file) {
    return "ویدیو را انتخاب کن و روی «استفاده از این ویدیو» بزن.";
  }

  if (!isSupportedVideoFile(file)) {
    return "فرمت ویدئو باید MP4، MOV یا WebM باشد.";
  }

  if (file.size > MAX_VIDEO_BYTES) {
    return "حجم ویدئو نباید بیشتر از ۵۰ مگابایت باشد.";
  }

  return undefined;
}

export function ParentSignupFlow() {
  const [searchParams] = useSearchParams();
  const [restoredDraft] = useState(() =>
    getParentSignupDraft(),
  );

  const initialCode =
    searchParams.get("code")?.trim() ?? "";

  const [step, setStep] =
    useState<1 | 2 | 3 | 4>(
      restoredDraft?.step ?? 1,
    );
  const [code, setCode] = useState(
    restoredDraft?.code ??
      normalizeInvitationCode(initialCode),
  );
  const [invitation, setInvitation] =
    useState<ParentInvitationInfo | null>(
      restoredDraft?.invitation ?? null,
    );

  const [relationship, setRelationship] =
    useState<ParentRelationship | "">(
      restoredDraft?.relationship ?? "",
    );
  const [identityDocument, setIdentityDocument] =
    useState<File | null>(
      restoredDraft?.identityDocument ?? null,
    );
  const [consentVideo, setConsentVideo] =
    useState<File | null>(
      restoredDraft?.consentVideo ?? null,
    );

  const [password, setPassword] =
    useState(restoredDraft?.password ?? "");
  const [confirmPassword, setConfirmPassword] =
    useState(restoredDraft?.confirmPassword ?? "");
  const [consentAccepted, setConsentAccepted] =
    useState(restoredDraft?.consentAccepted ?? false);

  const [errors, setErrors] =
    useState<FormErrors>(restoredDraft?.errors ?? {});
  const [inviteError, setInviteError] =
    useState<string | null>(
      restoredDraft?.inviteError ?? null,
    );
  const [isCheckingInvite, setIsCheckingInvite] =
    useState(false);
  const [isSubmitting, setIsSubmitting] =
    useState(false);

  const [otpOpen, setOtpOpen] =
    useState(false);
  const [otpInfo, setOtpInfo] =
    useState<OtpResponse | null>(null);
  const [otpTimerKey, setOtpTimerKey] =
    useState(0);
  const [otpError, setOtpError] =
    useState<string | null>(null);
  const [isVerifyingOtp, setIsVerifyingOtp] =
    useState(false);
  const [isResendingOtp, setIsResendingOtp] =
    useState(false);

  const [result, setResult] =
    useState<ParentSignupResponse | null>(
      null,
    );

  const relationLabel = useMemo(
    () =>
      relationship
        ? RELATION_LABEL[relationship]
        : "",
    [relationship],
  );

  const remainingInviteDays = useMemo(
    () =>
      getRemainingInviteDays(
        invitation?.expires_at,
      ),
    [invitation?.expires_at],
  );

  const parentName = invitation
    ? `${invitation.first_name} ${invitation.last_name}`
    : "";

  const handleValidateInvitation = async (
    event: React.FormEvent,
  ) => {
    event.preventDefault();

    if (!code.trim()) {
      setInviteError("کد دعوت را وارد کن.");
      return;
    }

    setIsCheckingInvite(true);
    setInviteError(null);

    try {
      const data =
        await validateParentInvitation(
          normalizeInvitationCode(code),
        );

      setInvitation(data);
      setStep(2);
    } catch (error) {
      setInviteError(
        getParentAuthErrorMessage(
          error,
          "کد دعوت معتبر نیست یا منقضی شده است.",
        ),
      );
    } finally {
      setIsCheckingInvite(false);
    }
  };

  const validateParentInfo = (): boolean => {
    const next: FormErrors = {};

    if (!relationship) {
      next.relationship =
        "نسبت خود با کارجو را انتخاب کن.";
    }

    next.identity =
      validateIdentityFile(identityDocument);

    next.video =
      validateVideoFile(consentVideo);

    setErrors((current) => ({
      ...current,
      relationship: next.relationship,
      identity: next.identity,
      video: next.video,
      global: undefined,
    }));

    return !(
      next.relationship ||
      next.identity ||
      next.video
    );
  };

  const handleParentInfoNext = () => {
    if (!validateParentInfo()) return;
    setStep(3);
  };

  const validateAccount = (): boolean => {
    const next: FormErrors = {};
    const passwordChecks =
      getParentPasswordChecks(password);

    if (!isValidParentPassword(password)) {
      if (!passwordChecks.maxBytes) {
        next.password =
          "رمز عبور نباید بیشتر از ۷۲ بایت باشد.";
      } else {
        next.password =
          "رمز عبور باید همه شرایط مشخص‌شده را داشته باشد.";
      }
    }

    if (
      !confirmPassword ||
      confirmPassword !== password
    ) {
      next.confirmPassword =
        "تکرار رمز عبور با رمز اصلی یکسان نیست.";
    }

    if (!consentAccepted) {
      next.consent =
        "برای ادامه باید قوانین و حریم خصوصی را بپذیری.";
    }

    setErrors((current) => ({
      ...current,
      password: next.password,
      confirmPassword:
        next.confirmPassword,
      consent: next.consent,
      global: undefined,
    }));

    return !(
      next.password ||
      next.confirmPassword ||
      next.consent
    );
  };

  const handleSubmitSignup = async (
    event: React.FormEvent,
  ) => {
    event.preventDefault();

    if (
      !invitation ||
      !relationship ||
      !identityDocument ||
      !consentVideo ||
      !validateAccount()
    ) {
      return;
    }

    setIsSubmitting(true);
    setErrors((current) => ({
      ...current,
      global: undefined,
    }));

    try {
      const response =
        await submitParentSignup({
          code: normalizeInvitationCode(
            code,
          ),
          relationship,
          password,
          consentAccepted,
          identityDocument,
          consentVideo,
        });

      setOtpInfo(response);
      setOtpTimerKey(
        (value) => value + 1,
      );
      setOtpError(null);
      setOtpOpen(true);
    } catch (error) {
      setErrors((current) => ({
        ...current,
        global: getParentAuthErrorMessage(
          error,
        ),
      }));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleVerifyOtp = async (
    otp: string,
  ) => {
    if (!invitation) return;

    setIsVerifyingOtp(true);
    setOtpError(null);

    try {
      const response =
        await verifyParentSignupOtp(
          invitation.phone,
          otp,
        );

      clearParentSignupDraft();
      setResult(response);
      setOtpOpen(false);
      setStep(4);
    } catch (error) {
      setOtpError(
        getParentAuthErrorMessage(
          error,
          "کد تأیید درست نیست یا اعتبارش تمام شده است.",
        ),
      );
    } finally {
      setIsVerifyingOtp(false);
    }
  };

  const handleResendOtp = async () => {
    setIsResendingOtp(true);
    setOtpError(null);

    try {
      const response =
        await resendParentSignupOtp(
          normalizeInvitationCode(code),
        );

      setOtpInfo(response);
      setOtpTimerKey(
        (value) => value + 1,
      );
    } catch (error) {
      setOtpError(
        getParentAuthErrorMessage(error),
      );
    } finally {
      setIsResendingOtp(false);
    }
  };

  if (step === 4 && result) {
    return (
      <div className="mx-auto w-full max-w-[650px]">
        <ParentStepper step={4} />

        <div className="rounded-xl border border-success/25 bg-success-soft p-5 text-center">
          <h1 className="text-section-title font-black text-text-primary">
            حساب والد ساخته شد
          </h1>

          <p className="mt-2 text-label leading-7 text-text-secondary">
            {result.first_name}{" "}
            {result.last_name}، شماره همراهت
            تأیید شد و حساب با موفقیت ایجاد
            شد.
          </p>

          {result.admin_approval_status ===
          "pending" ? (
            <AuthNotice
              tone="warning"
              className="mt-4 text-start"
            >
              مدارک برای بررسی مدیر سامانه
              ثبت شده‌اند. نتیجه را بعد از
              ورود از صفحه پیگیری پرونده
              می‌بینی.
            </AuthNotice>
          ) : null}

          <div className="mt-5 flex justify-center">
            <Link
              to="/parent/login"
              className="btn min-w-[220px]"
              data-variant="primary"
              data-size="md"
              data-color="blue"
            >
              ورود به حساب والد
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (step === 1) {
    return (
      <form
        onSubmit={handleValidateInvitation}
        className="mx-auto w-full max-w-[620px]"
      >
        <ParentStepper step={1} />

        <h1 className="text-page-title font-black text-text-primary">
          ساخت حساب والد
        </h1>

        <p className="mt-1 text-label leading-7 text-text-secondary">
          برای امنیت کارجو، ساخت حساب والد
          فقط با کد دعوتی که از طرف کارجو
          دریافت کرده‌ای امکان‌پذیر است.
        </p>

        <div className="mt-5">
          <AuthField
            label="کد دعوت"
            requiredMark
            dir="rtl"
            autoComplete="one-time-code"
            placeholder="6G5KH68A"
            value={code}
            error={
              inviteError ?? undefined
            }
            helperText="کد را دقیقاً مطابق پیام دعوت وارد کن."
            onChange={(event) => {
              setCode(
                normalizeInvitationCode(
                  event.target.value,
                ),
              );
              setInviteError(null);
            }}
          />
        </div>

        <div
          dir="rtl"
          className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-[180px_minmax(0,1fr)]"
        >
          <Link
            to="/parent/login"
            className="btn w-full"
            data-variant="secondary"
            data-size="md"
            data-color="blue"
          >
            بازگشت
          </Link>

          <Button
            type="submit"
            loading={isCheckingInvite}
            fullWidth
          >
            مرحله بعدی
          </Button>
        </div>
      </form>
    );
  }

  if (step === 2) {
    return (
      <div className="mx-auto w-full max-w-[680px]">
        <ParentStepper step={2} />

        {invitation ? (
          <p className="mb-4 text-caption font-bold text-success">
            {invitation.job_seeker_first_name
              ? `دعوت از ${invitation.job_seeker_first_name}`
              : "دعوت معتبر"}
            {remainingInviteDays !== null
              ? ` · اعتبار دعوت: ${toPersianDigits(
                  remainingInviteDays,
                )} روز`
              : ""}
          </p>
        ) : null}

        <div>
          <h1 className="text-page-title font-black text-text-primary">
            اطلاعات والد
          </h1>

          <p className="mt-1 text-label leading-7 text-text-secondary">
            اطلاعات دعوت قابل تغییر نیست و
            مدارک فقط برای احراز هویت استفاده
            می‌شوند.
          </p>
        </div>

        <div className="mt-5 space-y-4">
          <AuthField
            label="نام و نام خانوادگی"
            value={parentName}
            disabled
            readOnly
            helperText="همان نامی که در دعوت ثبت شده است."
          />

          <div>
            <label className="mb-1.5 block text-label font-bold text-text-primary">
              نسبت با کارجو{" "}
              <span className="text-error">
                *
              </span>
            </label>

            <Dropdown
              value={relationLabel}
              options={Object.values(
                RELATION_LABEL,
              )}
              placeholder="انتخاب نسبت"
              error={Boolean(
                errors.relationship,
              )}
              onChange={(label) => {
                setRelationship(
                  LABEL_TO_RELATION[label],
                );

                setErrors((current) => ({
                  ...current,
                  relationship: undefined,
                }));
              }}
            />

            {errors.relationship ? (
              <p className="mt-1 text-caption text-error">
                {errors.relationship}
              </p>
            ) : (
              <p className="mt-1 text-caption text-text-secondary">
                مادر، پدر یا سرپرست قانونی.
              </p>
            )}
          </div>

          <AuthField
            label="شماره موبایل"
            value={
              invitation?.phone ?? ""
            }
            dir="rtl"
            disabled
            readOnly
            locked
            helperText="این شماره از دعوت کارجو آمده و قابل تغییر نیست."
          />
        </div>

        <div className="mt-6">
          <ParentDocumentUpload
            file={identityDocument}
            error={errors.identity}
            onChange={(file) => {
              setIdentityDocument(file);

              setErrors((current) => ({
                ...current,
                identity: undefined,
              }));
            }}
          />
        </div>

        <div className="mt-6">
          <ParentConsentVideo
            file={consentVideo}
            parentName={parentName}
            jobSeekerName={
              invitation?.job_seeker_first_name
            }
            error={errors.video}
            onChange={(file) => {
              setConsentVideo(file);

              setErrors((current) => ({
                ...current,
                video: undefined,
              }));
            }}
          />
        </div>

        <div
          dir="rtl"
          className="mt-7 grid grid-cols-1 gap-3 sm:grid-cols-[180px_minmax(0,1fr)]"
        >
          <Button
            type="button"
            variant="secondary"
            fullWidth
            onClick={() => setStep(1)}
          >
            بازگشت
          </Button>

          <Button
            type="button"
            fullWidth
            onClick={
              handleParentInfoNext
            }
          >
            مرحله بعدی
          </Button>
        </div>
      </div>
    );
  }

  return (
    <>
      <form
        onSubmit={handleSubmitSignup}
        className="mx-auto w-full max-w-[680px]"
      >
        <ParentStepper step={3} />

        <div>
          <h1 className="text-page-title font-black text-text-primary">
            حساب کاربری
          </h1>

          <p className="mt-1 text-label leading-7 text-text-secondary">
            رمز عبور حساب والد را تنظیم کن و
            قوانین استفاده از زدلنسر را بپذیر.
          </p>
        </div>

        <div className="mt-6 space-y-5">
          <AuthField
            label="شماره موبایل"
            value={
              invitation?.phone ?? ""
            }
            dir="rtl"
            disabled
            readOnly
            locked
          />

          <div className="space-y-3">
            <AuthField
              label="رمز عبور"
              requiredMark
              password
              dir="rtl"
              value={password}
              error={errors.password}
              onChange={(event) => {
                setPassword(
                  event.target.value,
                );

                setErrors((current) => ({
                  ...current,
                  password: undefined,
                }));
              }}
            />

            <ParentPasswordCriteria
              password={password}
            />
          </div>

          <AuthField
            label="تکرار رمز عبور"
            requiredMark
            password
            dir="rtl"
            value={confirmPassword}
            error={errors.confirmPassword}
            onChange={(event) => {
              setConfirmPassword(
                event.target.value,
              );

              setErrors((current) => ({
                ...current,
                confirmPassword: undefined,
              }));
            }}
          />

          <div>
            <div className="flex items-start gap-3">
              <input
                id="parent-terms"
                type="checkbox"
                checked={consentAccepted}
                onChange={(event) => {
                  setConsentAccepted(
                    event.target.checked,
                  );

                  setErrors((current) => ({
                    ...current,
                    consent: undefined,
                  }));
                }}
                className="mt-1 size-4 shrink-0 accent-action-primary"
              />

              <label
                htmlFor="parent-terms"
                className="text-label leading-7 text-text-primary"
              >
                <Link
                  to="/parent/terms"
                  className="font-bold text-action-primary underline decoration-1 underline-offset-4"
                  onClick={(event) => {
                    saveParentSignupDraft({
                      step,
                      code,
                      invitation,
                      relationship,
                      identityDocument,
                      consentVideo,
                      password,
                      confirmPassword,
                      consentAccepted,
                      errors,
                      inviteError,
                    });
                    event.stopPropagation();
                  }}
                >
                  قوانین زدلنسر و حریم خصوصی
                </Link>{" "}
                را خوانده‌ام و می‌پذیرم.
              </label>
            </div>

            {errors.consent ? (
              <p className="mt-1 text-caption text-error">
                {errors.consent}
              </p>
            ) : null}
          </div>
        </div>

        {errors.global ? (
          <AuthNotice
            tone="error"
            className="mt-4"
          >
            {errors.global}
          </AuthNotice>
        ) : null}

        <div
          dir="rtl"
          className="mt-7 grid grid-cols-1 gap-3 sm:grid-cols-[180px_minmax(0,1fr)]"
        >
          <Button
            type="button"
            variant="secondary"
            fullWidth
            disabled={isSubmitting}
            onClick={() => setStep(2)}
          >
            بازگشت
          </Button>

          <Button
            type="submit"
            fullWidth
            loading={isSubmitting}
          >
            ارسال کد تأیید
          </Button>
        </div>
      </form>

      <ParentOtpDialog
        isOpen={otpOpen}
        phone={
          invitation?.phone ?? ""
        }
        title="تأیید شماره همراه"
        submitLabel="تأیید و ساخت حساب"
        expiresIn={
          otpInfo?.expires_in ?? 300
        }
        resendAfter={
          otpInfo?.resend_after ?? 60
        }
        timerKey={otpTimerKey}
        error={otpError}
        isLoading={isVerifyingOtp}
        isResending={isResendingOtp}
        onVerify={handleVerifyOtp}
        onResend={handleResendOtp}
        onClose={() => {
          if (!isVerifyingOtp) {
            setOtpOpen(false);
          }
        }}
      />
    </>
  );
}
