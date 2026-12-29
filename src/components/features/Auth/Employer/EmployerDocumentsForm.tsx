import { AuthActions } from "../Shared/AuthActions";
import { scrollAuthForm } from "../Shared/scrollAuthForm";
import { EmployerStepper } from "./EmployerStepper";
import { AuthHeading } from "../Shared/AuthHeading";
import { useState, useRef, useEffect } from "react";
import { Button } from "@/components/ui/Button";
import { IdentityVideoCapture } from "../Shared/IdentityVideoCapture";
import { EmployerAccountForm } from "./EmployerAccountForm";
import { useEmployerSignup } from "@/providers/EmployerSignupProvider";

export function EmployerDocumentsForm({ onBack }: { onBack: () => void }) {
  const { accountType, setDocuments, documents } = useEmployerSignup();

  const [nationalCard, setNationalCard] = useState<File | null>(documents.nationalCard || null);
  const [businessLicense, setBusinessLicense] = useState<File | null>(documents.businessLicense || null);
  const [videoFile, setVideoFile] = useState<File | null>(documents.videoFile || null);
  const [establishmentDocument, setEstablishmentDocument] = useState<File | null>(documents.establishmentDocument || null);
  
  const [isVideoConfirmed, setIsVideoConfirmed] = useState(false);

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [step, setStep] = useState(3);

  const nationalCardRef = useRef<HTMLInputElement>(null);
  const businessLicenseRef = useRef<HTMLInputElement>(null);
  const establishmentDocRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    scrollAuthForm();
  }, [step]);

  useEffect(() => {
    if (documents.nationalCard) setNationalCard(documents.nationalCard);
    if (documents.businessLicense) setBusinessLicense(documents.businessLicense);
    if (documents.establishmentDocument) setEstablishmentDocument(documents.establishmentDocument);
    if (documents.videoFile) {
      setVideoFile(documents.videoFile);
      setIsVideoConfirmed(false);
    }
  }, [documents]);

  const fullName = localStorage.getItem("employerFullName") || "نگار محمدی";

  const clearError = (fieldName: string) => {
    setErrors((prev) => {
      const newErrors = { ...prev };
      delete newErrors[fieldName];
      return newErrors;
    });
  };

  const handleFileChange = (
    e: React.ChangeEvent<HTMLInputElement>,
    setter: React.Dispatch<React.SetStateAction<File | null>>,
    fieldName: string,
    allowedTypes: string[],
    maxSizeMB: number
  ) => {
    clearError(fieldName);

    if (e.target.files && e.target.files.length > 0) {
      const file = e.target.files[0];
      if (!allowedTypes.includes(file.type)) {
        setErrors((prev) => ({ ...prev, [fieldName]: "فرمت فایل مجاز نیست. لطفاً از JPG، PNG یا PDF استفاده کنید." }));
        return;
      }
      if (file.size > maxSizeMB * 1024 * 1024) {
        setErrors((prev) => ({ ...prev, [fieldName]: `حجم فایل نباید بیشتر از ${maxSizeMB} مگابایت باشد` }));
        return;
      }
      setter(file);
      
      if (fieldName === "nationalCard") setDocuments({ ...documents, nationalCard: file });
      else if (fieldName === "businessLicense") setDocuments({ ...documents, businessLicense: file });
      else if (fieldName === "establishmentDocument") setDocuments({ ...documents, establishmentDocument: file });
    }
  };

  const handleVideoChange = (file: File | null) => {
    setVideoFile(file);
    setDocuments({ ...documents, videoFile: file });
    setIsVideoConfirmed(false);
    clearError("video");
  };

  const handleConfirmVideo = () => {
    setIsVideoConfirmed(true);
    clearError("video");
  };

  const validateForm = () => {
    const newErrors: Record<string, string> = {};
    
    if (accountType === "legal") {
      if (!establishmentDocument) newErrors.establishmentDocument = "آگهی تاسیس الزامی است";
    }
    
    if (!nationalCard) newErrors.nationalCard = "صفحه اول شناسنامه الزامی است";
    if (!videoFile) newErrors.video = "ویدیوی تایید هویت الزامی است";
    else if (!isVideoConfirmed) newErrors.video = "لطفاً ویدیو را مشاهده و تایید کنید";
    
    const previousErrors = { ...errors };
    const finalErrors = { ...newErrors, ...previousErrors };
    setErrors(finalErrors);
    return Object.keys(finalErrors).length === 0;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateForm()) return;

    setDocuments({ nationalCard, businessLicense, videoFile, establishmentDocument });
    setStep(4);
  };

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return "0 بایت";
    const k = 1024;
    const sizes = ["بایت", "کیلوبایت", "مگابایت"];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + " " + sizes[i];
  };

  if (step === 4) {
    return <EmployerAccountForm onBack={() => setStep(3)} />;
  }

  return (
    <form onSubmit={handleSubmit} className="flex w-full flex-col gap-4 text-right" dir="rtl">
      <EmployerStepper step={3} />

      <div className="text-right">
        <AuthHeading>مدارک موردنیاز را آماده کنید</AuthHeading>
      </div>

      {accountType === "legal" && (
        <div className={`relative p-4 rounded-xl border bg-white ${errors.establishmentDocument ? "border-status-error" : "border-[#b5c98a]"}`}>
          <div className="flex justify-between items-start mb-2">
            <h2 className="text-label font-bold" style={{ color: "#000000", fontFamily: "Vazirmatn, sans-serif" }}>آگهی تاسیس یا روزنامه رسمی</h2>
            <span className="bg-[#eef3f8] text-[#315f86] text-[12px] font-medium px-3 py-1.5 rounded-md border border-info/15 leading-5 whitespace-nowrap">الزامی</span>
          </div>
          <p className="text-sm text-text-secondary mb-4">شناسه ملی و نام شرکت از روزنامه رسمی و ثبت شرکت‌ها استعلام می‌شود.</p>

          {!establishmentDocument ? (
            <label className={`mt-2 flex flex-row items-center justify-between gap-2 border-2 border-dashed rounded-lg px-3 py-3 cursor-pointer hover:bg-gray-50 transition-colors ${errors.establishmentDocument ? "border-status-error" : "border-[#8fb0c4]"}`}>
              <span className="text-caption text-text-secondary text-right leading-tight">فایل را اینجا بیندازید · JPG / PNG / PDF · تا ۵ مگابایت</span>
              <span className="border border-[#457b9d] text-[#457b9d] px-4 py-1 rounded-md text-caption font-medium bg-white whitespace-nowrap">انتخاب فایل</span>
              <input type="file" className="hidden" accept=".jpg,.jpeg,.png,.pdf" onChange={(e) => handleFileChange(e, setEstablishmentDocument, "establishmentDocument", ["image/jpeg", "image/png", "application/pdf"], 5)} ref={establishmentDocRef} />
            </label>
          ) : (
            <div className="mt-2 flex flex-row items-center justify-between border border-border-decorative rounded-lg p-2 bg-gray-50 gap-2">
              <div className="flex flex-col overflow-hidden">
                <span className="text-label font-bold text-text-primary truncate">{establishmentDocument.name}</span>
                <span className="text-caption text-green-600 font-medium">✓ بارگذاری شد · {formatFileSize(establishmentDocument.size)}</span>
              </div>
              <div className="flex flex-row gap-1">
                <button type="button" onClick={() => establishmentDocRef.current?.click()} className="text-[#457b9d] text-caption font-bold hover:underline px-2 py-0.5 border border-[#457b9d] rounded-md whitespace-nowrap">جایگزینی</button>
                <button type="button" onClick={() => setEstablishmentDocument(null)} className="text-error text-caption font-bold hover:underline px-2 py-0.5 border border-error rounded-md whitespace-nowrap">حذف</button>
              </div>
              <input type="file" className="hidden" accept=".jpg,.jpeg,.png,.pdf" onChange={(e) => handleFileChange(e, setEstablishmentDocument, "establishmentDocument", ["image/jpeg", "image/png", "application/pdf"], 5)} ref={establishmentDocRef} />
            </div>
          )}
          {errors.establishmentDocument && <p className="text-error text-caption mt-1">{errors.establishmentDocument}</p>}
        </div>
      )}

      <div className={`relative p-4 rounded-xl border bg-white ${errors.nationalCard ? "border-status-error" : "border-[#b5c98a]"}`}>
        <div className="flex justify-between items-start mb-2">
          <h2 className="text-label font-bold" style={{ color: "#000000", fontFamily: "Vazirmatn, sans-serif" }}>
            {accountType === "legal" ? "صفحه اول شناسنامه نماینده" : "صفحه اول شناسنامه"}
          </h2>
          <span className="bg-[#eef3f8] text-[#315f86] text-[12px] font-medium px-3 py-1.5 rounded-md border border-info/15 leading-5 whitespace-nowrap">الزامی</span>
        </div>
        <p className="text-sm text-text-secondary mb-4">
          {accountType === "legal" 
            ? "نام و کد ملی نماینده با ثبت احوال و فهرست مدیران آگهی تطبیق داده می‌شود."
            : "نام و کد ملی با ثبت احوال و شماره‌ی همراه با شاهکار تطبیق داده می‌شود."}
        </p>

        {!nationalCard ? (
          <label className={`mt-2 flex flex-row items-center justify-between gap-2 border-2 border-dashed rounded-lg px-3 py-3 cursor-pointer hover:bg-gray-50 transition-colors ${errors.nationalCard ? "border-status-error" : "border-[#8fb0c4]"}`}>
            <span className="text-caption text-text-secondary text-right leading-tight">فایل را اینجا بیندازید · JPG / PNG / PDF · تا ۵ مگابایت</span>
            <span className="border border-[#457b9d] text-[#457b9d] px-4 py-1 rounded-md text-caption font-medium bg-white whitespace-nowrap">انتخاب فایل</span>
            <input type="file" className="hidden" accept=".jpg,.jpeg,.png,.pdf" onChange={(e) => handleFileChange(e, setNationalCard, "nationalCard", ["image/jpeg", "image/png", "application/pdf"], 5)} ref={nationalCardRef} />
          </label>
        ) : (
          <div className="mt-2 flex flex-row items-center justify-between border border-border-decorative rounded-lg p-2 bg-gray-50 gap-2">
            <div className="flex flex-col overflow-hidden">
              <span className="text-label font-bold text-text-primary truncate">{nationalCard.name}</span>
              <span className="text-caption text-green-600 font-medium">✓ بارگذاری شد · {formatFileSize(nationalCard.size)}</span>
            </div>
            <div className="flex flex-row gap-1">
              <button type="button" onClick={() => nationalCardRef.current?.click()} className="text-[#457b9d] text-caption font-bold hover:underline px-2 py-0.5 border border-[#457b9d] rounded-md whitespace-nowrap">جایگزینی</button>
              <button type="button" onClick={() => setNationalCard(null)} className="text-error text-caption font-bold hover:underline px-2 py-0.5 border border-error rounded-md whitespace-nowrap">حذف</button>
            </div>
            <input type="file" className="hidden" accept=".jpg,.jpeg,.png,.pdf" onChange={(e) => handleFileChange(e, setNationalCard, "nationalCard", ["image/jpeg", "image/png", "application/pdf"], 5)} ref={nationalCardRef} />
          </div>
        )}
        {errors.nationalCard && <p className="text-error text-caption mt-1">{errors.nationalCard}</p>}
      </div>

      <div className={`relative p-4 rounded-xl border bg-white ${errors.businessLicense ? "border-status-error" : "border-[#b5c98a]"}`}>
        <div className="flex justify-between items-start mb-2">
          <h2 className="text-label font-bold" style={{ color: "#000000", fontFamily: "Vazirmatn, sans-serif" }}>
            {accountType === "legal" ? "پروانه فعالیت" : "جواز کسب یا پروانه فعالیت"}
          </h2>
          <span className="bg-[#fbf4e5] text-[#795413] text-[12px] font-medium px-3 py-1 rounded-full whitespace-nowrap">مشروط</span>
        </div>
        <p className="text-sm text-text-secondary mb-4">
          {accountType === "legal"
            ? "فقط برای آموزشگاه و فعالیت‌های مجاز؛ از مرجع صادرکننده استعلام می‌شود."
            : "فقط برای کسب‌وکار دارای جواز؛ شماره‌ی جواز از سامانه‌ی اتحادیه استعلام می‌شود."}
        </p>

        {!businessLicense ? (
          <label className={`mt-2 flex flex-row items-center justify-between gap-2 border-2 border-dashed rounded-lg px-3 py-3 cursor-pointer hover:bg-gray-50 transition-colors ${errors.businessLicense ? "border-status-error" : "border-[#8fb0c4]"}`}>
            <span className="text-caption text-text-secondary text-right leading-tight">فایل را اینجا بیندازید · JPG / PNG / PDF · تا ۵ مگابایت</span>
            <span className="border border-[#457b9d] text-[#457b9d] px-4 py-1 rounded-md text-caption font-medium bg-white whitespace-nowrap">انتخاب فایل</span>
            <input type="file" className="hidden" accept=".jpg,.jpeg,.png,.pdf" onChange={(e) => handleFileChange(e, setBusinessLicense, "businessLicense", ["image/jpeg", "image/png", "application/pdf"], 5)} ref={businessLicenseRef} />
          </label>
        ) : (
          <div className="mt-2 flex flex-row items-center justify-between border border-border-decorative rounded-lg p-2 bg-gray-50 gap-2">
            <div className="flex flex-col overflow-hidden">
              <span className="text-label font-bold text-text-primary truncate">{businessLicense.name}</span>
              <span className="text-caption text-green-600 font-medium">✓ بارگذاری شد · {formatFileSize(businessLicense.size)}</span>
            </div>
            <div className="flex flex-row gap-1">
              <button type="button" onClick={() => businessLicenseRef.current?.click()} className="text-[#457b9d] text-caption font-bold hover:underline px-2 py-0.5 border border-[#457b9d] rounded-md whitespace-nowrap">جایگزینی</button>
              <button type="button" onClick={() => setBusinessLicense(null)} className="text-error text-caption font-bold hover:underline px-2 py-0.5 border border-error rounded-md whitespace-nowrap">حذف</button>
            </div>
            <input type="file" className="hidden" accept=".jpg,.jpeg,.png,.pdf" onChange={(e) => handleFileChange(e, setBusinessLicense, "businessLicense", ["image/jpeg", "image/png", "application/pdf"], 5)} ref={businessLicenseRef} />
          </div>
        )}
        {errors.businessLicense && <p className="text-error text-caption mt-1">{errors.businessLicense}</p>}
      </div>

      <div className="flex flex-col gap-4 mt-2">
        <h2 className="text-label font-bold" style={{ color: "#000000", fontFamily: "Vazirmatn, sans-serif" }}>
          {accountType === "legal" ? "ویدیوی تایید هویت نماینده" : "ویدیوی تایید هویت کارفرما"} <span className="text-status-error">*</span>
        </h2>
        <div className="bg-[#eef3f8] border border-[#d2d7dd] rounded-xl p-4 flex gap-3">
          <svg className="w-6 h-6 text-[#315f86] flex-shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"></path>
          </svg>
          <div className="text-label text-text-primary leading-relaxed">
            <span className="font-bold block mb-1 text-sm text-[#457b9d]">این جمله را واضح و با صدای بلند بگو</span>
            <span className="text-[13px] font-bold">
              {accountType === "legal" 
                ? `«من ${fullName}، نماینده‌ی مجاز شرکت، قوانین زدلنسر را می‌پذیرم و مسئول درستی اطلاعاتم هستم.»`
                : `«من ${fullName}، به‌عنوان کارفرما در زدلنسر، قوانین را می‌پذیرم و مسئول درستی اطلاعاتم هستم.»`}
            </span>
          </div>
        </div>

        <IdentityVideoCapture file={videoFile} onChange={handleVideoChange} error={errors.video} showLabel={false} minSeconds={5} allowWebmUpload={false} filePrefix="employer-identity" confirmed={isVideoConfirmed} onConfirm={handleConfirmVideo}/>
      </div>

      <AuthActions>
          <Button type="button" onClick={onBack} variant="secondary" fullWidth>
          بازگشت
        </Button>
          <Button type="submit" fullWidth>
          ادامه؛ اطلاعات حساب
        </Button>
        </AuthActions>

    </form>
  );
}