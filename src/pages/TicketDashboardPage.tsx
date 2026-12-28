import { useNavigate, useParams, useSearchParams, useLocation } from "react-router-dom";
import { useCreateTicket, useSendTicketMessage, useTicketCategories, useTickets, useTicketThread } from "@/hooks/useTickets";
import { TicketList } from "@/components/features/Ticket/TicketList";
import { TicketForm } from "@/components/features/Ticket/TicketForm";
import { TicketThread } from "@/components/features/Ticket/TicketThread";
import { ticketTheme } from "@/components/features/Ticket/ticketPresentation";
import { ticketApiError, ticketAttachmentUrl } from "@/services/Ticket/ticketService";
import { useToastStore } from "@/store/ui/useToastStore";
import { PageHeader } from "@/components/shared/PageHeader/PageHeader";
import { Button } from "@/components/ui/Button";
import { SectionCard } from "@/components/ui/SectionCard";
import type { ConnectedTicketRole, TicketCategoryOption, TicketMessage } from "@/types/Ticket/ticket";

type Props = { role: ConnectedTicketRole };
const baseFor = (role: ConnectedTicketRole) => `/${role}/support`;

export function TicketsPage({ role }: Props) {
  const navigate = useNavigate();
  const base = baseFor(role);
  const list = useTickets(role);
  const categories = useTicketCategories(role);
  return <TicketList role={role} base={base} tickets={list.data ?? []} categories={categories.data}
    loading={list.isPending} error={list.isError ? ticketApiError(list.error) : undefined} retry={() => void list.refetch()}
    onNew={() => navigate(base + "/new")} onOpen={id => navigate(base + "/" + id)}/>;
}
export function CreateTicketPage({ role }: Props) {
  const navigate = useNavigate();
  const toast = useToastStore(state => state.showToast);
  const categories = useTicketCategories(role);
  const mutation = useCreateTicket(role);
  const [params] = useSearchParams();
  const location = useLocation();
  const base = baseFor(role);
  return <TicketForm key={location.key} initialCategory={params.get("category") ?? undefined} initialAgreement={params.get("agreement") ?? undefined} initialMessage={typeof location.state?.draftMessage === "string" ? location.state.draftMessage : undefined} role={role} base={base} categories={categories.data ?? []} categoriesLoading={categories.isPending}
    categoriesError={categories.isError ? ticketApiError(categories.error) : undefined} retryCategories={() => void categories.refetch()} pending={mutation.isPending}
    onCancel={() => navigate(base)} onSubmit={async input => {
      const thread = await mutation.mutateAsync(input);
      toast({ tone: "success", title: "تیکت ثبت شد", description: "پاسخ را در همین بخش پیگیری کنید." });
      navigate(base, { replace: true });
    }}/>;
}
export function TicketDetailPage({ role }: Props) {
  const { ticketId } = useParams();
  const id = Number(ticketId);
  const categories = useTicketCategories(role);
  return <TicketDetail key={role + ":" + id} role={role} id={id} categories={categories.data}/>;
}
function TicketDetail({ role, id, categories }: Props & { id: number; categories?: TicketCategoryOption[] }) {
  const base = baseFor(role);
  const navigate = useNavigate();
  const toast = useToastStore(state => state.showToast);
  const query = useTicketThread(role, id);
  const mutation = useSendTicketMessage(role, id);
  const invalid = !Number.isSafeInteger(id) || id < 1;
  const latest = query.data?.pages[0];
  if (!latest || invalid) return <div className="space-y-4">
    <PageHeader breadcrumb={[{ label: "پشتیبانی", to: base }, { label: "جزئیات تیکت" }]} title="جزئیات تیکت"/>
    <SectionCard><div className="flex flex-col items-center gap-3 py-6 text-center">
      <p role={query.isError || invalid ? "alert" : "status"} className="text-label">{invalid ? "شناسه تیکت معتبر نیست." : query.isError ? ticketApiError(query.error) : "در حال دریافت جزئیات تیکت..."}</p>
      {query.isError && !invalid && <Button variant="secondary" color={ticketTheme[role].button} onClick={() => void query.refetch()}>تلاش مجدد</Button>}
      <Button variant="text" color={ticketTheme[role].button} onClick={() => navigate(base)}>بازگشت به تیکت‌ها</Button>
    </div></SectionCard>
  </div>;
  const messages = [...new Map<number, TicketMessage>((query.data?.pages ?? []).slice().reverse().flatMap(page => page.messages).map(message => [message.id, message])).values()];
  return <TicketThread role={role} base={base} ticket={latest.ticket} messages={messages} categories={categories} sending={mutation.isPending}
    olderAvailable={query.hasNextPage} olderLoading={query.isFetchingNextPage} olderError={query.isFetchNextPageError} onOlder={() => void query.fetchNextPage()}
    onSend={async input => { await mutation.mutateAsync(input); toast({ tone: "success", title: "پیام ارسال شد" }); }}
    download={async (message, attachment) => {
      const url = await ticketAttachmentUrl(role, id, message, attachment.id);
      const link = document.createElement("a");
      link.href = url; link.target = "_blank"; link.rel = "noopener noreferrer"; link.download = attachment.name;
      document.body.append(link); link.click(); link.remove();
    }}/>;
}
