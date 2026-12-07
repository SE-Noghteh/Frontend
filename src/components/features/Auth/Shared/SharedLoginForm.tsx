import type { ComponentProps, FormEventHandler, ReactNode } from "react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/Button";
import { AuthField } from "./AuthField";
import { AuthHeading } from "./AuthHeading";
import { SessionExpiredNotice } from "../SessionExpiredNotice";

type FieldProps = Omit<ComponentProps<typeof AuthField>, "label" | "password">;

interface SharedLoginFormProps {
  title: string;
  description: string;
  mobile: FieldProps;
  password: FieldProps;
  forgotPasswordTo: string;
  signupTo: string;
  signupPrompt?: string;
  isLoading: boolean;
  onSubmit: FormEventHandler<HTMLFormElement>;
  notice?: ReactNode;
  children?: ReactNode;
}

export function SharedLoginForm({ title, description, mobile, password, forgotPasswordTo, signupTo,
  signupPrompt = "هنوز حساب نداری؟", isLoading, onSubmit, notice, children }: SharedLoginFormProps) {
  return (
    <form onSubmit={onSubmit} noValidate dir="rtl" className="mx-auto flex w-full max-w-[620px] flex-col gap-4">
      <AuthHeading description={description}>{title}</AuthHeading>
      <SessionExpiredNotice />
      {notice}
      <AuthField label="شماره موبایل" type="tel" inputMode="tel" autoComplete="tel" dir="rtl" placeholder="0912 123 4567" {...mobile} />
      <AuthField label="رمز عبور" password dir="rtl" autoComplete="current-password" placeholder="••••••••" {...password} />
      <div className="flex items-center justify-start">
        <Link to={forgotPasswordTo} className="text-caption font-bold text-action-primary hover:underline">رمز را فراموش کرده‌ای؟</Link>
      </div>
      <Button type="submit" fullWidth loading={isLoading} disabled={isLoading} className="mt-1">ورود</Button>
      <p className="text-center text-caption text-text-secondary">
        {signupPrompt}{" "}<Link to={signupTo} className="font-bold text-action-primary hover:underline">ساخت حساب</Link>
      </p>
      {children}
    </form>
  );
}
