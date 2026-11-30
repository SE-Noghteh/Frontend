import { useState } from "react";
import { useForm } from "react-hook-form";
import { RegisterStepper } from "../RegisterStepper";
import { BasicInfoStep } from "../steps/BasicInfoStep";
import { AccountStep } from "../steps/AccountStep";
import { Button } from "@/components/ui/Button";
import { Toast } from "@/components/ui/Toast";
import { useNavigate } from "react-router-dom";
import { useUpdateSignupReview } from "@/hooks/JobSeeker/useRegistrationReview";
import { DateObject } from "react-multi-date-picker";
import type { SignupReviewResponse } from "@/types/Auth/jobSeeker_registrationReview";
import persian from "react-date-object/calendars/persian";
import persian_fa from "react-date-object/locales/persian_fa";

interface Props {
  data: SignupReviewResponse;
  onCancel: () => void;
}

export function RegistrationReviewEditForm({ data, onCancel }: Props) {
  const [currentStep, setCurrentStep] = useState(1);
  const [showToast, setShowToast] = useState(false);
  const [toastMessage, setToastMessage] = useState("");
  const navigate = useNavigate();
  
  const { mutate: updateSignup, isPending } = useUpdateSignupReview();

  const formData = data.data;
  const docUrls = data.document_urls || {};
  const fieldIssues = data.field_issues || [];

  // دیکشنری برای نمایش نام فیلدها در باکس خطا
  const fieldLabels: Record<string, string> = {
    first_name: "نام",
    last_name: "نام خانوادگی",
    national_code: "کد ملی",
    identity_document: "تصویر شناسنامه",
    verification_video: "ویدیو تایید هویت",
    phone: "شماره همراه",
  };

  let birthDateObj: DateObject | null = null;
  if (formData.birth_date) {
    const normalizedDate = formData.birth_date.replace(/-/g, "/");
    const [year, month, day] = normalizedDate.split("/").map(Number);
    if (year && month >= 1 && month <= 12 && day >= 1 && day <= 31) {
      birthDateObj = new DateObject({
        year, month, day,
        calendar: persian,
        locale: persian_fa,
      });
    }
  }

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
    birthDateObj: birthDateObj,
    interests: formData.interests || [],
    idCardImage: docUrls.identity_document || null,
    identityVideo: docUrls.verification_video || null,
  };

  const { watch } = useForm({ defaultValues });
  const currentFormValues = watch(); 

  const handleNextStep = (stepData: any) => {
    if (currentStep < 3) {
      setCurrentStep(currentStep + 1);
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  const handlePrevStep = () => {
    if (currentStep > 1) {
      setCurrentStep(currentStep - 1);
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  const handleSubmit = () => {
    const token = localStorage.getItem("accessToken");
    if (!token) {
      setToastMessage("توکن ورود یافت نشد. لطفاً دوباره وارد شوید.");
      setShowToast(true);
      return;
    }

    const submitData = new FormData();
    const values = currentFormValues;

    if (values.firstName) submitData.append("first_name", values.firstName);
    if (values.lastName) submitData.append("last_name", values.lastName);
    if (values.nationalCode) submitData.append("national_code", values.nationalCode);
    if (values.phone) submitData.append("phone", values.phone);
    
    if (values.birthDateObj) {
      const persianDate = new DateObject({
        date: values.birthDateObj,
        calendar: persian,
        locale: persian_fa,
      });
      submitData.append("birth_year", String(persianDate.year));
      submitData.append("birth_month", String(persianDate.month.number));
      submitData.append("birth_day", String(persianDate.day));
    }

    if ((values.idCardImage as any) instanceof File) {
      submitData.append("identity_document", values.idCardImage as any);
    }
    if ((values.identityVideo as any) instanceof File) {
      submitData.append("verification_video", values.identityVideo as any);
    }

    submitData.append("correction_attempts", String(data.correction_attempts));

    updateSignup(submitData, {
      onSuccess: () => {
        setToastMessage("اطلاعات با موفقیت ارسال شد و در حال بررسی است.");
        setShowToast(true);
        setTimeout(() => navigate("/jobseekerlogin/review"), 3000);
      },
      onError: (error: any) => {
        const serverMessage = error?.response?.data?.message || "خطا در ارسال اطلاعات.";
        setToastMessage(serverMessage);
        setShowToast(true);
      }
    });
  };

  return (
    <div className="w-full flex flex-col gap-6">
      <RegisterStepper currentStep={currentStep} />
      
      <div className="bg-surface-info border border-border-decorative rounded-lg p-4 mt-2">
        <div className="flex items-start gap-3">
          <svg className="w-5 h-5 text-status-info shrink-0 mt-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"/><path d="M12 16v-4m0-4h.01"/></svg>
          <div className="flex flex-col">
            <span className="text-label font-bold text-action-primary">همه فیلدها قابل ویرایش هستند</span>
            <span className="text-caption text-text-secondary mt-1">در این مرحله، اطلاعات قبلی شما نمایش داده شده و می‌توانید آن‌ها را تغییر دهید.</span>
          </div>
        </div>
      </div>

      <div style={{ display: currentStep === 1 ? "block" : "none" }} aria-hidden={currentStep !== 1}>
        {/* 👇 نمایش خطاها با نام فارسی فیلد و پیام مستقیم ادمین */}
        {fieldIssues.filter((i) => ["first_name", "last_name", "national_code", "identity_document", "verification_video"].includes(i.field)).length > 0 && (
          <div className="flex flex-col gap-3 mb-6">
            {fieldIssues.map((err, idx) => (
              <div key={idx} className="bg-surface-error/10 border border-status-error/30 rounded-lg p-4 flex items-start gap-3">
                <svg className="w-5 h-5 text-status-error shrink-0 mt-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" /></svg>
                <div className="flex flex-col">
                  <span className="text-label font-bold text-status-error">
                    نیازمند اصلاح: {fieldLabels[err.field] || err.field}
                  </span>
                  <span className="text-caption text-text-secondary mt-1">{err.message}</span>
                </div>
              </div>
            ))}
          </div>
        )}

        <BasicInfoStep onNext={handleNextStep} defaultValues={defaultValues as any} />
      </div>

      <div style={{ display: currentStep === 2 ? "block" : "none" }} aria-hidden={currentStep !== 2}>
        {/* 👇 چک کردن خطاهای شماره همراه در مرحله ۲ */}
        {fieldIssues.filter((i) => i.field === "phone").length > 0 && (
          <div className="flex flex-col gap-3 mb-6">
            {fieldIssues.filter((i) => i.field === "phone").map((err, idx) => (
              <div key={idx} className="bg-surface-error/10 border border-status-error/30 rounded-lg p-4 flex items-start gap-3">
                <svg className="w-5 h-5 text-status-error shrink-0 mt-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" /></svg>
                <div className="flex flex-col">
                  <span className="text-label font-bold text-status-error">نیازمند اصلاح: شماره همراه</span>
                  <span className="text-caption text-text-secondary mt-1">{err.message}</span>
                </div>
              </div>
            ))}
          </div>
        )}

        <AccountStep 
          onNext={handleNextStep} 
          onPrev={handlePrevStep} 
          defaultValues={defaultValues} 
          basicData={defaultValues} 
          isEditing={true}
          originalPhone={formData.phone}
        />
      </div>

      <div style={{ display: currentStep === 3 ? "block" : "none" }} aria-hidden={currentStep !== 3}>
        <div className="flex flex-col gap-6 w-full text-right">
          <div className="text-right mb-2">
            <h2 className="text-card-title font-bold text-text-primary">مرور و ارسال برای ادمین</h2>
          </div>
          
          <div className="flex gap-3 mt-4">
            <Button variant="secondary" onClick={handlePrevStep} className="flex-1">قبلی</Button>
            <Button variant="primary" onClick={handleSubmit} disabled={isPending} className="flex-1">
              {isPending ? "در حال ارسال..." : `ارسال برای ادمین: نوبت ${data.correction_attempts + 1} از ${data.max_corrections}`}
            </Button>
          </div>
        </div>
      </div>

      {showToast && (
        <Toast
          title="وضعیت ارسال"
          description={toastMessage}
          onClose={() => setShowToast(false)}
          duration={4000}
          variantClass={toastMessage.includes("خطا") || toastMessage.includes("یافت نشد") ? "bg-surface-error text-status-error" : "bg-surface-success text-status-success"}
        />
      )}
    </div>
  );
}