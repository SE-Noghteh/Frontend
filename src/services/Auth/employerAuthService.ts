import { axiosInstance } from "@/services/api/axiosInstance";
import { checkSessionToken, getEmployerLoginType } from "@/services/api/session";
import { optionalText } from "@/utils/optionalText";
import type { IndividualIdentityData, LegalIdentityData, DocumentsData } from "@/providers/EmployerSignupProvider";

function buildSignupFormData(
  accountType: "real" | "legal",
  identity: IndividualIdentityData | LegalIdentityData,
  documents: DocumentsData,
  account: { mobile: string; email: string; password: string }
): FormData {
  const formData = new FormData();

  formData.append("phone", account.mobile);
  formData.append("password", account.password);
  if (account.email) formData.append("email", account.email);

  if (accountType === "real") {
    const data = identity as IndividualIdentityData;
    formData.append("first_name", data.firstName);
    formData.append("last_name", data.lastName);
    formData.append("father_name", data.fatherName);
    formData.append("national_code", data.nationalId);
    formData.append("gender", data.gender);
    formData.append("birth_year", data.birthYear);
    formData.append("birth_month", data.birthMonth);
    formData.append("birth_day", data.birthDay);
    formData.append("province", data.province);
    formData.append("city", data.city);
    formData.append("address", data.address);
    formData.append("postal_code", data.postalCode);
    if (data.businessName) formData.append("business_name", data.businessName);
    if (data.businessField) formData.append("business_activity", data.businessField);
    if (data.website) formData.append("website", data.website);
    formData.append("has_legal_guardian", "false");
    if (documents.nationalCard) formData.append("identity_document", documents.nationalCard);
    if (documents.businessLicense) formData.append("business_license", documents.businessLicense);
    if (documents.videoFile) formData.append("verification_video", documents.videoFile);
  } else {
    const data = identity as LegalIdentityData;
    formData.append("company_name", data.companyName);
    formData.append("legal_entity_type", data.legalEntityType);
    formData.append("company_national_id", data.companyNationalId);
    formData.append("registration_number", data.registrationNumber);
    formData.append("economic_code", data.economicCode);
    formData.append("province", data.province);
    formData.append("city", data.city);
    formData.append("address", data.address);
    formData.append("postal_code", data.postalCode);
    formData.append("representative_first_name", data.representativeFirstName);
    formData.append("representative_last_name", data.representativeLastName);
    formData.append("representative_position", data.representativePosition);
    formData.append("representative_gender", data.representativeGender);
    formData.append("representative_national_code", data.representativeNationalCode);
    formData.append("has_tax_file", String(data.hasTaxFile));
    formData.append("requires_activity_license", String(data.requiresActivityLicense));
    if (data.website) formData.append("website", data.website);
    data.activities.forEach((activity) => formData.append("activities", activity));
    
    if (documents.establishmentDocument) {
      formData.append("establishment_document", documents.establishmentDocument);
    }
    if (documents.nationalCard) {
      formData.append("identity_document", documents.nationalCard);
    }
    if (documents.businessLicense) {
      formData.append("business_license", documents.businessLicense);
    }
    if (documents.videoFile) {
      formData.append("verification_video", documents.videoFile);
    }
  }

  return formData;
}

export async function signupIndividual(
  identity: IndividualIdentityData,
  documents: DocumentsData,
  account: { mobile: string; email: string; password: string }
) {
  const formData = buildSignupFormData("real", identity, documents, account);
  const response = await axiosInstance.post("/individual-employers/signup", formData, {
    headers: { "Content-Type": "multipart/form-data" },
  });
  return response.data;
}

export async function signupLegal(
  identity: LegalIdentityData,
  documents: DocumentsData,
  account: { mobile: string; email: string; password: string }
) {
  const formData = buildSignupFormData("legal", identity, documents, account);
  const response = await axiosInstance.post("/legal-employers/signup", formData, {
    headers: { "Content-Type": "multipart/form-data" },
  });
  return response.data;
}

export async function verifyOtp(phone: string, otp: string, accountType: "real" | "legal") {
  const endpoint = accountType === "real"
    ? "/individual-employers/verify-otp"
    : "/legal-employers/verify-otp";
  const { data } = await axiosInstance.post<{ tracking_code?: string }>(endpoint, { phone, otp });
  return optionalText(data?.tracking_code);
}

export async function resendOtp(phone: string, accountType: "real" | "legal") {
  const endpoint = accountType === "real"
    ? "/individual-employers/otp"
    : "/legal-employers/otp";
  const response = await axiosInstance.post(endpoint, { phone });
  return response.data;
}

// ========== فراموشی رمز ==========

export async function forgotPassword(phone: string, accountType: "real" | "legal") {
  const endpoint = accountType === "real"
    ? "/individual-employers/forgot-password"
    : "/legal-employers/forgot-password";
  const response = await axiosInstance.post(endpoint, { phone });
  return response.data;
}

export async function verifyResetOtp(phone: string, otp: string, accountType: "real" | "legal") {
  const endpoint = accountType === "real"
    ? "/individual-employers/verify-reset-otp"
    : "/legal-employers/verify-reset-otp";
  const response = await axiosInstance.post(endpoint, { phone, otp });
  return response.data; // { reset_token, expires_in }
}

export async function resetPassword(resetToken: string, newPassword: string, accountType: "real" | "legal") {
  const endpoint = accountType === "real"
    ? "/individual-employers/reset-password"
    : "/legal-employers/reset-password";
  const response = await axiosInstance.post(endpoint, { reset_token: resetToken, new_password: newPassword });
  return response.data;
}

// ========== وضعیت و فرم ثبت‌نام (Status & Edit) ==========

export type SignupStatus = "pending" | "needs_correction" | "approved" | "rejected";

export interface SignupStatusResponse {
  status: SignupStatus;
  correction_attempts: number;
  corrections_remaining: number;
  max_corrections: number;
  tracking_code: string;
  review_message: string | null;
  reviewed_at: string | null;
  created_at: string;
  submitted_at: string | null;
  field_issues: Array<{ field: string; message: string }>;
}

export interface SignupFormResponse extends SignupStatusResponse {
  data: Record<string, any>;
  document_urls: Record<string, string>;
}

const trackingCodeKey = "noghteh.employer.signup-tracking";
type SignupTracking = { accountType: "real" | "legal"; code: string };

export function rememberEmployerSignup(tracking: SignupTracking) {
  sessionStorage.setItem(trackingCodeKey, JSON.stringify(tracking));
}

export function getEmployerSignupTracking(): SignupTracking | null {
  if (typeof window === "undefined") return null;
  try {
    const tracking: { accountType?: unknown; code?: unknown } | null =
      JSON.parse(sessionStorage.getItem(trackingCodeKey) ?? "null");
    const code = optionalText(tracking?.code);
    if (code && (tracking?.accountType === "real" || tracking?.accountType === "legal")) {
      return { accountType: tracking.accountType, code };
    }
  } catch {
    return null;
  }
  return null;
}

export function clearEmployerSignupTracking() {
  sessionStorage.removeItem(trackingCodeKey);
}

export async function getSignupStatus(
  accountType: "real" | "legal",
  options?: { trackingCode?: string; signal?: AbortSignal },
): Promise<SignupStatusResponse> {
  const endpoint = accountType === "real"
    ? "/individual-employers/signup/status"
    : "/legal-employers/signup/status";
  const { data } = await axiosInstance.get<SignupStatusResponse>(endpoint, {
    signal: options?.signal,
    headers: options?.trackingCode ? { "X-Signup-Tracking-Code": options.trackingCode } : undefined,
  });
  if (!data || !["pending", "needs_correction", "approved", "rejected"].includes(data.status)) {
    throw new Error("وضعیت پرونده از سرور دریافت نشد.");
  }
  return data;
}

export async function getEmployerSessionReview(token: string, signal?: AbortSignal) {
  if (!checkSessionToken("employer", token)) throw new Error("نشست کارفرما معتبر نیست.");
  const type = getEmployerLoginType(token);
  const accountType = type
    ? type === "legal" ? "legal" : "real"
    : localStorage.getItem("employerAccountType") === "legal" ? "legal" : "real";
  const review = await getSignupStatus(accountType, { signal });
  if (!checkSessionToken("employer", token)) throw new Error("نشست کارفرما تغییر کرده است.");
  return review;
}

export async function getSignupForm(accountType: "real" | "legal"): Promise<SignupFormResponse> {
  const endpoint = accountType === "real"
    ? "/individual-employers/signup"
    : "/legal-employers/signup";
  const response = await axiosInstance.get(endpoint);
  const data = response.data;

  // 🔥 تبدیل birth_date به سه فیلد جدا
  if (data?.data?.birth_date && typeof data.data.birth_date === "string") {
    const parts = data.data.birth_date.split("/");
    if (parts.length === 3) {
      data.data.birth_year = parts[0];
      data.data.birth_month = parts[1];
      data.data.birth_day = parts[2];
    }
  }

  return data;
}

export async function updateSignup(
  accountType: "real" | "legal",
  correctionAttempts: number,
  dataFields: Record<string, any>,
  files: {
    identity_document?: File | null;
    business_license?: File | null;
    verification_video?: File | null;
    establishment_document?: File | null;
    activity_license?: File | null;
    authorization_document?: File | null;
  }
): Promise<SignupStatusResponse> {
  const endpoint = accountType === "real"
    ? "/individual-employers/signup"
    : "/legal-employers/signup";

  const formData = new FormData();
  formData.append("correction_attempts", String(correctionAttempts));

  if (Object.keys(dataFields).length > 0) {
    formData.append("data", JSON.stringify(dataFields));
  }

  if (files.identity_document) formData.append("identity_document", files.identity_document);
  if (files.business_license) formData.append("business_license", files.business_license);
  if (files.verification_video) formData.append("verification_video", files.verification_video);
  if (files.establishment_document) formData.append("establishment_document", files.establishment_document);
  if (files.activity_license) formData.append("activity_license", files.activity_license);
  if (files.authorization_document) formData.append("authorization_document", files.authorization_document);

  const response = await axiosInstance.put(endpoint, formData, {
    headers: { "Content-Type": "multipart/form-data" },
  });
  return response.data;
}

export async function getDocumentUrl(
  accountType: "real" | "legal",
  kind: "identity" | "business_license" | "verification_video" | "establishment" | "activity_license" | "authorization"
): Promise<{ url: string; expires_in: number }> {
  const endpoint = accountType === "real"
    ? `/individual-employers/documents/${kind}`
    : `/legal-employers/documents/${kind}`;
  const response = await axiosInstance.get(endpoint);
  return response.data;
}

// ========== ترجمه پیام‌های خطای فیلدها ==========

const fieldIssueMessageTranslations: Record<string, string> = {
  "Upload a clearer image": "لطفاً تصویر واضح‌تری آپلود کنید.",
  "Please submit a clearer video": "لطفاً ویدیوی واضح‌تری ارسال کنید.",
  "Please submit a clear video": "لطفاً ویدیوی واضح ارسال کنید.",
  "Video must be clear and loud": "ویدیو باید واضح و با صدای بلند باشد.",
  "Image is not clear": "تصویر واضح نیست.",
  "The image is not clear": "تصویر واضح نیست.",
  "National code does not match": "کد ملی مطابقت ندارد.",
  "Name does not match": "نام مطابقت ندارد.",
  "Postal code does not match": "کد پستی مطابقت ندارد.",
  "Address is not complete": "آدرس کامل نیست.",
  "Invalid format": "فرمت نامعتبر است.",
  "This field is required": "این فیلد الزامی است.",
};

export function translateFieldIssueMessage(message: string): string {
  if (!message) return "";
  if (fieldIssueMessageTranslations[message]) {
    return fieldIssueMessageTranslations[message];
  }
  const lower = message.toLowerCase();
  if (lower.includes("clearer image") || lower.includes("image is not clear")) {
    return "لطفاً تصویر واضح‌تری آپلود کنید.";
  }
  if (lower.includes("clearer video") || lower.includes("clear video")) {
    return "لطفاً ویدیوی واضح‌تری ارسال کنید.";
  }
  if (lower.includes("does not match")) {
    return "اطلاعات وارد شده مطابقت ندارد.";
  }
  return "این فیلد نیاز به اصلاح دارد.";
}

// ========== توابع ترجمه و مدیریت خطا ==========

export function getBackendFieldErrors(error: any): { field?: string, message: string } {
  const data = error.response?.data;
  
  if (!data) {
    return { message: error.message || "خطای شبکه یا سرور. لطفاً دوباره تلاش کنید." };
  }

  const translations: Record<string, { title: string, desc: string }> = {
    "invalid phone number or password": { title: "ورود ناموفق", desc: "اطلاعات ورود نادرست است؛ رمز عبور را دوباره بررسی کنید." },
    "Invalid credentials": { title: "ورود ناموفق", desc: "شماره موبایل یا رمز عبور نادرست است." },
    "No active account found with the given credentials": { title: "حساب پیدا نشد", desc: "حساب کاربری با این مشخصات پیدا نشد." },
    "invalid form fields": { title: "خطای اعتبارسنجی", desc: "اطلاعات وارد شده نامعتبر است. لطفاً فیلدها را بررسی کنید." },
    "phone or national code already registered": { title: " ", desc: "کد ملی یا شماره همراه تکراری است. " },
    "OTP expired": { title: "کد منقضی شده", desc: "کد تایید منقضی شده است. لطفاً کد جدید بگیرید." },
    "Invalid OTP": { title: "کد نادرست", desc: "کد تایید وارد شده نادرست است." },
    "invalid or expired OTP": { title: " ", desc: "کد وارد شده نادرست است یا زمان آن به پایان رسیده است. لطفاً دوباره تلاش کنید." },
    "wait before requesting another OTP": { title: " ", desc: "برای دریافت کد بعدی، کمی صبر کنید و دوباره تلاش کنید." },
    "This field is required.": { title: "فیلد الزامی", desc: "این فیلد الزامی است." },
    "This field may not be blank.": { title: "فیلد خالی", desc: "این فیلد نمی‌تواند خالی باشد." },
    "Enter a valid phone number.": { title: "شماره نامعتبر", desc: "شماره موبایل وارد شده معتبر نیست." },
    "user with this phone already exists.": { title: "کاربر تکراری", desc: "کاربری با این شماره موبایل قبلاً ثبت‌نام کرده است." },
    "national code is not valid.": { title: "کد ملی نامعتبر", desc: "کد ملی وارد شده معتبر نیست." },
    "too many login attempts; try again in 15 minutes": { title: "تلاش بیش از حد", desc: "تعداد تلاش‌های ناموفق زیاد بوده است. لطفاً ۱۵ دقیقه دیگر دوباره امتحان کنید." },
  };

  if (typeof data === "object" && !data.message && !data.detail) {
    const keys = Object.keys(data);
    if (keys.length > 0) {
      const firstField = keys[0];
      const errorMsg = Array.isArray(data[firstField]) ? data[firstField][0] : data[firstField];
      
      const translatedMsg = translations[errorMsg]?.desc || errorMsg; 
      
      const fieldMap: Record<string, string> = {
        "phone": "mobile",
        "national_code": "nationalId",
        "postal_code": "postalCode",
        "password": "password",
        "email": "email",
        "registration_number": "registrationNumber",
        "company_national_id": "companyNationalId",
        "representative_national_code": "representativeNationalCode"
      };

      return { field: fieldMap[firstField] || firstField, message: translatedMsg };
    }
  }

  const globalMsg = data.message || data.detail || "خطایی رخ داده است. لطفاً دوباره تلاش کنید.";
  const translation = translations[globalMsg];
  
  if (translation) {
    return { message: `${translation.title}\n${translation.desc}` };
  }
  
  return { message: globalMsg };
}
