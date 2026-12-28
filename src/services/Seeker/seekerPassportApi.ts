import { httpClient } from "@/services/api/httpClient";

const BASE = "/job-seekers/me/skill-passport";
const LIMIT = 100;
export type OpportunityKind = "work" | "internship";
export interface PassportIdentity {
  id: number; first_name?: string; last_name?: string; created_at?: string;
  admin_approved?: boolean; admin_approved_parent?: boolean; parent_connected?: boolean;
  parent_approval_required?: boolean; signup_status?: "pending" | "approved";
}
export interface PassportSkill { name: string; source: "verified"; average_rating?: number | null; collaboration_count?: number; last_collaboration_started_on?: string }
export interface ActivityMonth { year: number; month: number; work_hours?: number; internship_hours?: number }
export interface PassportActivity { months: ActivityMonth[]; work_hours?: number; internship_hours?: number }
export interface PassportProject { contract_id: number; title: string; opportunity_type?: OpportunityKind; rating?: number | null }
export interface PassportFile { deliveryAttachment?: {contractId:number;deliveryId:number;attachmentId:number}; name?: string; url?: string; content_type?: string; size?: number }
export interface ProjectDetail extends PassportProject { files?: PassportFile[]; links?: string[]; skills?: string[] }
export interface PortfolioItem { browserOnly?: boolean; id: number; source: "personal" | "project"; title: string; description?: string; files?: PassportFile[]; links?: string[]; skills?: string[]; project?: PassportProject; created_at?: string }
export interface PortfolioList { items: PortfolioItem[]; personal_count: number; project_count: number }
export interface Collaboration extends PassportProject { employer_name?: string; organization_name?: string; starts_on?: string; ends_on?: string; delivered_on?: string; duration_days?: number; delivery_delay_days?: number | null; extension_count?: number; revision_count?: number; certificate_included?: boolean }
export interface EmployerReview { browserOnly?: boolean; contract_id: number; title?: string; employer_name?: string; organization_name?: string; opportunity_type?: OpportunityKind; score?: number | null; comment?: string; created_at?: string }
interface Page<T> { items: T[]; total: number; offset: number; limit: number }
export interface PersonalInput { title: string; description: string; skills: string[]; file?: File }
const get = async <T>(path: string, signal?: AbortSignal, params?: Record<string, number>) => (await httpClient.get<T>(`${BASE}${path}`, { signal, params })).data;
function array<T>(value: T[]): T[] {
  if (!Array.isArray(value)) throw new Error("ساختار پاسخ پاسپورت معتبر نیست.");
  return value;
}
function validId(id: number) {
  if (!Number.isSafeInteger(id) || id < 1) throw new Error("شناسه معتبر نیست.");
  return id;
}
async function pages<T>(path: string, key: (item: T) => number, signal?: AbortSignal): Promise<T[]> {
  const result = new Map<number, T>();
  for (let offset = 0; ;) {
    const page = await get<Page<T>>(path, signal, { limit: LIMIT, offset });
    const items = array(page.items);
    if (!Number.isSafeInteger(page.total) || page.total < 0) throw new Error("تعداد سوابق معتبر نیست.");
    for (const item of items) result.set(validId(key(item)), item);
    offset += items.length;
    if (offset >= page.total) return [...result.values()];
    if (!items.length) throw new Error("فهرست سوابق ناقص دریافت شد.");
  }
}
export async function getPassportIdentity(signal?: AbortSignal) {
  return (await httpClient.get<{ data: PassportIdentity }>("/job-seekers/me", { signal })).data.data;
}
export async function getAboutMe(signal?: AbortSignal) {
  const response = await get<{ about_me: string }>("/about-me", signal);
  if (typeof response.about_me !== "string") throw new Error("متن درباره من دریافت نشد.");
  return response.about_me;
}
export async function updateAboutMe(about_me: string) { await httpClient.put(`${BASE}/about-me`, { about_me }); }
export async function getPassportSkills(signal?: AbortSignal) { return array((await get<{ skills: PassportSkill[] }>("/skills", signal)).skills); }
export async function getPassportActivity(signal?: AbortSignal) {
  const activity = await get<PassportActivity>("/activity", signal);
  return { ...activity, months: array(activity.months) };
}
export const getPassportCollaborations = (signal?: AbortSignal) => pages<Collaboration>("/collaborations", item => item.contract_id, signal);
export const getPassportReviews = (signal?: AbortSignal) => pages<EmployerReview>("/employer-reviews", item => item.contract_id, signal);
export async function getPortfolio(signal?: AbortSignal): Promise<PortfolioList> {
  const items = new Map<number, PortfolioItem>();
  for (let offset = 0; ;) {
    const page = await get<PortfolioList>("/portfolio", signal, { limit: LIMIT, offset });
    const batch = array(page.items);
    if (![page.personal_count, page.project_count].every(n => Number.isSafeInteger(n) && n >= 0)) throw new Error("تعداد نمونه‌کارها معتبر نیست.");
    for (const item of batch) items.set(validId(item.id), item);
    offset += batch.length;
    if (offset >= page.personal_count + page.project_count) return { ...page, items: [...items.values()] };
    if (!batch.length) throw new Error("فهرست نمونه‌کارها ناقص دریافت شد.");
  }
}
export async function getPassportProjects(signal?: AbortSignal) {
  const items = new Map<number, PassportProject>();
  for (let offset = 0; ;) {
    const batch = array(await get<PassportProject[]>("/projects", signal, { limit: LIMIT, offset }));
    const before = items.size;
    for (const item of batch) items.set(validId(item.contract_id), item);
    if (batch.length < LIMIT) return [...items.values()];
    if (items.size === before) throw new Error("صفحه‌بندی پروژه‌ها معتبر نیست.");
    offset += batch.length;
  }
}
export const getPassportProject = (id: number, signal?: AbortSignal) => get<ProjectDetail>(`/projects/${validId(id)}`, signal);
export async function getDeclaredProfileSkills(signal?: AbortSignal) {
  const { data } = await httpClient.get<{ skills: string[] }>("/job-seekers/me/skills", { signal });
  return [...new Set(array(data.skills).filter(s => typeof s === "string" && s.trim()))];
}
export const MAX_DECLARED_SKILLS = 30;
export async function replaceDeclaredProfileSkills(skills: string[]) {
  if (skills.some(skill => typeof skill !== "string" || !skill.trim())) throw new Error("نام مهارت معتبر نیست.");
  const distinct = [...new Set(skills)];
  if (distinct.length > MAX_DECLARED_SKILLS) throw new Error("حداکثر ۳۰ مهارت قابل ثبت است.");
  // This endpoint replaces the profile list, not the verified passport evidence.
  // An empty list is valid and clears all declared skills.
  await httpClient.put("/job-seekers/me/skills", { skills: distinct });
}
export async function getPassportSkillCatalog(signal?: AbortSignal) {
  const { data } = await httpClient.get<{ skills: string[] }>("/skills", { signal });
  return [...new Set(array(data.skills).filter(s => typeof s === "string" && s.trim()))];
}
function personalBody(input: PersonalInput) {
  const body = new FormData();
  body.append("title", input.title.trim()); body.append("description", input.description.trim());
  for (const skill of new Set(input.skills)) body.append("skills", skill);
  if (input.file) body.append("file", input.file);
  return body;
}
export async function addPersonalPortfolio(input: PersonalInput) {
  if (!input.file) throw new Error("فایل نمونه‌کار را انتخاب کنید.");
  await httpClient.post(`${BASE}/portfolio/personal`, personalBody(input));
}
export async function updatePersonalPortfolio(id: number, input: PersonalInput) { await httpClient.put(`${BASE}/portfolio/${validId(id)}`, personalBody(input)); }
export async function addProjectPortfolio(contract_id: number, description: string) { await httpClient.post(`${BASE}/portfolio/project`, { contract_id: validId(contract_id), description: description.trim() }); }
export async function updateProjectPortfolio(id: number, description: string) { await httpClient.patch(`${BASE}/portfolio/${validId(id)}/description`, { description: description.trim() }); }
export async function deletePortfolio(id: number) { await httpClient.delete(`${BASE}/portfolio/${validId(id)}`); }
