
import { ShieldCheck } from "lucide-react";

export function AdminFooter() {
  return (
    <footer
      dir="rtl"
      className="mt-auto border-t border-ocean-4 bg-blue px-6 py-3 text-white lg:px-12"
    >
      <div className="mx-auto flex max-w-7xl flex-col items-center justify-center gap-1 sm:flex-row sm:justify-between sm:gap-4">
        <div className="flex items-center gap-2 text-caption text-ocean-7">
          <ShieldCheck size={15} className="shrink-0 text-brand-peach" />
          <span>
            پنل مدیریت زدلنسر؛ مدیریت و بررسی اطلاعات کاربران
          </span>
        </div>

        <p className="text-caption text-ocean-6">
          © ۲۰۲۶ زدلنسر
        </p>
      </div>
    </footer>
  );
}
