import { useEffect, useRef, useState, type FormEvent } from "react";
import { Download, Paperclip } from "lucide-react";
import { PageHeader } from "@/components/shared/PageHeader/PageHeader";
import { SectionCard } from "@/components/ui/SectionCard";
import { Button } from "@/components/ui/Button";
import { Textarea } from "@/components/ui/Textarea";
import { InitialAvatar } from "@/components/ui/InitialAvatar";
import { AttachmentPicker } from "@/components/ui/AttachmentPicker";
import { Notice } from "@/components/ui/Notice";
import { useToastStore } from "@/store/ui/useToastStore";
import { ticketApiError } from "@/services/Ticket/ticketService";
import { cn } from "@/utils/cn";
import { categoryTitle, ticketDate, ticketFileError, ticketTheme, TICKET_FILE_ACCEPT } from "./ticketPresentation";
import { TicketStatus } from "./TicketStatus";
import type { MessageInput, Ticket, TicketAttachment, TicketCategoryOption, TicketMessage, TicketRole } from "@/types/Ticket/ticket";

interface Props {
  role: TicketRole; base: string; ticket: Ticket; messages: TicketMessage[]; categories?: TicketCategoryOption[];
  sending?: boolean; olderAvailable?: boolean; olderLoading?: boolean; olderError?: boolean; onOlder?: () => void;
  onSend: (input: MessageInput) => Promise<void>; download: (message: number, attachment: TicketAttachment) => Promise<void>;
}
function AttachmentButton({ attachment, onDownload }: { attachment: TicketAttachment; onDownload: () => Promise<void> }) {
  const [busy, setBusy] = useState(false);
  const toast = useToastStore(state => state.showToast);
  return <Button variant="secondary" size="sm" className="max-w-full !justify-start" loading={busy} disabled={busy} startIcon={<Download size={15}/>} onClick={async () => {
    setBusy(true);
    try { await onDownload(); } catch (error) { toast({ tone: "error", title: "دانلود ناموفق بود", description: ticketApiError(error) }); }
    finally { setBusy(false); }
  }}><bdi className="min-w-0 truncate">{attachment.name}</bdi></Button>;
}
export function TicketThread({ role, base, ticket, messages, categories, sending, olderAvailable, olderLoading, olderError, onOlder, onSend, download }: Props) {
  const [message, setMessage] = useState("");
  const [files, setFiles] = useState<File[]>([]);
  const [attachmentOpen, setAttachmentOpen] = useState(false);
  const [error, setError] = useState<string>();
  const [fileError, setFileError] = useState<string>();
  const [submitting, setSubmitting] = useState(false);
  const scroller = useRef<HTMLDivElement>(null);
  const previousLast = useRef<number | undefined>(undefined);
  const last = messages.at(-1)?.id;
  useEffect(() => {
    if (last !== undefined && last !== previousLast.current && scroller.current) scroller.current.scrollTop = scroller.current.scrollHeight;
    previousLast.current = last;
  }, [last]);
  const theme = ticketTheme[role];
  const closed = ticket.status === "closed";
  const busy = Boolean(sending || submitting);
  async function submit(event: FormEvent) {
    event.preventDefault();
    if (closed || busy || !message.trim() || fileError || ticketFileError(files)) return;
    setSubmitting(true); setError(undefined);
    try { await onSend({ message: message.trim(), attachments: files }); setMessage(""); setFiles([]); setAttachmentOpen(false); }
    catch (problem) { setError(ticketApiError(problem)); }
    finally { setSubmitting(false); }
  }
  return <div className="flex min-w-0 flex-col gap-4 lg:gap-5">
    <PageHeader breadcrumb={[{ label: "پشتیبانی", to: base }, { label: "جزئیات تیکت" }]} title={ticket.subject || categoryTitle(ticket.category, categories)}
      subtitle={categoryTitle(ticket.category, categories)}/>
    <SectionCard className="!overflow-hidden !p-0">
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-border-soft p-4 md:p-5">
        <div className="flex min-w-0 items-center gap-3">
          <InitialAvatar name="پشتیبانی" role={role === "parent" ? "parent" : "employer"} className="size-10 text-body"/>
            <div className="min-w-0"><h2 className="text-label font-bold">پشتیبانی زدلنسر</h2><p className="break-words text-caption text-text-secondary">{ticket.subject || categoryTitle(ticket.category, categories)}</p></div>
        </div>
        <TicketStatus status={ticket.status}/>
      </header>
      <div ref={scroller} className="flex min-h-64 max-h-[60svh] flex-col gap-4 overflow-y-auto p-4 md:min-h-80 md:p-5" aria-label="پیام‌های تیکت">
        {olderAvailable && <div className="self-center text-center"><Button size="sm" variant="secondary" color={theme.button} loading={olderLoading} disabled={olderLoading} onClick={onOlder}>پیام‌های قبلی</Button>{olderError && <p role="alert" className="mt-1 text-caption text-error">دریافت پیام‌های قبلی ناموفق بود. دوباره تلاش کنید.</p>}</div>}
        <div className="self-center rounded-lg border border-border-soft bg-background-page px-3 py-1 text-caption text-text-secondary">تیکت ثبت شد · {ticketDate(ticket.created_at)}</div>
        {messages.map(item => <article key={item.id} className={cn("flex w-fit max-w-[88%] flex-col gap-2 rounded-2xl px-4 py-3 md:max-w-[70%]", item.sender === "user" ? cn("self-start rounded-tr-sm", theme.own) : cn("self-end rounded-tl-sm", theme.support))}>
          <p className="whitespace-pre-wrap break-words text-label leading-7">{item.message}</p>
          {Boolean(item.attachments?.length) && <div className="flex min-w-0 flex-col gap-1">{item.attachments?.map(attachment => <AttachmentButton key={attachment.id} attachment={attachment} onDownload={() => download(item.id, attachment)}/>)}</div>}
          <time dateTime={item.created_at} className="self-end text-[11px] opacity-80">{ticketDate(item.created_at, true)}</time>
        </article>)}
      </div>
      {closed ? <div className="border-t border-border-soft p-4"><Notice>این تیکت بسته شده است و امکان ارسال پیام جدید وجود ندارد.</Notice></div> :
        <form onSubmit={submit} className="space-y-3 border-t border-border-soft p-3 md:p-4">
          {error && <Notice tone="error">{error}</Notice>}
          {(attachmentOpen || files.length > 0) && <div><AttachmentPicker onValidationError={setFileError} validate={ticketFileError} color={theme.button} label="فایل پیوست" files={files} accept={TICKET_FILE_ACCEPT} disabled={busy} hasError={Boolean(fileError)} onChange={next => { const problem = ticketFileError(next); setFileError(problem); if (!problem) setFiles(next); }}/>
            {fileError && <div className="flex flex-wrap items-center gap-2"><p role="alert" className="text-caption text-error">{fileError}</p><Button size="sm" variant="text" color={theme.button} onClick={() => setFileError(undefined)}>نادیده گرفتن انتخاب نامعتبر</Button></div>}</div>}
          <div className="flex items-end gap-2">
            <Button size="icon" variant="text" color={theme.button} aria-label="افزودن پیوست" disabled={busy} onClick={() => setAttachmentOpen(value => !value)}><Paperclip size={19}/></Button>
            <div className="min-w-0 flex-1"><Textarea label="پیام" hideLabel rows={1} value={message} onChange={event => setMessage(event.target.value)} placeholder="پیام بنویسید..." disabled={busy} className="min-h-11 resize-none border-border-soft"/></div>
            <Button type="submit" color={theme.button} loading={busy} disabled={busy || !message.trim() || Boolean(fileError)} className="md:min-w-28">ارسال</Button>
          </div>
        </form>}
    </SectionCard>
  </div>;
}
