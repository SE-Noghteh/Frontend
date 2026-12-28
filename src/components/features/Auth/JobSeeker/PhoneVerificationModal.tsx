import { useState, useEffect, useRef } from "react";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import { Toast } from "@/components/ui/Toast";
import { resolveErrorMessage } from "@/utils/resolveErrorMessage";

type ErrorType = "invalid-code" | "timeout" | "sms-failed" | "too-many-attempts" | null;

/** Absolute deadlines in milliseconds, calculated from the server's OTP response. */
export interface OtpTiming {
  expiresAt: number | null;
  resendAt: number | null;
}

interface PhoneVerificationModalProps {
  isOpen: boolean;
  onClose: () => void;
  onEditPhone: () => void;
  phone: string;
  onVerify: (code: string) => void;
  simulateError?: ErrorType;
  isLoading?: boolean;
  error?: string | null;
  resendError?: string | null;
  onResend?: (onSuccess: () => void) => void;
  isResending?: boolean;
  /** Optional for existing password-reset callers. Required by the signup flow. */
  otpTiming?: OtpTiming;
}

const CODE_TTL_SECONDS = 300;
const RESEND_COOLDOWN_SECONDS = 60;
const MAX_ATTEMPTS = 5;

function defaultTiming(): OtpTiming {
  const now = Date.now();
  return {
    expiresAt: now + CODE_TTL_SECONDS * 1000,
    resendAt: now + RESEND_COOLDOWN_SECONDS * 1000,
  };
}

function secondsRemaining(deadline: number | null): number {
  return deadline === null ? 0 : Math.max(0, Math.ceil((deadline - Date.now()) / 1000));
}

export function PhoneVerificationModal({
  isOpen,
  onClose,
  onEditPhone,
  phone,
  onVerify,
  simulateError = null,
  isLoading = false,
  error = null,
  resendError = null,
  onResend,
  isResending = false,
  otpTiming,
}: PhoneVerificationModalProps) {
  const [code, setCode] = useState<string[]>(Array(6).fill(""));
  const [fallbackTiming, setFallbackTiming] = useState<OtpTiming>(defaultTiming);
  const [timeLeft, setTimeLeft] = useState(CODE_TTL_SECONDS);
  const [resendCooldown, setResendCooldown] = useState(RESEND_COOLDOWN_SECONDS);
  const [attemptsTimeLeft, setAttemptsTimeLeft] = useState(600);
  const inputRefs = useRef<(HTMLInputElement | null)[]>([]);

  const [hasAttemptedSubmit, setHasAttemptedSubmit] = useState(false);
  const [failedAttempts, setFailedAttempts] = useState(0);

  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [toastTitle, setToastTitle] = useState<string>("");

  const timing = otpTiming ?? fallbackTiming;
  const missingExpiry = timing.expiresAt === null;
  const missingResendTime = timing.resendAt === null;
  const isTimeout = (!missingExpiry && timeLeft === 0) || simulateError === "timeout";
  const isSmsFailed = simulateError === "sms-failed";
  const isTooManyAttemptsByServer = simulateError === "too-many-attempts";
  const isCodeBurned = failedAttempts >= MAX_ATTEMPTS;
  const isTooManyAttempts = isCodeBurned || isTooManyAttemptsByServer;

  const remainingAttempts = Math.max(MAX_ATTEMPTS - failedAttempts, 0);

  const farsiError = resolveErrorMessage(error);

  // const isRateLimitError =
  //   !!error &&
  //   (error.toLowerCase().includes("wait before requesting") ||
  //   error.toLowerCase().includes("rate limit") ||
  //   error.toLowerCase().includes("too many requests"));
  const isRateLimitError = !!resendError;

  const isCodeInvalid =
    hasAttemptedSubmit &&
    !!error &&
    !isSmsFailed &&
    !isTooManyAttempts &&
    !isTimeout &&
    !isRateLimitError;

  const showToastForError =
    !!error &&
    !isCodeInvalid &&
    !isSmsFailed &&
    !isTooManyAttempts &&
    !isTimeout;

  // Keep the original default timing for existing callers without server timing.
  useEffect(() => {
    if (isOpen && !otpTiming) setFallbackTiming(defaultTiming());
  }, [isOpen, otpTiming]);

  // Reset the six inputs when the server issues a new challenge, not its deadlines.
  useEffect(() => {
    setCode(Array(6).fill(""));
    setHasAttemptedSubmit(false);
    setFailedAttempts(0);
    setAttemptsTimeLeft(600);
  }, [timing]);

  useEffect(() => {
    if (!isOpen) return;

    const focusTimer = window.setTimeout(() => inputRefs.current[0]?.focus(), 100);
    const refresh = () => {
      setTimeLeft(secondsRemaining(timing.expiresAt));
      setResendCooldown(secondsRemaining(timing.resendAt));
    };
    refresh();
    const timer = window.setInterval(refresh, 250);
    // Recalculate from absolute deadlines after a background tab resumes.
    window.addEventListener("focus", refresh);
    document.addEventListener("visibilitychange", refresh);

    return () => {
      window.clearTimeout(focusTimer);
      window.clearInterval(timer);
      window.removeEventListener("focus", refresh);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [isOpen, timing]);

  useEffect(() => {
    if (!isOpen || !isTooManyAttemptsByServer) return;

    const timer = window.setInterval(() => {
      setAttemptsTimeLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);

    return () => window.clearInterval(timer);
  }, [isOpen, isTooManyAttemptsByServer]);

  useEffect(() => {
    if (!isOpen || (!error && !isSmsFailed && !isTooManyAttempts && !isTimeout)) {
      setToastMessage(null);
      return;
    }

    if (isSmsFailed) {
      setToastTitle("ارسال پیامک ناموفق بود");
      setToastMessage("اتصال اینترنت را بررسی کن و دوباره تلاش کن.");
    } else if (isTooManyAttemptsByServer) {
      setToastTitle("تعداد تلاش‌ها از حد مجاز گذشت");
      setToastMessage(
        `برای امنیت حسابت، تا ${formatTime(attemptsTimeLeft)} دیگر دوباره تلاش کن.`
      );
    } else if (isTimeout) {
      setToastTitle("اعتبار کد تمام شده است");
      setToastMessage("یک کد جدید درخواست کن؛ کد قبلی دیگر معتبر نیست.");
    } else if (isRateLimitError) {
      setToastTitle("ارسال مجدد هنوز مجاز نیست");
      setToastMessage("برای دریافت مجدد کد، لطفاً بعد از زمان اعلام‌شده دوباره تلاش کن.");
    } else if (showToastForError) {
      setToastTitle("خطا در اطلاعات وارد شده");
      setToastMessage(farsiError);
    } else {
      setToastMessage(null);
    }
  }, [
    isOpen,
    error,
    isSmsFailed,
    isTooManyAttemptsByServer,
    isTooManyAttempts,
    isTimeout,
    isRateLimitError,
    showToastForError,
    farsiError,
    attemptsTimeLeft,
  ]);

  function formatTime(seconds: number) {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m}:${s < 10 ? "0" : ""}${s}`;
  }

  const maskPhone = (phoneStr: string) => {
    if (phoneStr.length !== 11) return phoneStr;
    return `${phoneStr.slice(0, 4)} *** ${phoneStr.slice(7)}`;
  };

  const handleChange = (index: number, value: string) => {
    if (!/^\d*$/.test(value)) return;

    const newCode = [...code];
    newCode[index] = value.substring(value.length - 1);
    setCode(newCode);

    if (value && index < 5) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handleKeyDown = (
    index: number,
    e: React.KeyboardEvent<HTMLInputElement>
  ) => {
    if (e.key === "Backspace" && !code[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
  };

  const isBlockingError =
    missingExpiry || isTooManyAttemptsByServer || isSmsFailed || isTimeout || isCodeBurned;
  const isInputDisabled = isBlockingError || isLoading || isResending;
  const canResend =
    !missingResendTime && resendCooldown === 0 && !isLoading && !isResending;

  const handleSubmit = () => {
    const fullCode = code.join("");
    if (fullCode.length === 6 && !isInputDisabled && timing.expiresAt !== null && Date.now() < timing.expiresAt) {
      setHasAttemptedSubmit(true);
      setFailedAttempts((prev) => Math.min(prev + 1, MAX_ATTEMPTS));
      onVerify(fullCode);
    }
  };

  const resetTimersAfterResend = () => {
    // Signup provides a fresh otpTiming through props on each successful resend.
    if (!otpTiming) setFallbackTiming(defaultTiming());
    setCode(Array(6).fill(""));
    setHasAttemptedSubmit(false);
    setFailedAttempts(0);
    inputRefs.current[0]?.focus();
  };

  const handleResendCode = () => {
    if (!isOpen || !canResend || timing.resendAt === null || Date.now() < timing.resendAt) return;

    if (onResend) {
      onResend(resetTimersAfterResend);
    } else {
      resetTimersAfterResend();
    }
  };

  return (
    <>
      <Modal isOpen={isOpen} onClose={onClose}>
        <div className="flex flex-col w-full text-right font-vazirmatn" dir="rtl">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-[18px] font-bold text-action-primary">
              تأیید شماره‌ی همراه
            </h3>
            <button
              type="button"
              onClick={onClose}
              className="w-8 h-8 flex items-center justify-center rounded-full border border-gray-300 text-gray-500 hover:bg-gray-100"
              aria-label="بستن"
              disabled={isLoading || isResending}
            >
              <svg
                width="16"
                height="16"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <line x1="18" y1="6" x2="6" y2="18"></line>
                <line x1="6" y1="6" x2="18" y2="18"></line>
              </svg>
            </button>
          </div>

          <p className="text-label text-text-secondary mb-6">
            {isSmsFailed ? (
              <>
                پیامک به شماره‌ی{" "}
                <span dir="ltr" className="inline-block">
                  {maskPhone(phone)}
                </span>{" "}
                ارسال نشد.
              </>
            ) : (
              <>
                کد شش‌رقمی به شماره‌ی{" "}
                <span dir="ltr" className="inline-block">
                  {maskPhone(phone)}
                </span>{" "}
                پیامک شد.
              </>
            )}
          </p>

          <div className="mb-6">
            <label className="text-label font-bold text-text-primary block mb-3">
              کد تأیید شش‌رقمی
            </label>

            <div
              className="grid grid-cols-6 gap-2 w-full"
              dir="ltr"
            >
              {code.map((digit, index) => (
                <input
                  key={index}
                  ref={(el) => {
                    inputRefs.current[index] = el;
                  }}
                  type="text"
                  inputMode="numeric"
                  maxLength={1}
                  value={digit}
                  onChange={(e) => handleChange(index, e.target.value)}
                  onKeyDown={(e) => handleKeyDown(index, e)}
                  dir="ltr"
                  disabled={isInputDisabled}
                  className={`w-full h-14 text-center text-xl rounded-lg outline-none transition-all duration-200 border placeholder:text-gray-400 focus:placeholder:text-gray-500
                    ${
                      isInputDisabled
                        ? "bg-disabled-surface border-transparent text-disabled-text cursor-not-allowed"
                        : isCodeInvalid
                        ? "border-status-error text-status-error bg-surface-card"
                        : "border-[#93c5fd] focus:border-[#9ca3af] text-action-primary bg-white"
                    }
                  `}
                  placeholder="-"
                />
              ))}
            </div>

            {(missingExpiry || missingResendTime) && (
              <p role="alert" className="text-caption text-status-error mt-1">
                زمان اعتبار یا ارسال مجدد از سرور دریافت نشد.
              </p>
            )}

            {isCodeInvalid && !isLoading && (
              <p className="text-caption text-status-error mt-1">
                کد وارد شده درست نیست. {remainingAttempts} تلاش دیگر باقی مانده است.
              </p>
            )}

            {isCodeBurned && !isSmsFailed && !isTooManyAttemptsByServer && (
              <p className="text-caption text-status-error mt-1 font-medium">
                این کد باطل شد. برای ادامه، کد جدید درخواست کن.
              </p>
            )}
          </div>

          {isTooManyAttemptsByServer && (
            <div className="flex flex-col gap-2 mb-4">
              <p className="text-caption text-status-error text-right pl-2 font-medium">
                تلاش بعدی ممکن است: {formatTime(attemptsTimeLeft)}
              </p>
            </div>
          )}

          <div className="flex items-center justify-between gap-3 text-sm mb-4">
            <span className="text-text-secondary text-[13px]">
              {missingResendTime
                ? "زمان ارسال مجدد نامشخص است"
                : resendCooldown > 0
                  ? `می‌توانی تا ${formatTime(resendCooldown)} دیگر کد جدید بگیری.`
                  : "می‌توانید کد جدید درخواست کنید."}
            </span>
            {resendCooldown > 0 ? (
              <button type="button" onClick={onEditPhone}
                disabled={isLoading || isResending}
                className="text-action-primary text-[13px] font-bold hover:underline disabled:opacity-50">
                ویرایش شماره
              </button>
            ) : (
              <Button
                type="button"
                variant="secondary"
                className="text-[13px] h-[36px] px-4"
                onClick={handleResendCode}
                disabled={!canResend}
                loading={isResending}
              >
                {isResending
                  ? "در حال ارسال..."
                  : missingResendTime
                  ? "زمان ارسال مجدد نامشخص است"
                  : resendCooldown > 0
                  ? `ارسال دوباره‌ی کد تا ${formatTime(resendCooldown)}`
                  : "ارسال دوباره‌ی کد"}
              </Button>
            )}
          </div>

          <Button
            type="button"
            onClick={handleSubmit}
            fullWidth
            disabled={code.join("").length !== 6 || isInputDisabled}
            className="mt-8 py-2.5 rounded-lg font-bold transition-all"
            style={{
              backgroundColor: code.join("").length === 6 && !isInputDisabled ? "#1d3557" : "#e5e7eb",
              color: code.join("").length === 6 && !isInputDisabled ? "white" : "#9ca3af",
            }}
          >
            {isLoading
              ? "در حال تایید..."
              : isCodeBurned
              ? "کد باطل شد — کد جدید بگیر"
              : "تأیید و ادامه"}
          </Button>
        </div>
      </Modal>

      {isOpen && toastMessage && (
        <Toast
          title={toastTitle}
          description={toastMessage}
          onClose={() => {
            setToastMessage(null);
          }}
          duration={6000}
        />
      )}
    </>
  );
}
