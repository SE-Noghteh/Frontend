
import type {
  ComponentProps,
  FormEventHandler,
  ReactNode,
} from "react";

import { Link } from "react-router-dom";
import { Button } from "@/components/ui/Button";
import { AuthField } from "./AuthField";
import { AuthHeading } from "./AuthHeading";
import { SessionExpiredNotice } from "../SessionExpiredNotice";

type FieldProps = Omit<
  ComponentProps<typeof AuthField>,
  "label" | "password"
>;

interface SharedLoginFormProps {
  title: string;
  description: string;

  mobile?: FieldProps;
  username?: FieldProps;
  password: FieldProps;

  forgotPasswordTo?: string;
  signupTo?: string;
  signupPrompt?: string;

  isLoading: boolean;
  onSubmit: FormEventHandler<HTMLFormElement>;

  notice?: ReactNode;
  children?: ReactNode;
}

export function SharedLoginForm({
  title,
  description,
  mobile,
  username,
  password,
  forgotPasswordTo,
  signupTo,
  signupPrompt = "هنوز حساب نداری؟",
  isLoading,
  onSubmit,
  notice,
  children,
}: SharedLoginFormProps) {
  return (
    <form
      onSubmit={onSubmit}
      noValidate
      dir="rtl"
      className="mx-auto flex w-full max-w-[620px] flex-col gap-4"
    >
      <AuthHeading description={description}>
        {title}
      </AuthHeading>

      <SessionExpiredNotice />

      {notice}

      {username && (
        <AuthField
          label="نام کاربری"
          type="text"
          autoComplete="username"
          dir="ltr"
          placeholder="نام کاربری"
          {...username}
        />
      )}

      {mobile && (
        <AuthField
          label="شماره موبایل"
          type="tel"
          inputMode="tel"
          autoComplete="off"
          dir="ltr"
          placeholder="09123456789"
          {...mobile}
        />
      )}

      <AuthField
        label="رمز عبور"
        password
        dir="ltr"
        autoComplete="new-password"
        placeholder="••••••••"
        {...password}
      />

      {forgotPasswordTo && (
        <div className="flex items-center justify-start">
          <Link
            to={forgotPasswordTo}
            className="text-caption font-bold text-action-primary hover:underline"
          >
            رمز را فراموش کرده‌ای؟
          </Link>
        </div>
      )}

      <Button
        type="submit"
        fullWidth
        loading={isLoading}
        disabled={isLoading}
        className="mt-1"
      >
        ورود
      </Button>

      {signupTo && (
        <p className="text-center text-caption text-text-secondary">
          {signupPrompt}{" "}
          <Link
            to={signupTo}
            className="font-bold text-action-primary hover:underline"
          >
            ساخت حساب
          </Link>
        </p>
      )}

      {children}
    </form>
  );
}
