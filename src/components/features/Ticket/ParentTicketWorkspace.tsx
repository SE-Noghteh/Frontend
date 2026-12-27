import { useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Notice } from "@/components/ui/Notice";
import { useToastStore } from "@/store/ui/useToastStore";
import { useParentAuthStore } from "@/store/auth/useParentAuthStore";
import { TicketList } from "./TicketList";
import { TicketForm } from "./TicketForm";
import { TicketThread } from "./TicketThread";
import { PREVIEW_CATEGORIES } from "./ticketPresentation";
import type { Ticket, TicketAttachment, TicketCategory, TicketMessage, TicketReferenceOption, TicketThread as Thread } from "@/types/Ticket/ticket";

interface PreviewOption extends TicketReferenceOption {
  category: "collaboration" | "internship";
}
const base = "/parent/dashboard?tab=support";

/** Unconnected prototype: all messages/files remain in memory; no ticket requests or fake server success. */
export function ParentTicketWorkspace({ references }: { references: PreviewOption[] }) {
  const [params, setParams] = useSearchParams();
  const [threads, setThreads] = useState<Thread[]>([]);
  const files = useRef(new Map<number, File>());
  const counter = useRef(0);
  const nextId = () => ++counter.current;
  const toast = useToastStore(state => state.showToast);
  const parentId = useParentAuthStore(state => state.parent?.id);
  const go = (view?: string) => setParams(view ? { tab: "support", ticket: view } : { tab: "support" });
  const selected = threads.find(thread => thread.ticket.id === Number(params.get("ticket")));
  const makeAttachments = (incoming: File[]): TicketAttachment[] => incoming.map(file => {
    const id = nextId(); files.current.set(id, file);
    return { id, name: file.name, size: file.size, content_type: file.type };
  });
  const makeMessage = (message: string, attachments: File[]): TicketMessage => ({
    id: nextId(), sender: "user", message, created_at: new Date().toISOString(), attachments: makeAttachments(attachments),
  });
  const previewOptions = (category: TicketCategory): TicketReferenceOption[] => references.filter(item => item.category === category);
  return <div className="space-y-4">
    <Notice>نسخه آزمایشی پشتیبانی والد: ثبت و پیام‌ها فقط در این پیش‌نمایش نمایش داده می‌شوند، به سرور ارسال نمی‌شوند و با خروج از این بخش پاک می‌شوند.</Notice>
    {params.get("ticket") === "new" ? <TicketForm role="parent" base={base} categories={PREVIEW_CATEGORIES} previewOptions={previewOptions} onCancel={() => go()}
      onSubmit={async input => {
        if (typeof parentId !== "number" || !Number.isSafeInteger(parentId) || parentId < 1) {
          throw new Error("اطلاعات حساب والد در دسترس نیست. لطفاً دوباره وارد شوید.");
        }
        const id = nextId();
        const message = makeMessage(input.message, input.attachments);
        const ticket: Ticket = { id, owner_id: parentId, owner_role: "parent", category: input.category, subject: input.message.slice(0, 70), status: "open", reference: input.reference ?? null, created_at: message.created_at, updated_at: message.created_at };
        setThreads(old => [{ ticket, messages: [message] }, ...old]);
        toast({ tone: "info", title: "تیکت در پیش‌نمایش ایجاد شد", description: "این تیکت به سرور ارسال نشده است." });
        go();
      }}/> : selected ? <TicketThread key={selected.ticket.id} role="parent" base={base} ticket={selected.ticket} messages={selected.messages}
      onSend={async input => {
        const message = makeMessage(input.message, input.attachments);
        setThreads(old => old.map(thread => thread.ticket.id === selected.ticket.id ? { ...thread, ticket: { ...thread.ticket, updated_at: message.created_at, status: "open" }, messages: [...thread.messages, message] } : thread));
        toast({ tone: "info", title: "پیام در پیش‌نمایش اضافه شد", description: "پیام به سرور ارسال نشده است." });
      }}
      download={async (_message, attachment) => {
        const file = files.current.get(attachment.id);
        if (!file) throw new Error("فایل پیش‌نمایش موجود نیست.");
        const url = URL.createObjectURL(file);
        const link = document.createElement("a"); link.href = url; link.download = attachment.name; link.click();
        window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      }}/> : <TicketList role="parent" base={base} categories={PREVIEW_CATEGORIES} tickets={threads.map(thread => thread.ticket)} onNew={() => go("new")} onOpen={id => go(String(id))}/>}
  </div>;
}
