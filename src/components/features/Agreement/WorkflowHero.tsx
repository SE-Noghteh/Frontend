import { FileCheck, Handshake, CheckCircle2 } from "lucide-react";

export function WorkflowHero({ kind, role }: { kind: "agreements" | "collabs"; role: "seeker" | "employer" | "parent" }) {
  const agreement = kind === "agreements";
  const MainIcon = agreement ? FileCheck : Handshake;
  return (
    <div
      dir="rtl"
      data-role={role}
      className={`relative isolate flex min-h-[145px] items-center justify-between gap-3 overflow-hidden rounded-[20px] ${role === "parent" ? "bg-gradient-to-l from-green-2 to-green-3" : "bg-[linear-gradient(112deg,#172a46,#1d3557)]"} p-5 text-white sm:min-h-[180px] sm:gap-5 sm:px-7 sm:py-[25px] before:pointer-events-none before:absolute before:-left-[85px] before:-top-[145px] before:-z-10 before:h-[330px] before:w-[330px] before:rounded-full before:border before:border-white/20 after:pointer-events-none after:absolute after:-left-[48px] after:-top-[110px] after:-z-10 after:h-[260px] after:w-[260px] after:rounded-full after:border after:border-white/20`}
    >
      <div className="min-w-0">
        <span className="inline-flex items-center gap-[7px] rounded-full bg-white/10 px-3 py-[5px] text-sm">
          <MainIcon size={18} />
          {agreement ? "فضای قراردادها" : "فضای همکاری"}
        </span>
        <h2 className="mb-[7px] mt-3 text-[19px] font-bold sm:text-[25px]">
          {agreement ? "شرایط روشن، همکاری مطمئن" : role === "parent" ? "همکاری‌های فرزندان" : "همکاری‌های تأییدشده"}
        </h2>
        <p className="m-0 leading-[1.9] text-white/90">
          {agreement ? "زمان و مبلغ، برنامه تحویل و تأیید نهایی" : "پیگیری مراحل همکاری، پیشرفت و پرداخت‌ها"}
        </p>
      </div>
      <div aria-hidden="true" className="relative grid h-20 w-[76px] shrink-0 -rotate-[7deg] place-items-center rounded-[25px] border border-white/30 bg-white/10 sm:h-[125px] sm:w-[145px]">
        <MainIcon className="h-10 w-10 sm:h-[62px] sm:w-[62px]" strokeWidth={1.4} />
        <span className="absolute -bottom-[5px] -left-[6px] rotate-[7deg] rounded-[14px] bg-white p-2 text-[#1d3557]" style={role === "parent" ? { color: "var(--color-green-2)" } : undefined}>
          <CheckCircle2 size={24} />
        </span>
      </div>
    </div>
  );
}
