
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
}: ErrorPageProps) {
  return (
    <div
      dir="rtl"
      className="relative flex min-h-screen w-full flex-col overflow-hidden bg-[#F6F8FC] font-vazirmatn"
    >
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute -right-36 -top-40 h-[480px] w-[480px] rounded-full bg-[#B5CAD8]/35 blur-[110px]" />
        <div className="absolute -bottom-48 -left-36 h-[520px] w-[520px] rounded-full bg-[#F7B1B0]/15 blur-[120px]" />
        <div
          className="absolute inset-0 opacity-[0.025]"
          style={{
            backgroundImage:
              "radial-gradient(#1D3557 1px, transparent 1px)",
            backgroundSize: "28px 28px",
          }}
        />
      </div>

      <header className="relative z-10 w-full px-5 py-6 sm:px-10 lg:px-16">
        <div className="mx-auto flex max-w-7xl items-center justify-between">
          <img
            src="/images/ZedlancerLogo.svg"
            alt="زدلنسر"
            className="h-auto w-[105px] object-contain sm:w-[125px]"
          />

          <button
            type="button"
            onClick={() => (window.location.href = "/")}
            className="group inline-flex items-center gap-2 rounded-full px-4 py-2.5 text-sm font-semibold text-[#54708F] transition-all duration-200 hover:bg-white hover:text-[#1D3557] hover:shadow-sm"
          >
            <span>بازگشت به خانه</span>
            <svg
              viewBox="0 0 24 24"
              fill="none"
              className="h-4 w-4 transition-transform duration-200 group-hover:-translate-x-1"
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

      <main className="relative z-10 flex flex-1 items-center justify-center px-5 pb-10 pt-6 sm:px-8 sm:pb-12 sm:pt-8">
        <div className="w-full max-w-[920px]">
          <section className="relative">
            <div className="absolute -inset-1 rounded-[34px] bg-gradient-to-br from-[#B5CAD8]/50 via-white/50 to-[#F7B1B0]/25 blur-lg" />

            <div className="relative overflow-hidden rounded-[30px] border border-[#E8EEF2] bg-white shadow-[0_24px_75px_-30px_rgba(29,53,87,0.20)] sm:rounded-[34px]">
              <div className="absolute inset-x-0 top-0 h-1.5 bg-gradient-to-l from-[#1D3557] via-[#457B9D] to-[#B5CAD8]" />

              <div className="grid min-h-[490px] grid-cols-1 md:grid-cols-[0.95fr_1.05fr]">
                <div className="relative flex items-center justify-center overflow-hidden bg-gradient-to-br from-[#F0F5F8] via-[#F8F9FA] to-[#F9EFEC] px-8 py-12 sm:py-14 md:py-16">
                  <div className="absolute h-[330px] w-[330px] rounded-full border border-[#B5CAD8]/50" />
                  <div className="absolute h-[260px] w-[260px] rounded-full border border-[#B5CAD8]/60" />
                  <div className="absolute h-[190px] w-[190px] rounded-full bg-white/60 blur-xl" />

                  <div className="absolute right-10 top-12 h-3 w-3 rounded-full bg-[#8FB0C4]/70" />
                  <div className="absolute bottom-16 left-12 h-5 w-5 rounded-full border-2 border-[#8FB0C4]/60" />
                  <div className="absolute left-16 top-24 h-2 w-2 rounded-full bg-[#457B9D]/40" />
                  <div className="absolute bottom-24 right-16 h-2.5 w-2.5 rounded-full bg-[#B5C98A]" />

                  <div className="relative flex flex-col items-center">
                    <div className="relative flex h-56 w-56 items-center justify-center rounded-[36px] border border-white bg-white/90 shadow-[0_20px_55px_-18px_rgba(29,53,87,0.18)] backdrop-blur-md transition-transform duration-300 hover:-translate-y-1 sm:h-64 sm:w-64">
                      <div className="absolute inset-3 rounded-[28px] border border-[#E7EEF3]" />

                      <div className="relative z-10 transition-transform duration-300 hover:scale-105">
                        {icon}
                      </div>
                    </div>

                    <div className="mt-8 flex items-center gap-2 rounded-full border border-[#E5EDF2] bg-white/90 px-5 py-2.5 shadow-sm">
                      <span className="h-2 w-2 rounded-full bg-[#457B9D]" />
                      <span className="text-xs font-semibold text-[#54708F]">
                        وضعیت درخواست
                      </span>
                      <span className="text-xs text-[#CBD5DF]">|</span>
                      <span className="text-xs font-bold tracking-wider text-[#1D3557]">
                        {code}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex flex-col justify-center px-7 py-12 sm:px-12 md:px-11 lg:px-14">
                  <div className="mb-7">
                    <div className="mb-5 inline-flex items-center gap-2 rounded-lg border border-[#E5EDF3] bg-[#F0F5F8] px-3.5 py-2">
                      <span className="h-1.5 w-1.5 rounded-full bg-[#457B9D]" />
                      <span className="text-[11px] font-bold tracking-wide text-[#41658E]">
                        ERROR {code}
                      </span>
                    </div>

                    <h1 className="bg-gradient-to-br from-[#1D3557] via-[#315D91] to-[#6D9CC5] bg-clip-text text-[76px] font-black leading-none tracking-[-5px] text-transparent sm:text-[88px]">
                      {code}
                    </h1>

                    <h2 className="mt-6 text-xl font-extrabold leading-relaxed text-[#1D3557] sm:text-2xl">
                      {title}
                    </h2>

                    <div className="mt-5 flex items-center gap-2">
                      <div className="h-[3px] w-9 rounded-full bg-[#457B9D]" />
                      <div className="h-[3px] w-3 rounded-full bg-[#B5CAD8]" />
                      <div className="h-[3px] w-2 rounded-full bg-[#F7B1B0]" />
                    </div>

                    <p className="mt-5 max-w-md text-sm leading-8 text-[#64748B] sm:text-[15px]">
                      {description}
                    </p>
                  </div>

                  {primaryAction && (
                    <button
                      type="button"
                      onClick={primaryAction.onClick}
                      className="group relative inline-flex w-full items-center justify-center gap-3 overflow-hidden rounded-2xl bg-gradient-to-l from-[#1D3557] to-[#457B9D] px-6 py-4 text-sm font-bold text-white shadow-[0_10px_24px_-10px_rgba(29,53,87,0.65)] transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_15px_28px_-10px_rgba(29,53,87,0.5)] active:translate-y-0 sm:w-fit sm:min-w-[190px]"
                    >
                      <span className="absolute inset-0 translate-x-full bg-gradient-to-l from-white/15 to-transparent transition-transform duration-500 group-hover:translate-x-0" />

                      {primaryAction.icon && (
                        <span className="relative flex items-center justify-center">
                          {primaryAction.icon}
                        </span>
                      )}

                      <span className="relative">
                        {primaryAction.label}
                      </span>

                      <svg
                        viewBox="0 0 24 24"
                        fill="none"
                        className="relative h-4 w-4 transition-transform duration-200 group-hover:-translate-x-1"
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
                  )}

                  <div className="mt-8 flex items-start gap-3 border-t border-[#EDF1F4] pt-5">
                    <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#F0F5F8] text-[#457B9D]">
                      <svg
                        viewBox="0 0 24 24"
                        fill="none"
                        className="h-4 w-4"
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
                    </div>

                    <p className="text-xs leading-7 text-[#8291A3]">
                      در صورت ادامه مشکل، لطفاً کمی بعد دوباره تلاش کنید.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </section>

          <footer className="mt-10 text-center sm:mt-12">
            <p className="text-xs text-[#94A3B8]">
              تمامی حقوق این سامانه محفوظ است.
            </p>
          </footer>
        </div>
      </main>
    </div>
  );
}
