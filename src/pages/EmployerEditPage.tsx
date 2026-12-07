import { useEffect, useState, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { AuthLayout } from "@/components/features/Auth/EmployerAuthLayout";
import { useSignupOptions } from "@/hooks/useSignupOptions";
import { Calendar } from "@/components/ui/Calendar/Calendar";
import { VideoRecorder } from "@/components/features/Auth/Employer/VideoRecorder";
import { toPersianDigits } from "@/utils/toPersianDigits";
import { JALALI_MONTH_NAMES } from "@/utils/jalali";
import {
  getSignupForm,
  updateSignup,
  translateFieldIssueMessage,
  type SignupFormResponse,
} from "@/services/Auth/employerAuthService";

const ACTIVITY_OPTIONS = [
  "طراحی", "تولید محتوا", "برنامه‌ نویسی", "بازاریابی",
  "ترجمه", "آموزش", "حسابداری", "فروش", "مهندسی", "پشتیبانی"
];

const fieldLabelMap: Record<string, string> = {
  first_name: "نام",
  last_name: "نام خانوادگی",
  father_name: "نام پدر",
  national_code: "کد ملی",
  gender: "جنسیت",
  birth_date: "تاریخ تولد",
  province: "استان",
  city: "شهر",
  address: "نشانی",
  postal_code: "کد پستی",
  company_name: "نام شرکت",
  legal_entity_type: "نوع شخص حقوقی",
  company_national_id: "شناسه ملی",
  registration_number: "شماره ثبت",
  economic_code: "کد اقتصادی",
  representative_first_name: "نام نماینده",
  representative_last_name: "نام خانوادگی نماینده",
  representative_position: "سمت نماینده",
  representative_gender: "جنسیت نماینده",
  representative_national_code: "کد ملی نماینده",
  activities: "حوزه‌های فعالیت",
  business_name: "نام کسب‌وکار",
  business_activity: "حوزه فعالیت",
  website: "وب‌سایت",
  email: "ایمیل",
};

const fileLabelMap: Record<string, string> = {
  identity_document: "صفحه اول شناسنامه",
  establishment_document: "آگهی تاسیس یا روزنامه رسمی",
  business_license: "جواز کسب یا پروانه فعالیت",
  activity_license: "پروانه فعالیت",
  authorization_document: "وکالت‌نامه",
  verification_video: "ویدیوی تایید هویت",
};

type Step = 1 | 2 | 3;

const EDIT_DRAFT_DB = "noghteh-employer-edit-drafts";
const EDIT_DRAFT_STORE = "drafts";

const openEditDraftDb = (): Promise<IDBDatabase> => new Promise((resolve, reject) => {
  if (typeof indexedDB === "undefined") {
    reject(new Error("مرورگر از ذخیره‌سازی محلی فایل‌ها پشتیبانی نمی‌کند."));
    return;
  }
  const request = indexedDB.open(EDIT_DRAFT_DB, 1);
  request.onupgradeneeded = () => {
    const db = request.result;
    if (!db.objectStoreNames.contains(EDIT_DRAFT_STORE)) {
      db.createObjectStore(EDIT_DRAFT_STORE, { keyPath: "id" });
    }
  };
  request.onsuccess = () => resolve(request.result);
  request.onerror = () => reject(request.error);
});

const readEditDraftFiles = async (id: string): Promise<Record<string, File | null>> => {
  const db = await openEditDraftDb();
  return new Promise((resolve, reject) => {
    const request = db.transaction(EDIT_DRAFT_STORE, "readonly").objectStore(EDIT_DRAFT_STORE).get(id);
    request.onsuccess = () => {
      resolve((request.result?.files || {}) as Record<string, File | null>);
      db.close();
    };
    request.onerror = () => { db.close(); reject(request.error); };
  });
};

const saveEditDraftFiles = async (id: string, files: Record<string, File | null>) => {
  const db = await openEditDraftDb();
  return new Promise<void>((resolve, reject) => {
    const transaction = db.transaction(EDIT_DRAFT_STORE, "readwrite");
    transaction.objectStore(EDIT_DRAFT_STORE).put({ id, files });
    transaction.oncomplete = () => { db.close(); resolve(); };
    transaction.onerror = () => { db.close(); reject(transaction.error); };
    transaction.onabort = () => { db.close(); reject(transaction.error); };
  });
};

const deleteEditDraftFiles = async (id: string) => {
  const db = await openEditDraftDb();
  return new Promise<void>((resolve, reject) => {
    const transaction = db.transaction(EDIT_DRAFT_STORE, "readwrite");
    transaction.objectStore(EDIT_DRAFT_STORE).delete(id);
    transaction.oncomplete = () => { db.close(); resolve(); };
    transaction.onerror = () => { db.close(); reject(transaction.error); };
  });
};

export function EmployerEditPage() {
  const navigate = useNavigate();
  const accountType = (localStorage.getItem("employerAccountType") === "legal" ? "legal" : "real") as "real" | "legal";
  const { options, isLoading: isLoadingOptions } = useSignupOptions(accountType);

  const [formData, setFormData] = useState<SignupFormResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const [textFields, setTextFields] = useState<Record<string, any>>({});
  const [touchedCodeFields, setTouchedCodeFields] = useState<Record<string, boolean>>({});
  const [files, setFiles] = useState<Record<string, File | null>>({});
  const [removedExistingFiles, setRemovedExistingFiles] = useState<Record<string, boolean>>({});
  const [videoConfirmed, setVideoConfirmed] = useState(false);
  const [videoUrl, setVideoUrl] = useState<string | null>(null);

  const [isCalendarOpen, setIsCalendarOpen] = useState(false);
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);
  const [isRecorderOpen, setIsRecorderOpen] = useState(false);
  const [step, setStep] = useState<Step>(1);

  useEffect(() => {
    const scrollContainer = document.getElementById("auth-form-scroll");

    scrollContainer?.scrollTo({
      top: 0,
      behavior: "smooth",
    });
  }, [step]);

  const fileRefs = useRef<Record<string, HTMLInputElement | null>>({});
  const fieldIssues = formData?.field_issues || [];
  const issueMap = new Map(fieldIssues.map((i) => [i.field, i]));

  const getUnresolvedIssuesForStep = (stepToCheck: Step) => {
    if (!formData) return [];

    const textFieldKeys = [
      "first_name", "last_name", "father_name", "national_code", "gender",
      "birth_date", "birth_year", "birth_month", "birth_day",
      "province", "city", "address", "postal_code",
      "company_name", "legal_entity_type", "company_national_id",
      "registration_number", "economic_code",
      "representative_first_name", "representative_last_name",
      "representative_position", "representative_gender",
      "representative_national_code", "activities", "website",
      "business_name", "business_activity"
    ];
    const fileFieldKeys = [
      "identity_document", "establishment_document", "business_license",
      "activity_license", "authorization_document", "verification_video"
    ];

    const allowedFields = stepToCheck === 1 ? textFieldKeys : fileFieldKeys;

    return fieldIssues.filter((issue) => {
      const field = issue.field;
      if (!allowedFields.includes(field)) return false;

      if (fileFieldKeys.includes(field)) {
        if (field === "verification_video") {
          return !files.verification_video || !videoConfirmed;
        }
        return !files[field];
      }

      const originalData = formData.data || {};
      if (field === "birth_date") {
        const dateKeys = ["birth_year", "birth_month", "birth_day"];
        const dateChanged = dateKeys.some(
          (key) => JSON.stringify(textFields[key]) !== JSON.stringify(originalData[key])
        );
        const birthDateChanged =
          JSON.stringify(textFields.birth_date) !== JSON.stringify(originalData.birth_date);
        return !dateChanged && !birthDateChanged;
      }

      if (field in textFields) {
        return JSON.stringify(textFields[field]) === JSON.stringify(originalData[field]);
      }

      return true;
    });
  };

  const handleStepNavigation = (targetStep: Step) => {
    if (targetStep <= step) {
      setError(null);
      setStep(targetStep);
      return;
    }

    if (step <= 2 && targetStep > 2 && files.verification_video && !videoConfirmed) {
      setError("لطفاً ابتدا روی دکمهٔ «استفاده از این ویدیو» کلیک کنید.");
      return;
    }

    for (let stepToCheck = step; stepToCheck < targetStep; stepToCheck++) {
      const unresolved = getUnresolvedIssuesForStep(stepToCheck as Step);
      if (unresolved.length > 0) {
        setError(`هنوز ${unresolved.length} مورد نیازمند اصلاح در این مرحله باقی مانده است. لطفاً فیلدهای مشخص‌شده را اصلاح کنید.`);
        return;
      }
    }

    setError(null);
    setStep(targetStep);
  };

  useEffect(() => {
    const fetchForm = async () => {
      setLoading(true);
      setError(null);
      try {
        const data = await getSignupForm(accountType);
        const draftKey = `employer-edit-draft:${accountType}:${data.tracking_code}`;
        let cachedDraft: any = null;
        let cachedFiles: Record<string, File | null> = {};

        try {
          const rawDraft = localStorage.getItem(draftKey);
          cachedDraft = rawDraft ? JSON.parse(rawDraft) : null;
        } catch {
          localStorage.removeItem(draftKey);
        }

        try {
          cachedFiles = await readEditDraftFiles(draftKey);
        } catch {
          cachedFiles = {};
        }

        setTextFields({ ...(data.data || {}), ...(cachedDraft?.textFields || {}) });
        setTouchedCodeFields(cachedDraft?.touchedCodeFields || {});
        setFiles(cachedFiles);
        setStep([1, 2, 3].includes(cachedDraft?.step) ? cachedDraft.step : 1);
        setFormData(data);
        // فایل‌ها و تغییرات تأییدنشده از آخرین بازدید کاربر بازیابی می‌شوند.
      } catch (err: any) {
        if (err.response?.status === 401) {
          localStorage.removeItem("employerAccessToken");
          navigate("/employerlogin");
        } else {
          setError("خطا در دریافت اطلاعات فرم. لطفاً دوباره تلاش کنید.");
        }
      } finally {
        setLoading(false);
      }
    };
    fetchForm();
  }, [accountType, navigate]);


  const editDraftKey = formData
    ? `employer-edit-draft:${accountType}:${formData.tracking_code}`
    : null;

  useEffect(() => {
    if (!formData || !editDraftKey) return;
    const safeTextFields = Object.fromEntries(
      Object.entries(textFields).filter(([key]) => !["phone", "password", "confirm_password"].includes(key))
    );
    try {
      localStorage.setItem(editDraftKey, JSON.stringify({
        textFields: safeTextFields,
        touchedCodeFields,
        step,
        savedAt: new Date().toISOString(),
      }));
    } catch {
      setError("فضای ذخیره‌سازی موقت مرورگر کافی نیست؛ ممکن است تغییرات ذخیره نشوند.");
    }
  }, [formData, editDraftKey, textFields, touchedCodeFields, step]);

  useEffect(() => {
    if (!formData || !editDraftKey) return;
    saveEditDraftFiles(editDraftKey, files).catch(() => {
      setError("ذخیره موقت فایل‌ها انجام نشد. لطفاً قبل از خروج، فایل‌ها را دوباره بررسی کنید.");
    });
  }, [formData, editDraftKey, files]);

  useEffect(() => {
    const videoFile = files.verification_video;
    if (videoFile) {
      const url = URL.createObjectURL(videoFile);
      setVideoUrl(url);
      return () => URL.revokeObjectURL(url);
    }
    setVideoUrl(null);
  }, [files.verification_video]);

  const codeFields = ["national_code", "postal_code", ...(issueMap.has("representative_national_code") || textFields.representative_national_code ? ["representative_national_code"] : [])];

  const normalizeDigits = (value: string) => value
    .replace(/[۰-۹]/g, (digit) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(digit)))
    .replace(/[٠-٩]/g, (digit) => String("٠١٢٣٤٥٦٧٨٩".indexOf(digit)));

  const getCodeFieldError = (field: string, value: string) => {
    if (!value) return "این فیلد الزامی است.";
    if (/[^0-9۰-۹٠-٩]/.test(value)) return "فقط عدد مجاز است.";
    if (normalizeDigits(value).length !== 10) return "باید دقیقاً ۱۰ رقم باشد.";
    return "";
  };

  const codeFieldErrors = Object.fromEntries(
    codeFields.map((field) => [field, getCodeFieldError(field, String(textFields[field] ?? ""))])
  ) as Record<string, string>;

  const handleTextChange = (field: string, value: any) => {
    if (codeFields.includes(field)) {
      setTouchedCodeFields((prev) => ({ ...prev, [field]: true }));
    }
    setTextFields((prev) => ({ ...prev, [field]: value }));
  };
  const handleFileChange = (field: string, file: File | null) => {
    setFiles((prev) => ({ ...prev, [field]: file }));
    if (file) setRemovedExistingFiles((prev) => ({ ...prev, [field]: false }));
    if (field === "verification_video") setVideoConfirmed(false);
  };

  const handleDateSelect = (date: Date, jalali: any) => {
    setSelectedDate(date);
    setTextFields((prev) => ({ ...prev, birth_year: String(jalali.year), birth_month: String(jalali.month), birth_day: String(jalali.day) }));
    setIsCalendarOpen(false);
  };

  const handleActivityToggle = (activity: string) => {
    setTextFields((prev) => {
      const current = Array.isArray(prev.activities) ? prev.activities : [];
      return { ...prev, activities: current.includes(activity) ? current.filter((a: string) => a !== activity) : [...current, activity] };
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData) return;

    // اعتبارسنجی قبل از رفتن به مرحله بعد
    if (step < 3) {
      if (step === 2 && files.verification_video && !videoConfirmed) {
        setError("لطفاً ابتدا روی دکمهٔ «استفاده از این ویدیو» کلیک کنید.");
        return;
      }

      const unfilledIssues = getUnresolvedIssuesForStep(step);
      const invalidCodeFields = step === 1
        ? codeFields.filter((field) => codeFieldErrors[field])
        : [];

      if (invalidCodeFields.length > 0) {
        setTouchedCodeFields((prev) => ({
          ...prev,
          ...Object.fromEntries(invalidCodeFields.map((field) => [field, true])),
        }));
        setError("کد ملی و کد پستی باید فقط شامل ۱۰ رقم باشند.");
        return;
      }

      if (unfilledIssues.length > 0) {
        setError(`هنوز ${unfilledIssues.length} مورد نیازمند اصلاح در این مرحله باقی مانده است. لطفاً فیلدهای مشخص‌شده را اصلاح کنید.`);
        return;
      }

      setError(null);
      setStep((prev) => (prev + 1) as Step);
      return;
    }

    // مرحله ۳: ارسال نهایی
    const invalidCodeFields = codeFields.filter((field) => codeFieldErrors[field]);
    if (invalidCodeFields.length > 0) {
      setTouchedCodeFields((prev) => ({
        ...prev,
        ...Object.fromEntries(invalidCodeFields.map((field) => [field, true])),
      }));
      setStep(1);
      setError("کد ملی و کد پستی باید فقط شامل ۱۰ رقم باشند.");
      return;
    }

    setSubmitting(true);
    setError(null);
    try {
      const originalData = formData.data || {};
      const updatedData: Record<string, any> = {
        ...originalData,
        ...textFields,
      };

      codeFields.forEach((field) => {
        if (updatedData[field] !== undefined && updatedData[field] !== null) {
          updatedData[field] = normalizeDigits(String(updatedData[field]));
        }
      });

      const birthYear = textFields.birth_year ?? originalData.birth_year;
      const birthMonth = textFields.birth_month ?? originalData.birth_month;
      const birthDay = textFields.birth_day ?? originalData.birth_day;

      if (birthYear && birthMonth && birthDay) {
        updatedData.birth_date = [
          normalizeDigits(String(birthYear)),
          normalizeDigits(String(birthMonth)).padStart(2, "0"),
          normalizeDigits(String(birthDay)).padStart(2, "0"),
        ].join("/");
      }

      delete updatedData.birth_year;
      delete updatedData.birth_month;
      delete updatedData.birth_day;

      await updateSignup(accountType, formData.correction_attempts, updatedData, {
        identity_document: files.identity_document || null,
        business_license: files.business_license || null,
        verification_video: files.verification_video || null,
        establishment_document: files.establishment_document || null,
        activity_license: files.activity_license || null,
        authorization_document: files.authorization_document || null,
      });
      if (editDraftKey) {
        localStorage.removeItem(editDraftKey);
        try { await deleteEditDraftFiles(editDraftKey); } catch { /* پاک‌سازی کش در صورت خطای مرورگر */ }
      }
      navigate("/employer/status", { replace: true });
    } catch (err: any) {
      setError(err.response?.data?.message || "خطا در ارسال اصلاحات.");
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <AuthLayout activeTab="login" onTabChange={() => {}} userType="employer">
        <div className="w-full flex flex-col items-center justify-center py-20">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-action-primary mb-4"></div>
          <p className="text-text-secondary">در حال دریافت اطلاعات فرم...</p>
        </div>
      </AuthLayout>
    );
  }

  if (!formData) {
    return (
      <AuthLayout activeTab="login" onTabChange={() => {}} userType="employer">
        <div className="w-full flex flex-col items-center justify-center py-20 text-center">
          <p className="text-status-error font-bold mb-4">{error || "خطای ناشناخته"}</p>
          <Button onClick={() => window.location.reload()}>تلاش دوباره</Button>
          <Button variant="secondary" onClick={() => navigate("/employer/status")} className="mt-2">بازگشت به وضعیت</Button>
        </div>
      </AuthLayout>
    );
  }

  const isEditable = (field: string) => !["phone", "password", "confirm_password"].includes(field);
  const getActiveIssue = (field: string) => {
    const issue = issueMap.get(field);
    if (!issue) return undefined;

    const originalData = formData.data || {};
    if (field === "birth_date" || field === "birth_year" || field === "birth_month" || field === "birth_day") {
      const dateKeys = ["birth_year", "birth_month", "birth_day"];
      const dateChanged = dateKeys.some(
        (key) => JSON.stringify(textFields[key]) !== JSON.stringify(originalData[key])
      );
      const birthDateChanged = JSON.stringify(textFields.birth_date) !== JSON.stringify(originalData.birth_date);
      return dateChanged || birthDateChanged ? undefined : issue;
    }

    if (field in textFields && JSON.stringify(textFields[field]) !== JSON.stringify(originalData[field])) {
      return undefined;
    }

    return issue;
  };
  const hasIssue = (field: string) => Boolean(getActiveIssue(field));

  // ========== Text Field ==========
  const renderTextField = (fieldKey: string, label?: string, type: string = "text", placeholder?: string) => {
    const editable = isEditable(fieldKey);
    const value = textFields[fieldKey] ?? "";
    const issue = getActiveIssue(fieldKey);
    const codeError = codeFields.includes(fieldKey) && touchedCodeFields[fieldKey]
      ? codeFieldErrors[fieldKey]
      : "";
    const displayedError = codeFields.includes(fieldKey) && touchedCodeFields[fieldKey]
      ? codeError || undefined
      : issue ? translateFieldIssueMessage(issue.message) : undefined;

    return (
      <div key={fieldKey} className="flex flex-col gap-1.5 w-full">
        <label className="text-label text-text-primary font-medium">
          {label || fieldLabelMap[fieldKey] || fieldKey}
          {hasIssue(fieldKey) && <span className="text-caption text-[#991b1b] mr-1">(نیازمند اصلاح)</span>}
        </label>
        {editable ? (
          <Input
            label=""
            type={codeFields.includes(fieldKey) ? "text" : type}
            placeholder={placeholder}
            value={value}
            onChange={(e) => handleTextChange(fieldKey, e.target.value)}
            error={displayedError || undefined}
          />
        ) : (
          <div className={`w-full rounded-md border px-3 py-2 text-body text-text-secondary ${hasIssue(fieldKey) ? "border-status-error bg-red-50" : "border-[#e5e7eb] bg-gray-50"}`}>
            {value ? toPersianDigits(String(value)) : "---"}
          </div>
        )}
      </div>
    );
  };

  const renderGender = (fieldKey: string, label: string) => {
    const editable = isEditable(fieldKey);
    const value = textFields[fieldKey] ?? "female";
    const issue = getActiveIssue(fieldKey);

    return (
      <div className="flex flex-col gap-1.5 w-full">
        <label className="text-label text-text-primary font-medium">
          {label}
          {hasIssue(fieldKey) && <span className="text-caption text-[#991b1b] mr-1">(نیازمند اصلاح)</span>}
        </label>
        {editable ? (
          <div className="flex items-center gap-6 mt-1">
            <label className="flex items-center gap-2 cursor-pointer">
              <input type="radio" name={fieldKey} checked={value === "female"} onChange={() => handleTextChange(fieldKey, "female")} className="w-5 h-5 appearance-none rounded-full border-2 border-action-primary bg-white checked:bg-action-primary cursor-pointer" style={{ boxShadow: value === "female" ? "inset 0 0 0 3px white" : "none" }} />
              <span className="text-label text-text-primary">زن</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input type="radio" name={fieldKey} checked={value === "male"} onChange={() => handleTextChange(fieldKey, "male")} className="w-5 h-5 appearance-none rounded-full border-2 border-action-primary bg-white checked:bg-action-primary cursor-pointer" style={{ boxShadow: value === "male" ? "inset 0 0 0 3px white" : "none" }} />
              <span className="text-label text-text-primary">مرد</span>
            </label>
          </div>
        ) : (
          <div className={`w-full rounded-md border px-3 py-2 text-body text-text-secondary ${hasIssue(fieldKey) ? "border-status-error bg-red-50" : "border-[#e5e7eb] bg-gray-50"}`}>{value === "female" ? "زن" : "مرد"}</div>
        )}
        {issue && <p className="text-caption text-[#991b1b]">{translateFieldIssueMessage(issue.message)}</p>}
      </div>
    );
  };

  const renderBirthDate = () => {
    const editable = true;
    const issue = getActiveIssue("birth_date") || getActiveIssue("birth_year");
    const year = textFields.birth_year;
    const month = textFields.birth_month;
    const day = textFields.birth_day;
    const hasValue = year && month && day;

    return (
      <div className="flex flex-col gap-1.5 w-full relative">
        <label className="text-label text-text-primary font-medium">
          تاریخ تولد شمسی
          {issue && <span className="text-caption text-[#991b1b] mr-1">(نیازمند اصلاح)</span>}
        </label>
        {editable ? (
          <div className="relative">
            <button type="button" onClick={() => setIsCalendarOpen(!isCalendarOpen)} className={`w-full text-right rounded-md border px-3 py-2 bg-surface-card ${issue ? "border-status-error" : "border-[#457b9d]"}`}>
              {hasValue ? <span className="text-text-primary">{toPersianDigits(String(day))} {JALALI_MONTH_NAMES[parseInt(String(month)) - 1]} {toPersianDigits(String(year))}</span> : <span className="text-text-disabled">انتخاب تاریخ تولد...</span>}
            </button>
            {isCalendarOpen && (
              <div className="absolute top-full right-0 mt-2 w-[320px] max-h-[350px] overflow-y-auto bg-white border border-border-decorative rounded-xl shadow-lg z-50 p-2">
                <style>{`
                 .cal { width: 100%; font-family: inherit; }
                 .cal__header { display: flex; justify-content: space-between; align-items: center; padding: 0.5rem; border-bottom: 1px solid #e5e7eb; margin-bottom: 0.5rem; }
                 .cal__title { font-weight: bold; font-size: 0.9rem; }
                 .cal__nav { display: flex; align-items: center; justify-content: center; width: 2rem; height: 2rem; border-radius: 0.375rem; background: transparent; border: none; cursor: pointer; color: #374151; }
                 .cal__nav:hover { background: #f3f4f6; }
                 .cal__grid { display: grid; grid-template-columns: repeat(7, 1fr); gap: 2px; text-align: center; }
                 .cal__weekday { font-size: 0.75rem; color: #6b7280; padding: 0.25rem 0; }
                 .cal__cell { position: relative; display: flex; flex-direction: column; align-items: center; justify-content: flex-start; padding: 0.25rem; min-height: 2.5rem; border-radius: 0.375rem; }
                 .cal__cell:hover { background: #f9fafb; }
                 .cal__cell[data-selected="true"] { background: #e0f2fe; }
                 .cal__day { font-size: 0.85rem; font-weight: 500; color: #1f2937; background: transparent; border: none; cursor: pointer; width: 100%; height: 100%; display: flex; flex-direction: column; align-items: center; justify-content: flex-start; padding: 0; }
                 .cal__day-number { width: 1.75rem; height: 1.75rem; display: flex; align-items: center; justify-content: center; border-radius: 50%; }
                 .cal__day-number[data-today="true"] { background: #3b82f6; color: white; }
                 .cal__cell--blank { background: transparent; }
                 .cal__picker { padding: 0.5rem; }
                 .cal__picker-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 0.5rem; }
                 .cal__picker-item { padding: 0.5rem; font-size: 0.85rem; border-radius: 0.375rem; border: 1px solid transparent; background: #f3f4f6; cursor: pointer; color: #374151; }
                 .cal__picker-item:hover { background: #e5e7eb; }
                 .cal__picker-item[data-active="true"] { background: #3b82f6; color: white; }
                 .cal__legend { display: flex; gap: 0.5rem; font-size: 0.75rem; margin-bottom: 0.5rem; }
                 .cal__legend-item { display: flex; align-items: center; gap: 0.25rem; }
                 .cal__legend-dot { width: 0.5rem; height: 0.5rem; border-radius: 50%; }
               `}</style>
                <Calendar selectedDate={selectedDate} onSelectDate={handleDateSelect} yearRange={[1300, 1405]} dayPopup="none" />
              </div>
            )}
          </div>
        ) : (
          <div className={`w-full rounded-md border px-3 py-2 text-body text-text-secondary ${hasIssue("birth_date") ? "border-status-error bg-red-50" : "border-[#e5e7eb] bg-gray-50"}`}>
            {hasValue ? `${toPersianDigits(String(day))} ${JALALI_MONTH_NAMES[parseInt(String(month)) - 1]} ${toPersianDigits(String(year))}` : "---"}
          </div>
        )}
        {issue && <p className="text-caption text-[#991b1b]">{translateFieldIssueMessage(issue.message)}</p>}
      </div>
    );
  };

  // ========== File Card (هم‌شکل مدارک ساین‌آپ) ==========
  const renderFileCard = (fieldKey: string) => {
    const editable = isEditable(fieldKey);
    const file = files[fieldKey];
    const isVideo = fieldKey === "verification_video";
    const issue = file ? undefined : getActiveIssue(fieldKey);
    const label = fileLabelMap[fieldKey] || fieldKey;
    const documentUrls = (formData as any)?.document_urls || {};
    const existingFileAvailable = Boolean(documentUrls[fieldKey]) && !removedExistingFiles[fieldKey];
    // ویدیو: همان سه حالت ساین‌آپ (آپلود اولیه، پیش‌نمایش و تایید نهایی)
    if (file && isVideo && !videoConfirmed) {
      return (
        <div key={fieldKey} className={`relative border rounded-xl p-4 bg-white shadow-sm flex flex-col gap-4 ${issue ? "border-status-error" : "border-border-decorative"}`}>
          {videoUrl && (
            <div className="w-full rounded-lg overflow-hidden bg-black aspect-video flex items-center justify-center">
              <video src={videoUrl} controls className="w-full h-full object-contain">
                مرورگر شما از پخش این ویدیو پشتیبانی نمی‌کند.
              </video>
            </div>
          )}
          <div className="flex items-center justify-between">
            <div className="flex flex-col overflow-hidden">
              <span className="text-label font-bold text-text-primary truncate">{file.name}</span>
              <span className="text-caption text-green-600 font-medium">✓ بارگذاری شد · {formatFileSize(file.size)}</span>
            </div>
          </div>
          <div className="flex flex-row gap-2 justify-end mt-2">
            <button type="button" onClick={() => { setFiles((p) => ({ ...p, [fieldKey]: null })); setVideoConfirmed(false); if (fileRefs.current[fieldKey]) fileRefs.current[fieldKey]!.value = ""; }} className="text-red-500 text-label font-bold hover:underline px-4 py-1.5 border border-red-200 rounded-md w-auto">حذف</button>
            <button type="button" onClick={() => { setFiles((p) => ({ ...p, [fieldKey]: null })); setVideoConfirmed(false); if (fileRefs.current[fieldKey]) fileRefs.current[fieldKey]!.value = ""; }} className="text-[#457b9d] text-label font-bold hover:underline px-4 py-1.5 border border-[#457b9d] rounded-md w-auto">ضبط دوباره</button>
            <button type="button" onClick={() => setVideoConfirmed(true)} className="bg-action-primary text-white text-label font-bold px-4 py-1.5 rounded-md hover:bg-action-hover w-auto">استفاده از این ویدیو</button>
          </div>
          <input type="file" ref={(el) => { fileRefs.current[fieldKey] = el; }} onChange={(e) => handleFileChange(fieldKey, e.target.files?.[0] || null)} className="hidden" accept="video/mp4,video/quicktime,video/webm" />
        </div>
      );
    }

    if (file && isVideo && videoConfirmed) {
      return (
        <div key={fieldKey} className="relative border border-border-decorative rounded-xl p-4 bg-white shadow-sm flex flex-row items-center justify-between gap-3">
          <div className="flex items-center gap-3 flex-1 min-w-0">
            <div className="w-12 h-12 sm:w-16 sm:h-16 bg-black rounded-lg flex items-center justify-center flex-shrink-0">
              <svg className="w-6 h-6 sm:w-8 sm:h-8 text-white" fill="currentColor" viewBox="0 0 24 24"><path d="M8 5v14l11-7z"/></svg>
            </div>
            <div className="flex flex-col overflow-hidden min-w-0">
              <span className="text-label font-bold text-text-primary truncate">{file.name}</span>
              <div className="flex items-center gap-2 text-caption text-text-secondary mt-1"><span>✓ بارگذاری شد</span><span>·</span><span>{formatFileSize(file.size)}</span></div>
            </div>
          </div>
          <button type="button" onClick={() => { setFiles((p) => ({ ...p, [fieldKey]: null })); setVideoConfirmed(false); setRemovedExistingFiles((prev) => ({ ...prev, [fieldKey]: true })); if (fileRefs.current[fieldKey]) fileRefs.current[fieldKey]!.value = ""; }} className="text-[#457b9d] text-label font-bold px-3 py-1.5 sm:px-4 sm:py-2 border border-[#457b9d] rounded-md hover:bg-surface-hover transition-colors whitespace-nowrap flex-shrink-0 text-xs sm:text-sm">جایگزینی ویدیو</button>
          <input type="file" ref={(el) => { fileRefs.current[fieldKey] = el; }} onChange={(e) => handleFileChange(fieldKey, e.target.files?.[0] || null)} className="hidden" accept="video/mp4,video/quicktime,video/webm" />
        </div>
      );
    }

    // فایل جدید انتخاب شده: دقیقاً مانند حالت بارگذاری‌شده در ساین‌آپ
    if (file) {
      return (
        <div key={fieldKey} className="relative p-4 rounded-xl border bg-white border-[#b5c98a]">
          <div className="flex justify-between items-start mb-2">
            <h2 className="text-label font-bold" style={{ color: "#000000", fontFamily: "Vazirmatn, sans-serif" }}>{label}</h2>
            <span className="bg-[#eef3f8] text-[#315f86] text-[12px] font-medium px-3 py-1 rounded-full whitespace-nowrap">بارگذاری شد</span>
          </div>
          <div className="mt-2 flex flex-row items-center justify-between border border-border-decorative rounded-lg p-2 bg-gray-50 gap-2">
            <div className="flex flex-col overflow-hidden">
              <span className="text-label font-bold text-text-primary truncate">{file.name}</span>
              <span className="text-caption text-green-600 font-medium">✓ بارگذاری شد · {formatFileSize(file.size)}</span>
            </div>
            <div className="flex flex-row gap-1">
              <button type="button" onClick={() => fileRefs.current[fieldKey]?.click()} className="text-[#457b9d] text-caption font-bold hover:underline px-2 py-0.5 border border-[#457b9d] rounded-md whitespace-nowrap">جایگزینی</button>
              <button type="button" onClick={() => { setFiles((p) => ({ ...p, [fieldKey]: null })); if (fileRefs.current[fieldKey]) fileRefs.current[fieldKey]!.value = ""; }} className="text-red-500 text-caption font-bold hover:underline px-2 py-0.5 border border-red-200 rounded-md whitespace-nowrap">حذف</button>
            </div>
            <input type="file" ref={(el) => { fileRefs.current[fieldKey] = el; }} onChange={(e) => handleFileChange(fieldKey, e.target.files?.[0] || null)} className="hidden" accept={isVideo ? "video/mp4,video/quicktime,video/webm" : ".jpg,.jpeg,.png,.pdf"} />
          </div>
        </div>
      );
    }

    // فایل قبلی بدون دریافت محتوای آن، به شکل کارت بارگذاری‌شده نمایش داده می‌شود.
    if (!file && editable && existingFileAvailable) {
      if (isVideo) {
        return (
          <div key={fieldKey} className={`relative border rounded-xl p-4 bg-white shadow-sm flex flex-col gap-2 ${issue ? "border-status-error" : "border-border-decorative"}`}>
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 flex-1 min-w-0">
                <div className="w-12 h-12 sm:w-16 sm:h-16 bg-black rounded-lg flex items-center justify-center flex-shrink-0">
                  <svg className="w-6 h-6 sm:w-8 sm:h-8 text-white" fill="currentColor" viewBox="0 0 24 24"><path d="M8 5v14l11-7z"/></svg>
                </div>
                <div className="flex flex-col overflow-hidden min-w-0">
                  <span className="text-label font-bold text-text-primary truncate">فایل ویدیوی قبلی</span>
                  <div className="flex items-center gap-2 text-caption text-text-secondary mt-1"><span className={issue ? "text-[#991b1b]" : "text-green-600"}>{issue ? "نیازمند اصلاح" : "✓ بارگذاری شد"}</span></div>
                </div>
              </div>
              {issue && <span className="bg-[#fee2e2] text-[#991b1b] text-[12px] font-medium px-3 py-1 rounded-full whitespace-nowrap flex-shrink-0">نیازمند اصلاح</span>}
              <button type="button" onClick={() => { setRemovedExistingFiles((prev) => ({ ...prev, [fieldKey]: true })); setVideoConfirmed(false); if (fileRefs.current[fieldKey]) fileRefs.current[fieldKey]!.value = ""; }} className="text-[#457b9d] text-label font-bold px-3 py-1.5 sm:px-4 sm:py-2 border border-[#457b9d] rounded-md hover:bg-surface-hover transition-colors whitespace-nowrap flex-shrink-0 text-xs sm:text-sm">جایگزینی ویدیو</button>
            </div>
            {issue && <p className="block m-0 text-caption text-[#991b1b]">{translateFieldIssueMessage(issue.message)}</p>}
            <input type="file" ref={(el) => { fileRefs.current[fieldKey] = el; }} onChange={(e) => handleFileChange(fieldKey, e.target.files?.[0] || null)} className="hidden" accept="video/mp4,video/quicktime,video/webm" />
          </div>
        );
      }
      return (
        <div key={fieldKey} className={`relative p-4 rounded-xl border bg-white shadow-sm ${issue ? "border-status-error" : "border-[#b5c98a]"}`}>
          <div className="flex justify-between items-start mb-2">
            <h2 className="text-label font-bold" style={{ color: "#000000", fontFamily: "Vazirmatn, sans-serif" }}>{label}</h2>
            <span className={`text-[12px] font-medium px-3 py-1 rounded-full whitespace-nowrap ${issue ? "bg-[#fee2e2] text-[#991b1b]" : "bg-[#eef3f8] text-[#315f86]"}`}>
              {issue ? "نیازمند اصلاح" : "بارگذاری شد"}
            </span>
          </div>
          <div className="mt-2 flex flex-row items-center justify-between border border-border-decorative rounded-lg p-2 bg-gray-50 gap-2">
            <div className="flex flex-col overflow-hidden">
              <span className="text-label font-bold text-text-primary truncate">فایل قبلی بارگذاری‌شده</span>
              <span className="text-caption text-green-600 font-medium">✓ فایل ثبت‌شده</span>
            </div>
            <div className="flex flex-row gap-1">
              <button type="button" onClick={() => fileRefs.current[fieldKey]?.click()} className="text-[#457b9d] text-caption font-bold hover:underline px-2 py-0.5 border border-[#457b9d] rounded-md whitespace-nowrap">جایگزینی</button>
              <button type="button" onClick={() => { setRemovedExistingFiles((prev) => ({ ...prev, [fieldKey]: true })); if (fileRefs.current[fieldKey]) fileRefs.current[fieldKey]!.value = ""; }} className="text-red-500 text-caption font-bold hover:underline px-2 py-0.5 border border-red-200 rounded-md whitespace-nowrap">حذف</button>
            </div>
            <input type="file" ref={(el) => { fileRefs.current[fieldKey] = el; }} onChange={(e) => handleFileChange(fieldKey, e.target.files?.[0] || null)} className="hidden" accept=".jpg,.jpeg,.png,.pdf" />
          </div>
          {issue && <p className="block m-0 mt-2 text-caption text-[#991b1b]">{translateFieldIssueMessage(issue.message)}</p>}
        </div>
      );
    }

    // فایل جدید هنوز انتخاب نشده: همان نوار آپلود ساین‌آپ، با حالت خطا و رنگ قرمز
    if (editable) {
      return (
        <div key={fieldKey} className={`relative p-4 rounded-xl border bg-white ${issue ? "border-status-error" : "border-border-decorative"}`}>
          <div className="flex justify-between items-start mb-2">
            <h2 className="text-label font-bold" style={{ color: "#000000", fontFamily: "Vazirmatn, sans-serif" }}>{label}</h2>
            {issue ? <span className="bg-[#fee2e2] text-[#991b1b] text-[12px] font-medium px-3 py-1 rounded-full whitespace-nowrap">نیازمند اصلاح</span> : <span className="bg-[#eef3f8] text-[#315f86] text-[12px] font-medium px-3 py-1 rounded-full whitespace-nowrap">قابل ویرایش</span>}
          </div>
          {isVideo ? (
            <>
              <div className="bg-[#eef3f8] border border-[#d2d7dd] rounded-xl p-4 flex gap-3 mt-3">
                <svg className="w-6 h-6 text-[#315f86] flex-shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"></path></svg>
                <div className="text-label text-text-primary leading-relaxed">
                  <span className="font-bold block mb-1 text-sm text-[#457b9d]">این جمله را واضح و با صدای بلند بگو</span>
                  <span className="text-[13px] font-bold">
                    {accountType === "legal"
                      ? `«من ${localStorage.getItem("employerFullName") || `${textFields.representative_first_name || ""} ${textFields.representative_last_name || ""}`.trim()}، نماینده‌ی مجاز شرکت، قوانین زدلنسر را می‌پذیرم و مسئول درستی اطلاعاتم هستم.»`
                      : `«من ${localStorage.getItem("employerFullName") || `${textFields.first_name || ""} ${textFields.last_name || ""}`.trim()}، به‌عنوان کارفرما در زدلنسر، قوانین را می‌پذیرم و مسئول درستی اطلاعاتم هستم.»`}
                  </span>
                  <p className="text-sm text-text-secondary mt-1">ویدیو فقط برای بررسی هویت استفاده می‌شود و عمومی نیست.</p>
                </div>
              </div>
              <div className="mt-3 flex flex-col gap-4">
                <div className={`relative border rounded-xl p-4 bg-white shadow-sm ${issue ? "border-status-error" : "border-border-decorative"}`}>
                  <div className={`border-2 border-dashed rounded-lg p-6 flex flex-col items-center justify-center bg-gray-50/30 mb-4 ${issue ? "border-status-error" : "border-[#cbd5e1]"}`}>
                    <div className="w-12 h-12 bg-[#eef3f8] rounded-full flex items-center justify-center shadow-sm mb-3">
                      <svg className="w-7 h-7 text-[#457b9d]" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z"></path></svg>
                    </div>
                    <p className="text-label font-bold text-text-primary mb-1 text-center">ضبط کن یا فایل ویدیو را اینجا بینداز</p>
                    <p className="text-caption text-text-secondary text-center">فرمت مجاز: MP4 یا MOV · بین ۵ تا ۲۰ ثانیه · حداکثر ۵۰ مگابایت</p>
                  </div>
                  <div className="flex flex-col sm:flex-row gap-3 w-full">
                    <label className="flex-1 w-full">
                      <span className="w-full border border-[#457b9d] text-[#457b9d] bg-white hover:bg-surface-hover h-[42px] rounded-md text-sm font-bold transition-colors flex items-center justify-center cursor-pointer">آپلود فایل ویدیو</span>
                      <input type="file" ref={(el) => { fileRefs.current[fieldKey] = el; }} onChange={(e) => handleFileChange(fieldKey, e.target.files?.[0] || null)} className="hidden" accept="video/mp4,video/quicktime,video/webm" />
                    </label>
                    <Button type="button" onClick={() => setIsRecorderOpen(true)} className="flex-1 w-full h-[42px] bg-action-primary hover:bg-action-hover text-white py-0 rounded-md text-sm font-bold">ضبط با دوربین</Button>
                  </div>
                </div>
                {issue && <p className="block m-0 text-caption text-[#991b1b]">{translateFieldIssueMessage(issue.message)}</p>}
              </div>
              <p className="text-sm text-text-secondary mt-3">فرمت مجاز: MP4 یا MOV · بین ۵ تا ۲۰ ثانیه · حداکثر ۵۰ مگابایت</p>
              <p className="text-sm text-text-secondary mt-4">ویدیو فقط برای بررسی هویت استفاده می‌شود و عمومی نیست.</p>
            </>
          ) : (
            <div className="mt-2 flex flex-col gap-4">
              <label className={`flex flex-row items-center justify-between gap-2 border-2 border-dashed rounded-lg px-3 py-3 cursor-pointer hover:bg-gray-50 transition-colors ${issue ? "border-status-error" : "border-[#cbd5e1]"}`}>
                <span className="text-caption text-text-secondary text-right leading-tight">فایل را اینجا بیندازید · JPG / PNG / PDF · تا ۵ مگابایت</span>
                <span className="border border-[#457b9d] text-[#457b9d] px-4 py-1 rounded-md text-caption font-medium bg-white whitespace-nowrap">انتخاب فایل</span>
                <input type="file" ref={(el) => { fileRefs.current[fieldKey] = el; }} onChange={(e) => handleFileChange(fieldKey, e.target.files?.[0] || null)} className="hidden" accept=".jpg,.jpeg,.png,.pdf" />
              </label>
              {issue && <p className="block m-0 text-caption text-[#991b1b]">{translateFieldIssueMessage(issue.message)}</p>}
            </div>
          )}
        </div>
      );
    }

    // فیلدی که نیاز به اصلاح ندارد؛ بدون دریافت یا نمایش فایل قبلی از بک‌اند
    return (
      <div key={fieldKey} className="relative p-4 rounded-xl border bg-white border-[#b5c98a]">
        <div className="flex justify-between items-start mb-2">
          <h2 className="text-label font-bold" style={{ color: "#000000", fontFamily: "Vazirmatn, sans-serif" }}>{label}</h2>
          <span className="bg-[#d1fae5] text-[#065f46] text-[12px] font-medium px-3 py-1 rounded-full whitespace-nowrap">ثبت شد</span>
        </div>
        <p className="text-sm text-text-secondary mt-2">ثبت شده است.</p>
      </div>
    );
  };

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return "0 بایت";
    const k = 1024;
    const sizes = ["بایت", "کیلوبایت", "مگابایت"];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + " " + sizes[i];
  };

  const fileFields = accountType === "legal"
    ? ["establishment_document", "identity_document", "business_license", "activity_license", "authorization_document", "verification_video"]
    : ["identity_document", "business_license", "verification_video"];

  const steps = [
    { key: 1, label: "اطلاعات هویتی" },
    { key: 2, label: "مدارک" },
    { key: 3, label: "حساب کاربری" },
  ];

  return (
    <AuthLayout activeTab="login" onTabChange={() => {}} userType="employer">
      <div className="w-full text-right font-vazirmatn pb-12" dir="rtl">
        <div className="flex items-center justify-between w-full border-b border-border-decorative pt-3 pb-3 mb-2 text-[13px] font-medium text-text-secondary">
          <div>نوع کارفرما</div>
          {steps.map((s) => (
            <button key={s.key} type="button" onClick={() => handleStepNavigation(s.key as Step)} className={`pb-4 -mb-3.5 ${step === s.key ? "text-text-primary border-b-2 border-action-primary" : "text-text-secondary"}`}>{s.label}</button>
          ))}
          <div>پایان</div>
        </div>

        <div className="flex justify-between items-start mb-4 mt-4">
          <div className="flex flex-col text-sm text-text-secondary gap-1">
            <span>کد رهگیری: <span className="font-bold text-text-primary" dir="ltr">{formData.tracking_code}</span></span>
          </div>
          <span className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm font-bold bg-[#fee2e2] text-[#991b1b]">
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M12 9v2m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" strokeWidth="2" strokeLinecap="round" /></svg>
            نیازمند اصلاح
          </span>
        </div>

        <div className="mb-4">
          <h1 style={{ fontFamily: "Vazirmatn", fontSize: "24px", fontWeight: "bold", color: "#262321", marginBottom: "8px" }}>{fieldIssues.length} مورد از اطلاعاتت نیاز به اصلاح دارد</h1>
          <p className="text-sm text-text-secondary leading-relaxed">ادمین فیلدهای زیر را نپذیرفته است. فیلدهای قرمز را اصلاح کنید و دوباره ارسال کنید.</p>
        </div>

        <div className="bg-[#fef3c7] border border-[#fcd34d] rounded-lg p-3 mb-4 flex justify-between items-center">
          <span className="text-sm text-[#92400e] font-medium">فرصت‌های اصلاح پرونده</span>
          <span className="text-sm text-[#92400e]">{formData.correction_attempts} از {formData.max_corrections} (باقی‌مانده: {formData.corrections_remaining})</span>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-5">
          {step === 1 && accountType === "real" && (
            <>
              <p style={{ fontFamily: "Vazirmatn", fontSize: "16px", fontWeight: "bold", color: "#1d3557" }} className="mb-2">هویت فردی</p>
              <div className="grid grid-cols-2 gap-4">{renderTextField("first_name")}{renderTextField("last_name")}</div>
              <div className="grid grid-cols-2 gap-4">{renderTextField("father_name")}{renderTextField("national_code")}</div>
              {renderGender("gender", "جنسیت")}
              {renderBirthDate()}

              <p style={{ fontFamily: "Vazirmatn", fontSize: "16px", fontWeight: "bold", color: "#1d3557" }} className="mb-2 mt-2">نشانی محل سکونت</p>
              <div className="grid grid-cols-2 gap-4">
                <div className="flex flex-col gap-1.5">
                  <label className="text-label text-text-primary font-medium">استان {hasIssue("province") && <span className="text-caption text-[#991b1b] mr-1">(نیازمند اصلاح)</span>}</label>
                  {isEditable("province") ? (
                    <select value={textFields.province || ""} onChange={(e) => { handleTextChange("province", e.target.value); handleTextChange("city", ""); }} className={`w-full appearance-none rounded-md border py-2 pr-3 pl-10 bg-white bg-no-repeat ${hasIssue("province") ? "border-status-error" : "border-[#457b9d]"}`} style={{ backgroundImage: "url('data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 width=%2220%22 height=%2220%22 viewBox=%220 0 24 24%22 fill=%22none%22 stroke=%22%23457b9d%22 stroke-width=%222%22 stroke-linecap=%22round%22 stroke-linejoin=%22round%22%3E%3Cpath d=%22m6 9 6 6 6-6%22/%3E%3C/svg%3E')", backgroundPosition: "left 12px center", backgroundSize: "16px 16px" }} disabled={isLoadingOptions}>
                      <option value="">انتخاب کنید</option>
                      {options?.provinces?.map((p: string) => <option key={p} value={p}>{p}</option>)}
                    </select>
                  ) : (
                    <div className={`w-full rounded-md border px-3 py-2 text-body text-text-secondary ${hasIssue("province") ? "border-status-error bg-red-50" : "border-[#e5e7eb] bg-gray-50"}`}>{textFields.province || "---"}</div>
                  )}
                </div>
                <div className="flex flex-col gap-1.5">
                  <label className="text-label text-text-primary font-medium">شهر {hasIssue("city") && <span className="text-caption text-[#991b1b] mr-1">(نیازمند اصلاح)</span>}</label>
                  {isEditable("city") ? (
                    <select value={textFields.city || ""} onChange={(e) => handleTextChange("city", e.target.value)} className={`w-full appearance-none rounded-md border py-2 pr-3 pl-10 bg-white bg-no-repeat ${hasIssue("city") ? "border-status-error" : "border-[#457b9d]"}`} style={{ backgroundImage: "url('data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 width=%2220%22 height=%2220%22 viewBox=%220 0 24 24%22 fill=%22none%22 stroke=%22%23457b9d%22 stroke-width=%222%22 stroke-linecap=%22round%22 stroke-linejoin=%22round%22%3E%3Cpath d=%22m6 9 6 6 6-6%22/%3E%3C/svg%3E')", backgroundPosition: "left 12px center", backgroundSize: "18px 18px" }} disabled={!textFields.province || isLoadingOptions}>
                      <option value="">انتخاب کنید</option>
                      {textFields.province && options?.cities_by_province?.[textFields.province]?.map((c: string) => <option key={c} value={c}>{c}</option>)}
                    </select>
                  ) : (
                    <div className={`w-full rounded-md border px-3 py-2 text-body text-text-secondary ${hasIssue("city") ? "border-status-error bg-red-50" : "border-[#e5e7eb] bg-gray-50"}`}>{textFields.city || "---"}</div>
                  )}
                </div>
              </div>
              {renderTextField("address")}
              {renderTextField("postal_code")}

              <p style={{ fontFamily: "Vazirmatn", fontSize: "16px", fontWeight: "bold", color: "#1d3557" }} className="mb-2 mt-2">کسب‌وکار (اختیاری)</p>
              {renderTextField("business_name")}
              {renderTextField("business_activity")}
              {renderTextField("website")}
            </>
          )}

          {step === 1 && accountType === "legal" && (
            <>
              <p style={{ fontFamily: "Vazirmatn", fontSize: "16px", fontWeight: "bold", color: "#1d3557" }} className="mb-2">اطلاعات شخص حقوقی</p>
              <div className="grid grid-cols-2 gap-4">
                {renderTextField("company_name")}
                <div className="flex flex-col gap-1.5">
                  <label className="text-label text-text-primary font-medium">نوع شخص حقوقی {hasIssue("legal_entity_type") && <span className="text-caption text-[#991b1b] mr-1">(نیازمند اصلاح)</span>}</label>
                  {isEditable("legal_entity_type") ? (
                    <select value={textFields.legal_entity_type || ""} onChange={(e) => handleTextChange("legal_entity_type", e.target.value)} className={`w-full rounded-md border px-3 py-2 bg-white ${hasIssue("legal_entity_type") ? "border-status-error" : "border-[#457b9d]"}`}>
                      <option value="limited_liability">مسئولیت محدود</option><option value="private_joint_stock">سهامی خاص</option><option value="public_joint_stock">سهامی عام</option><option value="cooperative">تعاونی</option><option value="institution">مؤسسه</option><option value="organization">سازمان</option>
                    </select>
                  ) : (
                    <div className={`w-full rounded-md border px-3 py-2 text-body text-text-secondary ${hasIssue("legal_entity_type") ? "border-status-error bg-red-50" : "border-[#e5e7eb] bg-gray-50"}`}>{textFields.legal_entity_type || "---"}</div>
                  )}
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">{renderTextField("company_national_id")}{renderTextField("registration_number")}</div>
              {renderTextField("economic_code")}

              <p style={{ fontFamily: "Vazirmatn", fontSize: "16px", fontWeight: "bold", color: "#1d3557" }} className="mb-2 mt-2">نشانی قانونی</p>
              <div className="grid grid-cols-2 gap-4">
                <div className="flex flex-col gap-1.5">
                  <label className="text-label text-text-primary font-medium">استان {hasIssue("province") && <span className="text-caption text-[#991b1b] mr-1">(نیازمند اصلاح)</span>}</label>
                  {isEditable("province") ? (
                    <select value={textFields.province || ""} onChange={(e) => { handleTextChange("province", e.target.value); handleTextChange("city", ""); }} className={`w-full appearance-none rounded-md border py-2 pr-3 pl-10 bg-white bg-no-repeat ${hasIssue("province") ? "border-status-error" : "border-[#457b9d]"}`} style={{ backgroundImage: "url('data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 width=%2220%22 height=%2220%22 viewBox=%220 0 24 24%22 fill=%22none%22 stroke=%22%23457b9d%22 stroke-width=%222%22 stroke-linecap=%22round%22 stroke-linejoin=%22round%22%3E%3Cpath d=%22m6 9 6 6 6-6%22/%3E%3C/svg%3E')", backgroundPosition: "left 12px center", backgroundSize: "16px 16px" }} disabled={isLoadingOptions}>
                      <option value="">انتخاب کنید</option>
                      {options?.provinces?.map((p: string) => <option key={p} value={p}>{p}</option>)}
                    </select>
                  ) : (
                    <div className={`w-full rounded-md border px-3 py-2 text-body text-text-secondary ${hasIssue("province") ? "border-status-error bg-red-50" : "border-[#e5e7eb] bg-gray-50"}`}>{textFields.province || "---"}</div>
                  )}
                </div>
                <div className="flex flex-col gap-1.5">
                  <label className="text-label text-text-primary font-medium">شهر {hasIssue("city") && <span className="text-caption text-[#991b1b] mr-1">(نیازمند اصلاح)</span>}</label>
                  {isEditable("city") ? (
                    <select value={textFields.city || ""} onChange={(e) => handleTextChange("city", e.target.value)} className={`w-full appearance-none rounded-md border py-2 pr-3 pl-10 bg-white bg-no-repeat ${hasIssue("city") ? "border-status-error" : "border-[#457b9d]"}`} style={{ backgroundImage: "url('data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 width=%2220%22 height=%2220%22 viewBox=%220 0 24 24%22 fill=%22none%22 stroke=%22%23457b9d%22 stroke-width=%222%22 stroke-linecap=%22round%22 stroke-linejoin=%22round%22%3E%3Cpath d=%22m6 9 6 6 6-6%22/%3E%3C/svg%3E')", backgroundPosition: "left 12px center", backgroundSize: "18px 18px" }} disabled={!textFields.province || isLoadingOptions}>
                      <option value="">انتخاب کنید</option>
                      {textFields.province && options?.cities_by_province?.[textFields.province]?.map((c: string) => <option key={c} value={c}>{c}</option>)}
                    </select>
                  ) : (
                    <div className={`w-full rounded-md border px-3 py-2 text-body text-text-secondary ${hasIssue("city") ? "border-status-error bg-red-50" : "border-[#e5e7eb] bg-gray-50"}`}>{textFields.city || "---"}</div>
                  )}
                </div>
              </div>
              {renderTextField("address")}
              {renderTextField("postal_code")}

              <p style={{ fontFamily: "Vazirmatn", fontSize: "16px", fontWeight: "bold", color: "#1d3557" }} className="mb-2 mt-2">نماینده مجاز</p>
              <div className="grid grid-cols-2 gap-4">{renderTextField("representative_first_name")}{renderTextField("representative_last_name")}</div>
              <div className="grid grid-cols-2 gap-4">
                <div className="flex flex-col gap-1.5">
                  <label className="text-label text-text-primary font-medium">سمت نماینده {hasIssue("representative_position") && <span className="text-caption text-[#991b1b] mr-1">(نیازمند اصلاح)</span>}</label>
                  {isEditable("representative_position") ? (
                    <select value={textFields.representative_position || ""} onChange={(e) => handleTextChange("representative_position", e.target.value)} className={`w-full rounded-md border px-3 py-2 bg-white ${hasIssue("representative_position") ? "border-status-error" : "border-[#457b9d]"}`}>
                      <option value="ceo">مدیرعامل</option><option value="authorized_signatory">عضو هیئت‌مدیره</option><option value="attorney">وکیل</option>
                    </select>
                  ) : (
                    <div className={`w-full rounded-md border px-3 py-2 text-body text-text-secondary ${hasIssue("representative_position") ? "border-status-error bg-red-50" : "border-[#e5e7eb] bg-gray-50"}`}>{textFields.representative_position || "---"}</div>
                  )}
                </div>
                {renderGender("representative_gender", "جنسیت نماینده")}
              </div>
              {renderTextField("representative_national_code")}

              <p style={{ fontFamily: "Vazirmatn", fontSize: "16px", fontWeight: "bold", color: "#1d3557" }} className="mb-2 mt-2">حوزه فعالیت</p>
              <div className="flex flex-col gap-2">
                <label className="text-label text-text-primary font-medium">حوزه‌های فعالیت {hasIssue("activities") && <span className="text-caption text-[#991b1b] mr-1">(نیازمند اصلاح)</span>}</label>
                {isEditable("activities") ? (
                  <>
                    <select value="" onChange={(e) => { if (e.target.value) handleActivityToggle(e.target.value); }} className={`w-full rounded-md border px-3 py-2 bg-white ${hasIssue("activities") ? "border-status-error" : "border-[#457b9d]"}`}>
                      <option value="" disabled>انتخاب کنید...</option>
                      {ACTIVITY_OPTIONS.map((activity) => <option key={activity} value={activity} disabled={Array.isArray(textFields.activities) && textFields.activities.includes(activity)}>{activity}</option>)}
                    </select>
                    {Array.isArray(textFields.activities) && textFields.activities.length > 0 && (
                      <div className="flex flex-wrap gap-2 mt-1">
                        {textFields.activities.map((activity: string) => (
                          <div key={activity} className="flex items-center gap-1.5 bg-blue-50 text-blue-700 border border-blue-200 px-3 py-1 rounded-full text-sm font-medium">
                            <span>{activity}</span>
                            <button type="button" onClick={() => handleActivityToggle(activity)} className="hover:text-red-500"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg></button>
                          </div>
                        ))}
                      </div>
                    )}
                  </>
                ) : (
                  <div className={`w-full rounded-md border px-3 py-2 text-body text-text-secondary ${hasIssue("activities") ? "border-status-error bg-red-50" : "border-[#e5e7eb] bg-gray-50"}`}>{Array.isArray(textFields.activities) && textFields.activities.length > 0 ? textFields.activities.join("، ") : "---"}</div>
                )}
              </div>
              {renderTextField("website")}
            </>
          )}

          {step === 2 && (
            <>
              <p style={{ fontFamily: "Vazirmatn", fontSize: "16px", fontWeight: "bold", color: "#1d3557" }} className="mb-2">مدارک و ویدیو</p>
              {fileFields.map((fk) => renderFileCard(fk))}
            </>
          )}

          {step === 3 && (
            <>
              <p style={{ fontFamily: "Vazirmatn", fontSize: "16px", fontWeight: "bold", color: "#1d3557" }} className="mb-2">اطلاعات حساب کاربری</p>
              <div className="grid grid-cols-2 gap-4 items-end">
                <div className="flex flex-col gap-1.5 w-full">
                  <label className="text-label text-text-primary font-medium h-5">شماره همراه (غیرقابل ویرایش)</label>
                  <div className="w-full h-[42px] rounded-md border border-[#e5e7eb] bg-gray-50 px-3 py-2 text-body text-text-secondary flex items-center">
                    {toPersianDigits(String(formData.data?.phone || "---"))}
                  </div>
                </div>
                <div className="flex flex-col gap-1.5 w-full">
                  {renderTextField("email")}
                </div>
              </div>
            </>
          )}

          {error && <p className="text-status-error text-label font-medium">{error}</p>}

          <div className="flex flex-row items-center gap-3 mt-6">
            {step > 1 && <Button type="button" variant="secondary" onClick={() => setStep((prev) => (prev - 1) as Step)} className="w-24 border border-action-primary !text-action-primary bg-transparent">قبلی</Button>}
            {step < 3 && <Button type="button" onClick={handleSubmit} className="flex-1 bg-action-primary hover:bg-action-hover text-white py-2.5 rounded-lg font-bold">ادامه</Button>}
            {step === 3 && <Button type="submit" loading={submitting} className="flex-1 bg-action-primary hover:bg-action-hover text-white py-2.5 rounded-lg font-bold">ارسال برای ادمین</Button>}
          </div>
        </form>
      </div>

      {isRecorderOpen && (
        <VideoRecorder onClose={() => setIsRecorderOpen(false)} onRecordingComplete={(file) => { setFiles((p) => ({ ...p, verification_video: file })); setVideoConfirmed(false); setIsRecorderOpen(false); }} />
      )}
    </AuthLayout>
  );
}