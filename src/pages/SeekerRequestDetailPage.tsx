import { Navigate, useParams } from "react-router-dom";
import { MyMessageCard } from "@/components/features/SeekerRequestDetail/MyMessageCard";
import { RequestAdCard } from "@/components/features/SeekerRequestDetail/RequestAdCard";
import { RequestTimelineCard } from "@/components/features/SeekerRequestDetail/RequestTimelineCard";
import { RequestNextStep } from "@/components/features/SeekerRequests/RequestNextStep";
import { PageHeader } from "@/components/shared/PageHeader/PageHeader";
import { SectionCard } from "@/components/ui/SectionCard";
import { Button, ButtonLink } from "@/components/ui/Button";
import { withContractState } from "@/services/Seeker/seekerRequestLifecycle";
import { presentRequest, requestTimeline } from "@/services/Seeker/requestPresentation";
import { StatusChip } from "@/components/ui/StatusChip";
import { useSeekerApplication, useSeekerCollaborationCards } from "@/hooks/useSeekerCollaboration";
import { useOpportunity } from "@/hooks/useOpportunity";
import { seekerApiError } from "@/services/Seeker/seekerCollaborationApi";
import { opportunityToSeekerAd } from "@/utils/opportunityToSeekerAd";
import { formatJalaliDate } from "@/utils/formatToman";
import { internshipInWorkspace, internshipWorkspaceUrl, isUnpaidInternship } from "@/features/internship/workspaceRoute";

export default function SeekerRequestDetailPage() {
  const { requestId } = useParams();
  const query = useSeekerApplication(requestId);
  const cards = useSeekerCollaborationCards();
  const request = query.data ? withContractState(query.data, cards.data?.data) : undefined;
  const opportunity = useOpportunity(request?.sourceOpportunityId);
  const ad = opportunity.data ? opportunityToSeekerAd(opportunity.data) : undefined;
  if (!requestId || !/^[1-9]\d*$/.test(requestId)) return <SectionCard>شناسه درخواست معتبر نیست. <ButtonLink to="/seeker/requests" variant="text">بازگشت به درخواست‌ها</ButtonLink></SectionCard>;
  if (query.isPending) return <SectionCard>در حال دریافت اطلاعات...</SectionCard>;
  if (!request) return <SectionCard><p className="text-error">{seekerApiError(query.error)}</p><Button variant="secondary" onClick={()=>void query.refetch()}>تلاش مجدد</Button><ButtonLink to="/seeker/requests" variant="text">بازگشت به درخواست‌ها</ButtonLink></SectionCard>;

  if ((ad?.kind ?? request.opportunityType) === "internship" && ad && isUnpaidInternship(undefined, ad.stipend)
      && request.collabId && internshipInWorkspace(request.contractStatus ?? "", true)) {
    return <Navigate replace to={internshipWorkspaceUrl("seeker", request.sourceOpportunityId, request.collabId)}/>;
  }
  const presentation = presentRequest(request, (ad?.kind??request.opportunityType) === "internship");
  const steps = requestTimeline(request, presentation, request.sentAt ? formatJalaliDate(request.sentAt) : undefined);

  return <div className="flex flex-col gap-4 lg:gap-5">
    <PageHeader breadcrumb={[{label:"درخواست‌های من",to:"/seeker/requests"},{label:"جزئیات درخواست"}]} title={request.title} subtitle={ad?.employerName} eyebrow={<StatusChip tone={presentation.tone}>{presentation.label}</StatusChip>}/>
    {query.isError && <SectionCard><p className="text-error">به‌روزرسانی وضعیت درخواست ناموفق بود.</p><Button variant="secondary" onClick={()=>void query.refetch()}>تلاش مجدد</Button></SectionCard>}
    <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_20rem] lg:gap-5">
      <div className="flex flex-col gap-4">
        <RequestTimelineCard steps={steps}/>
        <RequestNextStep presentation={presentation}/>
        <MyMessageCard message={request.message || "پیامی برای کارفرما ثبت نشده است."}/>
        {request.updatedAt && <p className="text-caption text-text-secondary">آخرین به‌روزرسانی: {formatJalaliDate(request.updatedAt)}</p>}
        {request.closedReason && <SectionCard title="دلیل بسته شدن درخواست"><p className="text-caption text-text-secondary">{request.closedReason}</p></SectionCard>}
      </div>
      <div className="flex flex-col gap-4">
        {ad ? <RequestAdCard ad={ad}/> : <SectionCard title="آگهی">{opportunity.isPending ? "در حال دریافت اطلاعات آگهی..." : "جزئیات آگهی در دسترس نیست."}<ButtonLink to={`/seeker/ads/${request.sourceOpportunityId}`} variant="secondary">مشاهده آگهی</ButtonLink></SectionCard>}
        {(presentation.stage === "rejected" || presentation.stage === "closed") && <SectionCard><ButtonLink to="/seeker/ads" fullWidth>مشاهده آگهی‌های دیگر</ButtonLink></SectionCard>}
      </div>
    </div>
  </div>;
}
