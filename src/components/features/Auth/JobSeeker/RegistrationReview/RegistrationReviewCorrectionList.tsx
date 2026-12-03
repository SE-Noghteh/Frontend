import type { SignupReviewResponse } from "@/types/Auth/jobSeeker_registrationReview";

interface Props {
  data: SignupReviewResponse;
}

export function RegistrationReviewCorrectionList({ data }: Props) {
  const attemptsLeft = data.corrections_remaining ?? 5;
  const maxCorrections = data.max_corrections ?? 5;
  const fieldIssues = data.field_issues || [];

  // دیکشنری برای نمایش نام فارسی فیلدها (اختیاری - برای زیبایی بیشتر)
  const fieldLabels: Record<string, string> = {
    first_name: "نام",
    last_name: "نام خانوادگی",
    national_code: "کد ملی",
    identity_document: "تصویر شناسنامه",
    verification_video: "ویدیو تایید هویت",
    phone: "شماره همراه",
  };

  return (
    <div className="flex flex-col gap-4 mt-2">
      {/* باکس فرصت‌های اصلاح */}
      <div className="bg-[#f0f5fa] border border-[#d0e0ee] rounded-lg p-5 flex flex-col gap-3">
        <div className="flex justify-between items-center">
          <span className="text-sm font-bold text-[#1d3557]">فرصت‌های اصلاح پرونده</span>
          <span className="text-sm font-bold text-[#1d3557]">{attemptsLeft} فرصت باقی‌مانده</span>
        </div>
        
        <div className="flex gap-2">
          {[...Array(maxCorrections)].map((_, i) => {
            const isFilled = i < (maxCorrections - attemptsLeft);
            return (
              <div 
                key={i} 
                className={`h-2 flex-1 rounded-full ${
                  isFilled ? "bg-[#1d3557]" : "bg-[#e8e0da]"
                }`}
              ></div>
            );
          })}
        </div>
        
        <p className="text-xs text-text-secondary leading-relaxed text-right mt-1">
          از {maxCorrections} نوبت تعیین اعتبار، اگر بعد از {attemptsLeft} نوبت دیگر پرونده را اصلاح نکنید، ثبت‌نام شما لغو می‌شود.
        </p>
      </div>

      {/* لیست خطاها */}
      <div className="border border-[#e8e0da] rounded-lg bg-white overflow-hidden">
        <div className="bg-[#fdf6f5] px-5 py-4 border-b border-[#e8e0da]">
          <span className="text-sm font-bold text-[#a3312d]">موارد نیازمند اصلاح</span>
        </div>
        <ul className="flex flex-col p-0">
          {fieldIssues.length > 0 ? (
            fieldIssues.map((issue, index) => (
              <li key={index} className="flex items-start justify-between gap-4 p-5 border-b border-[#e8e0da] last:border-b-0">
                <div className="flex flex-col gap-1 text-right w-full">
                  <span className="text-sm font-bold text-text-primary">
                    {fieldLabels[issue.field] || issue.field}
                  </span>
                  {/* 👇 نمایش مستقیم پیام فارسی ادمین */}
                  <span className="text-xs text-text-secondary leading-relaxed">
                    {issue.message}
                  </span>
                </div>
                <div className="shrink-0 mt-0.5">
                  <div className="bg-[#fdf6f5] text-[#a3312d] rounded-full p-1">
                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                    </svg>
                  </div>
                </div>
              </li>
            ))
          ) : (
            <li className="p-5 text-center text-sm text-text-secondary">
              موردی برای اصلاح یافت نشد.
            </li>
          )}
        </ul>
      </div>
    </div>
  );
}