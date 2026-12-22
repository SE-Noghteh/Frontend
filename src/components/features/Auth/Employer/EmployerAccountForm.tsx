import { AuthActions } from "../Shared/AuthActions";
import { scrollAuthForm } from "../Shared/scrollAuthForm";
import { EmployerStepper } from "./EmployerStepper";
import { AuthHeading } from "../Shared/AuthHeading";
import { useState, useRef, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/Button";
import { Input, PasswordInput } from "../Shared/AuthInputs";
import { PasswordCriteria } from "@/components/ui/PasswordCriteria";
import { getPasswordError } from "@/utils/passwordValidation";
import { EmployerSuccessPage } from "./EmployerSuccessPage";
import { useEmployerSignup } from "@/providers/EmployerSignupProvider";
import { signupIndividual, signupLegal, verifyOtp, resendOtp, getBackendFieldErrors, rememberEmployerSignup } from "@/services/Auth/employerAuthService";
import { clearRoleSession } from "@/services/api/session";
import { Modal } from "@/components/ui/Modal";

export function EmployerAccountForm({ onBack }: { onBack: () => void }) {
  const navigate = useNavigate();
  const { accountType, individualIdentity, legalIdentity, documents, account, setAccount } = useEmployerSignup();

  const [mobile, setMobile] = useState(account?.mobile || "");
  const [email, setEmail] = useState(account?.email || "");
  const [password, setPassword] = useState(account?.password || "");
  const [confirmPassword, setConfirmPassword] = useState(account?.password || "");

  const [isOtpModalOpen, setIsOtpModalOpen] = useState(false);
  const [otp, setOtp] = useState(["", "", "", "", "", ""]);
  const [isMobileVerified, setIsMobileVerified] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [globalError, setGlobalError] = useState<string | null>(null);
  const [otpError, setOtpError] = useState<string | null>(null);
  const [isResending, setIsResending] = useState(false);
  const [resendMessage, setResendMessage] = useState<string | null>(null);
  const [isVerifyingOtp, setIsVerifyingOtp] = useState(false);

  const [timeLeft, setTimeLeft] = useState(120);
  const [isOtpSuccess, setIsOtpSuccess] = useState(false);

  const otpRefs = useRef<(HTMLInputElement | null)[]>([]);

  useEffect(() => {
    scrollAuthForm();
  }, []);

  useEffect(() => {
    setAccount({ mobile, email, password });
  }, [mobile, email, password, setAccount]);

  useEffect(() => {
    let interval: ReturnType<typeof setInterval>;
    if (isOtpModalOpen && timeLeft > 0) {
      interval = setInterval(() => {
        setTimeLeft((prev) => prev - 1);
      }, 1000);
    } else if (timeLeft === 0 && isOtpModalOpen) {
      setResendMessage(null);
    }
    return () => clearInterval(interval);
  }, [isOtpModalOpen, timeLeft]);

  const formatTime = (seconds: number) => {
    const m = Math.floor(seconds / 60).toString().padStart(2, "0");
    const s = (seconds % 60).toString().padStart(2, "0");
    return `${m}:${s}`;
  };

  const handleOtpChange = (index: number, value: string) => {
    if (value.length > 1) value = value.slice(-1);
    const newOtp = [...otp];
    newOtp[index] = value;
    setOtp(newOtp);
    if (value && index < 5) otpRefs.current[index + 1]?.focus();
  };

  const handleOtpKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Backspace" && !otp[index] && index > 0) {
      otpRefs.current[index - 1]?.focus();
    }
  };

  const handleVerifyOtp = async () => {
    const code = otp.join("");
    if (code.length !== 6) {
      setOtpError("کد ۶ رقمی را کامل وارد کنید");
      return;
    }
    setOtpError(null);
    setResendMessage(null);
    setIsVerifyingOtp(true);

    try {
      const trackingCode = await verifyOtp(mobile, code, accountType);
      if (trackingCode) {
        clearRoleSession("employer");
        rememberEmployerSignup({ accountType, code: trackingCode });
        navigate("/employer/status", { replace: true });
        return;
      }
      setIsMobileVerified(true);
      setIsOtpSuccess(true);
      
      setTimeout(() => {
        setIsOtpModalOpen(false);
        setIsSubmitted(true);
      }, 500);
    } catch (error: any) {
      const translated = getBackendFieldErrors(error);
      setOtpError(translated.message || "کد وارد شده نادرست است");
    } finally {
      setIsVerifyingOtp(false);
    }
  };

  const handleResendOtp = async () => {
    setIsResending(true);
    setOtpError(null);
    setResendMessage(null);
    setTimeLeft(120);
    try {
      await resendOtp(mobile, accountType);
      setResendMessage("کد جدید پیامک شد.");
      setOtp(["", "", "", "", "", ""]);
      otpRefs.current[0]?.focus();
    } catch (error: any) {
      const translated = getBackendFieldErrors(error);
      setOtpError(translated.message || "خطا در ارسال مجدد کد");
    } finally {
      setIsResending(false);
    }
  };

  const handleEditPhone = () => {
    setIsOtpModalOpen(false);
    setOtp(["", "", "", "", "", ""]);
    setOtpError(null);
    setResendMessage(null);
  };

  const isOtpComplete = otp.every((digit) => digit !== "");

  const handleConfirmPasswordChange = (value: string) => {
    setConfirmPassword(value);
    if (errors.confirmPassword) {
      setErrors((prev) => {
        const newErrors = { ...prev };
        delete newErrors.confirmPassword;
        return newErrors;
      });
    }
    if (value && password !== value) {
      setErrors((prev) => ({ ...prev, confirmPassword: "تکرار رمز عبور با رمز اصلی مطابقت ندارد" }));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setGlobalError(null);

    const newErrors: Record<string, string> = {};
    if (!/^09\d{9}$/.test(mobile)) newErrors.mobile = "شماره موبایل باید ۱۱ رقم و با ۰۹ شروع شود";
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) newErrors.email = "ایمیل معتبر نیست";
    const passwordError = getPasswordError(password);
    if (passwordError) newErrors.password = passwordError;
    if (password !== confirmPassword) newErrors.confirmPassword = "تکرار رمز عبور مطابقت ندارد";

    if (!documents.nationalCard) newErrors.nationalCard = "شناسنامه الزامی است";
    if (!documents.videoFile) newErrors.video = "ویدیو الزامی است";
    if (accountType === "legal" && !documents.establishmentDocument) {
      newErrors.establishmentDocument = "آگهی تاسیس الزامی است";
    }

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    setIsSubmitting(true);
    try {
      if (accountType === "real" && individualIdentity) {
        await signupIndividual(individualIdentity, documents, { mobile, email, password });
      } else if (accountType === "legal" && legalIdentity) {
        await signupLegal(legalIdentity, documents, { mobile, email, password });
      } else {
        setGlobalError("داده‌های هویتی ناقص است");
        setIsSubmitting(false);
        return;
      }

      setIsOtpModalOpen(true);
      setTimeLeft(120);
      setOtp(["", "", "", "", "", ""]);
      setOtpError(null);
      setResendMessage(null);
      setIsOtpSuccess(false);
    } catch (error: any) {
      const translated = getBackendFieldErrors(error);
      
      if (translated.field) {
        setErrors((prev) => ({ ...prev, [translated.field!]: translated.message }));
      } else {
        setGlobalError(translated.message);
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isSubmitted) {
    return <EmployerSuccessPage />;
  }

  return (
    <>
      <form onSubmit={handleSubmit} className="flex w-full flex-col gap-4 text-right" dir="rtl">
        <EmployerStepper step={4} />

        <div className="text-right">
          <AuthHeading>کلید ورودتان را بسازید</AuthHeading>
        </div>

        <Input label="شماره همراه" type="tel" inputMode="tel" value={mobile}
          onChange={(e) => {
            setMobile(e.target.value);
            if (errors.mobile) setErrors((prev) => ({ ...prev, mobile: "" }));
          }}
          disabled={isMobileVerified} locked={isMobileVerified}
          error={isMobileVerified ? undefined : errors.mobile}
          helperText={isMobileVerified ? "شماره‌ی همراه تایید شد." : "شماره با ۰۹ شروع شود و ۱۱ رقم باشد."}
        />
        <Input label="ایمیل (اختیاری)" type="email" dir="ltr" placeholder="employer@example.com" value={email} onChange={(e) => setEmail(e.target.value)} error={errors.email} />
        <PasswordInput label="رمز عبور" placeholder="••••••••" value={password} onChange={(e) => {
          setPassword(e.target.value);
          setErrors((prev) => ({ ...prev, password: "", confirmPassword: "" }));
        }} error={errors.password} autoComplete="new-password">
          <PasswordCriteria password={password} />
        </PasswordInput>
        <PasswordInput label="تکرار رمز عبور" placeholder="••••••••" value={confirmPassword} onChange={(e) => handleConfirmPasswordChange(e.target.value)} error={errors.confirmPassword} autoComplete="new-password" />

        {globalError && (
          <p className="text-status-error text-label mt-1 font-medium">{globalError}</p>
        )}

        <AuthActions>
          <Button type="button" onClick={onBack} variant="secondary" fullWidth>بازگشت</Button>
          <Button type="submit" disabled={isSubmitting} fullWidth>
            {isSubmitting ? "در حال ارسال..." : "ثبت و ارسال برای بررسی"}
          </Button>
        </AuthActions>
      </form>

      <Modal isOpen={isOtpModalOpen} onClose={() => { setIsOtpModalOpen(false); setOtp(["", "", "", "", "", ""]); setOtpError(null); setResendMessage(null); }}>
        <div className="flex flex-col w-full text-right font-vazirmatn" dir="rtl">
          
          <div className="flex items-center justify-between mb-4">
            <h2 style={{ fontFamily: "Vazirmatn", fontSize: "18px", fontWeight: "bold", color: "#1d3557" }}>
              تایید شماره همراه
            </h2>
            <button
              type="button"
              onClick={() => { setIsOtpModalOpen(false); setOtp(["", "", "", "", "", ""]); setOtpError(null); setResendMessage(null); }}
              className="w-8 h-8 flex items-center justify-center rounded-full border border-gray-300 text-gray-500 hover:bg-gray-100"
            >
              ✕
            </button>
          </div>

          <p className="text-label text-text-secondary mb-6">
            کد شش‌رقمی به شماره‌ی <span dir="ltr" className="inline-block font-bold">{mobile}</span> پیامک شد.
          </p>

          <div className="mb-6">
            <label className="text-label font-bold text-[#262321] block mb-3">کد تایید شش‌رقمی</label>
            
            <div className="grid grid-cols-6 gap-2 w-full" dir="ltr">
              {otp.map((digit, index) => (
                <input
                  key={index}
                  ref={(el) => { otpRefs.current[index] = el; }}
                  type="text"
                  inputMode="numeric"
                  maxLength={1}
                  value={digit}
                  placeholder="-"
                  onChange={(e) => handleOtpChange(index, e.target.value)}
                  onKeyDown={(e) => handleOtpKeyDown(index, e)}
                  style={{
                    color: isOtpSuccess ? "#1d3557" : digit ? "#1d3557" : "inherit",
                    backgroundColor: isOtpSuccess ? "#eff6ff" : "#fff",
                  }}
                  className={`w-full h-14 text-center text-xl rounded-lg outline-none transition-all duration-200 bg-white border
                    placeholder:text-gray-400 focus:placeholder:text-gray-500
                    ${isOtpSuccess 
                      ? "border-blue-300" 
                      : "border-[#93c5fd] focus:border-[#9ca3af]"
                    }
                  `}
                />
              ))}
            </div>
          </div>

          <div className="flex items-center justify-between text-sm mb-4">
            <span className="text-text-secondary text-[13px]">
              {timeLeft > 0 
                ? `می‌توانی تا ${formatTime(timeLeft)} دیگر کد جدید بگیری.` 
                : "زمان ارسال کد به پایان رسیده است."}
            </span>
            
            {timeLeft > 0 ? (
              <button 
                type="button" 
                onClick={handleEditPhone}
                disabled={isResending} 
                className="text-action-primary text-[13px] font-bold hover:underline disabled:opacity-50"
              >
                {isResending ? "در حال ارسال..." : "ویرایش شماره"}
              </button>
            ) : (
              <Button
                type="button"
                variant="secondary"
                onClick={handleResendOtp}
                loading={isResending}
                className="text-[13px] h-[36px] px-4"
              >
                ارسال دوباره کد
              </Button>
            )}
          </div>

          <div style={{ marginBottom: "32px", marginTop: "8px" }}>
            {otpError && <p className="text-status-error text-label font-medium">{otpError}</p>}
            {resendMessage && <p className="text-green-600 text-sm font-medium">{resendMessage}</p>}
          </div>

          <Button 
            type="button" 
            onClick={handleVerifyOtp} 
            loading={isVerifyingOtp} 
            disabled={!isOtpComplete || isOtpSuccess}
            fullWidth
            style={{
              backgroundColor: isOtpSuccess ? "#1d3557" : isOtpComplete ? "#1d3557" : "#e5e7eb",
              color: isOtpSuccess ? "white" : isOtpComplete ? "white" : "#9ca3af",
            }}
            className={`py-2.5 rounded-lg font-bold transition-all ${
              isOtpComplete 
                ? "hover:opacity-90" 
                : "cursor-not-allowed"
            }`}
          >
            {isOtpSuccess ? "در حال انتقال..." : "تایید و ادامه"}
          </Button>
        </div>
      </Modal>
    </>
  );
}
