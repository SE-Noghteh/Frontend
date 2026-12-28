import { CalendarDays, ChevronLeft, Users, Briefcase, BookOpen } from "lucide-react";
import { StatusChip } from "@/components/ui/StatusChip";
import { EmployerAdStatus } from "./EmployerAdStatus";
import { ButtonLink } from "@/components/ui/Button";
import { InitialAvatar } from "@/components/ui/InitialAvatar";
import type { EmployerAd } from "@/types/Employer/employer";
import { getEffectiveAdStatus, formatAdDeadline, collaborationPath, republishPath } from "@/utils/employerAdStatus";

interface EmployerAdCardProps { ad: EmployerAd; }
export function EmployerAdCard({ ad }: EmployerAdCardProps) {
  const status = getEffectiveAdStatus(ad);
  const isBackend = ad.source === "backend";
  const applicantsAvailable = !isBackend || ad.applicantSummaryState === "ready";
  const isMock = ad.id.startsWith("mock-") && !isBackend;
  const detailPath = `/employer/ads/${encodeURIComponent(ad.id)}${isBackend ? `?source=backend&kind=${ad.kind}` : ""}`;
  const agreementPath = isBackend && ad.collaborationId ? `${collaborationPath(ad.id)}?source=backend&kind=${ad.kind}&contractId=${encodeURIComponent(ad.collaborationId)}` : `${collaborationPath(ad.id)}?flow=1`;
  const republishTo = isBackend ? `${republishPath(ad.id)}&source=backend&kind=${ad.kind}` : republishPath(ad.id);

  return (
    <article className="flex flex-col gap-4 rounded-2xl border border-border-soft bg-white p-4 transition-shadow hover:shadow-sm lg:p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-card-title font-bold text-text-primary">{ad.title}</h2>
        <EmployerAdStatus status={status} />
      </div>
      <div className="flex flex-wrap items-center gap-3 text-caption text-text-secondary">
        <StatusChip tone="employer" icon={ad.kind === "work" ? <Briefcase size={12} aria-hidden="true" /> : <BookOpen size={12} aria-hidden="true" />}>{ad.kind === "work" ? "کاری" : "کارآموزی"}</StatusChip>
        {ad.deadline && <span className="inline-flex items-center gap-1.5"><CalendarDays size={15} aria-hidden="true" />مهلت: {formatAdDeadline(ad.deadline)}</span>}
      </div>
      <div className="flex flex-col gap-4 border-t border-border-soft pt-4 md:flex-row md:items-center md:justify-between">
        <div className="flex flex-wrap items-center gap-3">
          {applicantsAvailable && ad.applicants.length > 0 && <div className="flex items-center">{ad.applicants.slice(0,3).map((applicant,index) => <div key={applicant.id} className={index > 0 ? "-ms-2" : ""}><InitialAvatar src={applicant.avatar} name={applicant.name} role="seeker" className="size-8 border-2 border-white text-caption bg-green-7! text-text-primary!" /></div>)}</div>}
          <span className="inline-flex items-center gap-1.5 text-label text-text-secondary"><Users size={15} aria-hidden="true" />{applicantsAvailable ? `${ad.applicantsCount.toLocaleString("fa-IR")} درخواست` : ad.applicantSummaryState === "error" ? "تعداد درخواست‌ها در دسترس نیست" : "در حال دریافت درخواست‌ها…"}</span>
          {applicantsAvailable && ad.newApplicantsCount > 0 && <span className="rounded-lg bg-success-soft px-2 py-1 text-caption font-medium text-success">{ad.newApplicantsCount.toLocaleString("fa-IR")} {isBackend ? "در انتظار تصمیم" : status === "published" ? "جدید" : "بررسی‌نشده"}</span>}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <ButtonLink to={detailPath} variant="secondary" size="sm" fullWidth className="sm:w-auto" endIcon={<ChevronLeft size={16} />}>مشاهده آگهی</ButtonLink>
          {(ad.collaborationId || (isMock && status === "collaboration")) && <ButtonLink to={agreementPath} size="sm" fullWidth className="sm:w-auto">مشاهده همکاری</ButtonLink>}
          {!ad.activeAgreementId && (status === "expired" || status === "closed") && <ButtonLink to={republishTo} size="sm" fullWidth className="sm:w-auto">انتشار دوباره</ButtonLink>}
        </div>
      </div>
    </article>
  );
}
