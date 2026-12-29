import { fetchProfile } from "@/services/Profile/profileApi";
import { getRoleToken } from "@/services/api/session";
import { getProfileAge, ageCompatible } from "@/utils/seekerRecommendation";
import { httpClient } from "@/services/api/httpClient";
import { mapApiOpportunity } from "@/services/Opportunity/opportunityService";
import type {
  BudgetBucket,
  SeekerAd,
  SeekerAdsSort,
  SeekerAdsTab,
} from "@/types/Seeker/seeker";
import { opportunityToSeekerAd } from "@/utils/opportunityToSeekerAd";

interface ApiOpportunityPage {
  data?: Parameters<typeof mapApiOpportunity>[0][];
  total?: number;
  limit?: number;
  offset?: number;
}

export interface SeekerOpportunityQuery {
  tab: SeekerAdsTab;
  query: string;
  sort: SeekerAdsSort;
  category: string | null;
  workMode?: string;
  ageGroup?: string;
  skillLevel?: string;
  duration?: string;
  city?: string;
  budget: BudgetBucket | null;
  limit?: number;
  offset?: number;
}

export interface SeekerOpportunityPage {
  data: SeekerAd[];
  total: number;
  limit: number;
  offset: number;
  ageUnavailable?: boolean;
}

const TAB_MAP: Record<SeekerAdsTab, string> = {
  all: "all",
  recommended: "for_me",
  work: "work",
  internship: "internship",
  saved: "saved",
};

const SORT_MAP: Record<SeekerAdsSort, string> = {
  newest: "newest",
  deadline: "closest_deadline",
  match: "best_match",
  highest: "highest_amount",
};

function appendBudget(params: URLSearchParams, budget: BudgetBucket | null) {
  if (budget === "under1") {
    params.set("max_amount_toman", "999999");
  } else if (budget === "from1to3") {
    params.set("min_amount_toman", "1000000");
    params.set("max_amount_toman", "3000000");
  } else if (budget === "over3") {
    params.set("min_amount_toman", "3000001");
  }
}

async function getRawSeekerOpportunityPage(
  query: SeekerOpportunityQuery,
): Promise<SeekerOpportunityPage> {
  const params = new URLSearchParams();

  params.set("tab", TAB_MAP[query.tab]);

  if (query.query.trim()) params.set("q", query.query.trim());

  params.set("sort", SORT_MAP[query.sort]);

  if (query.category) params.append("category", query.category);
  if (query.workMode) params.append("work_mode", query.workMode);
  if (query.ageGroup) params.append("age_group", query.ageGroup);
  if (query.skillLevel) params.append("skill_level", query.skillLevel);
  if (query.duration) params.append("duration", query.duration);
  if (query.city?.trim()) params.append("city", query.city.trim());

  appendBudget(params, query.budget);

  params.set("limit", String(query.limit ?? 100));
  params.set("offset", String(query.offset ?? 0));

  const response = await httpClient.get<ApiOpportunityPage>(
    "/job-seekers/opportunities",
    { params },
  );

  const data = (response.data.data ?? [])
    .map(mapApiOpportunity)
    .map((opportunity) => opportunityToSeekerAd(opportunity))
    .filter((ad) => ad !== undefined);

  return {
    data,
    total: Number(response.data.total ?? data.length),
    limit: Number(response.data.limit ?? query.limit ?? 100),
    offset: Number(response.data.offset ?? query.offset ?? 0),
  };
}

async function allMatchingPages(query: SeekerOpportunityQuery): Promise<SeekerAd[]> {
  const items = new Map<string, SeekerAd>();
  let offset = 0;
  while (true) {
    const page = await getRawSeekerOpportunityPage({ ...query, limit: 100, offset });
    for (const ad of page.data) items.set(ad.id, ad);
    if (!page.data.length || offset + page.data.length >= page.total) break;
    const next = offset + page.data.length;
    if (next <= offset) break;
    offset = next;
  }
  return [...items.values()];
}

export async function getSeekerOpportunityPage(query: SeekerOpportunityQuery): Promise<SeekerOpportunityPage> {
  if (query.tab !== "recommended") return getRawSeekerOpportunityPage(query);
  const token = getRoleToken("jobseeker");
  let age: number | undefined;
  if (token) {
    try { age = getProfileAge((await fetchProfile("seeker", token, AbortSignal.timeout(20000))).data); }
    catch { if (getRoleToken("jobseeker") !== token) throw new Error("نشست کاربر تغییر کرده است."); }
  }
  const skillAds = await allMatchingPages({ ...query, sort: "match" });
  const ageAds = age === undefined ? [] : await allMatchingPages({ ...query, tab: "all", sort: "newest" });
  const byId = new Map<string, SeekerAd>();
  for (const ad of skillAds) {
    if (age !== undefined && !ageCompatible(age, ad.minAge, ad.maxAge)) continue;
    if (ad.application === "expired") continue;
    byId.set(ad.id, { ...ad, recommendationReasons: age === undefined ? ["skill"] : ["skill", "age"] });
  }
  if (age !== undefined) for (const ad of ageAds) {
    if (!byId.has(ad.id) && ad.application !== "expired" && ageCompatible(age, ad.minAge, ad.maxAge)) {
      byId.set(ad.id, { ...ad, matchPercent: undefined, recommendationReasons: ["age"] });
    }
  }
  const result = [...byId.values()].sort((a,b) => {
    if (query.sort === "highest") return (b.budget ?? b.stipend ?? 0) - (a.budget ?? a.stipend ?? 0);
    if (query.sort === "deadline") return a.deadline.localeCompare(b.deadline);
    if (query.sort === "newest") return b.publishedAt.localeCompare(a.publishedAt);
    return Number(b.recommendationReasons?.includes("skill")) - Number(a.recommendationReasons?.includes("skill")) || (b.matchPercent ?? 0) - (a.matchPercent ?? 0) || b.publishedAt.localeCompare(a.publishedAt);
  });
  const limit = query.limit ?? 100, offset = query.offset ?? 0;
  return { data: result.slice(offset, offset + limit), total: result.length, limit, offset, ageUnavailable: age === undefined };
}

export async function saveOpportunity(id: string): Promise<void> {
  await httpClient.put(
    `/job-seekers/opportunities/${encodeURIComponent(id)}/saved`,
  );
}

export async function unsaveOpportunity(id: string): Promise<void> {
  await httpClient.delete(
    `/job-seekers/opportunities/${encodeURIComponent(id)}/saved`,
  );
}

export async function getSeekerPostingCategories(): Promise<string[]> {
  const { data } = await httpClient.get<{categories:string[]}>("/categories");
  return Array.isArray(data.categories) ? data.categories : [];
}
