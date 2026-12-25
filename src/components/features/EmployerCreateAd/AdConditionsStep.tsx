

import { Checkbox } from "@/components/ui/Checkbox";
import { AdFormField } from "./AdFormField";

import type {
  CreateAdForm,
  CreateAdErrors,
} from "@/types/Employer/createAd";

interface AdConditionsStepProps {
  form: CreateAdForm;
  errors: CreateAdErrors;
  updateField: <K extends keyof CreateAdForm>(
    key: K,
    value: CreateAdForm[K],
  ) => void;
}

export function AdConditionsStep({
  form,
  errors,
  updateField,
}: AdConditionsStepProps) {
  const isInternship = form.kind === "internship";

  return (
    <div className="flex flex-col gap-5">

      <h2 className="text-card-title font-bold">
        زمان و شرایط
      </h2>

      {isInternship && (
        <div className="flex flex-wrap gap-4">

          <label className="flex items-center gap-2">
            <input
              type="radio"
              name="allowance"
              checked={form.hasAllowance}
              onChange={() =>
                updateField("hasAllowance", true)
              }
              className="accent-blue"
            />
            با کمک‌هزینه
          </label>

          <label className="flex items-center gap-2">
            <input
              type="radio"
              name="allowance"
              checked={!form.hasAllowance}
              onChange={() =>
                updateField("hasAllowance", false)
              }
              className="accent-blue"
            />
            بدون کمک‌هزینه
          </label>

        </div>
      )}
      {isInternship && errors.hasAllowance && (
        <p role="alert" className="text-caption text-error">{errors.hasAllowance}</p>
      )}

      <div className={isInternship ? "grid gap-4 md:grid-cols-2" : "grid grid-cols-2 gap-4"}>
        <AdFormField
          label="مهلت درخواست"
          type="date"
          value={form.deadline}
          onChange={(value) => updateField("deadline", value)}
          error={errors.deadline}
          placeholder="انتخاب مهلت درخواست"
        />
        {!isInternship && (
          <AdFormField
            label="تاریخ شروع همکاری"
            type="date"
            value={form.startDate}
            onChange={(value) => updateField("startDate", value)}
            error={errors.startDate}
            placeholder="انتخاب تاریخ شروع همکاری"
          />
        )}
        <AdFormField
          label={isInternship ? "تاریخ شروع دوره" : "مهلت تحویل"}
          type="date"
          value={form.deliveryDate}
          onChange={(value) => updateField("deliveryDate", value)}
          error={errors.deliveryDate}
          placeholder={isInternship ? "انتخاب تاریخ شروع دوره" : "انتخاب مهلت تحویل"}
        />
        {!isInternship && (
          <AdFormField
            label="بودجه همکاری (تومان)"
            type="number"
            min={0}
            step={10000}
            placeholder="مبلغ موردنظر را وارد کنید"
            value={form.budget}
            onChange={(value) => updateField("budget", value)}
            error={errors.budget}
          />
        )}
      </div>


      

      {isInternship && (
        <div className="grid gap-4 md:grid-cols-2">

          <AdFormField
            label="مدت دوره (ماه)"
            type="number"
            min={1}
            max={24}
            step={1}
            placeholder="مدت دوره را وارد کنید"
            value={form.internshipDuration}
            onChange={(value) => updateField("internshipDuration", value)}
            error={errors.internshipDuration}
          />

          <AdFormField
            label="ساعت کار در هفته"
            type="number"
            min={1}
            max={168}
            step={1}
            placeholder="تعداد ساعت را وارد کنید"
            value={form.weeklyHours}
            onChange={(value) =>
              updateField("weeklyHours", value)
            }
            error={errors.weeklyHours}
          />

        </div>
      )}

      <div className="grid gap-4 md:grid-cols-2">
        {isInternship && form.hasAllowance && <AdFormField
          label="کل کمک‌هزینه (تومان)"
          type="number"
          min={0}
          step={10000}
          placeholder="مبلغ موردنظر را وارد کنید"
          value={form.budget}
          onChange={(value) => updateField("budget", value)}
          error={errors.budget}
        />}

        <AdFormField
          label="بازه سنی مجاز"
          type="select"
          options={[
            "۱۵ تا ۱۸ سال",
            "۱۸ سال به بالا",
            "همه افراد واجد شرایط",
          ]}
          value={form.ageRange}
          onChange={(value) =>
            updateField("ageRange", value)
          }
          error={errors.ageRange}
        />

        {isInternship && <AdFormField
          label="نحوه برگزاری کارآموزی"
          type="select"
          options={["دورکاری", "حضوری", "ترکیبی"]}
          value={form.collaborationMode}
          onChange={(value) => updateField("collaborationMode", value)}
          error={errors.collaborationMode}
        />}

      </div>

      

      {isInternship && <div className="flex flex-col gap-2">
        <Checkbox label="ارائه گواهی پایان دوره" checked={form.issuesCertificate} onChange={event => updateField("issuesCertificate", event.target.checked)} />
        {errors.issuesCertificate && <p role="alert" className="text-caption text-error">{errors.issuesCertificate}</p>}
      </div>}
    </div>
  );
}
