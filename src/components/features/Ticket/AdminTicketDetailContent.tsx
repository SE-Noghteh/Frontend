
import { useCallback, useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  ArrowRight,
  Download,
  File,
  FileImage,
  FileText,
  LoaderCircle,
  Paperclip,
  RefreshCw,
  Send,
} from "lucide-react";

import { AdminPageContainer } from "@/components/features/Admin/shared/AdminPageContainer";
import { PageHeader } from "@/components/shared/PageHeader/PageHeader";
import { SectionCard } from "@/components/ui/SectionCard";
import { Button } from "@/components/ui/Button";

import {
  getAdminTicketById,
  getAdminTicketAttachment,
  replyToAdminTicket,
  updateAdminTicketStatus,
} from "@/services/Admin/adminTicketService";

import type {
  AdminTicketDetailResponse,
  AdminTicketMessage,
} from "@/types/Admin/adminTicket";

const PAGE_SIZE = 10;
const MAX_FILE_SIZE = 10 * 1024 * 1024;
const MAX_FILES = 5;

const ALLOWED_TYPES = [
  "application/pdf",
  "image/png",
  "image/jpeg",
];

const categoryLabels: Record<string, string> = {
  collaboration: "همکاری",
  internship: "کارآموزی",
  account: "حساب کاربری",
  postings_and_applications: "آگهی‌ها و درخواست‌ها",
  wallet: "کیف پول",
  report: "گزارش",
  technical: "مشکلات فنی",
  other: "سایر",
};

const ownerRoleLabels: Record<string, string> = {
  job_seeker: "کارجو",
  employer: "کارفرما",
  individual_employer: "کارفرمای حقیقی",
  legal_employer: "کارفرمای حقوقی",
  parent: "والد / سرپرست",
};

const statusLabels: Record<string, string> = {
  open: "باز",
  answered: "پاسخ داده شده",
  closed: "بسته",
};

const referenceKindLabels: Record<string, string> = {
  agreement: "توافق / همکاری",
  posting: "آگهی",
};

function formatDate(value: string) {
  return new Date(value).toLocaleString("fa-IR");
}

function formatFileSize(bytes: number) {
  if (bytes < 1024) return `${bytes} بایت`;

  if (bytes < 1024 * 1024) {
    return `${(bytes / 1024).toFixed(1)} کیلوبایت`;
  }

  return `${(bytes / (1024 * 1024)).toFixed(2)} مگابایت`;
}

function getFileType(contentType: string) {
  if (contentType === "application/pdf") return "PDF";
  if (contentType === "image/png") return "تصویر PNG";
  if (contentType === "image/jpeg") return "تصویر JPEG";
  return contentType || "نامشخص";
}

function getFileIcon(contentType: string) {
  if (contentType.startsWith("image/")) {
    return <FileImage size={19} />;
  }

  if (contentType === "application/pdf") {
    return <FileText size={19} />;
  }

  return <File size={19} />;
}

function sortMessages(messages: AdminTicketMessage[]) {
  return [...messages].sort(
    (a, b) =>
      new Date(a.created_at).getTime() -
      new Date(b.created_at).getTime(),
  );
}

export function AdminTicketDetailContent() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const ticketId = Number(id);

  const [data, setData] =
    useState<AdminTicketDetailResponse | null>(null);

  const [loading, setLoading] = useState(true);
  const [loadingOlder, setLoadingOlder] = useState(false);
  const [sending, setSending] = useState(false);
  const [changingStatus, setChangingStatus] = useState(false);
  const [error, setError] = useState("");

  const [message, setMessage] = useState("");
  const [files, setFiles] = useState<File[]>([]);

  const fetchTicket = useCallback(async () => {
    if (!Number.isInteger(ticketId) || ticketId <= 0) {
      setError("شناسه تیکت معتبر نیست.");
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setError("");

      const response = await getAdminTicketById(ticketId, {
        limit: PAGE_SIZE,
      });

      setData({
        ...response,
        messages: sortMessages(response.messages),
      });
    } catch {
      setError("دریافت اطلاعات تیکت با مشکل مواجه شد.");
    } finally {
      setLoading(false);
    }
  }, [ticketId]);

  useEffect(() => {
    void fetchTicket();
  }, [fetchTicket]);

  const loadOlderMessages = async () => {
    if (
      !data?.next_before_id ||
      loadingOlder
    ) {
      return;
    }

    try {
      setLoadingOlder(true);
      setError("");

      const response = await getAdminTicketById(ticketId, {
        before_id: data.next_before_id,
        limit: PAGE_SIZE,
      });

      setData((current) => {
        if (!current) return response;

        const uniqueMessages = new Map<number, AdminTicketMessage>();

        [...current.messages, ...response.messages].forEach((item) => {
          uniqueMessages.set(item.id, item);
        });

        return {
          ...current,
          messages: sortMessages([...uniqueMessages.values()]),
          next_before_id: response.next_before_id,
        };
      });
    } catch {
      setError("دریافت پیام‌های قدیمی‌تر با مشکل مواجه شد.");
    } finally {
      setLoadingOlder(false);
    }
  };

  const handleFilesChange = (selectedFiles: FileList | null) => {
    if (!selectedFiles) return;

    const selected = Array.from(selectedFiles);

    if (files.length + selected.length > MAX_FILES) {
      setError("حداکثر ۵ فایل می‌توانید پیوست کنید.");
      return;
    }

    const invalidFile = selected.find(
      (file) =>
        !ALLOWED_TYPES.includes(file.type) ||
        file.size > MAX_FILE_SIZE,
    );

    if (invalidFile) {
      setError(
        "فرمت فایل باید PDF، PNG یا JPEG باشد و حجم آن از ۱۰ مگابایت بیشتر نباشد.",
      );
      return;
    }

    setError("");
    setFiles((previous) => [...previous, ...selected]);
  };

  const handleReply = async () => {
    if (!message.trim() || sending || !data) return;

    try {
      setSending(true);
      setError("");

      const formData = new FormData();
      formData.append("message", message.trim());

      files.forEach((file) => {
        formData.append("attachments", file);
      });

      await replyToAdminTicket(ticketId, formData);

      setMessage("");
      setFiles([]);

      await fetchTicket();
    } catch {
      setError("ارسال پاسخ با مشکل مواجه شد.");
    } finally {
      setSending(false);
    }
  };

  const handleStatusChange = async () => {
    if (!data || changingStatus) return;

    const nextStatus =
      data.ticket.status === "closed" ? "open" : "closed";

    try {
      setChangingStatus(true);
      setError("");

      await updateAdminTicketStatus(ticketId, {
        status: nextStatus,
      });

      await fetchTicket();
    } catch {
      setError("تغییر وضعیت تیکت انجام نشد.");
    } finally {
      setChangingStatus(false);
    }
  };

  const handleDownload = async (
    messageId: number,
    attachmentId: number,
  ) => {
    try {
      const response = await getAdminTicketAttachment(
        ticketId,
        messageId,
        attachmentId,
      );

      window.open(
        response.url,
        "_blank",
        "noopener,noreferrer",
      );
    } catch {
      setError("دریافت لینک دانلود فایل با مشکل مواجه شد.");
    }
  };

  if (loading && !data) {
    return (
      <AdminPageContainer>
        <div className="flex items-center justify-center gap-2 py-16 text-text-secondary">
          <LoaderCircle className="animate-spin" size={20} />
          در حال دریافت اطلاعات تیکت...
        </div>
      </AdminPageContainer>
    );
  }

  if (!data) {
    return (
      <AdminPageContainer>
        <PageHeader
          breadcrumb={[
            { label: "داشبورد", to: "/admin" },
            { label: "پشتیبانی و تیکت‌ها", to: "/admin/tickets" },
            { label: "جزئیات تیکت" },
          ]}
          title="جزئیات تیکت"
        />

        <SectionCard>
          <p className="text-sm text-status-error">
            {error || "تیکت موردنظر پیدا نشد."}
          </p>

          <Button
            variant="secondary"
            className="mt-4"
            onClick={() => navigate("/admin/tickets")}
            startIcon={<ArrowRight size={16} />}
          >
            بازگشت به تیکت‌ها
          </Button>
        </SectionCard>
      </AdminPageContainer>
    );
  }

  const { ticket, messages } = data;

  return (
    <AdminPageContainer>
      <PageHeader
        breadcrumb={[
          { label: "داشبورد", to: "/admin" },
          { label: "پشتیبانی و تیکت‌ها", to: "/admin/tickets" },
          { label: `جزئیات تیکت شماره${ticket.id}` },
        ]}
        title={ticket.subject}
        // subtitle={ticket.subject}
        action={
          <Button
            variant="secondary"
            onClick={() => void fetchTicket()}
            loading={loading}
            startIcon={<RefreshCw size={16} />}
          >
            به‌روزرسانی
          </Button>
        }
      />

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-status-error/20 bg-status-error/10 p-3 text-sm text-status-error"
        >
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 items-start gap-4 xl:grid-cols-[minmax(230px,0.8fr)_minmax(400px,1.6fr)_minmax(230px,0.8fr)]">
        {/* ستون اول: اطلاعات تیکت */}
        <div className="space-y-4">
          <SectionCard title="اطلاعات تیکت">
            <div className="space-y-4">
              <InfoItem label="شناسه تیکت" value={ticket.id} />
              <InfoItem label="موضوع" value={ticket.subject} />
              <InfoItem
                label="دسته‌بندی"
                value={
                  categoryLabels[ticket.category] ??
                  ticket.category
                }
              />
              <InfoItem
                label="وضعیت"
                value={
                  statusLabels[ticket.status] ??
                  ticket.status
                }
              />
              <InfoItem
                label="تاریخ ایجاد"
                value={formatDate(ticket.created_at)}
              />
              <InfoItem
                label="آخرین به‌روزرسانی"
                value={formatDate(ticket.updated_at)}
              />
            </div>

            <div className="mt-5 border-t border-border-soft pt-4">
              <p className="mb-3 text-sm font-bold text-text-primary">
                اقدامات
              </p>

              <Button
                fullWidth
                color={ticket.status === "closed" ? "green" : "error"}
                loading={changingStatus}
                onClick={handleStatusChange}
              >
                {ticket.status === "closed"
                  ? "بازگشایی تیکت"
                  : "بستن تیکت"}
              </Button>
            </div>
          </SectionCard>

        </div>

        {/* ستون دوم: مکالمه */}
        <div className="min-w-0">
          <SectionCard title={`مکالمه (${messages.length} پیام)`}>
            {data.next_before_id !== null && (
              <Button
                fullWidth
                variant="secondary"
                color="blue"
                loading={loadingOlder}
                onClick={loadOlderMessages}
                className="mb-4"
              >
                نمایش پیام‌های قدیمی‌تر
              </Button>
            )}

            {messages.length === 0 ? (
              <p className="py-8 text-center text-sm text-text-secondary">
                هنوز پیامی برای این تیکت ثبت نشده است.
              </p>
            ) : (
              <div className="space-y-4">
                {messages.map((item) => (
                  <TicketMessageItem
                    key={item.id}
                    item={item}
                    onDownload={handleDownload}
                  />
                ))}
              </div>
            )}
          </SectionCard>

          {ticket.status !== "closed" && (
            <div className="mt-4">
              <SectionCard title="ارسال پاسخ">
                <textarea
                  value={message}
                  onChange={(event) =>
                    setMessage(event.target.value)
                  }
                  rows={5}
                  placeholder="متن پاسخ خود را وارد کنید..."
                  className="w-full resize-y rounded-xl border border-border-soft bg-background-page p-3 text-sm text-text-primary outline-none focus:border-brand-peach"
                />

                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-border-soft px-3 py-2 text-sm text-text-secondary hover:bg-background-page">
                    <Paperclip size={16} />
                    افزودن پیوست

                    <input
                      type="file"
                      multiple
                      accept=".pdf,.png,.jpg,.jpeg"
                      className="hidden"
                      onChange={(event) => {
                        handleFilesChange(event.target.files);
                        event.target.value = "";
                      }}
                    />
                  </label>

                  <span className="text-xs text-text-secondary">
                    حداکثر ۵ فایل، هر فایل تا ۱۰ مگابایت
                  </span>
                </div>

                {files.length > 0 && (
                  <div className="mt-3 space-y-2">
                    {files.map((file, index) => (
                      <div
                        key={`${file.name}-${index}`}
                        className="flex items-center justify-between gap-3 rounded-lg bg-background-page px-3 py-2 text-sm"
                      >
                        <div className="min-w-0">
                          <p className="truncate text-text-primary">
                            {file.name}
                          </p>
                          <p className="text-xs text-text-secondary">
                            {formatFileSize(file.size)}
                          </p>
                        </div>

                        <button
                          type="button"
                          onClick={() =>
                            setFiles((previous) =>
                              previous.filter((_, i) => i !== index),
                            )
                          }
                          className="shrink-0 text-xs text-status-error"
                        >
                          حذف
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                <div className="mt-4 flex justify-end">
                  <Button
                    color="peach"
                    loading={sending}
                    disabled={!message.trim()}
                    onClick={handleReply}
                    startIcon={<Send size={16} />}
                  >
                    ارسال پاسخ
                  </Button>
                </div>
              </SectionCard>
            </div>
          )}
        </div>

        {/* ستون سوم: صاحب تیکت و اطلاعات مرتبط */}
        <div className="space-y-4">
          <SectionCard title="اطلاعات صاحب تیکت">
            <div className="space-y-4">
              <InfoItem
                label="شناسه کاربر"
                value={ticket.owner_id}
              />
              <InfoItem
                label="نوع حساب"
                value={
                  ownerRoleLabels[ticket.owner_role] ??
                  ticket.owner_role
                }
              />
            </div>

    
          </SectionCard>

          <SectionCard title="اطلاعات مرتبط">
            {ticket.reference ? (
              <div className="space-y-4">
                <InfoItem
                  label="نوع موجودیت"
                  value={
                    referenceKindLabels[ticket.reference.kind] ??
                    ticket.reference.kind
                  }
                />
                <InfoItem
                  label="شناسه موجودیت"
                  value={ticket.reference.id}
                />
                <InfoItem
                  label="عنوان"
                  value={ticket.reference.title}
                />
              </div>
            ) : (
              <p className="text-sm text-text-secondary">
                این تیکت به موجودیت دیگری ارجاع داده نشده است.
              </p>
            )}
          </SectionCard>
        </div>
      </div>
    </AdminPageContainer>
  );
}

function InfoItem({
  label,
  value,
}: {
  label: string;
  value: string | number;
}) {
  return (
    <div className="min-w-0">
      <p className="mb-1 text-xs text-text-secondary">
        {label}
      </p>
      <p className="break-words text-sm font-semibold text-text-primary">
        {value}
      </p>
    </div>
  );
}

function TicketMessageItem({
  item,
  onDownload,
}: {
  item: AdminTicketMessage;
  onDownload: (
    messageId: number,
    attachmentId: number,
  ) => void;
}) {
  const isAdmin = item.sender === "admin";

  return (
    <article
      className={`min-w-0 rounded-xl border p-3 sm:p-4 ${
        isAdmin
          ? "border-brand-peach/30 bg-brand-peach-soft/40"
          : "border-border-soft bg-background-page"
      }`}
    >
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-sm font-bold text-text-primary">
            {isAdmin ? "پشتیبانی / ادمین" : "صاحب تیکت"}
          </p>
          <p className="mt-1 text-xs text-text-secondary">
            شناسه پیام: {item.id}
          </p>
        </div>

        <time
          className="text-xs text-text-secondary"
          dateTime={item.created_at}
        >
          {formatDate(item.created_at)}
        </time>
      </div>

      <p className="whitespace-pre-wrap break-words text-sm leading-7 text-text-primary">
        {item.message}
      </p>

      {item.attachments?.length > 0 && (
        <div className="mt-4 space-y-2 border-t border-border-soft pt-3">
          <p className="text-xs font-bold text-text-secondary">
            فایل‌های پیوست ({item.attachments.length})
          </p>

          {item.attachments.map((attachment) => (
            <div
              key={attachment.id}
              className="flex min-w-0 flex-col gap-3 rounded-lg border border-border-soft bg-surface-card p-3 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="flex min-w-0 items-start gap-2">
                <span className="mt-0.5 shrink-0 text-text-secondary">
                  {getFileIcon(attachment.content_type)}
                </span>

                <div className="min-w-0">
                  <p className="break-all text-sm font-medium text-text-primary">
                    {attachment.name}
                  </p>

                  <p className="mt-1 text-xs leading-5 text-text-secondary">
                    شناسه: {attachment.id}
                    {" · "}
                    {getFileType(attachment.content_type)}
                    {" · "}
                    {formatFileSize(attachment.size)}
                  </p>
                </div>
              </div>

              <Button
                size="sm"
                variant="secondary"
                className="shrink-0"
                onClick={() =>
                  onDownload(item.id, attachment.id)
                }
                startIcon={<Download size={15} />}
              >
                دانلود
              </Button>
            </div>
          ))}
        </div>
      )}
    </article>
  );
}
