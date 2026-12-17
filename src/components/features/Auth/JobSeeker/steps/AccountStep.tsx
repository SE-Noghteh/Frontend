import { AuthActions } from "../../Shared/AuthActions";
import { AuthHeading } from "../../Shared/AuthHeading";
import { useForm } from "react-hook-form";
import { yupResolver } from "@hookform/resolvers/yup";
import { AuthPhoneInput as PhoneInput } from "../../Shared/AuthPhoneInput";
import { PasswordInput } from "../../Shared/AuthInputs";
import { Checkbox } from "@/components/ui/Checkbox";
import { Button } from "@/components/ui/Button";
import { registerAccountSchema, type RegisterAccountFormValues } from "@/schemas/registerJobSeekerSchema";
import { useEffect, useRef, useState } from "react";
import { PhoneVerificationModal, type OtpTiming } from "../PhoneVerificationModal";
import { PasswordCriteria } from "@/components/features/Auth/JobSeeker/PasswordCriteria";
import { useJobSeekerSignup, useJobSeekerVerifyOtp, useJobSeekerResendOtp } from "@/hooks/JobSeeker/useJobSeekerSignup";
import { Toast } from "@/components/ui/Toast";
import { useAuth } from "@/hooks/useAuth";
import type { RegisterBasicInfo } from "@/types/Auth/jobSeekerRegister";
import { isAxiosError } from "axios";

interface FieldIssue {
  field: string;
  message: string;
}

interface AccountStepProps {
  onNext: (data: RegisterAccountFormValues) => void;
  onPrev: () => void;
  defaultValues?: Partial<RegisterAccountFormValues>;
  basicData: Record<string, unknown>;
  isEditing?: boolean;
  originalPhone?: string;
  fieldIssues?: FieldIssue[];
  isUnder18?: boolean;
}

interface OtpChallenge {
  phone: string;
  timing: OtpTiming;
}

function makeTiming(response: { expires_in: number; resend_after: number }): OtpTiming {
  const now = Date.now();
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

const EDIT_MODE_PASSWORD_PLACEHOLDER = "EditMode@1234";

export function AccountStep({ onNext, onPrev, defaultValues, basicData, isEditing, originalPhone, fieldIssues, isUnder18 = true, }: AccountStepProps) {
  const { register, handleSubmit, trigger, getValues, watch, formState: { errors, isValid } } = useForm<RegisterAccountFormValues>({
    resolver: yupResolver(registerAccountSchema),
    mode: "onTouched",
    defaultValues: {
      phone: "",
      password: isEditing ? EDIT_MODE_PASSWORD_PLACEHOLDER : "",
      confirmPassword: isEditing ? EDIT_MODE_PASSWORD_PLACEHOLDER : "",
      termsAccepted: isEditing ? true : false,
      ...defaultValues
    }
  });

  const [challenge, setChallenge] = useState<OtpChallenge | null>(null);
  const [verifiedPhone, setVerifiedPhone] = useState<string | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [verificationError, setVerificationError] = useState<string | null>(null);
  const [resendError, setResendError] = useState<string | null>(null);
  const [sendCodeToastError, setSendCodeToastError] = useState<string | null>(null);
  const requestInFlight = useRef(false);

  const { mutateAsync: signup, isPending: isSigningUp } = useJobSeekerSignup();
  const { mutateAsync: verifyOtp, isPending: isVerifying } = useJobSeekerVerifyOtp();
  const { mutateAsync: resendOtp, isPending: isResending } = useJobSeekerResendOtp();
  const { login, isLoading: isLoggingIn } = useAuth();

  const password = watch("password", "");
  const phone = watch("phone", "");
  
  const adminPhoneError = (() => {
    const issue = (fieldIssues || []).find((i) => i.field === "phone");
    if (!issue) return undefined;
    
    if (phone !== originalPhone && originalPhone !== undefined) return undefined;
    return issue.message;
  })();

  const isCodeSent = verifiedPhone === phone && verifiedPhone !== null;
  const hasChallenge = challenge?.phone === phone;
  const isSendingCode = isSigningUp || isLoggingIn;
  const busy = isSendingCode || isVerifying || isResending;

  const isPhoneChanged = isEditing ? phone !== originalPhone : true;

  useEffect(() => {
    if (isEditing && !isPhoneChanged) {
      setVerifiedPhone(phone);
    } else if (isEditing && isPhoneChanged) {
      setVerifiedPhone(null);
    }
  }, [isEditing, isPhoneChanged, phone]);

  const handleSendCode = async () => {
    if (requestInFlight.current || busy || isCodeSent) return;
    requestInFlight.current = true;
    try {
      if (hasChallenge) {
        setIsModalOpen(true);
        return;
      }
      if (!(await trigger())) return;
      const accountData = getValues();
      setVerificationError(null);
      setResendError(null);
      setSendCodeToastError(null);

      const response = await signup({ basicData: basicData as unknown as RegisterBasicInfo, accountData });
      setChallenge({ phone: accountData.phone, timing: makeTiming(response) });
      setVerifiedPhone(null);
      setIsModalOpen(true);
    } catch (error) {
      setSendCodeToastError(rawError(error) || "ارسال کد انجام نشد. لطفاً دوباره تلاش کنید.");
    } finally {
      requestInFlight.current = false;
    }
  };

  const handleVerifyCode = async (code: string) => {
    if (!challenge || challenge.phone !== phone || requestInFlight.current || busy) return;
    if (challenge.timing.expiresAt === null || Date.now() >= challenge.timing.expiresAt) return;
    requestInFlight.current = true;
    setVerificationError(null);
    setResendError(null);
    try {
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
      const response = await resendOtp(challenge.phone);
      setChallenge({ phone: challenge.phone, timing: makeTiming(response) });
      setVerificationError(null);
      setResendError(null);
      onSuccessCallback();
    } catch (error) {
      setResendError(rawError(error) || "ارسال مجدد کد انجام نشد.");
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
      if (isEditing) {
        onNext(data);
        return;
      }
      const success = await login({ mobile: data.phone, password: data.password }, "jobseeker");
      if (success) onNext(data);
      else setSendCodeToastError("خطا در ورود به حساب. لطفاً دوباره تلاش کنید.");
    } finally {
      requestInFlight.current = false;
    }
  };

  return (
    <>
      <form onSubmit={handleSubmit(onSubmitHandler)} className="flex flex-col gap-4">
        <div className="text-right mb-2">
          <AuthHeading>اطلاعات حساب</AuthHeading>
          <p className="text-label text-text-secondary mt-2">
            {isEditing
              ? "شماره همراه خود را بررسی کنید. در صورت نیاز می‌توانید آن را تغییر دهید."
              : "شماره همراه و یک رمز مطمئن، کلید ورود تو به زدلنسر است."}
          </p>
        </div>

        <PhoneInput
          label="شماره همراه"
          isRequired
          {...register("phone", {
            onChange: () => {
              setVerificationError(null);
              setResendError(null);
              setSendCodeToastError(null);
              setVerifiedPhone(null);
            }
          })}
          value={phone}
          error={errors.phone?.message || adminPhoneError}
          onSendCode={handleSendCode}
          isCodeSent={isCodeSent}
          helperText={
            adminPhoneError
              ? undefined
              : hasChallenge && !isCodeSent
              ? "برای باز کردن پنجره کد، روی ارسال کد کلیک کنید."
              : isEditing && !isPhoneChanged
              ? "شماره همراه شما تأیید شده است. برای تغییر، شماره جدید را وارد و کد را تأیید کنید."
              : "ابتدا تمام موارد فرم را پر کنید سپس برای تایید شماره، روی ارسال کد کلیک کنید."
          }
          autoComplete="off"
          readOnly={busy}
          isSendCodeDisabled={(!isValid && !hasChallenge) || isCodeSent || busy}
          isSendingCode={isSendingCode}
        />

        {!isEditing && (
          <>
            <PasswordInput
              label="رمز عبور"
              isRequired
              {...register("password")}
              readOnly={busy || hasChallenge}
              error={errors.password?.message}
              autoComplete="new-password"
            >
              <PasswordCriteria password={password} />
            </PasswordInput>

            <PasswordInput
              label="تکرار رمز عبور"
              isRequired
              {...register("confirmPassword")}
              readOnly={busy || hasChallenge}
              error={errors.confirmPassword?.message}
              autoComplete="new-password"
            />
          </>
        )}

        <div className="flex flex-col gap-3 mt-2">
          <Checkbox
            label="قوانین زدلنسر و حریم خصوصی را می‌پذیرم. *"
            hasError={!!errors.termsAccepted}
            {...register("termsAccepted")}
            disabled={isEditing}
          />
          <a href="/parent/terms?from=jobseeker" target="_blank" rel="noopener noreferrer" className="self-start text-caption font-bold text-action-primary hover:underline">مشاهده قوانین زدلنسر و حریم خصوصی</a>
        </div>

        <AuthActions>
          <Button type="button" variant="secondary" onClick={onPrev} disabled={busy} fullWidth>
            بازگشت
          </Button>
          <Button
            type="submit"
            variant="primary"
            fullWidth
            disabled={isEditing ? busy : (!isValid || !isCodeSent || busy)}
          >
          {isLoggingIn
            ? "در حال ورود..."
            : isUnder18
            ? "ادامه: اطلاعات والد"
            : "پایان"}
          </Button>
        </AuthActions>
      </form>

      {sendCodeToastError && (
        <Toast title="خطا" description={sendCodeToastError} onClose={() => setSendCodeToastError(null)} duration={6000} />
      )}

      <PhoneVerificationModal
        isOpen={isModalOpen && hasChallenge}
        onClose={() => {
          if (busy) return;
          setIsModalOpen(false);
          setResendError(null);
        }}
        onEditPhone={() => {
          if (busy) return;
          setIsModalOpen(false);
          setResendError(null);
          setVerificationError(null);
        }}
        phone={challenge?.phone ?? phone}
        otpTiming={challenge?.timing}
        onVerify={handleVerifyCode}
        isLoading={isVerifying}
        error={verificationError}
        resendError={resendError}
        onResend={handleResendOtp}
        isResending={isResending}
      />
    </>
  );
}