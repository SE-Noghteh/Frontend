import { monitorFetch } from "@/monitoring/api";
import { decodePlan, generalOutput, hasDeliveryPlan } from "@/components/features/Agreement/deliveryPlan";
import type { WorkVersion } from "@/services/Collaboration/workApi";
import { checkSessionToken, clearRoleSession, expireSession } from "@/services/api/session";
import { redirectToErrorPage } from "@/services/api/errorInterceptors";
import type { CreateAdForm } from "@/types/Employer/createAd";
import { validateAttachments, normalizeWeeklyHours } from "@/utils/employerAdFields";
import { adAgeRanges, adWorkModes, firstInvalidAdStep, parseInternshipAttendanceDays, selectedAdSkills } from "@/utils/validateEmployerAd";
import { normalizeDigits } from "@/utils/normalizeDigits";

// Existing Vite proxy forwards /v1 to the backend. Keep employer auth separate
// from the job-seeker accessToken in the shared client.
export type EmployerType = "individual" | "legal";
export interface EmployerSession {
  type: EmployerType;
  id: number;
  token: string;
  expiresAt?: string;
}
interface Identity { id: number; employer_type: EmployerType; review_status: string; }
interface LoginResponse { access_token: string; expires_at?: string; data: Identity; }
export interface WorkDraftInput {
  title: string;
  description: string;
  details: {
    opportunity_type: "work";
    category: string;
    skills: string[];
    work_mode: "online" | "onsite" | "hybrid";
    minimum_age: number;
    maximum_age: number;
    accept_under_18: boolean;
    requires_parent_approval: boolean;
    apply_deadline: string;
    start_date: string;
    delivery_deadline: string;
    budget_toman: number;
    expected_output?: string;
    delivery_format?: string;
    versions?: WorkVersion[];
    release_mode?: "per_version" | "end";
    deliverables: string[];
    delivery_formats: string[];
    duration_days?: number;
    skill_level?: "beginner" | "intermediate" | "advanced";
  };
}
export interface InternshipDraftInput {
  title: string;
  description: string;
  details: Omit<WorkDraftInput["details"], "opportunity_type" | "start_date" | "delivery_deadline" | "budget_toman" | "deliverables" | "delivery_formats" | "duration_days"> & {
    opportunity_type: "internship";
    internship: {
      duration_months: number;
      hours_per_week: number;
      learning_outcomes: string;
      responsibilities: string;
      prerequisites?: string;
      start_date: string;
      has_monthly_stipend?: boolean;
      monthly_stipend_toman?: number;
      total_stipend_toman?: number;
      payment_mode?: "unpaid" | "end" | "per_stage" | "monthly" | "funded_monthly" | "upfront";
      capacity?: number;
      age_range?: "15_to_18" | "18_plus" | "all_eligible";
      delivery_format?: string;
      delivery_mode?: "staged" | "final_only";
      stages?: { id?: string; title: string; expected_output: string; acceptance_criteria: string; deadline: string; payment_percent?: number; requires_file?: boolean }[];
      onsite?: {
        address: string;
        supervisor_name: string;
        supervisor_work_phone: string;
        attendance_days: string[];
        attendance_hours: string;
        training_plan: string;
      };
      issues_certificate?: boolean;
    };
  };
}
export type DraftInput = WorkDraftInput | InternshipDraftInput;
export interface DraftRef { id: number; owner: string; kind: "work" | "internship"; }
const KEY = "noghteh.employer.work-draft.session.v1";
export class DraftApiError extends Error {
  constructor(public readonly status: number, message: string) { super(message); this.name = "DraftApiError"; }
}
export function readEmployerSession(): EmployerSession | null {
  try {
    const s = JSON.parse(sessionStorage.getItem(KEY) ?? "null") as EmployerSession | null;
    if (!s || !["individual", "legal"].includes(s.type) || !Number.isSafeInteger(s.id) || s.id < 1 || typeof s.token !== "string" || !s.token) return null;
    return s;
  } catch { return null; }
}
export function clearEmployerSession() { sessionStorage.removeItem(KEY); }
export function ownerKey(s: EmployerSession) { return `${s.type}:${s.id}`; }
function authPath(type: EmployerType) { return type === "individual" ? "/individual-employers" : "/legal-employers"; }
async function request<T>(path: string, init: RequestInit = {}, session?: EmployerSession): Promise<T> {
  if (session && !checkSessionToken("employer", session.token)) throw new DraftApiError(401, "نشست ورود معتبر نیست؛ دوباره وارد شوید.");
  const headers = new Headers(init.headers);
  headers.set("Accept", "application/json");
  if (session) headers.set("Authorization", `Bearer ${session.token}`);
  if (init.body && !(init.body instanceof FormData)) headers.set("Content-Type", "application/json");
  const response = await monitorFetch(`/v1${path}`, { ...init, headers, credentials: "omit", cache: "no-store", signal: AbortSignal.timeout(30000) });

  redirectToErrorPage(response.status);

  if (response.status === 401 && session && !path.endsWith("/logout")) expireSession("employer", session.token);
  if (!response.ok) {
    const data = await response.json().catch(() => null) as { message?: unknown } | null;
    throw new DraftApiError(response.status, typeof data?.message === "string" ? data.message : `HTTP ${response.status}`);
  }
  if (response.status === 204) return undefined as T;
  return await response.json() as T;
}
export function draftErrorMessage(error: unknown): string {
  if (error instanceof DraftApiError) {
    const messages: Record<number, string> = {400:"اطلاعات درخواست معتبر نیست.",401:"ورود معتبر نیست؛ دوباره وارد شوید.",403:"حساب کارفرما باید مورد تأیید مدیر باشد.",404:"پیش‌نویس پیدا نشد یا متعلق به این حساب نیست.",413:"حجم پیوست بیش از حد مجاز است.",429:"تعداد تلاش‌ها بیش از حد مجاز است.",500:"خطای سرور.",503:"سرویس موقتاً در دسترس نیست."};
    return `${messages[error.status] ?? "درخواست ناموفق بود."} (${error.status})${error.message === `HTTP ${error.status}` ? "" : ` — ${error.message}`}`;
  }
  if (error instanceof TypeError || (error instanceof Error && ["TimeoutError", "AbortError"].includes(error.name))) return "ارتباط با سرور برقرار نشد یا زمان درخواست به پایان رسید.";
  return error instanceof Error ? error.message : "خطای غیرمنتظره.";
}
export async function loginEmployer(type: EmployerType, phone: string, password: string): Promise<EmployerSession> {
  const normalized = normalizeDigits(phone).replace(/\s/g, "");
  if (!/^09\d{9}$/.test(normalized) || !password) throw new Error("شماره موبایل و رمز عبور را وارد کنید.");
  const result = await request<LoginResponse>(`${authPath(type)}/login`, {method:"POST", body:JSON.stringify({phone: normalized, password})});
  if (!result?.access_token || !Number.isSafeInteger(result.data?.id) || result.data.id < 1 || result.data.employer_type !== type) throw new Error("پاسخ ورود معتبر نیست.");
  const session = {type, id:result.data.id, token:result.access_token, expiresAt:result.expires_at};
  if (result.data.review_status !== "approved") throw new Error("حساب کارفرما هنوز مورد تأیید مدیر نیست.");
  clearRoleSession("employer");
  sessionStorage.setItem(KEY, JSON.stringify(session));
  return session;
}
export async function checkEmployer(session: EmployerSession) {
  const r = await request<{data: Identity}>(`${authPath(session.type)}/me`, {}, session);
  if (r?.data?.id !== session.id || r.data.employer_type !== session.type) throw new Error("هویت کارفرما با نشست فعلی مطابقت ندارد.");
  if (r.data.review_status !== "approved") throw new Error("حساب کارفرما هنوز مورد تأیید مدیر نیست.");
}
export async function logoutEmployer(session: EmployerSession) {
  await request<void>(`${authPath(session.type)}/logout`, {method:"POST"}, session);
  clearEmployerSession();
}
const lines = (s: string) => s.split(/\r?\n/).map(x => x.trim()).filter(Boolean);
const formats = (s: string) => s.split(/[\n،,]+/).map(x => x.trim()).filter(Boolean);
export function workDraftInput(form: CreateAdForm, original?: CreateAdForm): WorkDraftInput {
  if (form.kind !== "work") throw new Error("در این مرحله فقط آگهی کاری به سرور ارسال می‌شود.");
  const invalid = firstInvalidAdStep(form, original);
  if (invalid) throw new Error(invalid.message);
  const title = form.title.trim(), description = form.description.trim(), category = form.category.trim();
  const skills = selectedAdSkills(form.skills);
  const age = adAgeRanges[form.ageRange], mode = "online" as const;
  const budget = normalizeDigits(form.budget).trim();
  // Per-skill levels have no corresponding field; do not collapse them into skill_level.
  return {title, description, details:{opportunity_type:"work", category, skills, work_mode:mode, minimum_age:age[0], maximum_age:age[1], accept_under_18:age[0]<18, requires_parent_approval:age[0]<18, apply_deadline:form.deadline, start_date:form.startDate, delivery_deadline:form.deliveryDate, budget_toman:Number(budget), release_mode: !hasDeliveryPlan(form.deliverables) || form.releaseMode === "end" ? "end" : "per_version", expected_output:generalOutput(form.deliverables).trim(), delivery_format:form.deliveryFormat.trim(), versions:hasDeliveryPlan(form.deliverables)?decodePlan(form.deliverables).map(m=>({title:m.title,description:m.output,acceptance_criteria:m.criteria,delivery_date:m.deadline,payment_percent:m.percent})):undefined, deliverables:lines(form.deliverables), delivery_formats:formats(form.deliveryFormat)}};
}
export function internshipDraftInput(form: CreateAdForm, original?: CreateAdForm): InternshipDraftInput {
  if (form.kind !== "internship") throw new Error("نوع آگهی کارآموزی نیست.");
  const invalid = firstInvalidAdStep(form, original);
  if (invalid) throw new Error(invalid.message);
  const title = form.title.trim(), description = form.description.trim(), category = form.category.trim();
  const skills = selectedAdSkills(form.skills);
  const age = adAgeRanges[form.ageRange], mode = adWorkModes[form.collaborationMode];
  if (!mode) throw new Error("نحوه برگزاری کارآموزی را انتخاب کنید.");
  const staged = hasDeliveryPlan(form.deliverables);
  const onsite = mode === "online" ? undefined : {
    address: form.onsiteAddress?.trim() ?? "",
    supervisor_name: form.supervisorName?.trim() ?? "",
    supervisor_work_phone: normalizeDigits(form.supervisorPhone ?? "").replace(/[\s-]/g, ""),
    attendance_days: parseInternshipAttendanceDays(form.attendanceDays ?? "") ?? [],
    attendance_hours: normalizeDigits(form.attendanceHours ?? "").trim(),
    training_plan: form.learningProgram?.trim() ?? "",
  };
  return {
    title, description,
    details: {
      opportunity_type: "internship", category, skills, work_mode: mode,
      minimum_age: age[0], maximum_age: age[1],
      accept_under_18: age[0] < 18, requires_parent_approval: age[0] < 18,
      apply_deadline: form.deadline,
      internship: {
        duration_months: Number(normalizeDigits(form.internshipDuration)),
        hours_per_week: Number(normalizeWeeklyHours(form.weeklyHours)),
        learning_outcomes: generalOutput(form.deliverables).trim(),
        responsibilities: form.responsibilities.trim(),
        issues_certificate: form.issuesCertificate,
        delivery_format: form.deliveryFormat.trim(),
        start_date: form.deliveryDate,
        capacity: Number(normalizeDigits(form.internshipCapacity ?? "1")),
        age_range: age[0] === 15 ? "15_to_18" : age[0] === 18 ? "18_plus" : "all_eligible",
        ...(form.hasAllowance ? { total_stipend_toman: Number(normalizeDigits(form.budget)) } : {}),
        payment_mode: !form.hasAllowance ? "unpaid" : staged && form.internshipReleaseMode === "stages" ? "per_stage" : "end",
        delivery_mode: staged ? "staged" : "final_only",
        stages: staged ? decodePlan(form.deliverables).map((stage, index) => ({
          id: stage.stageId ?? `stage-${index + 1}`,
          title: stage.title.trim(),
          expected_output: stage.output.trim(),
          acceptance_criteria: stage.criteria.trim(),
          deadline: stage.deadline,
          ...(form.hasAllowance ? { payment_percent: stage.percent } : {}),
        })) : undefined,
        onsite,
      },
    },
  };
}

export function draftInput(form: CreateAdForm, original?: CreateAdForm): DraftInput {
  if (form.kind === "work") return workDraftInput(form, original);
  if (form.kind === "internship") return internshipDraftInput(form, original);
  throw new Error("نوع آگهی را انتخاب کنید.");
}
export function postingPayload(input:DraftInput) {
  if(input.details.opportunity_type!=="work")return input;
  const d=input.details;
  return {title:input.title,description:input.description,details:{category:d.category,skills:d.skills,minimum_age:d.minimum_age,maximum_age:d.maximum_age,apply_deadline:d.apply_deadline,start_date:d.start_date,delivery_deadline:d.delivery_deadline,budget_toman:d.budget_toman,release_mode:d.release_mode,expected_output:d.expected_output??generalOutput((d.deliverables ?? []).join("\n")),delivery_format:d.delivery_format??(d.delivery_formats ?? []).join("، "),...(d.versions?.length?{versions:d.versions}:{})}};
}
function collection(kind: DraftRef["kind"]) {
  return kind === "work" ? "/employer/job-postings" : "/employer/internship-postings";
}
function draftPath(ref: DraftRef) {
  if (!Number.isSafeInteger(ref.id) || ref.id < 1) throw new Error("شناسه پیش‌نویس معتبر نیست.");
  return `${collection(ref.kind)}/${ref.id}`;
}
export async function createDraft(s: EmployerSession, input: DraftInput): Promise<DraftRef> {
  await checkEmployer(s);
  const kind = input.details.opportunity_type;
  const result = await request<{id:number;status:string}>(kind==="work"?collection(kind)+"/drafts":collection(kind),{method:"POST",body:JSON.stringify(postingPayload(input))},s);
  if (!Number.isSafeInteger(result?.id) || result.id < 1 || result.status !== "draft") throw new Error("پاسخ ایجاد پیش‌نویس نامعتبر است. پیش از تلاش مجدد، وضعیت ثبت را با بک‌اند بررسی کنید.");
  return {id:result.id,owner:ownerKey(s),kind};
}
export async function updateDraft(s: EmployerSession, ref: DraftRef, input: DraftInput) {
  if (ownerKey(s) !== ref.owner) throw new Error("برای ویرایش پیش‌نویس با همان حساب قبلی وارد شوید.");
  if (input.details.opportunity_type !== ref.kind) throw new Error("نوع پیش‌نویس ثبت‌شده قابل تغییر نیست.");
  await request<void>(draftPath(ref), {method:"PUT",body:JSON.stringify(postingPayload(input))},s);
}
export async function replaceWorkAttachments(s: EmployerSession, ref: DraftRef, files: File[]) {
  if (ownerKey(s) !== ref.owner) throw new Error("برای ارسال پیوست با همان حساب قبلی وارد شوید.");
  if (ref.kind !== "work") throw new Error("پیوست فقط برای آگهی کاری پشتیبانی می‌شود.");
  const error = validateAttachments(files);
  if (error) throw new Error(error);
  const body = new FormData();
  for (const file of files) {
    const ext = file.name.split(".").pop()?.toLowerCase();
    const mime = ext === "pdf" ? "application/pdf" : ext === "png" ? "image/png" : "image/jpeg";
    body.append("attachments", file.type ? file : new Blob([file],{type:mime}), file.name);
  }
  await request<void>(`${draftPath(ref)}/attachments`, {method:"PUT",body},s);
}


export interface ServerAttachment { name: string; content_type: string; size: number; url: string; }
export interface DraftReview {
  id: number;
  title: string;
  description: string;
  details: DraftInput["details"];
  status: string;
  created_at: string;
  updated_at: string;
  attachments: ServerAttachment[];
}
export async function getDraft(s: EmployerSession, ref: DraftRef): Promise<DraftReview> {
  if (ownerKey(s) !== ref.owner) throw new Error("پیش‌نویس متعلق به نشست فعلی نیست.");
  const r = await request<DraftReview>(draftPath(ref), {}, s);
  if (!r || r.id !== ref.id || (r.details?.opportunity_type !== undefined && r.details.opportunity_type !== ref.kind) || typeof r.title !== "string" || typeof r.description !== "string" || typeof r.status !== "string" || !r.details) throw new Error("پاسخ جزئیات پیش‌نویس معتبر نیست.");
  return {...r, details:{...r.details,opportunity_type:ref.kind} as DraftInput["details"], attachments: Array.isArray(r.attachments) ? r.attachments : []};
}
export async function deleteDraft(s: EmployerSession, ref: DraftRef) {
  if (ownerKey(s) !== ref.owner) throw new Error("پیش‌نویس متعلق به نشست فعلی نیست.");
  await request<void>(draftPath(ref), {method:"DELETE"}, s);
}
