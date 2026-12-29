import { useState } from "react";
import {
  Briefcase,
  Star,
  UserRound,
  CheckCircle2,
  GraduationCap,
  MessageCircle,
} from "lucide-react";

import type { ApplicantResumeData } from "@/services/Employer/applicationApi";
import type { EmployerReview } from "@/services/Seeker/seekerPassportApi";
import { Button } from "@/components/ui/Button";
import { RemoteResumeSkills, RemoteResumeExperiences, RemoteResumeReviews, applicantProfileSkills } from "./ApplicantRemoteContent";
import type { AdApplicant } from "./AdApplicants";

interface ApplicantResumeProps {
  applicant: AdApplicant;
  remoteResume?: ApplicantResumeData;
  reviews?: EmployerReview[];
  reviewsPending?: boolean;
  reviewsUnavailable?: boolean;
  onRetryReviews?: () => void;
}

function formatNumber(value: number) {
  return value.toLocaleString("fa-IR");
}

const HISTORY_PAGE_SIZE = 2;
type RecentCollaboration = NonNullable<ApplicantResumeData["recent_collaborations"]>[number];

function collaborationDate(item: RecentCollaboration) {
  for (const date of [item.ends_on, item.delivered_on, item.starts_on]) {
    const time = Date.parse(date ?? "");
    if (Number.isFinite(time)) return time;
  }
  return Number.MIN_SAFE_INTEGER;
}

export function ApplicantResume({
  applicant, remoteResume, reviews = [], reviewsPending, reviewsUnavailable, onRetryReviews,
}: ApplicantResumeProps) {
  const experiences = applicant.experiences ?? [];
  const [history, setHistory] = useState({ applicantId: applicant.id, limit: HISTORY_PAGE_SIZE });
  const historyLimit = history.applicantId === applicant.id ? history.limit : HISTORY_PAGE_SIZE;
  const remoteHistory = [...(remoteResume?.recent_collaborations ?? [])].sort(
    (first, second) => collaborationDate(second) - collaborationDate(first),
  );
  const historyCount = remoteResume ? remoteHistory.length : experiences.length;
  const verifiedSkills = (applicant.skillLevels ?? []).filter(skill => skill.verified);

  const averageRating = remoteResume ? remoteResume.average_rating ?? undefined : experiences.length
    ? experiences.reduce(
        (sum, item) => sum + item.rating,
        0,
      ) / experiences.length
    : undefined;

  const stats = [
    {
      label: "همکاری تکمیل‌شده",
      value:
        (remoteResume ? remoteResume.completed_collaborations : applicant.projectsCount) != null
          ? formatNumber((remoteResume ? remoteResume.completed_collaborations : applicant.projectsCount)!)
          : "—",
    },
    {
      label: "میانگین امتیاز",
      value:
        averageRating !== undefined
          ? `${averageRating.toLocaleString("fa-IR", {
              maximumFractionDigits: 1,
            })} از ۵`
          : "—",
    },
    {
      label: "تحویل به‌موقع",
      value:
        (remoteResume ? remoteResume.on_time_delivery_percent : applicant.onTimeRate) != null
          ? `${formatNumber((remoteResume ? remoteResume.on_time_delivery_percent : applicant.onTimeRate)!)}٪`
          : "—",
    },
  ];

  return (
    <div
      dir="rtl"
      className="flex min-w-0 flex-col gap-5"
    >
      {/* Statistics */}

      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        {stats.map((stat) => (
          <div
            key={stat.label}
            className="flex min-w-0 flex-col items-center justify-center gap-2 rounded-xl border border-border-soft bg-background-page px-2 py-4 text-center"
          >
            <span className="text-lg font-bold text-blue">
              {stat.value}
            </span>

            <span className="text-caption text-text-secondary">
              {stat.label}
            </span>
          </div>
        ))}
      </div>

      {/* About */}

      <section className="flex flex-col gap-3 rounded-xl border border-border-soft p-4">
        <div className="flex items-center gap-2 text-blue">
          <UserRound size={17} />

          <h3 className="text-label font-bold">
            درباره متقاضی
          </h3>
        </div>

        <p className="break-words text-caption leading-7 text-text-secondary">
          {(remoteResume ? remoteResume.about_me : applicant.about) ||
            "توضیحی درباره متقاضی ثبت نشده است."}
        </p>

        {applicant.education && (
          <div className="flex items-center gap-2 border-t border-border-soft pt-3 text-caption">
            <GraduationCap
              size={17}
              className="shrink-0 text-blue"
            />

            {applicant.education}
          </div>
        )}
      </section>

      {/* Skill passport */}

      <section className="flex flex-col gap-4 rounded-xl border border-border-soft p-4">
        <div className="flex items-center gap-2 text-blue">
          <CheckCircle2 size={17} />

          <h3 className="text-label font-bold">
            پاسپورت مهارتی
          </h3>
        </div>

        {remoteResume ? <RemoteResumeSkills resume={remoteResume} /> : verifiedSkills.length ? (
          verifiedSkills.map((skill) => (
            <div
              key={skill.name}
              className="flex flex-col gap-2"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-caption font-medium">
                  {skill.name}
                </span>

                <span className="rounded-md bg-green-7 px-2 py-1 text-[10px] text-green-2">
                  ✓ تأییدشده
                </span>
              </div>

              <p className="text-caption text-text-secondary">سابقه همکاری و امتیاز: —</p>
            </div>
          ))
        ) : (
          <p className="text-caption text-text-secondary">
            هنوز مهارتی از طریق همکاری‌های تکمیل‌شده ثبت نشده است.
          </p>
        )}
      </section>

      {remoteResume && <section className="flex flex-col gap-3 rounded-xl border border-border-soft p-4">
        <h3 className="text-label font-bold text-blue">مهارت‌های خوداظهاری</h3>
        {applicantProfileSkills(remoteResume).length ? <div className="flex flex-wrap gap-2">{applicantProfileSkills(remoteResume).map(skill=><span key={skill} className="rounded-lg bg-green-7 px-3 py-1.5 text-caption text-green-2">{skill}</span>)}</div> : <p className="text-caption text-text-secondary">مهارتی ثبت نشده است.</p>}
      </section>}

      {/* Recent experiences */}

      <section className="flex flex-col gap-3 rounded-xl border border-border-soft p-4">
        <div className="flex items-center gap-2 text-blue">
          <Briefcase size={17} />

          <h3 className="text-label font-bold">
            سوابق همکاری
          </h3>
        </div>

        {remoteResume ? <RemoteResumeExperiences items={remoteHistory.slice(0, historyLimit)} /> : experiences.slice(0, historyLimit).map((item, index) => (
          <div
            key={index}
            className="flex min-w-0 items-center justify-between gap-3 rounded-xl bg-background-page p-3"
          >
            <div className="min-w-0 flex-1">
              <p className="break-words text-caption font-bold">
                {item.title}
              </p>

              <p className="mt-1 text-caption text-text-secondary">
                {item.employer}
              </p>
            </div>

            <span className="flex shrink-0 items-center gap-1 rounded-lg bg-green-7 px-2 py-1 text-caption text-green-2">
              <Star size={13} />

              {formatNumber(item.rating)}
            </span>
          </div>
        ))}

        {!remoteResume && !experiences.length && (
          <p className="text-caption text-text-secondary">
            سابقه همکاری ثبت نشده است.
          </p>
        )}
        {historyCount > historyLimit && (
          <Button className="self-start" size="sm" variant="secondary"
            onClick={() => setHistory({ applicantId: applicant.id, limit: historyLimit + HISTORY_PAGE_SIZE })}>
            مشاهده بیشتر
          </Button>
        )}
      </section>
      {remoteResume && <section className="flex flex-col gap-3 rounded-xl border border-border-soft p-4">
        <div className="flex items-center gap-2 text-blue"><MessageCircle size={17}/><h3 className="text-label font-bold">امتیازها و نظرات</h3></div>
        {reviewsPending && !reviews.length ? <p className="text-caption text-text-secondary">در حال دریافت نظرها...</p> : <RemoteResumeReviews reviews={reviews}/>}
        {reviewsUnavailable && <div className="flex flex-wrap items-center justify-between gap-2"><p className="text-caption text-text-secondary">دریافت برخی نظرها امکان‌پذیر نبود.</p><Button size="sm" variant="secondary" onClick={onRetryReviews}>تلاش مجدد</Button></div>}
      </section>}
    </div>
  );
}
