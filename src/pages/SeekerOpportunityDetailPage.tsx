import { ArrowRight, Check, X } from "lucide-react";
import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";

import { AdApplyPanel } from "@/components/features/SeekerAdDetail/AdApplyPanel";
import { AdConditionsCard } from "@/components/features/SeekerAdDetail/AdConditionsCard";
import { AdDescriptionCard } from "@/components/features/SeekerAdDetail/AdDescriptionCard";
import { AdEmployerCard } from "@/components/features/SeekerAdDetail/AdEmployerCard";
import { AdFilesCard } from "@/components/features/SeekerAdDetail/AdFilesCard";
import { AdSkillsCard } from "@/components/features/SeekerAdDetail/AdSkillsCard";
import { ApplyDialog } from "@/components/features/SeekerAdDetail/ApplyDialog";
import { AdKindTag } from "@/components/features/SeekerAds/AdKindTag";
import { PageHeader } from "@/components/shared/PageHeader/PageHeader";
import { ButtonLink } from "@/components/ui/Button";
import { SectionCard } from "@/components/ui/SectionCard";
import { StatusChip } from "@/components/ui/StatusChip";
import { useOpportunity } from "@/hooks/useOpportunity";
import { useOpportunitySave } from "@/hooks/useOpportunitySave";
import { useSeekerRequests, useSubmitSeekerApplication } from "@/hooks/useSeekerCollaboration";
import type { AdApplicationState } from "@/types/Seeker/seeker";
import { opportunityToSeekerAd } from "@/utils/opportunityToSeekerAd";
import { formatJalaliDate } from "@/utils/formatToman";

function OpportunityNotFound() {
  return (
    <div className="flex flex-col gap-4">
      <PageHeader
        breadcrumb={[
          {
            label: "جستجوی فرصت‌ها",
            to: "/search",
          },
          { label: "جزئیات آگهی" },
        ]}
        title="آگهی پیدا نشد"
        action={
          <ButtonLink
            to="/search"
            variant="secondary"
            size="sm"
            startIcon={<ArrowRight size={16} />}
          >
            بازگشت به جستجو
          </ButtonLink>
        }
      />

      <SectionCard>
        <p className="text-label text-text-secondary">
          این آگهی وجود ندارد یا دیگر منتشرشده نیست.
        </p>
      </SectionCard>
    </div>
  );
}

export default function SeekerOpportunityDetailPage() {
  const { opportunityId } = useParams();
  const [isApplyOpen, setIsApplyOpen] = useState(false);

  const {
    data: opportunity,
    isPending,
    isError,
  } = useOpportunity(opportunityId);

  const { requests, isPending: isApplicationPending, isError: isApplicationError, refetch: refetchApplications } = useSeekerRequests();
  const request = requests.find(item => item.sourceOpportunityId === opportunityId);
  const submitOpportunityApplication = useSubmitSeekerApplication();

  const {
    toggleSaved,
    isPending: isSaving,
  } = useOpportunitySave();

  const [isSaved, setIsSaved] = useState(false);

  useEffect(() => {
    if (opportunity) {
      setIsSaved(Boolean(opportunity.saved));
    }
  }, [opportunity]);

  if (isPending) {
    return (
      <SectionCard>
        <p className="text-label text-text-secondary">
          در حال دریافت جزئیات آگهی...
        </p>
      </SectionCard>
    );
  }

  if (isError || !opportunity) {
    return <OpportunityNotFound />;
  }

  const ad = opportunityToSeekerAd(opportunity);
  if (!ad) return <OpportunityNotFound />;

  const isClosed = ad.application === "expired";
  const state: AdApplicationState = request ? "sentToEmployer" : ad.application;
  const subtitle = [
    ad.employerName,
    ad.publishedAt ? `منتشر شده ${formatJalaliDate(ad.publishedAt)}` : undefined,
  ].filter(Boolean).join(" · ");

  const handleToggleSave = async () => {
    if (isSaving) return;

    const previous = isSaved;
    const next = !previous;
    setIsSaved(next);

    try {
      await toggleSaved({
        id: opportunity.id,
        saved: previous,
      });
    } catch {
      setIsSaved(previous);
    }
  };

  return (
    <div className="flex flex-col gap-4 lg:gap-5">
      <PageHeader
        breadcrumb={[
          {
            label: "جستجوی فرصت‌ها",
            to: "/search",
          },
          { label: "جزئیات آگهی" },
        ]}
        title={ad.title}
        subtitle={subtitle}
        eyebrow={
          <>
            {opportunity.type && <AdKindTag kind={ad.kind} />}

            {isClosed ? (
              <StatusChip
                tone="neutral"
                icon={
                  <X size={12} aria-hidden="true" />
                }
              >
                بسته‌شده
              </StatusChip>
            ) : (
              <StatusChip
                tone="peach"
                icon={
                  <Check
                    size={12}
                    aria-hidden="true"
                  />
                }
              >
                در حال دریافت درخواست
              </StatusChip>
            )}
          </>
        }
        action={
          <ButtonLink
            to="/search"
            variant="secondary"
            size="sm"
            startIcon={<ArrowRight size={16} />}
          >
            بازگشت به جستجو
          </ButtonLink>
        }
      />

      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_20rem] lg:gap-5">
        <div className="flex flex-col gap-4">
          <AdDescriptionCard
            description={ad.description}
          />

          <AdSkillsCard internship={ad.kind==="internship"}
            skills={ad.skills}
            deliverables={ad.deliverables}
            deliveryFormat={ad.deliveryFormat}
          />

          <AdFilesCard files={ad.files} />
        </div>

        <div className="flex flex-col gap-4">
          <AdEmployerCard
            name={ad.employerName}
            initial={ad.employerInitial}
            publicProfile={ad.employerAvatarUrl ? {avatarUrl: ad.employerAvatarUrl} : undefined}
            verified={opportunity.employerVerified}
          />

          <AdConditionsCard ad={ad} />

          <AdApplyPanel
            state={state}
            isSaved={isSaved}
            requestId={request?.id}
            applicationCheckPending={isApplicationPending}
            applicationCheckError={isApplicationError}
            onRetryApplicationCheck={() => void refetchApplications()}
            onApply={() => setIsApplyOpen(true)}
            onToggleSave={handleToggleSave}
          />
        </div>
      </div>

      <ApplyDialog
        isOpen={isApplyOpen}
        ad={ad}
        onSubmit={(message) =>
          submitOpportunityApplication(
            ad,
            message,
          )
        }
        onClose={() => setIsApplyOpen(false)}
      />
    </div>
  );
}
