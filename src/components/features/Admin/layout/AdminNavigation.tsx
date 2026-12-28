import type { SidebarNavItem } from "@/types/Navigation/sidebar";

export const adminNavItems = [
  {
    label: "داشبورد",
    to: "/admin",
    end: true,
  },
  {
    label: "کارجویان",
    to: "/admin/job-seekers",
  },
  {
    label: "والدین",
    to: "/admin/parents",
  },
  {
    label: "کارفرمایان",
    to: "/admin/employers",
  },
  { label: "مالی", to: "/admin/finance" },
];

type AdminSidebarLink = {
  type: "link";
  label: string;
  to: string;
  end?: boolean;
};

type AdminSidebarGroup = {
  type: "group";
  label: string;
  children: {
    label: string;
    to: string;
  }[];
};

type AdminSidebarDisabled = {
  type: "disabled";
  label: string;
};

export type AdminSidebarItem =
  | AdminSidebarLink
  | AdminSidebarGroup
  | AdminSidebarDisabled;

export const adminSidebarItems: AdminSidebarItem[] = [
  { type: "link", label: "داشبورد", to: "/admin", end: true },
  {
    type: "group",
    label: "مدیریت کاربران",
    children: [
      { label: "کارجویان", to: "/admin/job-seekers" },
      { label: "کارفرمایان", to: "/admin/employers" },
      { label: "والدین", to: "/admin/parents" },
    ],
  },
  { type: "disabled", label: "مدیریت احراز هویت" },
  { type: "disabled", label: "مدیریت آگهی‌ها" },
  { type: "disabled", label: "مدیریت همکاری‌ها" },
  { type: "link", label: "مدیریت پرداخت‌ها", to: "/admin/finance" },
  { type: "disabled", label: "پشتیبانی و تیکت‌ها" },
  { type: "disabled", label: "مدیریت اعلان‌ها" },
  { type: "disabled", label: "گزارش فعالیت‌ها" },
];

/** Admin dashboard navigation using the shared Sidebar component. */
export const adminSharedSidebarItems: SidebarNavItem[] = [
  { key: "dashboard", label: "داشبورد", icon: "home" },
  { key: "job-seekers", label: "کارجویان", icon: "user" },
  { key: "employers", label: "کارفرمایان", icon: "user" },
  { key: "parents", label: "والدین", icon: "user" },
  { key: "verification", label: "احراز هویت", icon: "help" },
  { key: "listings", label: "مدیریت آگهی‌ها", icon: "ads" },
  { key: "collaborations", label: "مدیریت همکاری‌ها", icon: "grid" },
  { key: "payments", label: "مدیریت پرداخت‌ها", icon: "wallet" },
  { key: "support", label: "پشتیبانی و تیکت‌ها", icon: "help" },
  { key: "notifications", label: "مدیریت اعلان‌ها", icon: "chat" },
  { key: "activity-logs", label: "گزارش فعالیت‌ها", icon: "calendar" },
];

/** Main sections displayed in the mobile bottom navigation. */
export const adminBottomBarItems: SidebarNavItem[] = [
  adminSharedSidebarItems[0],
  adminSharedSidebarItems[1],
  adminSharedSidebarItems[2],
  adminSharedSidebarItems[3],
  adminSharedSidebarItems[8],
];