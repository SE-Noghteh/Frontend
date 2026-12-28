import type { ComponentProps } from "react";
import { Button } from "@/components/ui/Button";
import { AuthField } from "./AuthField";

type Props = ComponentProps<typeof AuthField> & {
  isRequired?: boolean;
  onSendCode?: () => void;
  isCodeSent?: boolean;
  isSendCodeDisabled?: boolean;
  isSendingCode?: boolean;
};

export function AuthPhoneInput({ label, helperText, error, isRequired, onSendCode, isCodeSent = false,
  isSendCodeDisabled = false, isSendingCode = false, value, ...props }: Props) {
  const invalid = !/^09\d{9}$/.test(String(value ?? ""));
  return (
    <div className="flex w-full flex-col gap-1.5">
      <span className="text-label font-bold text-text-primary">{label}</span>
      <div className="flex w-full items-start gap-2">
        <div className="min-w-0 flex-1">
          <AuthField {...props} label="" aria-label={label} type="tel" inputMode="tel" requiredMark={isRequired}
            value={value ?? ""} disabled={isCodeSent || props.disabled} locked={isCodeSent}
            error={isCodeSent ? undefined : error} />
        </div>
        {!isCodeSent && onSendCode && <Button type="button" variant="secondary" onClick={onSendCode}
          disabled={invalid || isSendCodeDisabled || isSendingCode} loading={isSendingCode} className="h-11 whitespace-nowrap">ارسال کد</Button>}
      </div>
      {isCodeSent ? <p className="text-caption text-success">شماره همراه تأیید شد.</p>
        : !error && (isSendingCode || helperText) ? <p className="text-caption leading-6 text-text-secondary">{isSendingCode ? "در حال بررسی و ارسال کد..." : helperText}</p> : null}
    </div>
  );
}
