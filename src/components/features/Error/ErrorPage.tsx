
import type { ReactNode } from "react";

interface ErrorPageProps {
  code: string;
  title: string;
  description: string;
  icon: ReactNode;
  primaryAction?: {
    label: string;
    onClick: () => void;
    icon?: ReactNode;
  };
  secondaryAction?: {
    label: string;
    onClick: () => void;
    icon?: ReactNode;
  };
}

export function ErrorPage({
  code,
  title,
  description,
  icon,
  primaryAction,
  secondaryAction,
}: ErrorPageProps) {
  return (
    <div
      dir="rtl"
      className="relative min-h-screen w-full overflow-hidden bg-[#F6F8FC] font-vazirmatn flex flex-col"
    >
      <div className="absolute inset-0 pointer-events-none overflow-hidden">
        <div className="absolute -top-40 -right-32 w-[520px] h-[520px] rounded-full bg-blue-200/30 blur-[110px]" />
        <div className="absolute -bottom-48 -left-32 w-[560px] h-[560px] rounded-full bg-indigo-200/25 blur-[120px]" />
        <div
          className="absolute inset-0 opacity-[0.025]"
          style={{
            backgroundImage:
              "radial-gradient(#1D3557 1px, transparent 1px)",
            backgroundSize: "28px 28px",
          }}
        />
      </div>

      {/* Header */}
      <header className="relative z-10 w-full px-5 sm:px-10 lg:px-16 py-6">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <img
            src="/images/ZedlancerLogo.svg"
            alt="زدلنسر"
            className="w-[105px] sm:w-[125px] h-auto object-contain"
          />

          <button
            type="button"
            onClick={() => (window.location.href = "/")}
            className="group flex items-center gap-2 text-sm font-semibold text-slate-500 hover:text-[#24518B] transition-all duration-200"
          >
            <span>بازگشت به خانه</span>
            <svg
              viewBox="0 0 24 24"
              fill="none"
              className="w-4 h-4 group-hover:-translate-x-1 transition-transform"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M19 12H5" />
              <path d="m12 19-7-7 7-7" />
            </svg>
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="relative z-10 flex-1 flex items-center justify-center px-5 pt-8 pb-10 sm:px-8 sm:pt-10 sm:pb-12">
        <div className="w-full max-w-[920px]">
          <div className="relative overflow-hidden rounded-[30px] border border-white bg-white shadow-[0_24px_80px_-28px_rgba(29,53,87,0.22)]">
            <div className="absolute top-0 right-0 left-0 h-1.5 bg-gradient-to-l from-[#1D3557] via-[#457B9D] to-[#A8C7E5]" />

            <div className="grid grid-cols-1 md:grid-cols-[0.95fr_1.05fr] min-h-[490px]">
              {/* Illustration Section */}
              <div className="relative flex items-center justify-center overflow-hidden bg-gradient-to-br from-[#EFF5FC] via-[#F4F7FC] to-[#E8F0FA] px-8 py-12 md:py-16">
                <div className="absolute w-[330px] h-[330px] rounded-full border border-blue-200/50" />
                <div className="absolute w-[260px] h-[260px] rounded-full border border-blue-200/60" />
                <div className="absolute w-[190px] h-[190px] rounded-full bg-white/50 blur-xl" />

                <div className="absolute top-10 right-10 w-3 h-3 rounded-full bg-[#8BB5E0]/70" />
                <div className="absolute bottom-16 left-12 w-5 h-5 rounded-full border-2 border-[#8BB5E0]/60" />
                <div className="absolute top-24 left-16 w-2 h-2 rounded-full bg-[#457B9D]/40" />

                <div className="relative flex flex-col items-center">
                  <div className="relative flex items-center justify-center w-52 h-52 sm:w-60 sm:h-60 rounded-[48px] bg-white/75 border border-white shadow-[0_18px_50px_-15px_rgba(54,99,157,0.2)] backdrop-blur-md">
                    <div className="absolute inset-3 rounded-[40px] border border-blue-100/70" />

                    <div className="relative z-10 transition-transform duration-500 hover:scale-105">
                      {icon}
                    </div>
                  </div>

                  <div className="mt-9 flex items-center gap-2 rounded-full border border-blue-100 bg-white/75 px-4 py-2 shadow-sm">
                    <span className="w-2 h-2 rounded-full bg-[#457B9D]" />
                    <span className="text-xs font-semibold text-[#54708F]">
                      وضعیت درخواست
                    </span>
                    <span className="text-xs text-slate-400">|</span>
                    <span className="text-xs font-bold text-[#1D3557]">
                      {code}
                    </span>
                  </div>
                </div>
              </div>

              {/* Error Details Section */}
              <div className="flex flex-col justify-center px-7 py-12 sm:px-12 md:px-11 lg:px-14">
                <div className="mb-7">
                  <div className="inline-flex items-center gap-2 rounded-lg bg-[#EDF3FA] px-3 py-1.5 mb-5">
                    <span className="text-[11px] font-bold tracking-wide text-[#41658E]">
                      ERROR {code}
                    </span>
                  </div>

                  <h1 className="text-[76px] sm:text-[88px] leading-none font-black tracking-[-5px] text-transparent bg-clip-text bg-gradient-to-br from-[#1D3557] via-[#315D91] to-[#6D9CC5]">
                    {code}
                  </h1>

                  <h2 className="mt-5 text-xl sm:text-2xl font-extrabold text-[#1D3557] leading-relaxed">
                    {title}
                  </h2>

                  <div className="mt-5 flex items-center gap-2">
                    <div className="w-8 h-[3px] rounded-full bg-[#457B9D]" />
                    <div className="w-2 h-[3px] rounded-full bg-blue-200" />
                    <div className="w-2 h-[3px] rounded-full bg-blue-100" />
                  </div>

                  <p className="mt-5 text-sm sm:text-[15px] leading-8 text-slate-500 max-w-md">
                    {description}
                  </p>
                </div>

                {/* Action Buttons */}
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                  {primaryAction && (
                    <button
                      type="button"
                      onClick={primaryAction.onClick}
                      className="group relative flex-1 inline-flex items-center justify-center gap-2.5 rounded-xl bg-gradient-to-l from-[#1D3557] to-[#315D91] px-5 py-3.5 text-sm font-bold text-white shadow-[0_8px_20px_-8px_rgba(29,53,87,0.6)] transition-all duration-300 hover:-translate-y-0.5 hover:shadow-[0_12px_25px_-8px_rgba(29,53,87,0.55)] active:translate-y-0"
                    >
                      {primaryAction.icon && (
                        <span className="flex items-center justify-center">
                          {primaryAction.icon}
                        </span>
                      )}

                      {primaryAction.label}

                      <span className="absolute inset-0 rounded-xl bg-white opacity-0 transition-opacity duration-300 group-hover:opacity-[0.08]" />
                    </button>
                  )}

                  {secondaryAction && (
                    <button
                      type="button"
                      onClick={secondaryAction.onClick}
                      className="flex-1 inline-flex items-center justify-center gap-2.5 rounded-xl border border-slate-200 bg-white px-5 py-3.5 text-sm font-bold text-[#365779] transition-all duration-300 hover:border-[#8BAFD2] hover:bg-[#F5F8FC] hover:-translate-y-0.5"
                    >
                      {secondaryAction.icon && (
                        <span className="flex items-center justify-center">
                          {secondaryAction.icon}
                        </span>
                      )}

                      {secondaryAction.label}
                    </button>
                  )}
                </div>

                {/* Information */}
                <div className="mt-8 pt-5 border-t border-slate-100 flex items-center gap-2 text-xs text-slate-400">
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    className="w-4 h-4 shrink-0 text-[#7899B9]"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <circle cx="12" cy="12" r="10" />
                    <path d="M12 11v5" />
                    <path d="M12 8h.01" />
                  </svg>

                  <span>
                    در صورت ادامه مشکل، لطفاً دوباره تلاش کنید.
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Footer */}
          <p className="mt-24 sm:mt-100 text-center text-xs text-slate-400">
            تمامی حقوق این سامانه محفوظ است.
          </p>
        </div>
      </main>
    </div>
  );
}
