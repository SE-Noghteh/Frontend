import { useState } from "react";
import { ChevronLeft, LifeBuoy, Plus } from "lucide-react";
import { PageHeader } from "@/components/shared/PageHeader/PageHeader";
import { Button } from "@/components/ui/Button";
import { SectionCard } from "@/components/ui/SectionCard";
import { TabPills } from "@/components/ui/TabPills";
import { TicketStatus } from "./TicketStatus";
import { categoryTitle, matchesTicketFilter, ticketListDate, ticketTheme } from "./ticketPresentation";
import type { Ticket, TicketCategoryOption, TicketFilter, TicketRole } from "@/types/Ticket/ticket";

interface Props {
  role: TicketRole; tickets: Ticket[]; categories?: TicketCategoryOption[];
  base: string; onNew: () => void; onOpen: (id: number) => void;
  loading?: boolean; error?: string; retry?: () => void;
}
export function TicketList({ role, tickets, categories, base, onNew, onOpen, loading, error, retry }: Props) {
  const [filter, setFilter] = useState<TicketFilter>("all");
  const color = ticketTheme[role].button;
  const tabs: { value: TicketFilter; label: string }[] = [
    { value: "all", label: "همه" }, { value: "open", label: "باز" }, { value: "closed", label: "بسته" },
  ].map(item => ({ value: item.value as TicketFilter, label: item.label + (loading || error ? "" : " " + tickets.filter(ticket => matchesTicketFilter(ticket, item.value as TicketFilter)).length.toLocaleString("fa-IR")) }));
  const shown = tickets.filter(ticket => matchesTicketFilter(ticket, filter))
    .sort((a, b) => (Date.parse(b.updated_at) || 0) - (Date.parse(a.updated_at) || 0) || b.id - a.id);
  return <div className="flex min-w-0 flex-col gap-4 lg:gap-5">
    <PageHeader breadcrumb={[{ label: "پشتیبانی", to: base }, { label: "فهرست" }]} title="پشتیبانی"
      action={<Button color={color} fullWidth className="md:w-auto" startIcon={<Plus size={18}/>} onClick={onNew}>تیکت جدید</Button>}/>
    <TabPills tabs={tabs} value={filter} onChange={setFilter} ariaLabel="وضعیت تیکت‌ها" pillColor={role === "parent" ? "green" : "blue"}/>
    {loading ? <SectionCard><p role="status" className="py-6 text-center text-label text-text-secondary">در حال دریافت تیکت‌ها...</p></SectionCard> : error ? <SectionCard><div role="alert" className="space-y-3 py-4 text-center"><p className="text-label text-error">{error}</p><Button variant="secondary" color={color} onClick={retry}>تلاش مجدد</Button></div></SectionCard> : shown.length ? <ul className="flex flex-col gap-3">
      {shown.map(ticket => <li key={ticket.id}><button type="button" onClick={() => onOpen(ticket.id)} className="group flex w-full flex-col gap-3 rounded-2xl border border-border-soft bg-surface-card p-4 text-start shadow-sm transition hover:border-ocean-6 focus-visible:outline-2 focus-visible:outline-focus-ring md:flex-row md:items-center md:justify-between md:p-5">
        <div className="order-2 min-w-0 md:order-1">
          <span className="block break-words text-body font-bold text-text-primary">{ticket.subject || categoryTitle(ticket.category, categories)}</span>
          <div className="mt-2 flex flex-wrap items-center gap-2 text-caption text-text-secondary"><span>{ticketListDate(ticket.updated_at || ticket.created_at)}</span><span className="rounded-md border border-border-soft px-2 py-0.5">{categoryTitle(ticket.category, categories)}</span></div>
        </div>
        <div className="order-1 flex shrink-0 items-center justify-end gap-3 md:order-2"><TicketStatus status={ticket.status}/><span className="grid size-9 place-items-center rounded-lg border border-border-soft text-text-secondary group-hover:text-text-primary"><ChevronLeft size={17} aria-hidden="true"/></span></div>
      </button></li>)}
    </ul> : <SectionCard><div className="flex flex-col items-center gap-3 py-9 text-center">
      <LifeBuoy size={30} className="text-text-secondary" aria-hidden="true"/>
      <h2 className="font-bold">{filter === "all" ? "هنوز تیکتی ثبت نشده است" : "تیکتی با این وضعیت وجود ندارد"}</h2>
      <Button color={color} variant="secondary" onClick={filter === "all" ? onNew : () => setFilter("all")}>{filter === "all" ? "ثبت تیکت جدید" : "مشاهده همه تیکت‌ها"}</Button>
    </div></SectionCard>}
  </div>;
}
