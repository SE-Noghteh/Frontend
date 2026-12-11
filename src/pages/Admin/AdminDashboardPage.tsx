import { LayoutDashboard } from "lucide-react";

import { AdminPageContainer } from "@/components/features/Admin/shared/AdminPageContainer";
import { AdminPageHeader } from "@/components/features/Admin/shared/AdminPageHeader";
import { AdminDashboardLinks } from "@/components/features/Admin/dashboard/AdminDashboardLinks";

export function AdminDashboardPage() {
  return (
    <AdminPageContainer>
      <AdminPageHeader
        title="داشبورد مدیریت"
        description="به پنل مدیریت خوش آمدید. برای شروع، یکی از بخش‌های زیر را انتخاب کنید."
      />

      <section className="flex flex-col gap-5">
        <div className="flex items-center gap-3">
          <div className="flex size-10 items-center justify-center rounded-xl bg-brand-peach-pale text-peach-3">
            <LayoutDashboard size={20} />
          </div>

          <div className="flex flex-col gap-1">
            <h2 className="text-section-title font-bold text-text-primary">
              بخش‌های مدیریتی
            </h2>
            <p className="text-caption text-text-secondary">
              برای ورود به هر بخش، کارت مربوط به آن را انتخاب کنید.
            </p>
          </div>
        </div>

        <AdminDashboardLinks />
      </section>
    </AdminPageContainer>
  );
}