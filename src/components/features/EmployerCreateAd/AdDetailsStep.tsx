import { decodePlan, encodePlan, generalOutput, hasDeliveryPlan } from "@/components/features/Agreement/deliveryPlan";
import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/Button";
import { Notice } from "@/components/ui/Notice";
import { getEmployerCategories } from "@/services/Employer/categoriesApi";
import type { PostingAttachment } from "@/services/Employer/postingApi";
import { CloudUpload, Download, FileText, X } from "lucide-react";
import { SKILL_LEVEL_LABELS, SKILL_LEVEL_OPTIONS, levelFromLabel, ATTACHMENT_ACCEPT, validateAttachments, downloadAttachment } from "@/utils/employerAdFields";
import { AdFormField } from "./AdFormField";

import { Dropdown } from "@/components/ui/Dropdown";
import { MultiSelectDropdown } from "@/components/ui/MultiSelectDropdown";
import { skillOptions } from "@/data/skillOptions";
import { getEmployerSkills } from "@/services/Employer/skillsApi";

import type {
  CreateAdForm,
  CreateAdErrors,
} from "@/types/Employer/createAd";

interface AdDetailsStepProps {
  form: CreateAdForm;
  hideAttachments?: boolean;
  preservedAttachments?: PostingAttachment[];
  attachmentLoadError?: string;
  retryingAttachments?: boolean;
  onRetryAttachments?: () => void;
  onOpenPreservedAttachment?: (attachment: PostingAttachment, index: number) => void;
  errors: CreateAdErrors;
  updateField: <K extends keyof CreateAdForm>(
    key: K,
    value: CreateAdForm[K],
  ) => void;
}

export function AdDetailsStep({
  form,
  errors,
  updateField,
  hideAttachments = false,
  preservedAttachments,
  attachmentLoadError,
  retryingAttachments,
  onRetryAttachments,
  onOpenPreservedAttachment,
}: AdDetailsStepProps) {
  const isInternship = form.kind === "internship";
  const [attachmentError, setAttachmentError] = useState("");
  const [availableSkills, setAvailableSkills] = useState<string[]>(skillOptions);
  const categories = useQuery({
    queryKey: ["employer-posting-categories"], queryFn: getEmployerCategories,
    staleTime: 5 * 60 * 1000, retry: false,
  });
  // Preserve a previously saved value on edit even if the catalog has changed.
  const categoryOptions = categories.data ?? [];
  const displayedCategories = form.category && !categoryOptions.includes(form.category)
    ? [form.category, ...categoryOptions] : categoryOptions;

  useEffect(() => {
    let active = true;
    getEmployerSkills()
      .then((skills) => {
        if (active) setAvailableSkills(skills);
      })
      .catch(() => {
        // Keep the existing local catalog as an offline fallback.
      });
    return () => {
      active = false;
    };
  }, []);

  function addAttachments(files: File[]) {
    const next = [...form.attachments, ...files];
    const error = validateAttachments(next);
    if (error) { setAttachmentError(error); return; }
    setAttachmentError("");
    updateField("attachments", next);
  }

  return (
    <div className="flex min-w-0 flex-col gap-5">
      <h2 className="text-card-title font-bold">
        {isInternship ? "مشخصات کارآموزی" : "مشخصات آگهی"}
      </h2>

      <AdFormField
        label="عنوان آگهی"
        required
        maxLength={255}
        value={form.title}
        onChange={(value) => updateField("title", value)}
        error={errors.title}
        placeholder="مثلاً طراحی پست‌های پاییز"
      />

      <div className="flex min-w-0 flex-col gap-2">
      <AdFormField
        label={isInternship ? "حوزه کارآموزی" : "دسته‌بندی"}
        required
        type="select"
        options={displayedCategories}
        disabled={!categories.data}
        placeholder={categories.isPending ? "در حال دریافت دسته‌بندی‌ها…" : categories.isError && !categories.data ? "دریافت دسته‌بندی‌ها ناموفق بود" : "انتخاب کنید"}
        value={form.category}
        onChange={(value) => updateField("category", value)}
        error={errors.category}
      />
      {categories.isError && !categories.data && <div className="flex flex-wrap items-center justify-between gap-2">
        <p role="alert" className="text-caption text-error">فهرست دسته‌بندی‌ها دریافت نشد.</p>
        <Button size="sm" variant="secondary" loading={categories.isFetching} onClick={() => void categories.refetch()}>تلاش مجدد</Button>
      </div>}
      </div>

      <div className="flex min-w-0 flex-col gap-2">
        <label
          htmlFor="employer-skills"
          className="text-label font-bold text-text-primary"
        >
          مهارت‌های موردنیاز
        </label>

        <MultiSelectDropdown
          id="employer-skills"
          options={availableSkills}
          value={form.skills}
          onChange={(value) => updateField("skills", value)}
          placeholder="مهارت‌های موردنیاز را انتخاب کنید"
          error={Boolean(errors.skills)}
          renderOptionAccessory={(skill, selected) => selected ? (
            <div className="w-28 shrink-0">
              <label htmlFor={`employer-skill-level-${availableSkills.indexOf(skill)}`} className="sr-only">
                سطح مهارت {skill}
              </label>
              <Dropdown
                id={`employer-skill-level-${availableSkills.indexOf(skill)}`}
                value={form.skillLevels[skill] ? SKILL_LEVEL_LABELS[form.skillLevels[skill]!] : ""}
                options={SKILL_LEVEL_OPTIONS}
                placeholder="انتخاب سطح"
                className="h-8! min-h-8! gap-1! px-2! py-1! text-caption! [&_svg]:size-3.5"
                onChange={label => {
                  const next = { ...form.skillLevels };
                  const level = levelFromLabel(label);
                  if (level) next[skill] = level;
                  else delete next[skill];
                  updateField("skillLevels", next);
                }}
              />
            </div>
          ) : null}
          formatSelectedOption={skill => {
            const level = form.skillLevels[skill];
            return level ? `${skill} (${SKILL_LEVEL_LABELS[level]})` : `${skill} (تعیین نشده)`;
          }}
        />

        {errors.skills && (
          <p role="alert" className="text-caption text-error">
            {errors.skills}
          </p>
        )}
      </div>

      <AdFormField
        label={isInternship ? "شرح کارآموزی" : "شرح کار"}
        required

        type="textarea"
        value={form.description}
        onChange={(value) => updateField("description", value)}
        error={errors.description}
      />

      {isInternship && <AdFormField label="مسئولیت‌های کارآموز" required type="textarea" value={form.responsibilities} onChange={value => updateField("responsibilities", value)} error={errors.responsibilities} />}

      {<AdFormField
        label={isInternship ? "اهداف یادگیری" : "خروجی مورد انتظار"}
        required
        maxLength={isInternship ? undefined : 5000}

        type="textarea"
        value={generalOutput(form.deliverables)}
        onChange={(value) => updateField("deliverables", hasDeliveryPlan(form.deliverables) ? encodePlan(decodePlan(form.deliverables), value) : value)}
        error={errors.deliverables}
      />}

      <AdFormField
        label="فرمت تحویل یا پیش‌نیازها"
        maxLength={isInternship ? undefined : 1000}

        value={form.deliveryFormat}
        onChange={(value) => updateField("deliveryFormat", value)}
        error={errors.deliveryFormat}
      />

      {!isInternship && preservedAttachments && preservedAttachments.length > 0 && (
        <div className="flex min-w-0 flex-col gap-2">
          <p className="text-label font-bold">پیوست‌های آگهی</p>
          <Notice tone="warning" className="text-caption">
            <p>پیوست‌های قبلی حفظ شده‌اند. برای ویرایش فایل‌ها، دریافت آن‌ها را دوباره امتحان کنید.</p>
            {attachmentLoadError && <p className="mt-1">{attachmentLoadError}</p>}
          </Notice>
          {onRetryAttachments && <div className="flex justify-end"><Button size="sm" variant="secondary" loading={retryingAttachments} disabled={retryingAttachments} onClick={onRetryAttachments}>دریافت مجدد پیوست‌ها</Button></div>}
          {preservedAttachments.map((file, index) => (
            <div key={`${index}-${file.name}`} className="flex min-w-0 items-center gap-2 rounded-lg border border-border-soft p-3">
              <FileText size={18} className="shrink-0 text-blue" aria-hidden="true" />
              <div className="min-w-0 flex-1"><p className="break-all text-label">{file.name}</p><p className="text-caption text-text-secondary">{(file.size / 1024 / 1024).toLocaleString("fa-IR", { maximumFractionDigits: 2 })} MB</p></div>
              <Button size="icon" variant="text" aria-label={`دریافت ${file.name}`} onClick={() => onOpenPreservedAttachment?.(file, index)}><Download size={18}/></Button>
            </div>
          ))}
        </div>
      )}
      {!isInternship && !hideAttachments && (
        <div className="flex min-w-0 flex-col gap-2">
          <p className="text-label font-bold">پیوست‌های آگهی (اختیاری)</p>
          <label
            className="flex cursor-pointer flex-col items-center gap-2 rounded-xl border border-dashed border-ocean-blue p-5 text-center focus-within:ring-2 focus-within:ring-blue"
            onDragOver={event => event.preventDefault()}
            onDrop={event => { event.preventDefault(); addAttachments(Array.from(event.dataTransfer.files)); }}
          >
            <CloudUpload size={28} className="text-blue" aria-hidden="true" />
            <span className="text-label font-bold">انتخاب فایل یا کشیدن فایل به اینجا</span>
            <span className="text-caption text-text-secondary">PDF، PNG، JPG — حداکثر ۵ فایل، هر فایل ۱۰ مگابایت</span>
            <input
              type="file"
              multiple
              accept={ATTACHMENT_ACCEPT}
              className="sr-only"
              aria-label="انتخاب پیوست‌های آگهی"
              onChange={event => {
                addAttachments(Array.from(event.currentTarget.files ?? []));
                event.currentTarget.value = "";
              }}
            />
          </label>
          {(attachmentError || errors.attachments) && (
            <p role="alert" className="text-caption text-error">
              {attachmentError || errors.attachments}
            </p>
          )}
          {form.attachments.map((file, index) => (
            <div key={`${index}-${file.name}`} className="flex min-w-0 items-center gap-2 rounded-lg border border-border-soft p-3">
              <FileText size={18} className="shrink-0 text-blue" aria-hidden="true" />
              <span className="min-w-0 flex-1 break-all text-label">{file.name}</span>
              <span className="shrink-0 text-caption text-text-secondary">
                {(file.size / 1024 / 1024).toLocaleString("fa-IR", { maximumFractionDigits: 2 })} MB
              </span>
              <Button size="icon" variant="text" aria-label={`دانلود ${file.name}`} onClick={() => downloadAttachment(file)}><Download size={18}/></Button>
              <button
                type="button"
                className="shrink-0 rounded p-1 text-error"
                aria-label={`حذف ${file.name}`}
                onClick={() => {
                  setAttachmentError("");
                  updateField("attachments", form.attachments.filter((_, i) => i !== index));
                }}
              >
                <X size={18} />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
