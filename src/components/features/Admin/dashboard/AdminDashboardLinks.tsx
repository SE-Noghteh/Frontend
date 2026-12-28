import { Link } from "react-router-dom";
import {
  Users,
  UserRound,
  BriefcaseBusiness,
  ArrowLeft,
  Wallet,
} from "lucide-react";

const dashboardLinks = [
  {
    title: "مدیریت کارجویان",
    description: "مشاهده و بررسی درخواست‌های ثبت‌نام کارجویان",
    path: "/admin/job-seekers",
    icon: Users,
    accent: "bg-ocean-8 text-ocean-3",
    number: "01",
  },
  {
    title: "مدیریت والدین",
    description: "مشاهده و بررسی اطلاعات والدین",
    path: "/admin/parents",
    icon: UserRound,
    accent: "bg-brand-peach-soft text-peach-3",
    number: "02",
  },
  {
    title: "مدیریت کارفرمایان",
    description: "مشاهده و بررسی اطلاعات کارفرمایان حقیقی و حقوقی",
    path: "/admin/employers",
    icon: BriefcaseBusiness,
    accent: "bg-green-8 text-green-2",
    number: "03",
  },
  {
    title: "مدیریت مالی",
    description: "مشاهدهٔ دفتر کل و بررسی برداشت‌ها و مقصدهای بانکی",
    path: "/admin/finance",
    icon: Wallet,
    accent: "bg-ocean-8 text-ocean-3",
    number: "04",
  },
];

export function AdminDashboardLinks() {
  return (
    <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
      {dashboardLinks.map((item) => {
        const Icon = item.icon;

        return (
          <Link
            key={item.path}
            to={item.path}
            className="group relative flex min-h-56 flex-col justify-between overflow-hidden rounded-2xl border border-border-decorative bg-surface-card p-6 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:border-ocean-6 hover:shadow-lg"
          >
            <div className="absolute -left-10 -top-10 size-32 rounded-full bg-brand-peach-pale opacity-70 transition-transform duration-300 group-hover:scale-150" />

            <div className="relative flex items-center justify-between">
              <div className={`flex size-14 items-center justify-center rounded-2xl ${item.accent}`}>
                <Icon size={26} strokeWidth={1.8} aria-hidden="true" />
              </div>

              <span className="text-sm font-semibold tracking-widest text-charcoal-3">
                {item.number}
              </span>
            </div>

            <div className="relative mt-8 flex items-end justify-between gap-4">
              <div className="flex flex-col gap-2">
                <h2 className="text-card-title font-bold text-text-primary transition-colors group-hover:text-action-primary">
                  {item.title}
                </h2>

                <p className="text-label leading-7 text-text-secondary">
                  {item.description}
                </p>
              </div>

              <div className="mb-1 flex size-9 shrink-0 items-center justify-center rounded-full bg-brand-peach-pale text-action-primary transition-all group-hover:-translate-x-1 group-hover:bg-action-primary group-hover:text-white">
                <ArrowLeft size={18} />
              </div>
            </div>
          </Link>
        );
      })}
    </div>
  );
}