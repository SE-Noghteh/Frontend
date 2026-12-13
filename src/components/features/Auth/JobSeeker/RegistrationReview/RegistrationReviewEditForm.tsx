
import { useState } from "react";
import { RegisterStepper } from "../RegisterStepper";
import { BasicInfoStep } from "../steps/BasicInfoStep";
import { AccountStep } from "../steps/AccountStep";

import { Button } from "@/components/ui/Button";
import { Toast } from "@/components/ui/Toast";
import { Checkbox } from "@/components/ui/Checkbox";

import { useUpdateSignupReview } from "@/hooks/JobSeeker/useRegistrationReview";

import { DateObject } from "react-multi-date-picker";
import persian from "react-date-object/calendars/persian";
import persian_fa from "react-date-object/locales/persian_fa";

import type { SignupReviewResponse } from "@/types/Auth/jobSeeker_registrationReview";

interface Props {
  data: SignupReviewResponse;
  onCancel: () => void;
  onSuccess: () => void;
}

export function RegistrationReviewEditForm({
  data,
  onCancel,
  onSuccess,
}: Props) {
  const [currentStep, setCurrentStep] = useState(1);

  const [showToast, setShowToast] = useState(false);
  const [toastMessage, setToastMessage] = useState("");
  const [isSuccessToast, setIsSuccessToast] = useState(true);

  const [isConfirmed, setIsConfirmed] = useState(false);
  const [hasConfirmError, setHasConfirmError] = useState(false);

  const [basicData, setBasicData] = useState<any>(null);
  const [accountData, setAccountData] = useState<any>(null);


  const {
    mutate: updateSignup,
    isPending,
  } = useUpdateSignupReview();

  const formData = data?.data;
  const docUrls = data?.document_urls || {};
  const fieldIssues = data?.field_issues || [];
  
  if (!formData) {
    return (
      <div className="text-center p-10">
        اطلاعات فرم اصلاحیه در دسترس نیست.
        <Button
          variant="secondary"
          onClick={onCancel}
          className="mt-4"
        >
          بازگشت
        </Button>
      </div>
    );
  }

  // --------------------------------------------------
  // تبدیل تاریخ دریافتی از بک‌اند به تاریخ شمسی
  // --------------------------------------------------

  let birthDateObj: DateObject | null = null;

  if (formData.birth_date) {
    const normalizedDate = formData.birth_date.replace(/-/g, "/");
    const [year, month, day] = normalizedDate.split("/").map(Number);

    if (
      year &&
      month >= 1 &&
      month <= 12 &&
      day >= 1 &&
      day <= 31
    ) {
      birthDateObj = new DateObject({
        year,
        month,
        day,
        calendar: persian,
        locale: persian_fa,
      });
    }
  }

  // --------------------------------------------------
  // اطلاعات اولیه فرم
  // --------------------------------------------------

  const defaultValues = {
    firstName: formData.first_name || "",
    lastName: formData.last_name || "",
    phone: formData.phone || "",
    nationalCode: formData.national_code || "",
    gender: formData.gender || "",
    province: formData.province || "",
    city: formData.city || "",
    address: formData.address || "",
    postalCode: formData.postal_code || "",
    birthDateObj,
    interests: formData.interests || [],
    idCardImage: docUrls.identity_document || null,
    identityVideo: docUrls.verification_video || null,
  };

  // --------------------------------------------------
  // رفتن به مرحله دوم
  // --------------------------------------------------

  const handleNextStepFromBasic = (dataFromStep1: any) => {
    setBasicData(dataFromStep1);

    setCurrentStep(2);

    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });
  };

  // --------------------------------------------------
  // رفتن به مرحله سوم
  // --------------------------------------------------

  const handleNextStepFromAccount = (dataFromStep2: any) => {
    setAccountData(dataFromStep2);

    setCurrentStep(3);

    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });
  };

  // --------------------------------------------------
  // بازگشت به مرحله قبل
  // --------------------------------------------------

  const handlePrevStep = () => {
    if (currentStep > 1) {
      setCurrentStep((prev) => prev - 1);
      setHasConfirmError(false);

      window.scrollTo({
        top: 0,
        behavior: "smooth",
      });
    }
  };

  // --------------------------------------------------
  // نمایش پیام
  // --------------------------------------------------

  const showMessage = (
    message: string,
    success = false
  ) => {
    setToastMessage(message);
    setIsSuccessToast(success);
    setShowToast(true);
  };

  // --------------------------------------------------
  // استخراج فایل انتخاب‌شده
  // این تابع فقط در همین فرم اصلاح اطلاعات استفاده می‌شود
  // --------------------------------------------------

  const extractFile = (value: any): File | null => {
    if (!value) return null;

    // خود File
    if (value instanceof File) {
      return value;
    }

    // FileList
    if (typeof FileList !== "undefined" && value instanceof FileList) {
      return value.length > 0 ? value[0] : null;
    }

    // آرایه فایل
    if (Array.isArray(value)) {
      for (const item of value) {
        const file = extractFile(item);
        if (file) return file;
      }

      return null;
    }

    // آبجکت‌های متداول مربوط به فایل
    if (typeof value === "object") {
      if (value.file) {
        const file = extractFile(value.file);
        if (file) return file;
      }

      if (value.originFileObj) {
        const file = extractFile(value.originFileObj);
        if (file) return file;
      }

      if (value.rawFile) {
        const file = extractFile(value.rawFile);
        if (file) return file;
      }

      if (value.files) {
        const file = extractFile(value.files);
        if (file) return file;
      }
    }

    return null;
  };

  // --------------------------------------------------
  // استخراج اجزای تاریخ شمسی
  // --------------------------------------------------

  const getJalaliDateParts = (value: any) => {
    if (!value) return null;

    const year = Number(value.year);
    const month = Number(value.month?.number ?? value.month);
    const day = Number(value.day);

    if (
      !year ||
      !month ||
      !day
    ) {
      return null;
    }

    return {
      year,
      month,
      day,
    };
  };

  // --------------------------------------------------
  // مقایسه تاریخ‌ها
  // --------------------------------------------------

  const isSameDate = (first: any, second: any) => {
    if (!first && !second) return true;
    if (!first || !second) return false;

    const firstDate = getJalaliDateParts(first);
    const secondDate = getJalaliDateParts(second);

    if (!firstDate || !secondDate) return false;

    return (
      firstDate.year === secondDate.year &&
      firstDate.month === secondDate.month &&
      firstDate.day === secondDate.day
    );
  };

  // --------------------------------------------------
  // ارسال اطلاعات اصلاح‌شده
  // --------------------------------------------------

  const handleSubmit = () => {
    if (!isConfirmed) {
      setHasConfirmError(true);
      return;
    }

    setHasConfirmError(false);

    if (
      data.correction_attempts === undefined ||
      data.correction_attempts === null
    ) {
      showMessage("اطلاعات تعداد دفعات اصلاح از سرور دریافت نشده است.");
      return;
    }

    const submitData = new FormData();

    // نکته مهم:
    // اطلاعات مرحله اول در انتها قرار می‌گیرند تا فایل و
    // اطلاعات جدید آن توسط مقادیر مرحله حساب بازنویسی نشوند.

    const mergedData: any = {
      ...defaultValues,
      ...(accountData || {}),
      ...(basicData || {}),
    };

    let hasChanges = false;

    // --------------------------------------------------
    // 1. فیلدهای متنی
    // --------------------------------------------------

    const textFields = [
      { formKey: "firstName", apiKey: "first_name" },
      { formKey: "lastName", apiKey: "last_name" },
      { formKey: "nationalCode", apiKey: "national_code" },
      { formKey: "phone", apiKey: "phone" },
      { formKey: "province", apiKey: "province" },
      { formKey: "city", apiKey: "city" },
      { formKey: "address", apiKey: "address" },
      { formKey: "postalCode", apiKey: "postal_code" },
      { formKey: "gender", apiKey: "gender" },
    ];

    textFields.forEach(({ formKey, apiKey }) => {
      const currentValue = mergedData[formKey];
      const originalValue = (defaultValues as any)[formKey];

      const currentNormalized =
        currentValue == null ? "" : String(currentValue).trim();

      const originalNormalized =
        originalValue == null ? "" : String(originalValue).trim();

      if (currentNormalized !== originalNormalized) {
        submitData.append(apiKey, currentNormalized);
        hasChanges = true;
      }
    });

    // --------------------------------------------------
    // 2. علاقه‌مندی‌ها
    // --------------------------------------------------

    const currentInterests: string[] = Array.isArray(mergedData.interests)
      ? mergedData.interests
      : [];

    const originalInterests: string[] = Array.isArray(defaultValues.interests)
      ? defaultValues.interests
      : [];

    const interestsChanged =
      JSON.stringify([...currentInterests].sort()) !==
      JSON.stringify([...originalInterests].sort());

    if (interestsChanged) {
      if (currentInterests.length > 0) {
        currentInterests.forEach((interest) => {
          submitData.append("interests", interest);
        });
      } else {
        submitData.append(
          "data",
          JSON.stringify({
            interests: [],
          })
        );
      }

      hasChanges = true;
    }

    // --------------------------------------------------
    // 3. تاریخ تولد
    // --------------------------------------------------

    const currentBirthDate = mergedData.birthDateObj;
    const originalBirthDate = defaultValues.birthDateObj;

    if (!isSameDate(currentBirthDate, originalBirthDate)) {
      const dateParts = getJalaliDateParts(currentBirthDate);

      if (!dateParts) {
        showMessage("تاریخ تولد معتبر نیست.");
        return;
      }

      if (
        dateParts.month < 1 ||
        dateParts.month > 12 ||
        dateParts.day < 1 ||
        dateParts.day > 31
      ) {
        showMessage("اجزای تاریخ تولد معتبر نیستند.");
        return;
      }

      submitData.append("birth_year", String(dateParts.year));
      submitData.append("birth_month", String(dateParts.month));
      submitData.append("birth_day", String(dateParts.day));

      hasChanges = true;
    }

    // --------------------------------------------------
    // 4. تصویر شناسنامه
    // --------------------------------------------------

    // ابتدا فایل مرحله اول را بررسی می‌کنیم؛
    // سپس مقدار نهایی ادغام‌شده را.

    const idCardFile =
      extractFile(basicData?.idCardImage) ||
      extractFile(mergedData.idCardImage);

    // فقط File جدید ارسال می‌شود.
    // URL فایل قبلی هرگز به عنوان فایل ارسال نمی‌شود.

    if (idCardFile) {
      submitData.append(
        "identity_document",
        idCardFile,
        idCardFile.name
      );

      hasChanges = true;
    }

    // --------------------------------------------------
    // 5. ویدیوی احراز هویت
    // --------------------------------------------------

    const videoFile =
      extractFile(basicData?.identityVideo) ||
      extractFile(mergedData.identityVideo);

    if (videoFile) {
      submitData.append(
        "verification_video",
        videoFile,
        videoFile.name
      );

      hasChanges = true;
    }

    // --------------------------------------------------
    // 6. بررسی تغییرات
    // --------------------------------------------------

    if (!hasChanges) {
      showMessage(
        "هیچ تغییری در اطلاعات ایجاد نشده است. لطفاً اطلاعات یا فایل جدید را بررسی کنید."
      );
      return;
    }

    // --------------------------------------------------
    // 7. correction_attempts
    // --------------------------------------------------

    submitData.append(
      "correction_attempts",
      String(data.correction_attempts)
    );

    // --------------------------------------------------
    // 8. گزارش فایل‌های انتخاب‌شده برای بررسی
    // --------------------------------------------------

    if (import.meta.env.DEV) {
      console.log("========== CORRECTION DEBUG ==========");

      console.log("Basic data:", basicData);
      console.log("Account data:", accountData);

      console.log("Selected image value:", basicData?.idCardImage);
      console.log("Extracted image:", idCardFile);

      console.log("Selected video value:", basicData?.identityVideo);
      console.log("Extracted video:", videoFile);

      console.log("Final FormData:");

      submitData.forEach((value, key) => {
        console.log(
          key,
          value instanceof File
            ? {
                name: value.name,
                size: value.size,
                type: value.type,
              }
            : value
        );
      });

      console.log("hasChanges:", hasChanges);
      console.log("======================================");
    }

    // --------------------------------------------------
    // 9. ارسال درخواست به API
    // --------------------------------------------------

    updateSignup(submitData, {
      onSuccess: () => {
        showMessage(
          "اطلاعات با موفقیت ارسال شد و در انتظار بررسی است.",
          true
        );
    
        onSuccess();
      },
    
      onError: (error: any) => {
        console.error(
          "Signup correction error:",
          error?.response?.data || error
        );
    
        if (error?.response?.status === 401) {
          showMessage(
            "نشست شما منقضی شده است. لطفاً دوباره وارد شوید."
          );
          return;
        }
    
        const serverMessage =
          error?.response?.data?.message ||
          error?.response?.data?.detail ||
          error?.response?.data?.errors ||
          "خطا در ارسال اطلاعات.";
    
        showMessage(
          typeof serverMessage === "string"
            ? serverMessage
            : JSON.stringify(serverMessage)
        );
      },
    });
  };

  // --------------------------------------------------
  // UI
  // --------------------------------------------------

  return (
    <div className="w-full max-w-4xl mx-auto flex flex-col gap-6 px-4 sm:px-0">

      <div className="w-full overflow-x-auto">
        <RegisterStepper currentStep={currentStep} />
      </div>

      {currentStep === 1 && (
        <div className="bg-surface-info border border-border-decorative rounded-lg p-4 mt-2">
          <div className="flex items-start gap-3 flex-col sm:flex-row">
            <svg
              className="w-5 h-5 text-status-info shrink-0 mt-0.5"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth="2"
            >
              <circle cx="12" cy="12" r="10" />
              <path d="M12 16v-4m0-4h.01" />
            </svg>

            <div className="flex flex-col">
              <span className="text-label font-bold text-action-primary">
                همه فیلدها قابل ویرایش هستند
              </span>

              <span className="text-caption text-text-secondary mt-1">
                در این مرحله، اطلاعات قبلی شما نمایش داده شده و
                می‌توانید آن‌ها را تغییر دهید.
              </span>
            </div>
          </div>
        </div>
      )}

      {/* مرحله اول: اطلاعات پایه */}
      <div
        className={
          currentStep === 1
            ? "block w-full"
            : "hidden w-full"
        }
      >
        <BasicInfoStep
          onNext={handleNextStepFromBasic}
          defaultValues={defaultValues as any}
          fieldIssues={fieldIssues}
        />

        <div className="mt-4">
          <Button
            variant="secondary"
            onClick={onCancel}
            className="w-full"
          >
            انصراف و بازگشت
          </Button>
        </div>
      </div>

      {/* مرحله دوم: اطلاعات حساب */}
      <div
        className={
          currentStep === 2
            ? "block w-full"
            : "hidden w-full"
        }
      >
        <AccountStep
          onNext={handleNextStepFromAccount}
          onPrev={handlePrevStep}
          defaultValues={defaultValues}
          basicData={defaultValues}
          isEditing={true}
          originalPhone={formData.phone}
          fieldIssues={fieldIssues}
        />
      </div>

      {/* مرحله سوم: تایید و ارسال */}
      <div
        className={
          currentStep === 3
            ? "block w-full"
            : "hidden w-full"
        }
      >
        <div className="flex flex-col gap-6 w-full text-right">

          <div className="text-right mb-2">
            <h2 className="text-card-title font-bold text-text-primary">
              مرور و ارسال برای ادمین
            </h2>
          </div>

          <div className="flex flex-col gap-2 mt-2 bg-surface-card p-4 rounded-lg border border-border-decorative">
            <Checkbox
              label="تایید می‌کنم اطلاعات و مدارک وارد شده درست و مربوط به خودم است. *"
              checked={isConfirmed}
              onChange={(e) => {
                setIsConfirmed(e.target.checked);

                if (e.target.checked) {
                  setHasConfirmError(false);
                }
              }}
              hasError={hasConfirmError}
            />

            {hasConfirmError && (
              <p className="text-caption text-status-error">
                برای ارسال اطلاعات، ابتدا باید صحت اطلاعات را تایید کنید.
              </p>
            )}
          </div>

          <div className="flex flex-col sm:flex-row gap-3 mt-4 w-full">
            <Button
              variant="secondary"
              onClick={handlePrevStep}
              className="w-full sm:flex-1 whitespace-nowrap"
            >
              بازگشت
            </Button>

            <Button
              variant="primary"
              onClick={handleSubmit}
              disabled={isPending}
              className="w-full sm:flex-1 whitespace-nowrap"
            >
              {isPending
                ? "در حال ارسال..."
                : `ارسال برای ادمین: نوبت ${
                    data.correction_attempts + 1
                  } از ${data.max_corrections}`}
            </Button>
          </div>
        </div>
      </div>

      {/* پیام موفقیت یا خطا */}
      {showToast && (
        <Toast
          title="وضعیت ارسال"
          description={toastMessage}
          onClose={() => setShowToast(false)}
          duration={4000}
          variantClass={
            isSuccessToast
              ? "bg-surface-success border-status-success text-status-success"
              : "bg-surface-error border-status-error text-status-error"
          }
        />
      )}
    </div>
  );
}
