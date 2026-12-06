import axios from "axios";
import { useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";

import { AuthField } from "@/components/features/Auth/Parent/AuthField";
import { AuthNotice } from "@/components/features/Auth/Parent/AuthNotice";
import { ParentConsentVideo } from "@/components/features/Auth/Parent/ParentConsentVideo";
import { ParentDocumentUpload } from "@/components/features/Auth/Parent/ParentDocumentUpload";
import { ParentPasswordCriteria } from "@/components/features/Auth/Parent/ParentPasswordCriteria";
import { getParentPasswordError } from "@/utils/passwordValidation";
import { ParentReviewStatus } from "@/components/features/Auth/Parent/ParentReviewStatus";
import { Button } from "@/components/ui/Button";
import { Dropdown } from "@/components/ui/Dropdown";
import {
  parentProfileKey,
  parentSignupFormKey,
} from "@/hooks/useParentProfile";
import {
  getParentAuthErrorMessage,
  submitParentSignupCorrection,
} from "@/services/Auth/Parent/parentAuthService";
import type {
  ParentAccount,
  ParentRelationship,
  ParentSignupForm,
} from "@/types/Auth/parentAuth";
import { useParentAuthStore } from "@/store/auth/useParentAuthStore";
import { useToastStore } from "@/store/ui/useToastStore";

const RELATION_LABEL: Record<ParentRelationship, string> = {
  father: "پدر",
  mother: "مادر",
  guardian: "سرپرست",
};

const LABEL_TO_RELATION = Object.fromEntries(
  Object.entries(RELATION_LABEL).map(([value, label]) => [label, value]),
) as Record<string, ParentRelationship>;

const MAX_IDENTITY_BYTES = 5 * 1024 * 1024;
const MAX_VIDEO_BYTES = 50 * 1024 * 1024;

interface ParentCaseCorrectionFormProps {
  parent: ParentAccount;
  signupForm: ParentSignupForm;
}

function normalizeRelationship(value: unknown): ParentRelationship | "" {
  if (value === "father" || value === "mother" || value === "guardian") {
    return value;
  }
  return "";
}

function isSupportedVideoFile(file: File): boolean {
  const mime = file.type.toLowerCase().split(";")[0].trim();
  return (
    ["video/mp4", "video/quicktime", "video/webm"].includes(mime) ||
    /\.(mp4|mov|webm)$/i.test(file.name)
  );
}

function readVideoDuration(file: File): Promise<number | null> {
  return new Promise((resolve) => {
    const video = document.createElement("video");
    const objectUrl = URL.createObjectURL(file);
    const cleanup = () => {
      URL.revokeObjectURL(objectUrl);
      video.removeAttribute("src");
      video.load();
    };

    video.preload = "metadata";
    video.onloadedmetadata = () => {
      const duration = video.duration;
      cleanup();
      resolve(Number.isFinite(duration) ? duration : null);
    };
    video.onerror = () => {
      cleanup();
      resolve(null);
    };
    video.src = objectUrl;
  });
}

export function ParentCaseCorrectionForm({
  parent,
  signupForm,
}: ParentCaseCorrectionFormProps) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const clearSession = useParentAuthStore((state) => state.clearSession);
  const showToast = useToastStore((state) => state.showToast);
  const submittingRef = useRef(false);

  const initialFirstName =
    signupForm.data?.first_name || parent.first_name;
  const initialLastName =
    signupForm.data?.last_name || parent.last_name;
  const initialRelationship = normalizeRelationship(
    signupForm.data?.relationship || parent.relationship,
  );

  const issues = signupForm.field_issues ?? [];
  const hasIssue = (...fields: string[]) =>
    issues.some((issue) => fields.includes(issue.field));
  const getIssue = (...fields: string[]) =>
    issues.find((issue) => fields.includes(issue.field))?.message;

  const identityUrl = signupForm.document_urls?.identity_document;
  const consentVideoUrl = signupForm.document_urls?.consent_video;

  const [firstName, setFirstName] = useState(initialFirstName);
  const [lastName, setLastName] = useState(initialLastName);
  const [relationship, setRelationship] = useState<ParentRelationship | "">(
    initialRelationship,
  );
  const [identityDocument, setIdentityDocument] = useState<File | null>(null);
  const [consentVideo, setConsentVideo] = useState<File | null>(null);
  const [replaceIdentity, setReplaceIdentity] = useState(
    !identityUrl || hasIssue("identity_document"),
  );
  const [replaceConsentVideo, setReplaceConsentVideo] = useState(
    !consentVideoUrl || hasIssue("consent_video"),
  );
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [consentAccepted, setConsentAccepted] = useState(false);
  const [confirmed, setConfirmed] = useState(false);
  const [step, setStep] = useState<"edit" | "review">("edit");
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const firstNameChanged = firstName.trim() !== initialFirstName.trim();
  const lastNameChanged = lastName.trim() !== initialLastName.trim();
  const relationshipChanged = relationship !== initialRelationship;
  const passwordChanged = password.length > 0;

  const changedItems = [
    ...(firstNameChanged ? ["نام"] : []),
    ...(lastNameChanged ? ["نام خانوادگی"] : []),
    ...(relationshipChanged ? ["نسبت با کارجو"] : []),
    ...(identityDocument ? ["تصویر مدرک هویتی"] : []),
    ...(consentVideo ? ["ویدئوی رضایت والد"] : []),
    ...(passwordChanged ? ["رمز عبور"] : []),
    ...(consentAccepted ? ["تأیید رضایت والد"] : []),
  ];

  const validateAndReview = async () => {
    setError("");

    if (!firstName.trim() || !lastName.trim()) {
      setError("نام و نام خانوادگی را کامل وارد کن.");
      return;
    }

    if (!relationship || !Object.prototype.hasOwnProperty.call(RELATION_LABEL, relationship)) {
      setError("نسبت خود با کارجو را انتخاب کن.");
      return;
    }

    if (hasIssue("phone")) {
      setError(
        "ایراد ثبت‌شده مربوط به شماره موبایل تأییدشده است. این شماره از این فرم قابل تغییر نیست؛ برای اصلاح آن با پشتیبانی سامانه تماس بگیر.",
      );
      return;
    }

    if (hasIssue("first_name") && !firstNameChanged) {
      setError("نام والد در ایرادات مدیر مشخص شده است؛ نام را اصلاح کن.");
      return;
    }

    if (hasIssue("last_name") && !lastNameChanged) {
      setError("نام خانوادگی در ایرادات مدیر مشخص شده است؛ آن را اصلاح کن.");
      return;
    }

    if (hasIssue("full_name") && !firstNameChanged && !lastNameChanged) {
      setError("نام یا نام خانوادگی را مطابق پیام مدیر اصلاح کن.");
      return;
    }

    if (hasIssue("relationship") && !relationshipChanged) {
      setError("نسبت با کارجو نیاز به اصلاح دارد؛ گزینه صحیح را انتخاب کن.");
      return;
    }

    if (hasIssue("identity_document") && !identityDocument) {
      setError("مدرک هویتی نیاز به اصلاح دارد؛ تصویر جایگزین را بارگذاری کن.");
      return;
    }

    if (hasIssue("consent_video") && !consentVideo) {
      setError("ویدئوی رضایت نیاز به اصلاح دارد؛ ویدئوی جایگزین را بارگذاری کن.");
      return;
    }

    if (hasIssue("password") && !passwordChanged) {
      setError("رمز عبور نیاز به اصلاح دارد؛ رمز جدیدی وارد کن.");
      return;
    }

    if (hasIssue("consent_accepted") && !consentAccepted) {
      setError("برای تأیید رضایت والد، گزینه تأیید را فعال کن.");
      return;
    }

    if (identityDocument) {
      if (!["image/png", "image/jpeg"].includes(identityDocument.type)) {
        setError("فرمت تصویر مدرک باید PNG یا JPEG باشد.");
        return;
      }
      if (identityDocument.size === 0 || identityDocument.size > MAX_IDENTITY_BYTES) {
        setError("حجم تصویر مدرک باید بیشتر از صفر و حداکثر ۵ مگابایت باشد.");
        return;
      }
    }

    if (consentVideo) {
      if (!isSupportedVideoFile(consentVideo)) {
        setError("فرمت ویدئو باید MP4، MOV یا WebM باشد.");
        return;
      }
      if (consentVideo.size === 0 || consentVideo.size > MAX_VIDEO_BYTES) {
        setError("حجم ویدئو باید بیشتر از صفر و حداکثر ۵۰ مگابایت باشد.");
        return;
      }
      const duration = await readVideoDuration(consentVideo);
      if (duration !== null && (duration < 1 || duration > 20)) {
        setError("مدت ویدئو باید بین ۱ تا ۲۰ ثانیه باشد.");
        return;
      }
    }

    if (passwordChanged) {
      const passwordError = getParentPasswordError(password);
      if (passwordError) {
        setError(passwordError);
        return;
      }
      if (password !== confirmPassword) {
        setError("تکرار رمز عبور با رمز جدید یکسان نیست.");
        return;
      }
    } else if (confirmPassword.length > 0) {
      setError("برای تأیید رمز، ابتدا رمز جدید را وارد کن.");
      return;
    }

    if (changedItems.length === 0) {
      setError("حداقل یک مورد را اصلاح کن یا فایل جایگزین بارگذاری کن.");
      return;
    }

    setConfirmed(false);
    setStep("review");
  };

  const handleSubmit = async () => {
    if (!confirmed || submittingRef.current) return;

    if (signupForm.correction_attempts === undefined) {
      setError("تعداد اصلاحات از سرور دریافت نشده است. صفحه را به‌روزرسانی کن.");
      return;
    }

    submittingRef.current = true;
    setIsSubmitting(true);
    setError("");

    try {
      await submitParentSignupCorrection({
        correctionAttempts: signupForm.correction_attempts,
        ...(firstNameChanged ? { firstName: firstName.trim() } : {}),
        ...(lastNameChanged ? { lastName: lastName.trim() } : {}),
        ...(relationshipChanged && relationship ? { relationship } : {}),
        ...(passwordChanged ? { password } : {}),
        ...(consentAccepted ? { consentAccepted: true } : {}),
        ...(identityDocument ? { identityDocument } : {}),
        ...(consentVideo ? { consentVideo } : {}),
      });

      showToast({
        tone: "success",
        title: "اصلاحات ثبت شد",
        description: passwordChanged
          ? "پرونده دوباره برای بررسی ارسال شد. برای ادامه با رمز جدید وارد شو."
          : "پرونده دوباره برای بررسی مدیر سامانه ارسال شد.",
      });

      if (passwordChanged) {
        clearSession();
        queryClient.removeQueries({ queryKey: ["parent"] });
        navigate("/parent/login", { replace: true });
        return;
      }

      await Promise.all([
        queryClient.invalidateQueries({ queryKey: parentSignupFormKey }),
        queryClient.invalidateQueries({ queryKey: parentProfileKey }),
      ]);
      navigate("/parent/case", { replace: true });
    } catch (submitError) {
      if (axios.isAxiosError(submitError) && submitError.response?.status === 401) {
        clearSession();
        queryClient.removeQueries({ queryKey: ["parent"] });
        navigate("/parent/login", { replace: true });
      } else if (
        axios.isAxiosError(submitError) &&
        submitError.response?.status === 409
      ) {
        setError("وضعیت پرونده یا تعداد اصلاحات تغییر کرده است. به صفحه پیگیری برگرد و وضعیت جدید را دریافت کن.");
        setStep("edit");
        await Promise.all([
          queryClient.invalidateQueries({ queryKey: parentSignupFormKey }),
          queryClient.invalidateQueries({ queryKey: parentProfileKey }),
        ]);
      } else {
        const message = getParentAuthErrorMessage(
          submitError,
          "ارسال اصلاحات انجام نشد. دوباره تلاش کن.",
        );
        setError(message);
      }
    } finally {
      submittingRef.current = false;
      setIsSubmitting(false);
    }
  };

  const correctionCount = signupForm.correction_attempts ?? 0;
  const maxCorrections = signupForm.max_corrections ?? 5;
  const correctionsRemaining = signupForm.corrections_remaining ?? 0;

  return (
    <div dir="rtl" className="space-y-5 text-text-primary">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-caption font-bold text-warning">اصلاح پرونده</p>
          <h1 className="mt-1 text-page-title font-black">
            {step === "review" ? "مرور اصلاحات" : "اصلاح اطلاعات والد"}
          </h1>
          <p className="mt-1 text-label leading-7 text-text-secondary">
            مواردی را که مدیر مشخص کرده اصلاح کن و دوباره برای بررسی بفرست.
          </p>
        </div>
        <ParentReviewStatus status="needs_correction" />
      </div>

      <div className="rounded-xl border border-warning/25 bg-warning-soft/40 p-4 text-caption">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <b>فرصت‌های اصلاح پرونده</b>
          <b className="text-warning">
            {correctionsRemaining.toLocaleString("fa-IR")} فرصت باقی‌مانده
          </b>
        </div>
        <p className="mt-2 text-text-secondary">
          {correctionCount.toLocaleString("fa-IR")} از {maxCorrections.toLocaleString("fa-IR")} نوبت اصلاح مصرف شده است.
        </p>
      </div>

      {signupForm.review_message ? (
        <AuthNotice tone="warning">
          <b className="block">پیام مدیر</b>
          <span className="mt-1 block">{signupForm.review_message}</span>
        </AuthNotice>
      ) : null}

      {issues.length > 0 ? (
        <div className="divide-y divide-border-decorative rounded-xl border border-border-decorative bg-white px-4">
          {issues.map((issue, index) => (
            <div key={`${issue.field}-${index}`} className="py-3">
              <p className="text-caption font-bold">
                {({
                  first_name: "نام",
                  last_name: "نام خانوادگی",
                  full_name: "نام و نام خانوادگی",
                  relationship: "نسبت با کارجو",
                  phone: "شماره موبایل",
                  identity_document: "تصویر مدرک هویتی",
                  consent_video: "ویدئوی رضایت والد",
                  password: "رمز عبور",
                  consent_accepted: "تأیید رضایت والد",
                } as Record<string, string>)[issue.field] ?? issue.field}
              </p>
              <p className="mt-1 text-caption leading-6 text-text-secondary">
                {issue.message}
              </p>
            </div>
          ))}
        </div>
      ) : null}

      {step === "edit" ? (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <AuthField
              label="نام"
              value={firstName}
              error={getIssue("first_name", "full_name")}
              autoComplete="given-name"
              onChange={(event) => setFirstName(event.target.value)}
            />
            <AuthField
              label="نام خانوادگی"
              value={lastName}
              error={getIssue("last_name", "full_name")}
              autoComplete="family-name"
              onChange={(event) => setLastName(event.target.value)}
            />
          </div>

          <div>
            <label className="mb-1.5 block text-label font-bold text-text-primary">
              نسبت با کارجو
            </label>
            <Dropdown
              value={relationship ? RELATION_LABEL[relationship] : ""}
              options={Object.values(RELATION_LABEL)}
              placeholder="انتخاب نسبت"
              error={Boolean(getIssue("relationship"))}
              onChange={(label) => setRelationship(LABEL_TO_RELATION[label])}
            />
            {getIssue("relationship") ? (
              <p className="mt-1 text-caption text-error">
                {getIssue("relationship")}
              </p>
            ) : null}
          </div>

          <AuthField
            label="شماره موبایل"
            value={parent.phone}
            dir="ltr"
            readOnly
            disabled
            locked
            helperText="شماره موبایل تأییدشده است و از این فرم قابل تغییر نیست."
          />

          <div className="space-y-2">
            <div>
              <p className="text-label font-bold">تصویر صفحه اول مدرک هویتی والد</p>
              {getIssue("identity_document") ? (
                <p className="mt-1 text-caption text-error">
                  {getIssue("identity_document")}
                </p>
              ) : null}
            </div>

            {identityUrl && !replaceIdentity ? (
              <div className="rounded-xl border border-border-decorative bg-background-page p-3">
                <div className="flex items-center gap-3">
                  <img
                    src={identityUrl}
                    alt="مدرک هویتی ثبت‌شده"
                    className="h-24 w-20 rounded-md bg-white object-contain"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="text-caption font-bold">مدرک فعلی ثبت شده است</p>
                    <p className="mt-1 text-caption text-text-secondary">
                      برای ارسال تصویر تازه، گزینه جایگزینی را انتخاب کن.
                    </p>
                  </div>
                </div>
                <Button
                  type="button"
                  variant="secondary"
                  fullWidth
                  className="mt-3"
                  onClick={() => {
                    setIdentityDocument(null);
                    setReplaceIdentity(true);
                  }}
                >
                  جایگزینی تصویر
                </Button>
              </div>
            ) : (
              <>
                <ParentDocumentUpload
                  file={identityDocument}
                  required={false}
                  onChange={setIdentityDocument}
                />
                {identityUrl ? (
                  <Button
                    type="button"
                    variant="text"
                    size="sm"
                    onClick={() => {
                      setIdentityDocument(null);
                      setReplaceIdentity(false);
                    }}
                  >
                    انصراف از جایگزینی و نگه‌داشتن مدرک فعلی
                  </Button>
                ) : null}
              </>
            )}
          </div>

          <div className="space-y-2">
            <div>
              <p className="text-label font-bold">ویدئوی رضایت والد</p>
              {getIssue("consent_video") ? (
                <p className="mt-1 text-caption text-error">
                  {getIssue("consent_video")}
                </p>
              ) : null}
            </div>

            {consentVideoUrl && !replaceConsentVideo ? (
              <div className="rounded-xl border border-border-decorative bg-background-page p-3">
                <video
                  src={consentVideoUrl}
                  controls
                  preload="metadata"
                  className="mb-3 max-h-48 w-full rounded-lg bg-black"
                />
                <Button
                  type="button"
                  variant="secondary"
                  fullWidth
                  onClick={() => {
                    setConsentVideo(null);
                    setReplaceConsentVideo(true);
                  }}
                >
                  جایگزینی ویدئو
                </Button>
              </div>
            ) : (
              <>
                <ParentConsentVideo
                  file={consentVideo}
                  required={false}
                  onChange={setConsentVideo}
                />
                {consentVideoUrl ? (
                  <Button
                    type="button"
                    variant="text"
                    size="sm"
                    onClick={() => {
                      setConsentVideo(null);
                      setReplaceConsentVideo(false);
                    }}
                  >
                    انصراف از جایگزینی و نگه‌داشتن ویدئوی فعلی
                  </Button>
                ) : null}
              </>
            )}
          </div>

          <label className="flex items-start gap-2 text-caption leading-6 text-text-primary">
            <input
              type="checkbox"
              checked={consentAccepted}
              onChange={(event) => setConsentAccepted(event.target.checked)}
              className="mt-1 size-4 shrink-0 accent-action-primary"
            />
            تأیید می‌کنم رضایت والد یا سرپرست قانونی برای فعالیت کارجو همچنان برقرار است.
          </label>

          <div className="space-y-3 rounded-xl border border-border-decorative p-4">
            <div>
              <p className="text-label font-bold">تغییر رمز عبور (اختیاری)</p>
              <p className="mt-1 text-caption leading-6 text-text-secondary">
                در صورت تغییر رمز، پس از ثبت اصلاحات باید با رمز جدید دوباره وارد حساب شوی.
              </p>
            </div>
            <AuthField
              label="رمز عبور جدید"
              password
              dir="ltr"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
            />
            <ParentPasswordCriteria password={password} />
            <AuthField
              label="تکرار رمز عبور جدید"
              password
              dir="ltr"
              value={confirmPassword}
              onChange={(event) => setConfirmPassword(event.target.value)}
            />
          </div>

          {error ? <AuthNotice tone="error">{error}</AuthNotice> : null}

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-[1fr_2.4fr]">
            <Button
              type="button"
              variant="secondary"
              fullWidth
              onClick={() => navigate("/parent/case")}
            >
              بازگشت
            </Button>
            <Button type="button" fullWidth onClick={() => void validateAndReview()}>
              ادامه و مرور اصلاحات
            </Button>
          </div>
        </>
      ) : (
        <>
          <AuthNotice tone="info">
            قبل از ارسال، موارد اصلاح‌شده را بررسی کن. فقط تغییرات انتخاب‌شده برای سرور فرستاده می‌شوند و سایر اطلاعات و مدارک ذخیره‌شده حفظ خواهند شد.
          </AuthNotice>

          <div className="rounded-xl border border-border-decorative bg-white p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <b className="text-caption">موارد آماده ارسال</b>
              <span className="rounded-full bg-info-soft px-2.5 py-1 text-caption font-bold text-info">
                {changedItems.length.toLocaleString("fa-IR")} مورد تغییر
              </span>
            </div>
            <ul className="mt-3 space-y-2 text-caption text-text-secondary">
              {changedItems.map((item) => (
                <li key={item} className="flex items-center gap-2">
                  <span className="size-1.5 rounded-full bg-success" />
                  {item}
                </li>
              ))}
            </ul>
            <div className="mt-4 border-t border-border-decorative pt-3 text-caption leading-7">
              <p>
                <b>نام:</b> {firstName.trim()} {lastName.trim()}
              </p>
              <p>
                <b>نسبت:</b> {relationship ? RELATION_LABEL[relationship] : "—"}
              </p>
              <p>
                <b>شماره همراه:</b> <span dir="ltr">{parent.phone}</span>
              </p>
            </div>
          </div>

          <label className="flex items-start gap-2 text-caption leading-6 text-text-primary">
            <input
              type="checkbox"
              checked={confirmed}
              disabled={isSubmitting}
              onChange={(event) => setConfirmed(event.target.checked)}
              className="mt-1 size-4 shrink-0 accent-action-primary"
            />
            تأیید می‌کنم اطلاعات و مدارک اصلاح‌شده صحیح و متعلق به خودم است.
          </label>

          {error ? <AuthNotice tone="error">{error}</AuthNotice> : null}

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-[1fr_2.4fr]">
            <Button
              type="button"
              variant="secondary"
              fullWidth
              disabled={isSubmitting}
              onClick={() => setStep("edit")}
            >
              بازگشت به ویرایش
            </Button>
            <Button
              type="button"
              fullWidth
              loading={isSubmitting}
              disabled={!confirmed || isSubmitting}
              onClick={() => void handleSubmit()}
            >
              ارسال اصلاحات برای بررسی مدیر
            </Button>
          </div>
        </>
      )}
    </div>
  );
}
