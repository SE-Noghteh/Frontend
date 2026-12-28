import { encodePlan } from "@/components/features/Agreement/deliveryPlan";
import { paidInternshipMode } from "./internshipPlan";
import type { CreateAdForm } from "@/types/Employer/createAd";
import { INITIAL_CREATE_AD_FORM } from "@/types/Employer/createAd";
import { normalizeWeeklyHours, selectedSkillLevels } from "@/utils/employerAdFields";
import type { PostingReview } from "./postingApi";

const modeLabels = {
  online: "دورکاری",
  onsite: "حضوری",
  hybrid: "ترکیبی",
} as const;

function ageLabel(minimum: number, maximum: number): string {
  if (minimum === 15 && maximum === 18) return "۱۵ تا ۱۸ سال";
  if (minimum === 18 && maximum === 100) return "۱۸ سال به بالا";
  if (minimum === 14 && maximum === 100) return "همه افراد واجد شرایط";
  return "";
}

export function postingToForm(posting: PostingReview, attachments: File[] = []): CreateAdForm {
  const details = posting.details;
  const skills = Array.isArray(details.skills) ? [...details.skills] : [];
  const base: CreateAdForm = {
    ...INITIAL_CREATE_AD_FORM,
    kind: details.opportunity_type,
    title: posting.title,
    description: posting.description ?? "",
    category: details.category ?? "",
    skills,
    skillLevels: selectedSkillLevels(skills, {}),
    attachments: details.opportunity_type === "work" ? [...attachments] : [],
    deadline: details.apply_deadline ?? "",
    collaborationMode: details.opportunity_type === "work" ? modeLabels.online : modeLabels[details.work_mode] ?? "",
    ageRange: ageLabel(details.minimum_age, details.maximum_age),
  };

  if (details.opportunity_type === "work") {
    return {
      ...base,
      startDate: details.start_date ?? "",
      deliveryDate: details.delivery_deadline ?? "",
      budget: String(details.budget_toman ?? ""),
      releaseMode: details.release_mode === "end" ? "end" : "milestones",
      deliverables: details.versions?.length ? encodePlan(details.versions.map(m=>({title:m.title,output:m.description,criteria:m.acceptance_criteria??"",deadline:m.delivery_date,percent:m.payment_percent??0})),details.expected_output??"") : details.expected_output ?? (details.deliverables ?? []).join("\n"),
      deliveryFormat: details.delivery_format ?? (details.delivery_formats ?? []).join("، "),
    };
  }

  const terms = details.internship;
  const total = terms.total_stipend_toman ?? (terms.monthly_stipend_toman ?? 0) * (terms.duration_months || 1);
  const hasAllowance = terms.total_stipend_toman === undefined ? Boolean(terms.has_monthly_stipend || total > 0) : total > 0;
  return {
    ...base,
    deliveryDate: terms.start_date ?? "",
    budget: String(total),
    hasAllowance,
    internshipPaymentMode: hasAllowance ? terms.payment_mode === "per_stage" ? "per_stage" : paidInternshipMode(terms.payment_mode) : "unpaid",
    internshipDuration: String(terms.duration_months ?? ""),
    weeklyHours: normalizeWeeklyHours(String(terms.hours_per_week ?? "")),
    responsibilities: terms.responsibilities ?? posting.description ?? "",
    issuesCertificate: Boolean(terms.issues_certificate),
    internshipReleaseMode: terms.payment_mode === "per_stage" ? "stages" : "end",
    internshipCapacity: String(terms.capacity ?? 1),
    onsiteAddress: terms.onsite?.address,
    supervisorName: terms.onsite?.supervisor_name,
    supervisorPhone: terms.onsite?.supervisor_work_phone,
    attendanceDays: terms.onsite?.attendance_days?.join(", "),
    attendanceHours: terms.onsite?.attendance_hours,
    learningProgram: terms.onsite?.training_plan,
    deliverables: terms.stages?.length && terms.delivery_mode !== "final_only"
      ? encodePlan(terms.stages.map(stage => ({
        stageId: stage.id,
        title: stage.title,
        output: stage.expected_output,
        criteria: stage.acceptance_criteria,
        deadline: stage.deadline,
        percent: stage.payment_percent ?? 0,
      })), terms.learning_outcomes ?? "")
      : terms.learning_outcomes ?? "",
    deliveryFormat: terms.delivery_format ?? terms.prerequisites ?? "",
  };
}

const comparable = (value: unknown): string => {
  if (Array.isArray(value)) return JSON.stringify([...value].sort());
  if (value && typeof value === "object") {
    return JSON.stringify(Object.entries(value as Record<string, unknown>).sort(([a], [b]) => a.localeCompare(b)));
  }
  return String(value ?? "").trim();
};

const fieldLabels: Partial<Record<keyof CreateAdForm, string>> = {
  title: "عنوان آگهی",
  category: "دسته‌بندی",
  skills: "مهارت‌ها",
  skillLevels: "سطح مهارت‌ها",
  attachments: "پیوست‌ها",
  description: "شرح آگهی",
  deliverables: "خروجی‌ها یا اهداف یادگیری",
  deliveryFormat: "فرمت تحویل یا پیش‌نیازها",
  deadline: "مهلت درخواست",
  startDate: "تاریخ شروع همکاری",
  deliveryDate: "تاریخ تحویل یا شروع دوره",
  budget: "بودجه یا کمک‌هزینه",
  collaborationMode: "نحوه همکاری",
  ageRange: "بازه سنی",
  internshipDuration: "مدت دوره",
  weeklyHours: "ساعت کار هفتگی",
  hasAllowance: "شرایط کمک‌هزینه",
  responsibilities: "مسئولیت‌های کارآموز",
  issuesCertificate: "گواهی پایان دوره",
  releaseMode: "روش پرداخت همکاری",
  internshipReleaseMode: "زمان پرداخت کمک‌هزینه",
  internshipCapacity: "ظرفیت پذیرش",
  onsiteAddress: "محل فعالیت",
  supervisorName: "سرپرست دوره",
  supervisorPhone: "تماس سرپرست",
  attendanceDays: "روزهای حضور",
  attendanceHours: "ساعات حضور",
  learningProgram: "برنامه آموزشی",
  internshipPaymentMode: "روش پرداخت کمک‌هزینه",
};

export function changedPostingFields(before: CreateAdForm, after: CreateAdForm): string[] {
  return (Object.keys(fieldLabels) as (keyof CreateAdForm)[])
    .filter((key) => {
      if (key === "attachments") {
        return !sameAttachmentFiles(before.attachments, after.attachments);
      }
      return comparable(before[key]) !== comparable(after[key]);
    })
    .map((key) => fieldLabels[key]!);
}

export function sameAttachmentFiles(before: File[], after: File[]): boolean {
  if (before.length !== after.length) return false;
  // File objects are immutable, and the form copies the array, not its items.
  // A new File with the same name/size/type may contain different bytes.
  return before.every((file, index) => file === after[index]);
}
