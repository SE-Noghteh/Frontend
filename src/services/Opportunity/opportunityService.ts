import { encodePlan } from "@/components/features/Agreement/deliveryPlan";
import type { WorkVersion } from "@/services/Collaboration/workApi";
import axios from "axios";

import {
  MOCK_OPPORTUNITY_CATEGORIES,
  MOCK_TRENDING_SEARCHES,
} from "@/data/mockOpportunityCategories";
import { httpClient } from "@/services/api/httpClient";
import type {
  Opportunity,
  OpportunityAttachment,
  OpportunityCategory,
  OpportunityDetail,
  OpportunityFilters,
  OpportunityPage,
  OpportunityType,
  WorkMode,
} from "@/types/Opportunity/opportunity";
import { optionalText, textList } from "@/utils/optionalText";

interface ApiOpportunity {
  id: number;
  title: string;
  employer_name?: string | null;
  employer_avatar_url?: string | null;
  category: string;
  opportunity_type: "work" | "internship";
  work_mode: "online" | "onsite" | "hybrid";
  skill_level: "beginner" | "intermediate" | "advanced";
  amount_toman: number;
  duration_days: number;
  apply_deadline: string;
  minimum_age: number;
  maximum_age?: number;
  city?: string;
  created_at?: string;
  match_percent?: number;
  requires_parent_approval?: boolean;
  saved?: boolean;
}

interface ApiOpportunityPage {
  data?: ApiOpportunity[];
  total?: number;
  limit?: number;
  offset?: number;
}

interface ApiAttachment {
  content_type?: string | null;
  name?: string | null;
  size?: number | null;
  url?: string | null;
}

type OptionalApiFields<T> = { [K in keyof T]?: T[K] | null };

type ApiPostingDetails = OptionalApiFields<
  Pick<ApiOpportunity, "apply_deadline" | "category" | "duration_days" |
    "maximum_age" | "minimum_age" | "opportunity_type" |
    "requires_parent_approval" | "skill_level" | "work_mode"> & {
    budget_toman: number;
    expected_output: string;
    delivery_format: string;
    versions: WorkVersion[];
    internship: { total_stipend_toman?: number | null; delivery_format?: string; delivery_mode?: string; stages?: { id?: string; title: string; expected_output: string; acceptance_criteria?: string; deadline: string; payment_percent?: number }[]; learning_outcomes?: string | null; prerequisites?: string | null; duration_months?: number | null; has_monthly_stipend?: boolean | null; monthly_stipend_toman?: number | null };
    deliverables: (string | null)[];
    delivery_formats: (string | null)[];
    skills: (string | null)[];
  }
>;

type ApiOpportunityDetail = OptionalApiFields<ApiOpportunity & {
  accepting_applications: boolean;
  attachments: (ApiAttachment | null)[];
  description: string;
  details: ApiPostingDetails;
  employer_verified: boolean;
  published_at: string;
  status: "published" | "expired" | "closed";
}>;

interface PageOptions {
  limit?: number;
  offset?: number;
}

const PUBLIC_SORT: Record<OpportunityFilters["sort"], string> = {
  newest: "newest",
  deadline: "closest_deadline",
  budget: "highest_amount",
};

const DURATION_MAP: Record<string, string> = {
  short: "under_3_days",
  week: "up_to_week",
  month: "up_to_month",
  long: "over_month",
};

function toBackendType(type: OpportunityType): string {
  return type === "project" ? "work" : "internship";
}

function toBackendWorkMode(mode: WorkMode): string {
  return mode === "both" ? "hybrid" : mode;
}

function toUiWorkMode(mode: ApiOpportunity["work_mode"]): WorkMode {
  return mode === "hybrid" ? "both" : mode;
}

function toUiType(type: ApiOpportunity["opportunity_type"]): OpportunityType {
  return type === "work" ? "project" : "internship";
}

function safeDate(value?: string): Date | null {
  if (!value) return null;

  const date = new Date(
    /^\d{4}-\d{2}-\d{2}$/.test(value) ? `${value}T00:00:00` : value,
  );

  return Number.isNaN(date.getTime()) ? null : date;
}

function differenceInDays(later: Date, earlier: Date): number {
  const millisecondsPerDay = 86_400_000;
  return Math.round((later.getTime() - earlier.getTime()) / millisecondsPerDay);
}

function daysUntil(value?: string): number {
  const target = safeDate(value);
  if (!target) return 0;

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  return differenceInDays(target, today);
}

function daysAgo(value?: string): number {
  const source = safeDate(value);
  if (!source) return 0;

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  source.setHours(0, 0, 0, 0);

  return Math.max(0, differenceInDays(today, source));
}

function formatFileSize(size?: number): string {
  if (!size || size <= 0) return "فایل پیوست";

  if (size < 1024) return `${size} بایت`;

  const kb = size / 1024;
  if (kb < 1024) return `${Math.round(kb)} کیلوبایت`;

  const mb = kb / 1024;
  return `${mb.toFixed(mb >= 10 ? 0 : 1)} مگابایت`;
}

function mapAttachment(file: ApiAttachment): OpportunityAttachment {
  return {
    name: optionalText(file.name) ?? "فایل پیوست",
    meta: formatFileSize(file.size ?? undefined),
    url: optionalText(file.url),
    contentType: optionalText(file.content_type),
    size: file.size ?? undefined,
  };
}

export function mapApiOpportunity(api: ApiOpportunity): Opportunity {
  return {
    id: String(api.id),
    title: api.title,
    employerName: optionalText(api.employer_name),
    employerAvatarUrl: optionalText(api.employer_avatar_url),
    categoryId: api.category,
    type: toUiType(api.opportunity_type),
    workMode: toUiWorkMode(api.work_mode),
    level: api.skill_level,
    city: api.city || undefined,
    budget: Number(api.amount_toman ?? 0) / 1000,
    hasStipend: api.opportunity_type === "internship" && Number(api.amount_toman)>0,
    durationDays: Number(api.duration_days ?? 0),
    deadlineInDays: daysUntil(api.apply_deadline),
    applyDeadline: api.apply_deadline,
    minAge: Number(api.minimum_age ?? 0),
    maxAge: api.maximum_age,
    skills: [],
    postedDaysAgo: daysAgo(api.created_at),
    createdAt: api.created_at,
    requiresParentApproval: api.requires_parent_approval,
    saved: api.saved,
    matchPercent: api.match_percent,
  };
}

function mapApiOpportunityDetail(api: ApiOpportunityDetail | null): OpportunityDetail | null {
  if (!api || !Number.isSafeInteger(api.id) || api.id == null || api.id <= 0) return null;

  const details = api.details;
  const type = details?.opportunity_type ?? api.opportunity_type;
  const mode = details?.work_mode ?? api.work_mode;
  const internship = type==="internship" ? details?.internship : undefined;
  const amount = internship?.total_stipend_toman ?? (internship?.has_monthly_stipend===false ? 0 : (internship?.monthly_stipend_toman != null ? internship.monthly_stipend_toman * (internship.duration_months || 1) : details?.budget_toman ?? api.amount_toman));
  const deadline = optionalText(details?.apply_deadline) ?? optionalText(api.apply_deadline);
  const publishedAt = optionalText(api.published_at);
  const createdAt = optionalText(api.created_at);

  return {
    id: String(api.id),
    title: optionalText(api.title) ?? "جزئیات آگهی",
    employerName: optionalText(api.employer_name),
    employerAvatarUrl: optionalText(api.employer_avatar_url),
    categoryId: optionalText(details?.category) ?? optionalText(api.category),
    type: type ? toUiType(type) : undefined,
    workMode: mode ? toUiWorkMode(mode) : undefined,
    level: details?.skill_level ?? api.skill_level ?? undefined,
    city: optionalText(api.city),
    budget: typeof amount === "number" && Number.isFinite(amount) ? amount / 1000 : undefined,
    durationDays: details?.duration_days ?? api.duration_days ?? undefined,
    applyDeadline: deadline,
    deadlineInDays: daysUntil(deadline),
    minAge: details?.minimum_age ?? api.minimum_age ?? undefined,
    maxAge: details?.maximum_age ?? api.maximum_age ?? undefined,
    skills: textList(details?.skills),
    publishedAt,
    createdAt,
    postedDaysAgo: daysAgo(publishedAt ?? createdAt),
    requiresParentApproval:
      details?.requires_parent_approval ?? api.requires_parent_approval ?? undefined,
    acceptingApplications: api.status === "expired" || api.status === "closed"
      ? false
      : api.accepting_applications ?? undefined,
    employerVerified: api.employer_verified ?? undefined,
    saved: api.saved ?? undefined,
    matchPercent: api.match_percent ?? undefined,
    description: optionalText(api.description),
    deliverables: internship?.stages?.length && internship.delivery_mode !== "final_only"
      ? encodePlan(internship.stages.map(stage => ({
        stageId: stage.id,
        title: stage.title,
        output: stage.expected_output,
        criteria: stage.acceptance_criteria ?? "",
        deadline: stage.deadline,
        percent: stage.payment_percent ?? 0,
      })), internship.learning_outcomes ?? "")
      : optionalText(internship?.learning_outcomes) ?? (details?.versions?.length ? encodePlan(details.versions.map(m=>({title:m.title,output:m.description,criteria:m.acceptance_criteria??"",deadline:m.delivery_date,percent:m.payment_percent??0})),details.expected_output??"") : optionalText(details?.expected_output) ?? (textList(details?.deliverables).join("\n") || undefined)),
    deliveryFormat: optionalText(internship?.prerequisites) ?? optionalText(details?.delivery_format) ?? (textList(details?.delivery_formats).join("، ") || undefined),
    files: Array.isArray(api.attachments)
      ? api.attachments.flatMap((file) => file && typeof file === "object" ? [mapAttachment(file)] : [])
      : undefined,
  };
}

function appendMany(params: URLSearchParams, key: string, values: string[]) {
  values.forEach((value) => params.append(key, value));
}

function buildPublicParams(
  filters: OpportunityFilters,
  options: PageOptions,
): URLSearchParams {
  const params = new URLSearchParams();

  if (filters.query.trim()) params.set("q", filters.query.trim());
  params.set("sort", PUBLIC_SORT[filters.sort]);

  appendMany(params, "category", filters.categoryIds);
  appendMany(
    params,
    "work_mode",
    filters.workModes.map(toBackendWorkMode),
  );
  appendMany(
    params,
    "opportunity_type",
    filters.types.map(toBackendType),
  );
  appendMany(params, "skill_level", filters.levels);
  appendMany(
    params,
    "duration",
    filters.durations.map((item) => DURATION_MAP[item] ?? item),
  );

  if (filters.ageGroup) {
    params.append(
      "age_group",
      filters.ageGroup === "under18" ? "under_18" : "18_to_23",
    );
  }

  if (filters.city) params.append("city", filters.city);

  if (filters.budgetMin > 0) {
    params.set("min_amount_toman", String(filters.budgetMin * 1000));
  }

  // The existing slider uses 5000 (= 5,000,000 toman) as "no ceiling".
  if (filters.budgetMax < 5000) {
    params.set("max_amount_toman", String(filters.budgetMax * 1000));
  }

  params.set("limit", String(options.limit ?? 20));
  params.set("offset", String(options.offset ?? 0));

  return params;
}

export async function getOpportunityPage(
  filters: OpportunityFilters,
  options: PageOptions = {},
): Promise<OpportunityPage> {
  const response = await httpClient.get<ApiOpportunityPage>("/opportunities", {
    params: buildPublicParams(filters, options),
  });

  const limit = Number(response.data.limit ?? options.limit ?? 20);
  const offset = Number(response.data.offset ?? options.offset ?? 0);
  const data = (response.data.data ?? []).map(mapApiOpportunity);

  return {
    data,
    total: Number(response.data.total ?? data.length),
    limit,
    offset,
  };
}

/**
 * Backward-compatible list helper used by landing/live-search components.
 * The main search page uses getOpportunityPage directly so it can show `total`.
 */
export async function getOpportunities(
  filters: OpportunityFilters,
): Promise<Opportunity[]> {
  const effectiveFilters =
    filters.isUrgent && filters.sort === "newest"
      ? { ...filters, sort: "deadline" as const }
      : filters;

  const page = await getOpportunityPage(effectiveFilters, {
    limit: 20,
    offset: 0,
  });

  if (filters.isUrgent) {
    return page.data.filter(
      (opportunity) =>
        opportunity.deadlineInDays >= 0 &&
        opportunity.deadlineInDays <= 3,
    );
  }

  return page.data;
}

export async function getOpportunityById(
  id: string,
): Promise<OpportunityDetail | null> {
  try {
    const response = await httpClient.get<ApiOpportunityDetail | null>(
      `/opportunities/${encodeURIComponent(id)}`,
    );

    return mapApiOpportunityDetail(response.data);
  } catch (error) {
    if (axios.isAxiosError(error) && error.response?.status === 404) {
      return null;
    }

    throw error;
  }
}

/**
 * Swagger does not currently expose a category-list endpoint, so these labels
 * remain the existing frontend taxonomy.
 */
export function getOpportunityCategories(): Promise<OpportunityCategory[]> {
  return Promise.resolve(MOCK_OPPORTUNITY_CATEGORIES);
}

/**
 * Swagger does not currently expose trending searches.
 */
export function getTrendingSearches(): Promise<string[]> {
  return Promise.resolve(MOCK_TRENDING_SEARCHES);
}
