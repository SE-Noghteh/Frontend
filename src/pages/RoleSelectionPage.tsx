
import { Link } from "react-router-dom";
import {
  ArrowLeft,
  ArrowRight,
  Briefcase,
  UserRound,
  ShieldCheck,
  Settings,
} from "lucide-react";

import "./roleSelection.css";

type Mode = "login" | "signup";

interface RoleSelectionPageProps {
  mode: Mode;
}

const roles = [
  {
    id: "seeker",
    title: "کارجو",
    icon: UserRound,
    image: "/images/login-images/jobseeker-auth-photo.webp",
    login: "/jobseekerlogin",
    signup: "/jobseekerlogin?mode=signup",
  },
  {
    id: "employer",
    title: "کارفرما",
    icon: Briefcase,
    image: "/images/login-images/employer-auth-photo.webp",
    login: "/employerlogin",
    signup: "/employerlogin?mode=signup",
  },
  {
    id: "parent",
    title: "والد",
    icon: ShieldCheck,
    image: "/images/login-images/jobseeker-auth-photo.webp",
    login: "/parent/login",
    signup: "/parent/signup",
  },
  {
    id: "admin",
    title: "مدیر سیستم",
    icon: Settings,
    image: "/images/login-images/employer-auth-photo.webp",
    login: "/adminlogin",
    signup: null,
  },
] as const;

export function RoleSelectionPage({
  mode,
}: RoleSelectionPageProps) {
  const isLogin = mode === "login";

  const visibleRoles = roles.filter(
    (role) => isLogin || role.signup !== null,
  );

  return (
    <div className="role-select-page font-vazirmatn" dir="rtl">
      <header className="role-select-header">
        <Link
          to="/"
          className="role-select-brand"
          aria-label="صفحه اصلی زدلنسر"
        >
          <img
            src="/images/ZedlancerLogo.svg"
            alt="زدلنسر"
          />
        </Link>

        <Link to="/" className="role-select-back">
          <ArrowRight size={17} aria-hidden="true" />
          بازگشت به خانه
        </Link>
      </header>

      <main
        className="role-select-main"
        aria-labelledby="role-select-title"
      >
        <h1 id="role-select-title">
          {isLogin ? "ورود به عنوان" : "ثبت‌نام به عنوان"}
        </h1>

        <div className="role-select-cards">
          {visibleRoles.map((role) => {
            const Icon = role.icon;

            const destination = isLogin
              ? role.login
              : role.signup;

            if (!destination) return null;

            return (
              <Link
                key={role.id}
                to={destination}
                className="role-select-card"
                data-role={role.id}
                aria-label={
                  isLogin
                    ? `ورود به حساب ${role.title}`
                    : `ثبت‌نام به عنوان ${role.title}`
                }
              >
                <div
                  className="role-select-card-media"
                  aria-hidden="true"
                >
                  <img
                    className="role-select-card-photo"
                    src={role.image}
                    alt=""
                    decoding="async"
                  />

                  <span className="role-select-card-icon">
                    <Icon size={23} strokeWidth={1.8} />
                  </span>
                </div>

                <div className="role-select-card-body">
                  <div className="role-select-card-copy">
                    <h2>{role.title}</h2>

                    <span>
                      {isLogin
                        ? `ورود به حساب ${role.title}`
                        : `ثبت‌نام به عنوان ${role.title}`}
                    </span>
                  </div>

                  <span
                    className="role-select-card-arrow"
                    aria-hidden="true"
                  >
                    <ArrowLeft
                      size={20}
                      strokeWidth={1.8}
                    />
                  </span>
                </div>
              </Link>
            );
          })}
        </div>

        <p className="role-select-switch">
          {isLogin
            ? "هنوز حساب کاربری ندارید؟"
            : "قبلاً ثبت‌نام کرده‌اید؟"}{" "}

          <Link to={isLogin ? "/signup" : "/login"}>
            {isLogin
              ? "ایجاد حساب کاربری"
              : "ورود به حساب"}
          </Link>
        </p>
      </main>
    </div>
  );
}
