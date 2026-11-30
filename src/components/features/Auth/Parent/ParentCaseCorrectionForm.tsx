import { useState } from "react";
import {
  Link,
  useNavigate,
} from "react-router-dom";

import { AuthNotice } from "@/components/features/Auth/Parent/AuthNotice";
import { ParentConsentVideo } from "@/components/features/Auth/Parent/ParentConsentVideo";
import { ParentDocumentUpload } from "@/components/features/Auth/Parent/ParentDocumentUpload";
import { ParentReviewStatus } from "@/components/features/Auth/Parent/ParentReviewStatus";
import { Button } from "@/components/ui/Button";
import type { ParentAccount } from "@/types/Auth/parentAuth";

const MAX_IDENTITY_BYTES = 5 * 1024 * 1024;
const MAX_VIDEO_BYTES = 50 * 1024 * 1024;

interface ParentCaseCorrectionFormProps {
  parent: ParentAccount;
}

export function ParentCaseCorrectionForm({
  parent,
}: ParentCaseCorrectionFormProps) {
  const navigate = useNavigate();

  const [identityDocument, setIdentityDocument] =
    useState<File | null>(null);
  const [consentVideo, setConsentVideo] =
    useState<File | null>(null);
  const [identityError, setIdentityError] =
    useState<string | undefined>();
  const [videoError, setVideoError] =
    useState<string | undefined>();
  const [formError, setFormError] =
    useState<string | undefined>();
  const [prepared, setPrepared] = useState(false);

  const validate = () => {
    let valid = true;

    if (!identityDocument && !consentVideo) {
      setFormError(
        "حداقل یکی از مدارکی را که مدیر در پیام بالا مشخص کرده است انتخاب کن.",
      );
      valid = false;
    } else {
      setFormError(undefined);
    }

    if (identityDocument) {
      if (!["image/png", "image/jpeg"].includes(identityDocument.type)) {
        setIdentityError("فرمت مدرک باید PNG یا JPEG باشد.");
        valid = false;
      } else if (identityDocument.size > MAX_IDENTITY_BYTES) {
        setIdentityError("حجم تصویر نباید بیشتر از ۵ مگابایت باشد.");
        valid = false;
      } else {
        setIdentityError(undefined);
      }
    } else {
      setIdentityError(undefined);
    }

    if (consentVideo) {
      if (
        !["video/mp4", "video/quicktime", "video/webm"].includes(
          consentVideo.type,
        )
      ) {
        setVideoError("فرمت ویدئو باید MP4، MOV یا WebM باشد.");
        valid = false;
      } else if (consentVideo.size > MAX_VIDEO_BYTES) {
        setVideoError("حجم ویدئو نباید بیشتر از ۵۰ مگابایت باشد.");
        valid = false;
      } else {
        setVideoError(undefined);
      }
    } else {
      setVideoError(undefined);
    }

    return valid;
  };

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();

    if (!validate()) return;

    // No resubmission endpoint exists in the supplied Swagger. This only validates local selections.
    setPrepared(true);
  };

  if (prepared) {
    return (
      <div className="space-y-4">
        <AuthNotice tone="info">
          فایل‌های انتخاب‌شده از نظر فرمت و حجم بررسی شدند.
        </AuthNotice>

        <div className="rounded-xl border border-border-decorative bg-background-page p-4">
          <p className="text-caption font-bold text-text-primary">
            فایل‌های انتخاب‌شده
          </p>
          <ul className="mt-2 space-y-2 text-caption text-text-secondary">
            {identityDocument ? (
              <li dir="auto">مدرک هویتی: {identityDocument.name}</li>
            ) : null}
            {consentVideo ? (
              <li dir="auto">ویدئوی رضایت: {consentVideo.name}</li>
            ) : null}
          </ul>
        </div>

        <AuthNotice tone="warning">
          هیچ فایلی به سرور ارسال نشده است. نسخه فعلی بک‌اند API ارسال مجدد مدارک و بازگرداندن پرونده به صف بررسی را ندارد؛ بنابراین این مرحله فقط در همین صفحه اعتبارسنجی شده است.
        </AuthNotice>

        <div
          className="grid grid-cols-1 gap-3 sm:grid-cols-[2.4fr_1fr]"
          dir="ltr"
        >
          <Button
            type="button"
            fullWidth
            className="!h-11 !min-h-11 !rounded-lg"
            onClick={() => navigate("/parent/case")}
            dir="rtl"
          >
            بازگشت به پیگیری پرونده
          </Button>

          <Button
            type="button"
            variant="secondary"
            fullWidth
            className="!h-11 !min-h-11 !rounded-lg"
            onClick={() => setPrepared(false)}
            dir="rtl"
          >
            ویرایش فایل‌ها
          </Button>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-caption font-bold text-error">
            اصلاح پرونده
          </p>
          <h1 className="mt-1 text-page-title font-black text-text-primary">
            مدارک موردنیاز را اصلاح کن
          </h1>
          <p className="mt-1 text-label leading-7 text-text-secondary">
            فقط مدرکی را انتخاب کن که در پیام مدیر درخواست شده است؛ لازم نیست هر دو فایل را دوباره بارگذاری کنی.
          </p>
        </div>

        <ParentReviewStatus status="rejected" />
      </div>

      <AuthNotice tone="error">
        <b className="block">علت نیاز به اصلاح</b>
        <span className="mt-1 block">
          {parent.admin_review_message ||
            "مدیر سامانه برای پرونده پیام اصلاح ثبت کرده است."}
        </span>
      </AuthNotice>

      <div className="rounded-xl border border-border-decorative bg-background-page p-4">
        <dl className="grid gap-3 text-caption sm:grid-cols-2">
          <div>
            <dt className="text-text-secondary">نام والد</dt>
            <dd className="mt-1 font-bold text-text-primary">
              {parent.first_name} {parent.last_name}
            </dd>
          </div>
          <div>
            <dt className="text-text-secondary">شماره موبایل</dt>
            <dd dir="ltr" className="mt-1 text-end font-bold text-text-primary">
              {parent.phone}
            </dd>
          </div>
        </dl>
      </div>

      <ParentDocumentUpload
        file={identityDocument}
        required={false}
        error={identityError}
        onChange={(file) => {
          setIdentityDocument(file);
          setIdentityError(undefined);
          setFormError(undefined);
          setPrepared(false);
        }}
      />

      <ParentConsentVideo
        file={consentVideo}
        required={false}
        error={videoError}
        onChange={(file) => {
          setConsentVideo(file);
          setVideoError(undefined);
          setFormError(undefined);
          setPrepared(false);
        }}
      />

      {formError ? (
        <p role="alert" className="text-caption text-error">
          {formError}
        </p>
      ) : null}

      <AuthNotice>
        نام، شماره موبایل و نسبت والد از حساب ثبت‌شده خوانده می‌شوند و در این مرحله قابل تغییر نیستند.
      </AuthNotice>

      <div
        className="grid grid-cols-1 gap-3 sm:grid-cols-[1fr_2.4fr]"
        dir="rtl"
      >
        <Link
          to="/parent/case"
          className="btn flex h-11 min-h-11 w-full items-center justify-center rounded-lg"
          data-variant="secondary"
          data-size="md"
          data-color="blue"
        >
          انصراف
        </Link>

        <Button
          type="submit"
          fullWidth
          className="!h-11 !min-h-11 !rounded-lg"
        >
          بررسی فایل‌های انتخاب‌شده
        </Button>
      </div>
    </form>
  );
}
