import {
  ArrowRight,
  FileText,
  ShieldCheck,
} from "lucide-react";
import {
  Link,
  useNavigate,
  useSearchParams,
} from "react-router-dom";

import { ParentAuthLayout } from "@/components/features/Auth/Parent/ParentAuthLayout";
import { Button } from "@/components/ui/Button";

const SAMPLE_SECTIONS = [
  {
    title: "۱. شرایط استفاده",
    body: "استفاده از خدمات زدلنسر به معنی مطالعه و پذیرش شرایط استفاده از سامانه است. کاربر متعهد می‌شود اطلاعات صحیح و به‌روز در سامانه ثبت کند.",
  },
  {
    title: "۲. مسئولیت والد یا سرپرست",
    body: "والد یا سرپرست مسئول بررسی اطلاعات ثبت‌شده و نظارت بر استفاده نوجوان از خدماتی است که در چارچوب سامانه ارائه می‌شوند.",
  },
  {
    title: "۳. مدارک و احراز هویت",
    body: "مدارک هویتی و اطلاعات ارائه‌شده برای بررسی و تأیید حساب استفاده می‌شوند. کاربر باید از ارسال مدارک مخدوش یا متعلق به اشخاص دیگر خودداری کند.",
  },
  {
    title: "۴. حریم خصوصی و حفاظت از اطلاعات",
    body: "اطلاعات حساب و مدارک بارگذاری‌شده در محدوده ارائه خدمات، پشتیبانی، امنیت و الزامات اجرایی سامانه مورد استفاده قرار می‌گیرند.",
  },
  {
    title: "۵. تغییرات قوانین",
    body: "این متن صرفاً نمونه نمایشی است و در نسخه نهایی محصول با متن تأییدشده جایگزین خواهد شد.",
  },
];

export default function ParentTermsPage() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const fromOtherRole = ["employer", "jobseeker"].includes(params.get("from") ?? "");

  return (
    <ParentAuthLayout activeTab="signup" hideTabs>
      <article className="mx-auto w-full max-w-[680px]">
        <div className="flex items-start gap-3">
          <span className="grid size-11 shrink-0 place-items-center rounded-full bg-info-soft text-action-primary">
            <FileText size={20} aria-hidden="true" />
          </span>
          <div>
            <p className="text-caption font-bold text-action-primary">
              صفحه نمونه
            </p>
            <h1 className="mt-1 text-page-title font-black text-text-primary">
              قوانین زدلنسر و حریم خصوصی
            </h1>
            <p className="mt-2 text-label leading-7 text-text-secondary">
              این صفحه برای نمایش نمونه قوانین طراحی شده است. برای ادامه ثبت‌نام،
              پس از مطالعه می‌توانی به مرحله حساب کاربری برگردی.
            </p>
          </div>
        </div>

        <div className="mt-5 flex items-start gap-3 rounded-xl border border-info/20 bg-info-soft p-4">
          <ShieldCheck
            size={19}
            className="mt-0.5 shrink-0 text-action-primary"
            aria-hidden="true"
          />
          <p className="text-label leading-7 text-text-secondary">
            این محتوا نمونه است و متن حقوقی نهایی محسوب نمی‌شود.
          </p>
        </div>

        <div className="mt-5 space-y-5 rounded-xl border border-border-decorative bg-white p-5">
          {SAMPLE_SECTIONS.map((section) => (
            <section key={section.title}>
              <h2 className="text-section-title font-bold text-text-primary">
                {section.title}
              </h2>
              <p className="mt-2 text-label leading-8 text-text-secondary">
                {section.body}
              </p>
            </section>
          ))}
        </div>

        {fromOtherRole ? <p className="mt-6 text-label text-text-secondary">برای ادامه ثبت‌نام، این تب را ببند و به فرم قبلی برگرد.</p> : <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-[180px_minmax(0,1fr)]">
          <Button
            type="button"
            variant="secondary"
            fullWidth
            startIcon={<ArrowRight size={16} aria-hidden="true" />}
            onClick={() => navigate(-1)}
          >
            بازگشت
          </Button>

          <Link
            to="/parent/signup"
            className="btn w-full"
            data-variant="primary"
            data-size="md"
            data-color="blue"
          >
            بازگشت به ثبت‌نام والد
          </Link>
        </div>}
      </article>
    </ParentAuthLayout>
  );
}
