
import { useState, type FormEvent } from "react";

import { Input } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";
import { Toast } from "@/components/ui/Toast";

import { parentService } from "@/services/Auth/JobSeeker/parentInfoStepService";
import type { ParentInviteResponse } from "@/types/Auth/jobSeekerRegister";
import { normalizeDigits } from "@/utils/normalizeDigits";

interface ParentRegistrationFormProps {
  onSuccess: (response: ParentInviteResponse) => void;
  userPhone?: string;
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

    try {
      setLoading(true);

      const response = await parentService.inviteParent({
        first_name: normalizedFirstName,
        last_name: normalizedLastName,
        phone: normalizedPhone,
      });

      onSuccess(response);
    } catch (error: unknown) {
      const apiError = error as {
        response?: {
          data?: {
            message?: string;
            messages?: string[];
          };
        };
      };

      const message =
        apiError.response?.data?.message ||
        apiError.response?.data?.messages?.[0] ||
        "ثبت اطلاعات والد با خطا مواجه شد.";

      setToast(message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <form
        onSubmit={handleSubmit}
        className="flex flex-col gap-5"
        dir="rtl"
      >
        <div>
          <h2 className="text-section font-bold text-text-primary">
            اطلاعات والد یا سرپرست
          </h2>

          <p className="mt-2 text-body leading-7 text-text-secondary">
            برای تکمیل فرایند ثبت‌نام، اطلاعات یکی از والدین یا سرپرست خود
            را وارد کنید.
          </p>
        </div>

        <Input
          label="نام والد"
          placeholder="نام والد را وارد کنید"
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
          placeholder="نام خانوادگی والد را وارد کنید"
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
          placeholder="09123456789"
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

        <div className="rounded-md bg-surface-info p-3">
          <p className="text-caption leading-6 text-text-secondary">
            پس از ثبت اطلاعات، یک کد دعوت برای شما نمایش داده می‌شود.
            باید این کد را در اختیار والد خود قرار دهید تا هنگام ثبت‌نام
            آن را وارد کند و حساب‌های شما به یکدیگر متصل شوند.
          </p>
        </div>

        <Button
          type="submit"
          fullWidth
          loading={loading}
          disabled={loading}
        >
          ثبت اطلاعات والد
        </Button>
      </form>

      <Toast
        message={toast}
        onClose={() => setToast("")}
      />
    </>
  );
}
