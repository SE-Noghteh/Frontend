import { BriefcaseBusiness, GraduationCap, ChevronLeft } from "lucide-react";
import { Button, ButtonLink } from "@/components/ui/Button";
import { TabPills } from "@/components/ui/TabPills";
import { cn } from "@/utils/cn";
import { EmployerAdStatus } from "@/components/features/EmployerAds/EmployerAdStatus";
import type { EmployerAdStatus as AdStatus } from "@/types/Employer/employer";
export type AdDetailTab = "overview" | "applicants";
interface AdDetailHeaderProps {
  title: string; kind: "work" | "internship"; status: AdStatus; activeTab: AdDetailTab;
  onTabChange: (tab: AdDetailTab) => void; onBack: () => void; onEdit: () => void; onDelete: () => void;
  republishTo: string; collaborationTo: string; canViewCollaboration?: boolean; hasActiveAgreement?: boolean; moveManagementActions?: boolean;
}
const TABS: { value: AdDetailTab; label: string }[] = [
  { value: "overview", label: "نمای کلی" }, { value: "applicants", label: "متقاضیان" },
];
export function AdDetailHeader({ title, kind, status, activeTab, onTabChange, onBack, onEdit, onDelete, republishTo, collaborationTo, canViewCollaboration = true, hasActiveAgreement = false, moveManagementActions = false }: AdDetailHeaderProps) {
  const isInternship = kind === "internship";
  const showEdit = status === "published" && !hasActiveAgreement && !moveManagementActions;
  const showDelete = !hasActiveAgreement && !moveManagementActions;
  const showCollaboration = canViewCollaboration && (hasActiveAgreement || status === "collaboration" || status === "closed");
  const showRepublish = !hasActiveAgreement && (status === "expired" || status === "closed");
  const hasHeaderActions = showEdit || showDelete || showCollaboration || showRepublish;
  return (
    <header dir="rtl" className="flex min-w-0 flex-col gap-6">
      <nav aria-label="مسیر صفحه" className="flex items-center gap-2 text-caption text-text-secondary">
        <button type="button" onClick={onBack} className="hover:text-blue">آگهی‌ها</button>
        <ChevronLeft size={14} /><span className="truncate">{title}</span>
      </nav>
      <div className="flex min-w-0 flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="min-w-0">
          <div className="mb-3 flex flex-wrap items-center gap-2">
            <EmployerAdStatus status={status} />
            <span className="inline-flex items-center gap-1.5 rounded-lg bg-green-7 px-3 py-1.5 text-caption text-green-2">
              {isInternship ? <GraduationCap size={15} /> : <BriefcaseBusiness size={15} />}
              {isInternship ? "کارآموزی" : "کاری"}
            </span>
          </div>
          <h1 className="break-words text-xl font-bold text-text-primary sm:text-2xl">{title}</h1>
        </div>
        {hasHeaderActions && <div className={cn("grid gap-3 lg:flex", status !== "unknown" ? "grid-cols-2" : "grid-cols-1")}>
          {showEdit && <Button variant="secondary" className="min-w-0 lg:min-w-36" onClick={onEdit}>ویرایش آگهی</Button>}
          {showCollaboration && <ButtonLink to={collaborationTo}>{collaborationTo.includes("/agreements/")?"تنظیم قرارداد":"مشاهده همکاری"}</ButtonLink>}
          {showRepublish && <ButtonLink to={republishTo}>انتشار دوباره</ButtonLink>}
          {showDelete && <Button color="error" variant="secondary" className="min-w-0 lg:min-w-36" onClick={onDelete}>حذف آگهی</Button>}
        </div>}
      </div>
      <TabPills variant="underline" tabs={TABS} value={activeTab} onChange={onTabChange} ariaLabel="بخش‌های آگهی" />
    </header>
  );
}
