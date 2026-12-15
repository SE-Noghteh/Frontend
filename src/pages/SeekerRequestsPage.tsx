/** Job-seeker dashboard: every request the seeker sent, filtered by its stage. */

import { useState } from "react";


import { RequestListItem } from "@/components/features/SeekerRequests/RequestListItem";
import { RequestsEmptyState } from "@/components/features/SeekerRequests/RequestsEmptyState";
import { PageHeader } from "@/components/shared/PageHeader/PageHeader";
import { ButtonLink } from "@/components/ui/Button";
import { TabPills } from "@/components/ui/TabPills";
import { useSeekerCollaborationCards, useSeekerRequests, type SeekerApplicationView } from "@/hooks/useSeekerCollaboration";
import { SectionCard } from "@/components/ui/SectionCard";
import { Button } from "@/components/ui/Button";
import type { RequestTab } from "@/types/Seeker/seeker";
import { isRequestPhase, needsSeekerDecision, withContractState } from "@/services/Seeker/seekerRequestLifecycle";
import { toPersianDigits } from "@/utils/toPersianDigits";

const TABS: { value: RequestTab; label: string }[] = [
  { value: "all", label: "همه" },
  { value: "reviewing", label: "در حال بررسی" },
  { value: "accepted", label: "پذیرفته‌شده / نیازمند تأیید" },
  { value: "rejected", label: "رد یا بسته‌شده" },
];

const TAB_SUFFIX: Record<RequestTab, string> = {
  all: "",
  reviewing: " در حال بررسی",
  accepted: " پذیرفته‌شده یا در توافق",
  rejected: " رد یا بسته‌شده",
};

function matchesTab(request: SeekerApplicationView, tab: RequestTab): boolean {
  if(request.contractStatus === "job_seeker_rejected") return tab === "all" || tab === "rejected";
  if(needsSeekerDecision(request)) return tab === "all" || tab === "accepted";
  switch (tab) {
    case "all":
      return true;
    case "reviewing":
      return request.status === "pending";
    case "accepted":
      return request.status === "negotiating" || request.status === "selected";
    case "rejected":
      return request.status === "rejected" || request.status === "closed";
  }
}

export default function SeekerRequestsPage() {
  const [tab, setTab] = useState<RequestTab>("all");
  const { requests, isPending, isError, refetch } = useSeekerRequests();
  const cards = useSeekerCollaborationCards();
  const currentRequests = requests.map(request => withContractState(request,cards.data?.data)).filter(request => isRequestPhase(request.contractStatus));
  const visible = currentRequests.filter(request => matchesTab(request, tab)).sort((a,b)=>Number(needsSeekerDecision(b))-Number(needsSeekerDecision(a)));
  const actionCount = currentRequests.filter(needsSeekerDecision).length;
  const isFirstTime = requests.length === 0;

  const subtitle = isPending || isError ? undefined : isFirstTime
    ? "هنوز درخواستی ثبت نکرده‌ای"
    : `${toPersianDigits(visible.length)} درخواست${TAB_SUFFIX[tab]}${actionCount ? ` · ${toPersianDigits(actionCount)} نیازمند تأیید شما` : ""}`;
  const trailLabel = tab === "all" ? "فهرست" : (TABS.find((item) => item.value === tab)?.label ?? "فهرست");

  return (
    <div className="flex flex-col gap-4 lg:gap-5">
      <PageHeader
        breadcrumb={[{ label: "درخواست‌های من", to: "/seeker/requests" }, { label: trailLabel }]}
        title="درخواست‌های من"
        subtitle={subtitle}
        action={
          <ButtonLink to="/seeker/ads" size="sm" className="w-full md:w-auto">
            جست‌وجوی آگهی
          </ButtonLink>
        }
      />

      <SectionCard><p className="text-label leading-7 text-text-secondary">درخواست‌ها تا زمان تأیید شرایط قرارداد توسط شما در این بخش می‌مانند. پس از تأیید، ادامه مراحل را از بخش <ButtonLink to="/seeker/collabs" variant="text" size="sm">همکاری‌ها</ButtonLink> پیگیری کنید.</p></SectionCard>
      <TabPills tabs={TABS} value={tab} onChange={setTab} ariaLabel="وضعیت درخواست‌ها" />

      {isError && <SectionCard><p className="text-error">دریافت وضعیت درخواست‌ها ناموفق بود.</p><Button variant="secondary" onClick={()=>void refetch()}>تلاش مجدد</Button></SectionCard>}
      {isPending ? <SectionCard>در حال دریافت اطلاعات...</SectionCard> : isError && requests.length === 0 ? null : visible.length === 0 ? (
        currentRequests.length===0&&requests.length>0?<SectionCard>درخواستی برای پیگیری در این بخش ندارید. <ButtonLink to="/seeker/collabs" variant="text">مشاهده همکاری‌ها</ButtonLink></SectionCard>:<RequestsEmptyState isFirstTime={isFirstTime} />
      ) : (
        <ul className="flex flex-col gap-3">
          {visible.map((request) => (
            <li key={request.id}>
              <RequestListItem request={request} />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
