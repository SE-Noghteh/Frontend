import { useForm } from "react-hook-form";
import { yupResolver } from "@hookform/resolvers/yup";
import { PhoneInput } from "@/components/ui/PhoneInput";
import { PasswordInput } from "@/components/ui/PasswordInput";
import { Checkbox } from "@/components/ui/Checkbox";
import { Button } from "@/components/ui/Button";
import { registerAccountSchema, type RegisterAccountFormValues } from "@/schemas/registerJobSeekerSchema";
import { useRef, useState } from "react";
import { PhoneVerificationModal, type OtpTiming } from "../PhoneVerificationModal";
import { PasswordCriteria } from "@/components/features/Auth/JobSeeker/PasswordCriteria";
import { useJobSeekerSignup, useJobSeekerVerifyOtp, useJobSeekerResendOtp } from "@/hooks/JobSeeker/useJobSeekerSignup";
import { resolveErrorMessage } from "@/utils/resolveErrorMessage";
import { Toast } from "@/components/ui/Toast";
import { useAuth } from "@/hooks/useAuth";
import type { RegisterBasicInfo } from "@/types/Auth/jobSeekerRegister";
import { isAxiosError } from "axios";

interface AccountStepProps {
  onNext: (data: RegisterAccountFormValues) => void;
  onPrev: () => void;
  defaultValues?: Partial<RegisterAccountFormValues>;
  basicData: Record<string, unknown>;
}

interface OtpChallenge {
  phone: string;
  timing: OtpTiming;
}

function makeTiming(response: { expires_in: number; resend_after: number }): OtpTiming {
  const now = Date.now();
  // Fail closed on missing/invalid server timing instead of allowing an early resend.
  const deadline = (seconds: number) =>
    typeof seconds === "number" && Number.isFinite(seconds) && seconds >= 0
      ? now + Math.ceil(seconds * 1000)
      : null;
  return { expiresAt: deadline(response.expires_in), resendAt: deadline(response.resend_after) };
}

function rawError(error: unknown): string {
  if (isAxiosError(error)) {
    const message = error.response?.data?.message;
    if (typeof message === "string") return message;
  }
  return error instanceof Error ? error.message : "";
}

export function AccountStep({ onNext, onPrev, defaultValues, basicData }: AccountStepProps) {
  const { register, handleSubmit, trigger, getValues, watch, formState: { errors, touchedFields, isValid } } = useForm<RegisterAccountFormValues>({
    resolver: yupResolver(registerAccountSchema),
    mode: "onTouched",
    defaultValues: {
      phone: "",
      password: "",
      confirmPassword: "",
      termsAccepted: false,
      ...defaultValues
    }
  });

  const [challenge, setChallenge] = useState<OtpChallenge | null>(null);
  const [verifiedPhone, setVerifiedPhone] = useState<string | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [verificationError, setVerificationError] = useState<string | null>(null);
  const [modalError, setModalError] = useState<string | null>(null);
  const [sendCodeToastError, setSendCodeToastError] = useState<string | null>(null);
  const requestInFlight = useRef(false);

  const { mutateAsync: signup, isPending: isSigningUp } = useJobSeekerSignup();
  const { mutateAsync: verifyOtp, isPending: isVerifying } = useJobSeekerVerifyOtp();
  const { mutateAsync: resendOtp, isPending: isResending } = useJobSeekerResendOtp();
  const { login, isLoading: isLoggingIn } = useAuth();

  const password = watch("password", "");
  const phone = watch("phone", "");
  const isCodeSent = verifiedPhone === phone && verifiedPhone !== null;
  const hasChallenge = challenge?.phone === phone;
  const isSendingCode = isSigningUp || isLoggingIn;
  const busy = isSendingCode || isVerifying || isResending;

  const handleSendCode = async () => {
    if (requestInFlight.current || busy || isCodeSent) return;
    requestInFlight.current = true;
    try {
      if (hasChallenge) {
        // Reopening the dialog never sends another SMS or repeats signup.
        setIsModalOpen(true);
        return;
      }
      if (!(await trigger())) return;
      const accountData = getValues();
      setVerificationError(null);
      setModalError(null);
      setSendCodeToastError(null);

      // POST /job-seekers/signup returns 202 and sends the initial OTP itself.
      const response = await signup({ basicData: basicData as unknown as RegisterBasicInfo, accountData });
      setChallenge({ phone: accountData.phone, timing: makeTiming(response) });
      setVerifiedPhone(null);
      setIsModalOpen(true);
    } catch (error) {
      setSendCodeToastError(resolveErrorMessage(rawError(error)) || "ارسال کد انجام نشد. لطفاً دوباره تلاش کنید.");
    } finally {
      requestInFlight.current = false;
    }
  };

  const handleVerifyCode = async (code: string) => {
    if (!challenge || challenge.phone !== phone || requestInFlight.current || busy) return;
    if (challenge.timing.expiresAt === null || Date.now() >= challenge.timing.expiresAt) return;
    requestInFlight.current = true;
    setVerificationError(null);
    setModalError(null);
    try {
      // 201 means signup verification succeeded; it is not the login response.
      await verifyOtp({ phone: challenge.phone, code });
      setVerifiedPhone(challenge.phone);
      setIsModalOpen(false);
    } catch (error) {
      setVerificationError(rawError(error) || "تأیید کد انجام نشد.");
    } finally {
      requestInFlight.current = false;
    }
  };

  const handleResendOtp = async (onSuccessCallback: () => void) => {
    if (!challenge || challenge.phone !== phone || requestInFlight.current || busy) return;
    const resendAt = challenge.timing.resendAt;
    if (resendAt === null || Date.now() < resendAt) return;
    requestInFlight.current = true;
    try {
      // Only a deliberate click after the server cooldown reaches this endpoint.
      const response = await resendOtp(challenge.phone);
      setChallenge({ phone: challenge.phone, timing: makeTiming(response) });
      setVerificationError(null);
      setModalError(null);
      onSuccessCallback();
    } catch (error) {
      setModalError(rawError(error) || "ارسال مجدد کد انجام نشد.");
    } finally {
      requestInFlight.current = false;
    }
  };

  const onSubmitHandler = async (data: RegisterAccountFormValues) => {
    if (!isCodeSent || verifiedPhone !== data.phone) {
      setSendCodeToastError("لطفاً ابتدا شماره همراه خود را با کد پیامکی تأیید کنید.");
      if (hasChallenge) setIsModalOpen(true);
      return;
    }
    if (requestInFlight.current || busy) return;
    requestInFlight.current = true;
    try {
      // Login maps access_token and data to the existing auth store.
      const success = await login({ mobile: data.phone, password: data.password }, "jobseeker");
      if (success) onNext(data);
      else setSendCodeToastError("خطا در ورود به حساب. لطفاً دوباره تلاش کنید.");
    } finally {
      requestInFlight.current = false;
    }
  };

  return (
    <>
      <form onSubmit={handleSubmit(onSubmitHandler)} className="flex flex-col gap-6">
        <div className="text-right mb-2">
          <h2 className="text-card-title font-bold" style={{ color: "var(--color-text-primary)" }}>اطلاعات حساب</h2>
          <p className="text-label text-text-secondary mt-2">شماره همراه و یک رمز مطمئن، کلید ورود تو به زدلنسر است.</p>
        </div>

        <PhoneInput
          label="شماره همراه"
          isRequired
          placeholder="شماره همراه ۱۱ رقمی"
          {...register("phone", {
            onChange: () => {
              setVerificationError(null);
              setModalError(null);
              setSendCodeToastError(null);
              setVerifiedPhone(null);
            }
          })}
          value={phone}
          error={errors.phone?.message}
          onSendCode={handleSendCode}
          isCodeSent={isCodeSent}
          helperText={hasChallenge && !isCodeSent ? "برای باز کردن پنجره کد، روی ارسال کد کلیک کنید." : "ابتدا تمام موارد فرم را پر کنید سپس برای تایید شماره، روی ارسال کد کلیک کنید."}
          autoComplete="off"
          readOnly={busy}
          isSendCodeDisabled={(!isValid && !hasChallenge) || isCodeSent || busy}
          isSendingCode={isSendingCode}
        />

        <PasswordInput
          label="رمز عبور"
          isRequired
          placeholder="رمز عبور را با دقت وارد کنید"
          {...register("password")}
          readOnly={busy || hasChallenge}
          error={errors.password?.message}
          autoComplete="new-password"
        >
          <PasswordCriteria password={password} isTouched={touchedFields.password} />
        </PasswordInput>

        <PasswordInput
          label="تکرار رمز عبور"
          isRequired
          placeholder="رمز عبور را دوباره وارد کنید"
          {...register("confirmPassword")}
          readOnly={busy || hasChallenge}
          error={errors.confirmPassword?.message}
          autoComplete="new-password"
        />

        <div className="flex flex-col gap-3 mt-2">
          <Checkbox
            label="قوانین زدلنسر و حریم خصوصی را می‌پذیرم. *"
            hasError={!!errors.termsAccepted}
            {...register("termsAccepted")}
          />

          <div className="flex items-center gap-4 pr-7">
            <a href="#" className="text-label text-interface-secondary hover:underline">قوانین زدلنسر</a>
            <a href="#" className="text-label text-interface-secondary hover:underline">حریم خصوصی</a>
          </div>
        </div>

        <div className="flex gap-3 sm:gap-4 mt-6">
          <Button type="button" variant="secondary" onClick={onPrev} disabled={busy} className="flex-1 whitespace-nowrap">
            بازگشت
          </Button>
          <Button type="submit" variant="primary" className="flex-1 whitespace-nowrap" disabled={!isValid || !isCodeSent || busy}>
            {isLoggingIn ? "در حال ورود..." : "ادامه: اطلاعات والد"}
          </Button>
        </div>
      </form>

      {sendCodeToastError && (
        <Toast title="خطا" description={sendCodeToastError} onClose={() => setSendCodeToastError(null)} duration={6000} />
      )}

      <PhoneVerificationModal
        isOpen={isModalOpen && hasChallenge}
        onClose={() => {
          if (busy) return;
          setIsModalOpen(false);
          setModalError(null);
        }}
        onEditPhone={() => {
          if (busy) return;
          setIsModalOpen(false);
          setModalError(null);
          setVerificationError(null);
        }}
        phone={challenge?.phone ?? phone}
        otpTiming={challenge?.timing}
        onVerify={handleVerifyCode}
        isLoading={isVerifying}
        error={modalError || verificationError}
        onResend={handleResendOtp}
        isResending={isResending}
      />
    </>
  );
}
