import { AuthActions } from "../Shared/AuthActions";
import { scrollAuthForm } from "../Shared/scrollAuthForm";
import { EmployerStepper } from "./EmployerStepper";
import { useState, useEffect } from "react";
import { Button } from "@/components/ui/Button";
import { Input } from "../Shared/AuthInputs";
import { EmployerDocumentsForm } from "./EmployerDocumentsForm";
import { useEmployerSignup } from "@/providers/EmployerSignupProvider";
import { useSignupOptions } from "@/hooks/useSignupOptions";
import { DatePicker } from "@/components/ui/DatePicker";
import { DateObject } from "react-multi-date-picker";
import persian from "react-date-object/calendars/persian";
import persian_fa from "react-date-object/locales/persian_fa";
import { RadioGroup } from "@/components/ui/RadioGroup";

export function EmployerIdentityForm({ onBack }: { onBack: () => void }) {
  const { setIndividualIdentity, individualIdentity } = useEmployerSignup(); 
  const { options, isLoading: isLoadingOptions } = useSignupOptions("real");

  const [formData, setFormData] = useState({
    firstName: individualIdentity?.firstName || "",
    lastName: individualIdentity?.lastName || "",
    fatherName: individualIdentity?.fatherName || "",
    nationalId: individualIdentity?.nationalId || "",
    gender: individualIdentity?.gender || "female",
    birthDay: individualIdentity?.birthDay || "",
    birthMonth: individualIdentity?.birthMonth || "",
    birthYear: individualIdentity?.birthYear || "",
    province: individualIdentity?.province || "",
    city: individualIdentity?.city || "",
    address: individualIdentity?.address || "",
    postalCode: individualIdentity?.postalCode || "",
    businessName: individualIdentity?.businessName || "",
    businessField: individualIdentity?.businessField || "",
    website: individualIdentity?.website || "",
    hasLicense: individualIdentity?.hasLicense || false,
  });

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [step, setStep] = useState(2);

  const selectedDate = formData.birthYear && formData.birthMonth && formData.birthDay
    ? new DateObject({ calendar: persian, locale: persian_fa, year: Number(formData.birthYear), month: Number(formData.birthMonth), day: Number(formData.birthDay) })
    : null;

  useEffect(() => {
    scrollAuthForm();
  }, [step]);

  const handleChange = (field: string, value: string | boolean) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors((prev) => {
        const newErrors = { ...prev };
        delete newErrors[field];
        return newErrors;
      });
    }
    if (field === "nationalId" && typeof value === "string") {
      if (value && !/^\d*$/.test(value)) {
        setErrors((prev) => ({ ...prev, nationalId: "کد ملی باید فقط شامل عدد باشد" }));
      } else if (value && value.length !== 0 && value.length !== 10) {
        setErrors((prev) => ({ ...prev, nationalId: "کد ملی باید دقیقاً ۱۰ رقم باشد" }));
      }
    }
    if (field === "postalCode" && typeof value === "string") {
      if (value && !/^\d*$/.test(value)) {
        setErrors((prev) => ({ ...prev, postalCode: "کد پستی باید فقط شامل عدد باشد" }));
      } else if (value && value.length !== 0 && value.length !== 10) {
        setErrors((prev) => ({ ...prev, postalCode: "کد پستی باید دقیقاً ۱۰ رقم باشد" }));
      }
    }
  };

  const handleDateSelect = (date: DateObject | null) => {
    setFormData((prev) => ({
      ...prev,
      birthDay: date ? String(date.day) : "",
      birthMonth: date ? String(date.month.number) : "",
      birthYear: date ? String(date.year) : "",
    }));
    if (errors.birthDate) {
      setErrors((prev) => {
        const newErrors = { ...prev };
        delete newErrors.birthDate;
        return newErrors;
      });
    }
  };

  const validateForm = () => {
    const newErrors: Record<string, string> = {};
    if (!formData.firstName.trim()) newErrors.firstName = "نام خود را وارد کنید";
    if (!formData.lastName.trim()) newErrors.lastName = "نام خانوادگی خود را وارد کنید";
    if (!formData.fatherName.trim()) newErrors.fatherName = "نام پدر را وارد کنید";
    
    if (!formData.nationalId.trim()) {
      newErrors.nationalId = "کد ملی را وارد کنید";
    } else if (!/^\d{10}$/.test(formData.nationalId)) {
      newErrors.nationalId = "کد ملی باید ۱۰ رقم و فقط شامل عدد باشد";
    } else if (/^(\d)\1{9}$/.test(formData.nationalId)) {
      newErrors.nationalId = "کد ملی نمی‌تواند تکراری باشد (مثل ۱۱۱۱۱۱۱۱۱۱)";
    }

    if (!formData.birthDay || !formData.birthMonth || !formData.birthYear) {
      newErrors.birthDate = "تاریخ تولد را کامل وارد کنید";
    }
    if (!formData.province) newErrors.province = "استان را انتخاب کنید";
    if (!formData.city) newErrors.city = "شهر را انتخاب کنید";
    if (!formData.address.trim()) newErrors.address = "نشانی کامل محل سکونت را وارد کنید";
    if (!formData.postalCode.trim()) {
      newErrors.postalCode = "کد پستی را وارد کنید";
    } else if (!/^\d{10}$/.test(formData.postalCode)) {
      newErrors.postalCode = "کد پستی باید ۱۰ رقم و فقط شامل عدد باشد";
    }
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateForm()) return;

    localStorage.setItem("employerFullName", `${formData.firstName} ${formData.lastName}`);

    setIndividualIdentity({
      firstName: formData.firstName,
      lastName: formData.lastName,
      fatherName: formData.fatherName,
      nationalId: formData.nationalId,
      gender: formData.gender as "female" | "male",
      birthDay: formData.birthDay,
      birthMonth: formData.birthMonth,
      birthYear: formData.birthYear,
      province: formData.province,
      city: formData.city,
      address: formData.address,
      postalCode: formData.postalCode,
      businessName: formData.businessName,
      businessField: formData.businessField,
      website: formData.website,
      hasLicense: formData.hasLicense,
    });

    setStep(3);
  };

  if (step === 3) {
    return <EmployerDocumentsForm onBack={() => setStep(2)} />;
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="flex w-full flex-col gap-4 text-right"
      dir="rtl"
    >
      <EmployerStepper step={2} />

      <div className="flex flex-col gap-4">
        <p style={{ fontFamily: "Vazirmatn", fontSize: "16px", fontWeight: "bold", color: "#1d3557" }} className="mb-2">
          هویت فردی
        </p>

        <div className="grid grid-cols-2 gap-4">
          <Input label="نام" isRequired placeholder="" value={formData.firstName} onChange={(e) => handleChange("firstName", e.target.value)} error={errors.firstName} />
          <Input label="نام خانوادگی" isRequired placeholder="" value={formData.lastName} onChange={(e) => handleChange("lastName", e.target.value)} error={errors.lastName} />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <Input label="نام پدر" isRequired placeholder=" " value={formData.fatherName} onChange={(e) => handleChange("fatherName", e.target.value)} error={errors.fatherName} />
          <Input label="کد ملی" isRequired type="text" placeholder="**********" value={formData.nationalId} onChange={(e) => handleChange("nationalId", e.target.value)} error={errors.nationalId} />
        </div>

        <div className="auth-birth-gender grid grid-cols-1 gap-4 sm:grid-cols-2 items-start">
          <DatePicker label="تاریخ تولد شمسی" isRequired value={selectedDate} onChange={handleDateSelect} maxDate={new DateObject({ calendar: persian, locale: persian_fa })} error={errors.birthDate} />
          <RadioGroup label="جنسیت" isRequired options={[{ label: "زن", value: "female" }, { label: "مرد", value: "male" }]} value={formData.gender} onChange={(value) => handleChange("gender", value)} error={errors.gender} />
        </div>
      </div>

      <div className="flex flex-col gap-5 mt-0">
        <p style={{ fontFamily: "Vazirmatn", fontSize: "16px", fontWeight: "bold", color: "#1d3557" }} className="mb-2">
          نشانی محل سکونت
        </p>

        <div className="grid grid-cols-2 gap-4">
          <div className="flex flex-col gap-1.5">
            <label className="text-label text-text-primary font-medium">استان <span className="text-status-error">*</span></label>
            <select
              className="w-full rounded-md border border-[#457b9d] px-3 py-2 text-body text-text-primary focus:outline-none bg-surface-card cursor-pointer disabled:opacity-50"
              style={{
                appearance: "none",
                backgroundImage: "url(\"data:image/svg+xml;charset=UTF-8,%3csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%23457b9d' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3e%3cpolyline points='6 9 12 15 18 9'%3e%3c/polyline%3e%3c/svg%3e\")",
                backgroundRepeat: "no-repeat",
                backgroundPosition: "left 12px center",
                backgroundSize: "16px",
                paddingLeft: "2.5rem"
              }}
              value={formData.province}
              onChange={(e) => { handleChange("province", e.target.value); handleChange("city", ""); }}
              disabled={isLoadingOptions}
            >
              <option value="" disabled>انتخاب کنید</option>
              {Array.isArray(options?.provinces) && options.provinces.map((province) => (
                <option key={province} value={province}>{province}</option>
              ))}
            </select>
            {errors.province && <p className="text-error text-caption mt-1">{errors.province}</p>}
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="text-label text-text-primary font-medium">شهر <span className="text-status-error">*</span></label>
            <select
              className="w-full rounded-md border border-[#457b9d] px-3 py-2 text-body text-text-primary focus:outline-none bg-surface-card cursor-pointer disabled:opacity-50"
              style={{
                appearance: "none",
                backgroundImage: "url(\"data:image/svg+xml;charset=UTF-8,%3csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%23457b9d' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3e%3cpolyline points='6 9 12 15 18 9'%3e%3c/polyline%3e%3c/svg%3e\")",
                backgroundRepeat: "no-repeat",
                backgroundPosition: "left 12px center",
                backgroundSize: "16px",
                paddingLeft: "2.5rem"
              }}
              value={formData.city}
              onChange={(e) => handleChange("city", e.target.value)}
              disabled={!formData.province || isLoadingOptions}
            >
              <option value="" disabled>انتخاب کنید</option>
              {formData.province && options?.cities_by_province && Array.isArray(options.cities_by_province[formData.province]) && options.cities_by_province[formData.province].map((city) => (
                <option key={city} value={city}>{city}</option>
              ))}
            </select>
            {errors.city && <p className="text-error text-caption mt-1">{errors.city}</p>}
          </div>
        </div>

        <Input label="نشانی کامل محل سکونت" isRequired placeholder="    " value={formData.address} onChange={(e) => handleChange("address", e.target.value)} error={errors.address} />
        <Input label="کد پستی" isRequired placeholder="**********" value={formData.postalCode} onChange={(e) => handleChange("postalCode", e.target.value)} error={errors.postalCode} />
      </div>

      <div className="flex flex-col gap-5 mt-2">
        <p style={{ fontFamily: "Vazirmatn", fontSize: "16px", fontWeight: "bold", color: "#1d3557" }} className="mb-2">
          کسب‌وکار شما (اختیاری)
        </p>

        <Input label="نام نمایشی یا برند" placeholder="  " value={formData.businessName} onChange={(e) => handleChange("businessName", e.target.value)} />
        <Input label="حوزه‌های فعالیت" placeholder="   " value={formData.businessField} onChange={(e) => handleChange("businessField", e.target.value)} />
        <Input label="وب‌سایت یا صفحه کسب‌وکار" placeholder="https://example.com" type="url" dir="ltr" value={formData.website} onChange={(e) => handleChange("website", e.target.value)} />

        <label className="flex items-center justify-start gap-3 cursor-pointer group mt-2 w-full">
          <input type="checkbox" checked={formData.hasLicense} onChange={(e) => handleChange("hasLicense", e.target.checked)} className="w-5 h-5 appearance-none rounded border-2 border-action-primary bg-white checked:bg-white checked:bg-[url('data:image/svg+xml;charset=utf-8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%2024%2024%22%20fill%3D%22none%22%20stroke%3D%22%231d3557%22%20stroke-width%3D%223%22%20stroke-linecap%3D%22round%22%20stroke-linejoin%3D%22round%22%3E%3Cpolyline%20points%3D%2220%206%209%2017%204%2012%22%3E%3C%2Fpolyline%3E%3C%2Fsvg%3E')] checked:bg-center checked:bg-no-repeat checked:bg-[length:14px_14px] cursor-pointer transition-all flex-shrink-0" />
          <span className="text-label text-text-primary text-right">کسب‌وکار دارای جواز دارم</span>
        </label>
      </div>

      <AuthActions>
          <Button type="button" onClick={onBack} variant="secondary" fullWidth>
          بازگشت
        </Button>
          <Button type="submit" fullWidth>
          ادامه؛ بارگذاری مدارک
        </Button>
        </AuthActions>
    </form>
  );
}