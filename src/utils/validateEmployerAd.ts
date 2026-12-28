import { internshipPlanError } from "@/features/internship/adPlan";
import { generalOutput } from "@/components/features/Agreement/deliveryPlan";
import { decodePlan, hasDeliveryPlan, planError } from "@/components/features/Agreement/deliveryPlan";
import type { CreateAdErrors, CreateAdForm, CreateAdStep } from "@/types/Employer/createAd";
import type { WorkDraftInput } from "@/services/Employer/workDraftApi";
import { isValidISODate, validateAdDates, validateWorkAdDates } from "./dateValidation";
import { validateAttachments, validWeeklyHours } from "./employerAdFields";
import { normalizeDigits } from "./normalizeDigits";

export const adWorkModes: Record<string, WorkDraftInput["details"]["work_mode"]> = {
  "آنلاین": "online",
  "دورکاری": "online",
  "حضوری": "onsite",
  "ترکیبی": "hybrid",
};

export const adAgeRanges: Record<string, readonly [number, number]> = {
  "۱۵ تا ۱۸ سال": [15, 18],
  "۱۸ سال به بالا": [18, 100],
  "همه افراد واجد شرایط": [14, 100],
};

export function selectedAdSkills(skills: string[]): string[] {
  return [...new Set(skills.map((skill) => skill.trim()).filter(Boolean))];
}

export function validateEmployerAdDates(form: CreateAdForm, original?: CreateAdForm) {
  if (form.kind !== "internship") {
    return validateWorkAdDates(form.deadline, form.startDate, form.deliveryDate, original);
  }

  const { deadline, deliveryDate } = form;
  const errors = validateAdDates(deadline, deliveryDate, true);
  if (deadline === original?.deadline && errors.deadline?.includes("قبل از امروز")) {
    delete errors.deadline;
  }
  if (deliveryDate === original?.deliveryDate && errors.deliveryDate?.includes("قبل از امروز")) {
    delete errors.deliveryDate;
  }
  if (isValidISODate(deadline) && isValidISODate(deliveryDate) && deliveryDate < deadline) {
    errors.deliveryDate = "تاریخ شروع دوره نمی‌تواند قبل از مهلت درخواست باشد";
  }
  return { ...errors, startDate: undefined };
}

const attendanceWeekdays = [
  ["saturday", "شنبه"],
  ["sunday", "یکشنبه"],
  ["monday", "دوشنبه"],
  ["tuesday", "سه‌شنبه"],
  ["wednesday", "چهارشنبه"],
  ["thursday", "پنجشنبه"],
  ["friday", "جمعه"],
] as const;

export function parseInternshipAttendanceDays(value: string) {
  const names = value.split(/[،,\n]+/).map(day => day.trim()).filter(Boolean);
  const normalize = (day: string) => day.toLowerCase().replace(/[\s\u200c]/g, "").replace(/ي/g, "ی");
  const days = names.map(name => attendanceWeekdays.find(([english, persian]) =>
    normalize(name) === english || normalize(name) === normalize(persian),
  )?.[0]);
  if (!days.length || days.some(day => day === undefined)) return;
  return [...new Set(days.filter(day => day !== undefined))];
}

export const internshipAttendanceFields = [
  ["supervisorName", "نام و نام خانوادگی سرپرست"],
  ["supervisorPhone", "شماره تماس سرپرست"],
  ["attendanceDays", "روزهای حضور"],
  ["attendanceHours", "ساعات حضور"],
  ["onsiteAddress", "نشانی دقیق محل فعالیت"],
  ["learningProgram", "برنامه آموزشی و نظارت"],
] as const;

export const adValidationSteps = [1, 2, 3, 4, 5] as const;

export function validateEmployerAdStep(
  form: CreateAdForm,
  step: number,
  original?: CreateAdForm,
): CreateAdErrors {
  const errors: CreateAdErrors = {};
  if (step === 1 && form.kind !== "work" && form.kind !== "internship") {
    errors.kind = "نوع آگهی را انتخاب کنید";
  }
  if (step === 2) {
    const title = form.title.trim();
    const category = form.category.trim();
    const description = form.description.trim();
    const skills = selectedAdSkills(form.skills);
    if (!title) errors.title = "عنوان آگهی الزامی است";
    else if ([...title].length > 255) errors.title = "عنوان آگهی حداکثر ۲۵۵ نویسه است";
    if (!category) errors.category = "دسته‌بندی را انتخاب کنید";
    else if ([...category].length > 200) errors.category = "دسته‌بندی حداکثر ۲۰۰ نویسه است";
    if (!description) errors.description = "شرح آگهی را وارد کنید";
    else if (new TextEncoder().encode(description).length > 50_000) {
      errors.description = "شرح آگهی حداکثر ۵۰٬۰۰۰ بایت است";
    }
    if (skills.length > 30 || skills.some((skill) => [...skill].length > 100)) {
      errors.skills = "حداکثر ۳۰ مهارت با حداکثر ۱۰۰ نویسه مجاز است";
    }
    if (form.kind === "internship" && (!form.responsibilities.trim() || new TextEncoder().encode(form.responsibilities.trim()).length > 50000)) errors.responsibilities = "مسئولیت‌های کارآموز را وارد کنید (حداکثر ۵۰٬۰۰۰ بایت)";
    if (form.kind === "internship" && !generalOutput(form.deliverables).trim()) {
      errors.deliverables = "اهداف یادگیری را وارد کنید";
    }
    if (form.kind === "work") {
      const output = generalOutput(form.deliverables).trim();
      if (!output) errors.deliverables = "خروجی مورد انتظار را وارد کنید.";
      else if ([...output].length > 5000) errors.deliverables = "خروجی مورد انتظار حداکثر ۵٬۰۰۰ نویسه است.";
    }
    if (form.kind === "work") {
      if ([...form.deliveryFormat.trim()].length > 1000) {
        errors.deliveryFormat = "فرمت تحویل حداکثر ۱٬۰۰۰ نویسه است.";
      }
      errors.attachments = validateAttachments(form.attachments);
    }
  }
  if (step === 3) {
    Object.assign(errors, validateEmployerAdDates(form, original));

    if (form.kind === "work" || form.hasAllowance) {
      const budget = normalizeDigits(form.budget).trim();
      if (!/^\d+$/.test(budget) || !Number.isSafeInteger(Number(budget)) || Number(budget) < 1) {
        errors.budget = form.kind === "work"
          ? "بودجه باید عدد صحیح مثبت به تومان باشد"
          : "کل کمک‌هزینه باید عدد صحیح مثبت به تومان باشد";
      }
    }

    if (!Object.hasOwn(adAgeRanges, form.ageRange)) errors.ageRange = "بازه سنی را مشخص کنید";
    if (form.kind === "internship") {
      const duration = normalizeDigits(form.internshipDuration).trim();
      if (!/^\d+$/.test(duration) || Number(duration) < 1 || Number(duration) > 24) {
        errors.internshipDuration = "مدت دوره باید عدد صحیح بین ۱ تا ۲۴ ماه باشد";
      }
      if (!["دورکاری", "حضوری", "آنلاین", "ترکیبی"].includes(form.collaborationMode)) errors.collaborationMode = "نحوه برگزاری را انتخاب کنید";
      const capacity = normalizeDigits(form.internshipCapacity ?? "1").trim();
      if (!/^\d+$/.test(capacity) || !Number.isSafeInteger(Number(capacity)) || Number(capacity) < 1)errors.internshipCapacity="ظرفیت باید عدد صحیح مثبت باشد.";
      if (["حضوری", "ترکیبی"].includes(form.collaborationMode)) {
        for (const [key, label] of internshipAttendanceFields) {
          if (!form[key]?.trim()) errors[key] = `${label} را وارد کنید.`;
        }
        if (form.attendanceDays?.trim() && !parseInternshipAttendanceDays(form.attendanceDays)) {
          errors.attendanceDays = "نام روزهای هفته را وارد کنید و آن‌ها را با ویرگول جدا کنید، مثل شنبه، دوشنبه.";
        }
      }
      if (["حضوری", "ترکیبی"].includes(form.collaborationMode) && form.supervisorPhone?.trim() &&
        !/^\+?[0-9]{8,15}$/.test(normalizeDigits(form.supervisorPhone).replace(/[\s-]/g, ""))) {
        errors.supervisorPhone = "شماره تماس باید ۸ تا ۱۵ رقم داشته باشد، مثل ۰۲۱۱۲۳۴۵۶۷۸.";
      }
      if (!validWeeklyHours(form.weeklyHours)) {
        errors.weeklyHours = "ساعت کار هفتگی باید عدد صحیح بین ۱ تا ۱۶۸ باشد";
      }
    }
  }
  if (step === 4 && form.kind === "work") { const issue = hasDeliveryPlan(form.deliverables) ? planError(decodePlan(form.deliverables), form.startDate, form.deliveryDate) : (!form.deliverables.trim() ? "خروجی مورد انتظار را وارد کنید." : ""); if (issue) errors.deliverables = issue; }
  if (step === 4 && form.kind === "internship") { const issue=internshipPlanError(form); if(issue)errors.deliverables=issue; }
  if (step === 5 && !form.acceptedTerms) errors.acceptedTerms = "تأیید اطلاعات الزامی است";
  return errors;
}

export type AdStepErrors = Partial<Record<CreateAdStep, CreateAdErrors>>;

export function firstInvalidAdStep(form: CreateAdForm, original?: CreateAdForm, serverErrors?: AdStepErrors) {
  for (const step of adValidationSteps) {
    const errors = { ...validateEmployerAdStep(form, step, original), ...serverErrors?.[step] };
    const message = Object.values(errors).find(Boolean);
    if (message) return { step, errors, message };
  }
}

const serverAdFields: Record<string, readonly [CreateAdStep, keyof CreateAdForm]> = {
  opportunity_type: [1, "kind"],
  title: [2, "title"],
  category: [2, "category"],
  description: [2, "description"],
  responsibilities: [2, "responsibilities"],
  skills: [2, "skills"],
  learning_outcomes: [2, "deliverables"],
  deliverables: [4, "deliverables"],
  delivery_formats: [2, "deliveryFormat"],
  delivery_format: [2, "deliveryFormat"],
  expected_output: [2, "deliverables"],
  prerequisites: [2, "deliveryFormat"],
  attachments: [2, "attachments"],
  apply_deadline: [3, "deadline"],
  delivery_deadline: [3, "deliveryDate"],
  budget_toman: [3, "budget"],
  total_stipend_toman: [3, "budget"],
  capacity: [3, "internshipCapacity"],
  monthly_stipend_toman: [3, "budget"],
  work_mode: [3, "collaborationMode"],
  minimum_age: [3, "ageRange"],
  maximum_age: [3, "ageRange"],
  accept_under_18: [3, "ageRange"],
  requires_parent_approval: [3, "ageRange"],
  duration_months: [3, "internshipDuration"],
  hours_per_week: [3, "weeklyHours"],
  issues_certificate: [3, "issuesCertificate"],
  age_range: [3, "ageRange"],
  address: [3, "onsiteAddress"],
  supervisor_name: [3, "supervisorName"],
  supervisor_work_phone: [3, "supervisorPhone"],
  attendance_days: [3, "attendanceDays"],
  attendance_hours: [3, "attendanceHours"],
  training_plan: [3, "learningProgram"],
  delivery_mode: [4, "deliverables"],
  stages: [4, "deliverables"],
  release_mode: [4, "deliverables"],
  payment_mode: [4, "deliverables"],
  has_monthly_stipend: [3, "hasAllowance"],
};

export function mapAdServerErrors(messages: Record<string, string>, kind: CreateAdForm["kind"]): AdStepErrors {
  const stages: AdStepErrors = {};
  for (const [path, message] of Object.entries(messages)) {
    const version=path.match(/(?:versions|stages)(?:\[(\d+)\]|\.(\d+)(?:\.|$))/i);
    if(version){(stages[4]??={}).deliverables=`نسخه ${(Number(version[1] ?? version[2])+1).toLocaleString("fa-IR")}: ${message}`;continue;}
    const field = path.replace(/\[\d+\]/g, "").split(".").at(-1)?.toLowerCase();
    if (!field || !message.trim()) continue;
    const target = field === "start_date"
      ? ([3, kind === "internship" ? "deliveryDate" : "startDate"] as const)
      : Object.hasOwn(serverAdFields, field) ? serverAdFields[field] : undefined;
    if (!target) continue;
    const [step, key] = target;
    (stages[step] ??= {})[key] = message;
  }
  return stages;
}
