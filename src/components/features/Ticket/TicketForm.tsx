import { useId, useState, type FormEvent } from "react";
import { PageHeader } from "@/components/shared/PageHeader/PageHeader";
import { Button } from "@/components/ui/Button";
import { Dropdown } from "@/components/ui/Dropdown";
import { SearchableDropdown } from "@/components/ui/SearchableDropdown";
import { AttachmentPicker } from "@/components/ui/AttachmentPicker";
import { SectionCard } from "@/components/ui/SectionCard";
import { Textarea } from "@/components/ui/Textarea";
import { Notice } from "@/components/ui/Notice";
import { useTicketOptions } from "@/hooks/useTickets";
import { ticketApiError } from "@/services/Ticket/ticketService";
import { useToastStore } from "@/store/ui/useToastStore";
import { categoryTitle, ticketTheme, ticketFileError, TICKET_FILE_ACCEPT } from "./ticketPresentation";
import type { CreateTicketInput, TicketCategory, TicketCategoryOption, TicketReferenceOption, TicketRole } from "@/types/Ticket/ticket";

interface Props {
  role: TicketRole; base: string; categories: TicketCategoryOption[];
  categoriesLoading?: boolean; categoriesError?: string; retryCategories?: () => void;
  previewOptions?: (category: TicketCategory) => TicketReferenceOption[];
  initialCategory?: string; initialAgreement?: string; initialMessage?: string;
  pending?: boolean; onCancel: () => void; onSubmit: (input: CreateTicketInput) => Promise<void>;
}
const referenceKey = (item: TicketReferenceOption) => item.kind + ":" + item.id;

export function TicketForm({ role, base, categories, categoriesLoading, categoriesError, retryCategories, previewOptions, initialCategory, initialAgreement, initialMessage, pending, onCancel, onSubmit }: Props) {
  const [category, setCategory] = useState<TicketCategory | undefined>(() => initialCategory === "internship" || initialCategory === "collaboration" ? initialCategory : undefined);
  const [reference, setReference] = useState(() => initialAgreement && /^[1-9]\d*$/.test(initialAgreement) ? "agreement:" + initialAgreement : "");
  const [message, setMessage] = useState(initialMessage ?? "");
  const [files, setFiles] = useState<File[]>([]);
  const [attempted, setAttempted] = useState(false);
  const [fileError, setFileError] = useState<string>();
  const [submitError, setSubmitError] = useState<string>();
  const [submitting, setSubmitting] = useState(false);
  const toast = useToastStore(state => state.showToast);
  const categoryId = useId();
  const referenceId = useId();
  const selected = categories.find(item => item.code === category);
  const requiresReference = selected?.requires_reference === true;
  const query = useTicketOptions(role, category);
  const options = role === "parent" ? (category ? previewOptions?.(category) ?? [] : []) : query.data ?? [];
  const optionsLoading = role !== "parent" && requiresReference && query.isPending;
  const optionsError = role !== "parent" && requiresReference && query.isError;
  const chosen = options.find(item => referenceKey(item) === reference);
  const theme = ticketTheme[role];
  const categoryOptions = categories.map(item => ({ code: item.code, label: categoryTitle(item.code, categories) }));
  const referenceOptions = options.map(item => {
    const duplicated = options.some(other => referenceKey(other) !== referenceKey(item) && other.title === item.title);
    return { key: referenceKey(item), label: duplicated ? item.title + " (" + (item.kind === "posting" ? "آگهی" : "توافق") + ")" : item.title };
  });
  const busy = Boolean(pending || submitting);
  const errorCategory = attempted && !selected;
  const errorReference = attempted && requiresReference && !chosen;
  const errorMessage = attempted && !message.trim();
  function changeFiles(next: File[]) {
    const error = ticketFileError(next);
    setFileError(error);
    if (!error) setFiles(next);
  }
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    setAttempted(true); setSubmitError(undefined);
    const attachmentError = ticketFileError(files);
    if (!selected || !message.trim() || (requiresReference && (!chosen || optionsLoading || optionsError)) || attachmentError || fileError) {
      if (attachmentError) setFileError(attachmentError);
      toast({ tone: "error", title: "فرم کامل نیست", description: "فیلدهای مشخص‌شده را بررسی کنید." });
      return;
    }
    setSubmitting(true);
    try { await onSubmit({ category: selected.code, message: message.trim(), attachments: files, reference: requiresReference ? chosen : undefined }); }
    catch (error) { setSubmitError(ticketApiError(error)); }
    finally { setSubmitting(false); }
  }
  return <div className="flex min-w-0 flex-col gap-4 lg:gap-5">
    <PageHeader breadcrumb={[{ label: "پشتیبانی", to: base }, { label: "تیکت جدید" }]} title="تیکت جدید"/>
    <SectionCard className="!p-5 md:!p-6">
      <form noValidate onSubmit={submit} className="flex flex-col gap-5 md:gap-7">
        {categoriesError && <Notice tone="error"><p>{categoriesError}</p><Button size="sm" color={theme.button} variant="text" onClick={retryCategories}>تلاش مجدد</Button></Notice>}
        <div className="grid gap-5 md:grid-cols-2">
          <div className="flex min-w-0 flex-col gap-2">
            <label htmlFor={categoryId} className="text-label font-medium">دسته‌بندی <span className="text-error">*</span></label>
            <Dropdown id={categoryId} value={categoryOptions.find(item => item.code === category)?.label ?? ""} options={categoryOptions.map(item => item.label)}
              onChange={label => { setCategory(categoryOptions.find(item => item.label === label)?.code); setReference(""); setSubmitError(undefined); }}
              colors={theme.dropdown} error={errorCategory} disabled={busy || categoriesLoading || Boolean(categoriesError)} placeholder={categoriesLoading ? "در حال دریافت..." : "انتخاب کنید"}/>
            {errorCategory && <p className="text-caption text-error">دسته‌بندی را انتخاب کنید.</p>}
          </div>
          {requiresReference && <div className="flex min-w-0 flex-col gap-2">
            <label htmlFor={referenceId} className="text-label font-medium">{category === "internship" ? "کارآموزی مرتبط" : "همکاری مرتبط"} <span className="text-error">*</span></label>
            <SearchableDropdown id={referenceId} value={chosen ? reference : ""} options={referenceOptions.map(item => item.key)}
              getOptionLabel={key => referenceOptions.find(item => item.key === key)?.label ?? ""}
              onChange={setReference}
              placeholder={optionsLoading ? "در حال دریافت..." : "انتخاب کنید"} colors={theme.dropdown} error={errorReference}
              disabled={busy || optionsLoading || optionsError || options.length === 0}/>
            {optionsError ? <><p className="text-caption text-error">{ticketApiError(query.error)}</p><Button size="sm" variant="text" color={theme.button} onClick={() => void query.refetch()}>تلاش مجدد</Button></> :
              !optionsLoading && !options.length ? <p className="text-caption text-text-secondary">مورد مرتبطی برای انتخاب وجود ندارد.</p> :
              errorReference ? <p className="text-caption text-error">مورد مرتبط را انتخاب کنید.</p> : null}
          </div>}
        </div>
        <Textarea label="شرح" isRequired rows={5} value={message} onChange={event => setMessage(event.target.value)} disabled={busy}
          className={theme.field} placeholder="چه اتفاقی افتاده؟" error={errorMessage ? "شرح مشکل را بنویسید." : undefined}/>
        <div>
          <AttachmentPicker onValidationError={setFileError} validate={ticketFileError} color={theme.button} label="فایل پیوست" files={files} onChange={changeFiles} hasError={Boolean(fileError)} accept={TICKET_FILE_ACCEPT} disabled={busy}/>

          {fileError && <div className="flex flex-wrap items-center gap-2"><p role="alert" className="text-caption text-error">{fileError}</p><Button size="sm" variant="text" color={theme.button} onClick={() => setFileError(undefined)}>نادیده گرفتن انتخاب نامعتبر</Button></div>}
        </div>
        {submitError && <Notice tone="error">{submitError}</Notice>}
        <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end"><Button type="button" color={theme.button} variant="secondary" onClick={onCancel} disabled={busy}>انصراف</Button><Button type="submit" className="sm:min-w-36" color={theme.button} loading={busy} disabled={busy || categoriesLoading || Boolean(categoriesError) || (!category && !message.trim() && !files.length)}>ثبت تیکت</Button></div>
      </form>
    </SectionCard>
  </div>;
}
