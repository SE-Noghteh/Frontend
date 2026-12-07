import { useParams } from "react-router-dom";
import { MyMessageCard } from "@/components/features/SeekerRequestDetail/MyMessageCard";
import { RequestAdCard } from "@/components/features/SeekerRequestDetail/RequestAdCard";
import { RequestTimelineCard } from "@/components/features/SeekerRequestDetail/RequestTimelineCard";
import { PageHeader } from "@/components/shared/PageHeader/PageHeader";
import { SectionCard } from "@/components/ui/SectionCard";
import { Button, ButtonLink } from "@/components/ui/Button";
import { StatusChip } from "@/components/ui/StatusChip";
import { useSeekerRequests } from "@/hooks/useSeekerCollaboration";
import { formatJalaliDate } from "@/utils/formatToman";
import type { TimelineStep } from "@/utils/buildRequestTimeline";

export default function SeekerRequestDetailPage() {
  const { requestId } = useParams();
  const {requests, ads, isPending, isError, refetch} = useSeekerRequests();
  const request = requests.find(item=>item.id===requestId);
  const ad = ads.find(item=>item.sourceOpportunityId===request?.sourceOpportunityId || item.id===request?.adId);
  if (isPending) return <SectionCard>در حال دریافت اطلاعات...</SectionCard>;
  if (!request) return <SectionCard><p className="text-text-secondary">{isError ? "دریافت اطلاعات ناموفق بود." : "اطلاعات این درخواست در سرور یا رسیدهای این نشست در دسترس نیست."}</p><Button variant="secondary" onClick={()=>void refetch()}>تلاش مجدد</Button><ButtonLink to="/seeker/requests" variant="text">بازگشت به درخواست‌ها</ButtonLink></SectionCard>;
  const steps: TimelineStep[] = [{label:"درخواست ثبت شده",state:"done",date:request.sentAt?formatJalaliDate(request.sentAt):undefined}, request.contractStatus ? {label:"قرارداد ایجاد شده",state:"done"} : {label:"آخرین وضعیت درخواست",state:request.serverApplicationStatus==="rejected"||request.serverApplicationStatus==="closed"?"failed":"current",hint:"فهرست وضعیت به‌روز درخواست‌ها هنوز API ندارد."}];
  return <div className="flex flex-col gap-4 lg:gap-5">
    <PageHeader breadcrumb={[{label:"درخواست‌های من",to:"/seeker/requests"},{label:"جزئیات درخواست"}]} title={request.title} subtitle={request.employerName} eyebrow={<StatusChip tone={request.contractStatus?"info":"neutral"}>{request.contractStatus?"قرارداد ایجاد شده":"رسید ثبت درخواست"}</StatusChip>}/>
    {isError&&<SectionCard><p className="text-error">دریافت وضعیت جدید از سرور ناموفق بود.</p></SectionCard>}
    <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_20rem] lg:gap-5">
      <div className="flex flex-col gap-4"><RequestTimelineCard steps={steps}/><MyMessageCard message={request.message || "پیامی در اطلاعات موجود ثبت نشده است."}/></div>
      <div className="flex flex-col gap-4">{ad?<RequestAdCard ad={ad}/>:<SectionCard title="آگهی"><ButtonLink to={`/seeker/ads/${request.sourceOpportunityId}`} variant="secondary">مشاهده آگهی</ButtonLink></SectionCard>}
        <SectionCard>{request.collabId?<ButtonLink to={`/seeker/collabs/${request.collabId}`} fullWidth>مشاهده همکاری</ButtonLink>:<p className="text-caption text-text-secondary">ویرایش و انصراف از درخواست و پیگیری نتیجه بررسی کارفرما فعلاً در API کارجو ارائه نشده است.</p>}</SectionCard>
      </div>
    </div>
  </div>;
}
