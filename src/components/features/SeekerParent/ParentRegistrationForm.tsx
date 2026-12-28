
import { useState, type FormEvent } from "react";

import { Input } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";
import { Toast } from "@/components/ui/Toast";

import { parentService } from "@/services/Auth/JobSeeker/parentInfoStepService";
import type { ParentInviteResponse } from "@/types/Auth/jobSeekerRegister";
import { normalizeDigits } from "@/utils/normalizeDigits";

interface ParentRegistrationFormProps {
  onSuccess: (
    response: ParentInviteResponse,
    type: "invitation" | "registered",
    details: {
      firstName: string;
      lastName: string;
      phone: string;
    }
  ) => void;
  userPhone?: string;
}

interface ApiError {
  response?: {
    status?: number;
    data?: {
      message?: string;
      messages?: string[] | Record<string, string>;
    };
  };
}

export function ParentRegistrationForm({
  onSuccess,
  userPhone,
}: ParentRegistrationFormProps) {
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [phone, setPhone] = useState("");

  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState("");

  const [errors, setErrors] = useState({
    firstName: "",
    lastName: "",
    phone: "",
  });

  const getApiErrorMessage = (error: unknown) => {
    const apiError = error as ApiError;

    const messages = apiError.response?.data?.messages;

    const firstMessage = Array.isArray(messages)
      ? messages[0]
      : messages && typeof messages === "object"
        ? Object.values(messages)[0]
        : undefined;

    return (
      apiError.response?.data?.message ||
      firstMessage ||
      "ثبت اطلاعات والد با خطا مواجه شد."
    );
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const normalizedFirstName = firstName.trim();
    const normalizedLastName = lastName.trim();
    const normalizedPhone = normalizeDigits(phone).replace(/\s/g, "");
    const normalizedUserPhone = userPhone
      ? normalizeDigits(userPhone).replace(/\s/g, "")
      : "";

    const newErrors = {
      firstName: "",
      lastName: "",
      phone: "",
    };

    if (!normalizedFirstName) {
      newErrors.firstName = "وارد کردن نام والد الزامی است.";
    }

    if (!normalizedLastName) {
      newErrors.lastName = "وارد کردن نام خانوادگی والد الزامی است.";
    }

    if (!/^09\d{9}$/.test(normalizedPhone)) {
      newErrors.phone = "شماره موبایل باید ۱۱ رقم و با ۰۹ شروع شود.";
    } else if (
      normalizedUserPhone &&
      normalizedPhone === normalizedUserPhone
    ) {
      newErrors.phone = "شماره موبایل والد نمی‌تواند با شماره شما یکسان باشد.";
    }

    setErrors(newErrors);

    if (Object.values(newErrors).some(Boolean)) {
      return;
    }

    const parentDetails = {
      firstName: normalizedFirstName,
      lastName: normalizedLastName,
      phone: normalizedPhone,
    };

    try {
      setLoading(true);
      setToast("");

      try {
        const response = await parentService.inviteParent({
          first_name: normalizedFirstName,
          last_name: normalizedLastName,
          phone: normalizedPhone,
        });

        onSuccess(response, "invitation", parentDetails);
      } catch (inviteError: unknown) {
        const apiError = inviteError as ApiError;

        if (apiError.response?.status !== 409) {
          throw inviteError;
        }

        try {
          const response = await parentService.connectRegisteredParent({
            phone: normalizedPhone,
          });

          onSuccess(response, "registered", parentDetails);
        } catch (connectionError: unknown) {
          const connectionApiError = connectionError as ApiError;

          if (connectionApiError.response?.status === 409) {
            setToast("این والد قبلاً به حساب شما متصل شده است.");
          } else {
            setToast(getApiErrorMessage(connectionError));
          }
        }
      }
    } catch (error: unknown) {
      setToast(getApiErrorMessage(error));
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <form
        onSubmit={handleSubmit}
        className="flex flex-col gap-6"
        dir="rtl"
      >
        <div className="flex flex-col gap-2">
          <div className="flex items-center gap-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-surface-info">
              <span className="text-lg text-action-primary">+</span>
            </div>

            <h2 className="text-section font-bold text-text-primary">
              اضافه کردن والد
            </h2>
          </div>

          <p className="text-sm leading-7 text-text-secondary">
            اطلاعات یکی از والدین یا سرپرست قانونی خود را وارد کنید تا
            درخواست تأیید برای او ارسال شود.
          </p>
        </div>

        <div className="flex flex-col gap-4">
          <Input
            label="نام والد"
            value={firstName}
            onChange={(event) => {
              setFirstName(event.target.value);
              setErrors((prev) => ({ ...prev, firstName: "" }));
            }}
            isRequired
            error={errors.firstName}
          />

          <Input
            label="نام خانوادگی والد"
            value={lastName}
            onChange={(event) => {
              setLastName(event.target.value);
              setErrors((prev) => ({ ...prev, lastName: "" }));
            }}
            isRequired
            error={errors.lastName}
          />

          <Input
            label="شماره موبایل والد"
            value={phone}
            onChange={(event) => {
              setPhone(normalizeDigits(event.target.value));
              setErrors((prev) => ({ ...prev, phone: "" }));
            }}
            inputMode="numeric"
            maxLength={11}
            isRequired
            error={errors.phone}
          />
        </div>

        <div className="rounded-xl border border-border-decorative bg-surface-info p-4">
          <div className="flex items-start gap-3">
            <span className="mt-0.5 text-action-primary">ⓘ</span>

            <div className="flex flex-col gap-2">
              <p className="text-sm font-semibold text-text-primary">
                بعد از ثبت اطلاعات چه اتفاقی می‌افتد؟
              </p>

              <p className="text-caption leading-7 text-text-secondary">
                اگر والد شما در سامانه حساب کاربری نداشته باشد، پیامک
                دعوت و کد ثبت‌نام برای او ارسال می‌شود. در صورت داشتن
                حساب کاربری، درخواست اتصال برای تأیید به حساب او ارسال
                خواهد شد.
              </p>
            </div>
          </div>
        </div>

        <Button
          type="submit"
          fullWidth
          loading={loading}
          disabled={loading}
        >
          ارسال درخواست دعوت والد
        </Button>
      </form>

      <Toast
        message={toast}
        onClose={() => setToast("")}
      />
    </>
  );
}
