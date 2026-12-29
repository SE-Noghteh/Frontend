import { AdListItem } from "@/components/features/SeekerAds/AdListItem";
import { AdsEmptyState } from "@/components/features/SeekerAds/AdsEmptyState";
import { AdsToolbar } from "@/components/features/SeekerAds/AdsToolbar";
import { PageHeader } from "@/components/shared/PageHeader/PageHeader";
import { SectionCard } from "@/components/ui/SectionCard";
import { TabPills } from "@/components/ui/TabPills";
import { Button } from "@/components/ui/Button";
import { useSeekerAds } from "@/hooks/useSeekerAds";
import type { SeekerAdsTab } from "@/types/Seeker/seeker";
import { toPersianDigits } from "@/utils/toPersianDigits";

const TABS: {value:SeekerAdsTab;label:string}[]=[{value:"all",label:"همه"},{value:"recommended",label:"مناسب تو"},{value:"work",label:"کاری"},{value:"internship",label:"کارآموزی"},{value:"saved",label:"ذخیره‌شده"}];
export default function SeekerAdsPage(){
  const q=useSeekerAds();
  return <div className="flex flex-col gap-4 lg:gap-5">
    <PageHeader breadcrumb={[{label:"آگهی‌ها",to:"/seeker/ads"},{label:"فهرست"}]} title="آگهی‌ها" subtitle={q.isPending||q.isError?undefined:`${toPersianDigits(q.total)} آگهی مطابق انتخاب شما`}/>
    <SectionCard title="جست‌وجوی آگهی‌ها"><div className="flex flex-col gap-4">
      <TabPills tabs={TABS} value={q.tab} onChange={q.setTab} ariaLabel="نوع فرصت" variant="filter" filterColor="peach"/>
      <AdsToolbar query={q.query} onQueryChange={q.setQuery} sort={q.sort} onSortChange={q.setSort}/>
    </div></SectionCard>
    {q.tab==="recommended"&&q.ageUnavailable&&<p className="text-caption text-text-secondary">اطلاعات سن در دسترس نیست؛ فقط پیشنهادهای مهارتی نمایش داده می‌شوند.</p>}
    {q.isPending?<SectionCard>در حال دریافت آگهی‌ها...</SectionCard>:q.isError?<SectionCard><p className="text-label text-error">دریافت آگهی‌ها ناموفق بود.</p><Button variant="secondary" onClick={()=>void q.refetch()}>تلاش مجدد</Button></SectionCard>:!q.ads.length?<AdsEmptyState onClear={q.clearFilters}/>:<ul className="flex flex-col gap-3">{q.ads.map(ad=><li key={ad.id}><AdListItem ad={ad} onToggleSave={q.toggleSaved}/></li>)}</ul>}
    {!q.isPending&&!q.isError&&(q.page>0||q.total>q.pageSize)&&<div className="flex flex-wrap items-center justify-center gap-3"><Button size="sm" variant="secondary" disabled={q.page===0} onClick={()=>q.setPage(p=>Math.max(0,p-1))}>صفحه قبل</Button><span className="text-caption">صفحه {toPersianDigits(q.page+1)} از {toPersianDigits(Math.max(1,Math.ceil(q.total/q.pageSize)))}</span><Button size="sm" variant="secondary" disabled={(q.page+1)*q.pageSize>=q.total} onClick={()=>q.setPage(p=>p+1)}>صفحه بعد</Button></div>}
  </div>;
}
