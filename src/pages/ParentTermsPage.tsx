import {
  ArrowRight,
  FileText,
} from "lucide-react";
import {
  Link,
  useNavigate,
} from "react-router-dom";

import { ParentAuthLayout } from "@/components/features/Auth/Parent/ParentAuthLayout";
import { Button } from "@/components/ui/Button";

export default function ParentTermsPage() {
  const navigate = useNavigate();

  return (
    <ParentAuthLayout
      activeTab="signup"
      hideTabs
    >
      <article className="mx-auto w-full max-w-[680px]">
        <div className="flex items-start gap-3">
          <span className="grid size-11 shrink-0 place-items-center rounded-full bg-info-soft text-action-primary">
            <FileText
              size={20}
              aria-hidden="true"
            />
          </span>

          <div>
            <p className="text-caption font-bold text-action-primary">
              نسخه نمونه
            </p>

            <h1 className="mt-1 text-page-title font-black text-text-primary">
              قوانین زدلنسر و حریم خصوصی
            </h1>

            <p className="mt-2 text-label leading-7 text-text-secondary">
              این صفحه فعلاً نمونه است و بعداً متن نهایی
              حقوقی و سیاست حریم خصوصی پروژه جایگزین آن
              می‌شود.
            </p>
          </div>
        </div>

        <div className="mt-6 space-y-5 rounded-xl border border-border-decorative bg-white p-5">
          <section>
            <h2 className="text-section-title font-bold text-text-primary">
              ۱. نقش والد
            </h2>

            <p className="mt-2 text-label leading-8 text-text-secondary">
              والد یا سرپرست قانونی تأیید می‌کند اطلاعاتی
              که هنگام ثبت‌نام ارائه شده صحیح است و در
              فرایندهای مرتبط با نوجوان، مسئولیت‌های
              تعیین‌شده در سامانه را می‌پذیرد.
            </p>
          </section>

          <section>
            <h2 className="text-section-title font-bold text-text-primary">
              ۲. استفاده از مدارک
            </h2>

            <p className="mt-2 text-label leading-8 text-text-secondary">
              تصویر مدرک هویتی و ویدیوی تأیید فقط برای
              احراز هویت و بررسی حساب والد استفاده می‌شوند
              و نباید به‌صورت عمومی نمایش داده شوند.
            </p>
          </section>

          <section>
            <h2 className="text-section-title font-bold text-text-primary">
              ۳. حریم خصوصی
            </h2>

            <p className="mt-2 text-label leading-8 text-text-secondary">
              اطلاعات حساب فقط در محدوده لازم برای ارائه
              خدمات، امنیت حساب و ارتباط والد با کارجو
              استفاده می‌شوند.
            </p>
          </section>

          <section>
            <h2 className="text-section-title font-bold text-text-primary">
              ۴. تغییرات بعدی
            </h2>

            <p className="mt-2 text-label leading-8 text-text-secondary">
              این متن نمونه است. پیش از انتشار محصول،
              نسخه نهایی قوانین باید توسط تیم محصول و
              حقوقی تأیید و جایگزین شود.
            </p>
          </section>
        </div>

        <div className="mt-6 flex flex-col gap-2 sm:flex-row sm:justify-between">
          <Button
            type="button"
            variant="secondary"
            startIcon={
              <ArrowRight
                size={16}
                aria-hidden="true"
              />
            }
            onClick={() => navigate(-1)}
            className="w-full sm:w-auto sm:min-w-[150px]"
          >
            بازگشت
          </Button>

          <Link
            to="/parent/signup"
            className="text-caption font-bold text-action-primary hover:underline"
          >
            رفتن به ثبت‌نام والد
          </Link>
        </div>
      </article>
    </ParentAuthLayout>
  );
}
