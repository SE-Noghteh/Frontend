import { PublicProfileDialog } from "@/components/features/Profile/PublicProfileDialog";
import { useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { getApplicantDetail, getApplicantResume, getApplicantPortfolio, getApplicantExtras, mergeApplicantHistory, mergeApplicantPortfolio } from "@/services/Employer/applicationApi";
import { getEmployerAccessToken } from "@/services/Employer/postingApi";
import { useToastStore } from "@/store/ui/useToastStore";
import { ApplicantLoadState, RemotePortfolio, applicantProfileSkills, printApplicantResume } from "./ApplicantRemoteContent";
import { ApplicantResume } from "./ApplicantResume";

import {
  UsersRound,
  Briefcase,
  ShieldCheck,
  Download,
} from "lucide-react";

import { Button } from "@/components/ui/Button";
import { cn } from "@/utils/cn";
import { Dropdown } from "@/components/ui/Dropdown";
import { TabPills } from "@/components/ui/TabPills";

export type ApplicantStatus =
  | "new"
  | "reviewing"
  | "accepted"
  | "rejected"
  | "closed";

export interface AdApplicant {
  id: string;
  name: string;
  title: string;
  avatar?: string;
  skills: string[];
  appliedAt: string;
  status: ApplicantStatus;

  remote?: boolean;
  canDecide?: boolean;
  contractId?: string;
  age?: number;
  match?: number;
  matchSource?: "mock" | "api";
  proposedBudget?: number;
  description?: string;
  education?: string;
  projectsCount?: number;
  verified?: boolean;

  about?: string;
  onTimeRate?: number;
  skillLevels?: {
    name: string;
    level: number;
    verified: boolean;
  }[];

  portfolio?: {
    title: string;
    url?: string;
  }[];

  experiences?: {
    title: string;
    employer: string;
    rating: number;
  }[];
}

interface AdApplicantsProps {
  serverSort?: "match"|"newest";
  onSortChange?: (sort: "match"|"newest")=>void;
  applicants: AdApplicant[];
  onViewApplicant?: (id: string) => void;
  onDownloadResume?: (id: string) => void;
  readOnly?: boolean;
  onStatusChange?: (id: string, status: ApplicantStatus) => boolean | Promise<boolean>;
  onViewAgreement?: (contractId: string) => void;
}

type Filter = "all" | "rejected";
type Sort = "match" | "newest";
type DetailTab = "request" | "resume" | "portfolio";

const FILTERS: {
  value: Filter;
  label: string;
}[] = [
  { value: "all", label: "همه" },
  { value: "rejected", label: "کنار گذاشته" },
];

const TABS: {
  value: DetailTab;
  label: string;
}[] = [
  { value: "request", label: "درخواست" },
  { value: "resume", label: "رزومه" },
  { value: "portfolio", label: "نمونه‌کار" },
];
const SORT_LABELS: Record<Sort, string> = {
  match: "بیشترین تطابق",
  newest: "جدیدترین درخواست",
};
function formatNumber(value: number) {
  return value.toLocaleString("fa-IR");
}

function ApplicantAvatar({
  applicant,
  large = false,
}: {
  applicant: AdApplicant;
  large?: boolean;
}) {
  return (
    <div
      className={cn(
        "grid shrink-0 place-items-center overflow-hidden rounded-full bg-green-7 font-bold text-green-2",
        large ? "size-16" : "size-11",
      )}
    >
      {applicant.avatar ? (
        <img
          src={applicant.avatar}
          alt={applicant.name}
          className="size-full object-cover"
        />
      ) : (
        applicant.name.charAt(0)
      )}
    </div>
  );
}

function MatchCircle({
  value,
}: {
  value?: number;
}) {
  const score = Math.max(
    0,
    Math.min(100, value ?? 0),
  );

  const radius = 32;
  const circumference = 2 * Math.PI * radius;

  return (
    <div
      className="relative grid size-[76px] shrink-0 place-items-center"
      title="درصد تطابق متقاضی با شرایط آگهی"
    >
      <svg
        viewBox="0 0 76 76"
        className="absolute inset-0 size-full -rotate-90"
      >
        <circle
          cx="38"
          cy="38"
          r={radius}
          fill="none"
          stroke="#E5E2DC"
          strokeWidth="5"
        />

        {value !== undefined && (
          <circle
            cx="38"
            cy="38"
            r={radius}
            fill="none"
            stroke={
              score >= 90
                ? "#24694F"
                : "#1C3252"
            }
            strokeWidth="5"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={
              circumference * (1 - score / 100)
            }
          />
        )}
      </svg>

      <div className="flex flex-col items-center justify-center gap-0.5">
        <span className="text-base font-bold leading-none text-blue">
          {value === undefined
            ? "—"
            : `${formatNumber(score)}٪`}
        </span>

        <span className="text-[10px] font-medium text-text-secondary">
          تطابق
        </span>
      </div>
    </div>
  );
}
function StatusBadge({
  status,
}: {
  status: ApplicantStatus;
}) {
  if (status === "reviewing") return null;

  const labels = {
    new: "جدید",
    accepted: "انتخاب‌شده",
    rejected: "کنار گذاشته",
    closed: "بسته‌شده",
  };

  return (
    <span
      className={cn(
        "rounded-lg border px-2 py-1 text-[11px]",
        (status === "rejected" || status === "closed")
          ? "border-border-soft bg-background-page text-text-secondary"
          : "border-green-3/30 bg-green-7 text-green-2",
      )}
    >
      {labels[status]}
    </span>
  );
}

function SkillTags({
  skills,
}: {
  skills: string[];
}) {
  if (!skills.length) {
    return (
      <p className="text-caption text-text-secondary">
        مهارتی ثبت نشده است.
      </p>
    );
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      {skills.map((skill) => (
        <span
          key={skill}
          className="inline-flex min-h-9 items-center justify-center rounded-lg border border-green-3/20 bg-green-7 px-3 py-2 text-caption font-medium leading-5 text-green-2"
        >
          {skill}
        </span>
      ))}
    </div>
  );
}

function PortfolioItems({ applicant }: { applicant: AdApplicant }) {
  return <RemotePortfolio key={applicant.id} items={(applicant.portfolio ?? []).map((item,index)=>({id:index+1,title:item.title,links:item.url?[item.url]:[]}))} />;
}
export function AdApplicants({
  applicants,
  onDownloadResume,
  readOnly = false,
  onStatusChange,
  onViewAgreement,
  serverSort, onSortChange,
}: AdApplicantsProps) {
  const [filter, setFilter] =
    useState<Filter>("all");

  const [localSort, setSort] =
    useState<Sort>("match");
  const sort=serverSort??localSort;

  const [selectedId, setSelectedId] =
    useState<string | null>(null);

  const [detailTab, setDetailTab] =
    useState<DetailTab>("request");

  const [statuses, setStatuses] = useState<
    Record<string, ApplicantStatus>
  >({});

  const [confirmOpen, setConfirmOpen] =
    useState(false);

  const [profileId, setProfileId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const decisionLock = useRef(false);

  const items = applicants.map((applicant) => ({
    ...applicant,
    status:
      statuses[applicant.id] ??
      applicant.status,
  }));

  const filteredApplicants = items
    .filter(
      (applicant) =>
        filter === "all" ||
        applicant.status === filter,
    )
    .sort((a, b) => {
      if(serverSort) return 0;
      if (sort === "match") {
        return (b.match ?? -1) - (a.match ?? -1);
      }

      return b.appliedAt.localeCompare(
        a.appliedAt,
      );
    });

  const selectedBase =
    filteredApplicants.find(
      (applicant) =>
        applicant.id === selectedId,
    ) ??
    filteredApplicants[0] ??
    null;

  // Queries are scoped to the selected application and employer session.
  const token = selectedBase?.remote ? getEmployerAccessToken() : null;
  const remoteId = selectedBase?.remote ? Number(selectedBase.id) : 0;
  const enabled = !!token && Number.isSafeInteger(remoteId) && remoteId > 0;
  const detailQuery = useQuery({ queryKey: ["employer-applicant-detail", token, remoteId], queryFn: ({signal}) => getApplicantDetail(remoteId, token, signal), enabled, retry: false, refetchInterval: 8000, refetchOnWindowFocus: "always", refetchOnMount: "always" });
  const resumeQuery = useQuery({ queryKey: ["employer-applicant-resume", token, remoteId], queryFn: ({signal}) => getApplicantResume(remoteId, token, signal), enabled, retry: false, refetchInterval: 8000, refetchOnWindowFocus: "always", refetchOnMount: "always" });
  const portfolioQuery = useQuery({ queryKey: ["employer-applicant-portfolio", token, remoteId], queryFn: ({signal}) => getApplicantPortfolio(remoteId, token, signal), enabled: enabled && (detailTab === "portfolio" || detailTab === "resume"), retry: false, refetchInterval: 15000, refetchOnWindowFocus: "always", refetchOnMount: "always" });
  const detail = enabled && !detailQuery.isError ? detailQuery.data : undefined;
  const extrasQuery = useQuery({queryKey:["employer-applicant-extras",token,remoteId],queryFn:({signal})=>getApplicantExtras(remoteId,token,signal),enabled:enabled && !!detail,retry:false,refetchInterval:15000,refetchOnWindowFocus:"always",refetchOnMount:"always"});
  const extras=enabled&&detail&&!extrasQuery.isError?extrasQuery.data:undefined;
  const resume = enabled && !resumeQuery.isError && resumeQuery.data ? mergeApplicantHistory(resumeQuery.data,extras) : undefined;
  const portfolio=enabled&&detail&&portfolioQuery.data&&!portfolioQuery.isError?mergeApplicantPortfolio(portfolioQuery.data,extras):undefined;
  const showToast = useToastStore(state => state.showToast);
  // Keep the periodically refreshed list authoritative for status, decisions and sorting.
  const selected = selectedBase && detail ? { ...selectedBase, avatar: detail.avatar_url ?? selectedBase.avatar, age: detail.age, verified: detail.verified, projectsCount: detail.completed_collaborations, skills: detail.matched_skills ?? [] } : selectedBase;
  function downloadResume() {
    if (!selected) return;
    if (!selected.remote) { onDownloadResume?.(selected.id); return; }
    if (resume && !printApplicantResume(selected.name, resume, extras?.reviews ?? [])) showToast({tone:"error", title:"امکان باز کردن رزومه نیست", description:"اجازه باز شدن پنجره جدید را در مرورگر فعال کنید."});
  }


  function selectApplicant(id: string) {
    if (decisionLock.current) return;
    setSelectedId(id);
    setDetailTab("request");
    setConfirmOpen(false);
  }

  async function changeStatus(
    id: string,
    status: ApplicantStatus,
  ) {
    if (readOnly || decisionLock.current) return;
    if (onStatusChange) {
      decisionLock.current = true;
      setBusy(true);
      try {
        if (await onStatusChange(id, status)) setConfirmOpen(false);
      } finally {
        decisionLock.current = false;
        setBusy(false);
      }
      return;
    }
    setStatuses((previous) => ({
      ...previous,
      [id]: status,
    }));

    setConfirmOpen(false);
  }

  return (
    <section
      dir="rtl"
      className="flex min-w-0 flex-col gap-5"
    >

      {/* Filters and sorting */}

      <div className="flex flex-wrap items-center justify-between gap-3">

        <div className="w-full min-w-0 sm:flex-1">
          <TabPills variant="filter" tabs={FILTERS} value={filter} disabled={busy} ariaLabel="فیلتر متقاضیان"
            onChange={value => {
              setFilter(value);
              setSelectedId(null);
              setDetailTab("request");
              setConfirmOpen(false);
            }} />
        </div>

        <div className="w-full min-w-0 sm:w-[220px]">
  <Dropdown
    id="applicant-sort"
    value={SORT_LABELS[sort]}
    options={Object.values(SORT_LABELS)}
    onChange={(value) => {
      const selectedSort = (
        Object.keys(SORT_LABELS) as Sort[]
      ).find(
        (key) => SORT_LABELS[key] === value,
      );

      if (selectedSort) {
        if(onSortChange)onSortChange(selectedSort);else setSort(selectedSort);
      }
    }}
    placeholder="مرتب‌سازی متقاضیان"
  />
</div>

      </div>

      {filteredApplicants.length === 0 ? (

        <div className="flex min-h-64 flex-col items-center justify-center gap-3 rounded-2xl border border-border-soft bg-white p-6 text-center">

          <UsersRound
            size={36}
            className="text-blue"
          />

          <h3 className="font-bold">
            متقاضی‌ای در این بخش وجود ندارد
          </h3>

        </div>

      ) : (

        <div className="grid min-w-0 grid-cols-1 items-start gap-5 xl:grid-cols-[minmax(0,0.85fr)_minmax(0,1.1fr)]">

          {/* Applicant list */}

          <div className="flex min-w-0 flex-col gap-3">

            {filteredApplicants.map((applicant) => (
              <button
                key={applicant.id}
                type="button"
                aria-pressed={
                  selected?.id === applicant.id
                }
                onClick={() =>
                  selectApplicant(applicant.id)
                }
                className={cn(
                  "flex w-full min-w-0 cursor-pointer items-center gap-3 rounded-xl border p-4 text-start transition-colors focus-visible:outline-2 focus-visible:outline-focus-ring",
                  selected?.id === applicant.id
                    ? "border-green-4 bg-green-8 shadow-sm"
                    : "border-border-soft bg-white hover:border-green-5 hover:bg-green-8/30",
                )}
              >

                <ApplicantAvatar
                  applicant={applicant}
                />

                <div className="min-w-0 flex-1">

                  <div className="flex flex-wrap items-center gap-2">

                    <h3 className="break-words text-label font-bold">
                      {applicant.name}
                    </h3>

                    <StatusBadge
                      status={applicant.status}
                    />

                  </div>

                  <p className="mt-1 break-words text-caption text-text-secondary">
                    {applicant.title}

                    {applicant.age !== undefined &&
                      ` · ${formatNumber(applicant.age)} ساله`}
                  </p>

                </div>

                <MatchCircle
                  value={applicant.match}
                />

              </button>
            ))}

          </div>

          {/* Selected applicant details */}

          {selected && (
            <article
              key={selected.id}
              className="flex min-w-0 flex-col gap-5 rounded-2xl bg-white p-4 shadow-sm sm:p-6"
            >

              <div className="flex min-w-0 flex-wrap items-start justify-between gap-4">
                <div className="flex min-w-0 flex-1 items-center gap-3">

                  <ApplicantAvatar
                    applicant={selected}
                    large
                  />

                  <div className="min-w-0 flex-1">

                    <h2 className="break-words text-card-title font-bold">
                      <button type="button" className="cursor-pointer text-start hover:underline" onClick={() => setProfileId(selected.id)}>{selected.name}</button>
                    </h2>
                    <button type="button" className="cursor-pointer text-caption text-green-2 hover:underline" onClick={() => setProfileId(selected.id)}>مشاهده پروفایل کارجو</button>
                    <PublicProfileDialog role="seeker" viewerRole="employer" open={profileId === selected.id} onClose={() => setProfileId(null)} summary={{name: selected.name, avatarUrl: selected.avatar, verified: selected.verified, age: selected.age, about: selected.remote ? resume?.about_me : selected.about, skills: selected.remote ? (resume ? applicantProfileSkills(resume) : undefined) : selected.skills, collaborations: selected.remote ? (detail?.completed_collaborations ?? resume?.completed_collaborations) : selected.projectsCount}} />

                    <p className="mt-1 text-caption text-text-secondary">
                      {selected.title}

                      {selected.age !== undefined &&
                        ` · ${formatNumber(selected.age)} ساله`}
                    </p>

                    <div className="mt-2 flex flex-wrap gap-2">

                      {selected.verified && (
                        <span className="flex items-center gap-1 rounded-lg bg-green-7 px-2 py-1 text-caption text-green-2">
                          <ShieldCheck size={14} />
                          تأییدشده
                        </span>
                      )}

                      {selected.projectsCount !== undefined && (
                        <span className="flex items-center gap-1 rounded-lg border border-border-soft px-2 py-1 text-caption">
                          <Briefcase size={14} />

                          {formatNumber(
                            selected.projectsCount,
                          )}

                          {" پروژه"}
                        </span>
                      )}

                    </div>

                  </div>

                </div>
                <Button
                  variant="secondary"
                  className="w-full shrink-0 sm:w-auto"
                  disabled={selected.remote ? !resume || resumeQuery.isFetching || (!!detail && extrasQuery.isPending) : !onDownloadResume}
                  onClick={downloadResume}
                >
                  <span className="flex items-center justify-center gap-2">
                    <Download size={17} />
                    دریافت رزومه
                  </span>
                </Button>
              </div>

              {/* Match */}

              <div className="w-full min-w-0 rounded-xl border border-border-soft bg-background-page p-3">
                <p className="font-bold">
                  {selected.match === undefined
                    ? "—"
                    : `${formatNumber(selected.match)}٪`}
                </p>
                <p className="mt-2 text-caption text-text-secondary">
                  تطابق
                </p>
              </div>

              {/* Detail tabs */}

              <TabPills variant="underline" tabs={TABS} value={detailTab} onChange={setDetailTab} ariaLabel="جزئیات متقاضی" />

              {/* Request */}

              {detailTab === "request" && (
  <div className="flex min-w-0 flex-col gap-6">

    {/* Request description */}

    <section className="flex flex-col gap-3">
      <h3 className="text-label font-bold text-blue">
        متن درخواست
      </h3>

      <div className="whitespace-pre-wrap break-words rounded-xl bg-background-page p-4 text-label leading-8">
        {selected.description ||
          "متن درخواست ثبت نشده است."}
      </div>
    </section>

    {selected.remote ? <>
      <ApplicantLoadState pending={detailQuery.isPending} error={detailQuery.error} retry={() => void detailQuery.refetch()} />
      {detail && <>
        <section className="flex flex-col gap-3 border-t border-border-soft pt-5">
          <div className="flex items-center justify-between gap-3"><h3 className="text-label font-bold text-blue">نمونه‌کارهای مرتبط</h3>{detail.related_portfolio?.total != null && <span className="text-caption text-text-secondary">{formatNumber(detail.related_portfolio.total)} نمونه‌کار</span>}</div>
          <RemotePortfolio key={`related-${remoteId}`} items={detail.related_portfolio?.items ?? []} applicationId={remoteId} token={token} />
          <Button variant="secondary" onClick={() => setDetailTab("portfolio")}>مشاهده همه نمونه‌کارها</Button>
        </section>
        <section className="flex flex-col gap-3 border-t border-border-soft pt-5">
          <h3 className="text-label font-bold text-blue">مهارت‌های منطبق با آگهی</h3>
          {selected.skills.length ? <SkillTags skills={selected.skills} /> : <p className="text-caption text-text-secondary">مهارت منطبقی ثبت نشده است.</p>}
        </section>
      </>}
      <section className="flex flex-col gap-3 border-t border-border-soft pt-5">
        <h3 className="text-label font-bold text-blue">مهارت‌های متقاضی</h3>
        {resume ? <SkillTags skills={applicantProfileSkills(resume)} /> : (
          <ApplicantLoadState pending={resumeQuery.isPending} error={resumeQuery.error} retry={() => void resumeQuery.refetch()} />
        )}
      </section>
    </> : <>
    {/* Related portfolio */}

    <section className="flex flex-col gap-4 border-t border-border-soft pt-5">
      <div className="flex items-center justify-between gap-3">

        <h3 className="text-label font-bold text-blue">
          نمونه‌کارهای مرتبط
        </h3>

        <span className="text-caption text-text-secondary">
          {formatNumber(
            selected.portfolio?.length ?? 0,
          )} نمونه‌کار
        </span>

      </div>

      <PortfolioItems applicant={selected} />
    </section>

    {/* Applicant skills */}

    <section className="flex flex-col gap-3 border-t border-border-soft pt-5">

      <h3 className="text-label font-bold text-blue">
        مهارت‌های متقاضی
      </h3>

      <SkillTags skills={[...new Set([...selected.skills, ...(selected.skillLevels ?? []).filter(skill => !skill.verified).map(skill => skill.name)])]} />

    </section>
    </>}

  </div>
)}

              {/* Resume */}

              {detailTab === "resume" && (selected.remote ? (resume ? <><ApplicantResume applicant={selected} remoteResume={resume} reviews={extras?.reviews ?? []} reviewsPending={extrasQuery.isPending} reviewsUnavailable={extrasQuery.isError || extras?.partial===true} onRetryReviews={()=>void extrasQuery.refetch()}/><section className="flex flex-col gap-3 rounded-xl border border-border-soft p-4"><div className="flex items-center justify-between gap-2"><h3 className="text-label font-bold text-blue">نمونه‌کارهای متقاضی</h3><Button variant="secondary" onClick={()=>setDetailTab("portfolio")}>مشاهده همه</Button></div>{portfolio ? <RemotePortfolio key={`resume-${remoteId}`} items={portfolio.slice(0,3)} applicationId={remoteId} token={token}/> : <ApplicantLoadState pending={portfolioQuery.isPending} error={portfolioQuery.error} retry={()=>void portfolioQuery.refetch()}/>}</section></> : <ApplicantLoadState pending={resumeQuery.isPending} error={resumeQuery.error} retry={() => void resumeQuery.refetch()} />) : <ApplicantResume applicant={selected} />)}

              {/* Portfolio */}

              {detailTab === "portfolio" && (
                selected.remote ? (portfolio ? <><RemotePortfolio key={`all-${remoteId}`} items={portfolio} applicationId={remoteId} token={token}/>{extrasQuery.isPending&&<ApplicantLoadState pending retry={()=>void extrasQuery.refetch()}/>}<ApplicantLoadState pending={false} error={extrasQuery.error??(extras?.partial?new Error("دریافت برخی اطلاعات همکاری امکان‌پذیر نبود."):null)} retry={()=>void extrasQuery.refetch()}/></> : <ApplicantLoadState pending={portfolioQuery.isPending} error={portfolioQuery.error} retry={() => void portfolioQuery.refetch()} />) : <PortfolioItems applicant={selected} />
              )}

              {/* Applicant actions */}

              {selected.contractId && onViewAgreement && <Button variant="secondary" fullWidth onClick={() => onViewAgreement(selected.contractId!)}>مشاهده توافق</Button>}
              {selected.status === "accepted" ? (

                <div className="rounded-xl bg-green-7 p-4 text-center font-bold text-green-2">
                  این متقاضی برای همکاری انتخاب شده است.
                </div>

              ) : readOnly || selected.status === "closed" || (selected.remote && !selected.canDecide) ? null : selected.status === "rejected" ? (

                <Button
                  variant="secondary"
                  fullWidth
                  onClick={() =>
                    changeStatus(
                      selected.id,
                      "reviewing",
                    )
                  }
                >
                  بازگرداندن به متقاضیان
                </Button>

              ) : (

                <div className="grid w-full min-w-0 grid-cols-1 gap-3 border-t border-border-soft pt-5 sm:grid-cols-2">

  <Button
    fullWidth
    className="h-12 w-full min-w-0"
    disabled={busy}
    onClick={() => setConfirmOpen(true)}
  >
    انتخاب برای همکاری
  </Button>

  <Button
    variant="secondary"
    fullWidth
    className="h-12 w-full min-w-0"
    disabled={busy}
    onClick={() =>
      void changeStatus(selected.id, "rejected")
    }
  >
    کنار گذاشتن
  </Button>

</div>

              )}

            </article>
          )}

        </div>

      )}

      {/* Selection confirmation */}

      {!readOnly && confirmOpen && selected && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
          onClick={() => { if (!busy) setConfirmOpen(false); }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="تأیید انتخاب متقاضی"
            className="flex w-full max-w-md flex-col gap-5 rounded-2xl bg-white p-5 shadow-xl"
            onClick={(event) =>
              event.stopPropagation()
            }
          >

            <div className="flex items-center justify-between">

              <h3 className="text-card-title font-bold">
                تأیید انتخاب
              </h3>


            </div>

            <p className="text-label leading-7">
              آیا از انتخاب «{selected.name}» برای همکاری مطمئن هستید؟
            </p>

            <div className="flex flex-col gap-3">

              <Button
                fullWidth
                loading={busy}
                disabled={busy}
                onClick={() =>
                  void changeStatus(
                    selected.id,
                    "accepted",
                  )
                }
              >
                تأیید انتخاب
              </Button>

              <Button
                variant="secondary"
                fullWidth
                disabled={busy}
                onClick={() =>
                  setConfirmOpen(false)
                }
              >
                انصراف
              </Button>

            </div>

          </div>
        </div>
      )}

    </section>
  );
}
