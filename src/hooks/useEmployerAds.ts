import { useEffect, useMemo, useState } from "react";
import { getEmployerPostings, getEmployerAccessToken, postingApiErrorMessage } from "@/services/Employer/postingApi";
import { summaryToAd } from "@/services/Employer/postingView";
import { getEffectiveAdStatus } from "@/utils/employerAdStatus";
import { useAdClock } from "@/hooks/useAdClock";
import { useEmployerStore } from "@/store/employer/useEmployerStore";
import type { EmployerAd, EmployerAdsTab, EmployerAdsSort } from "@/types/Employer/employer";

export function useEmployerAds() {
  const today = useAdClock();
  const demoAds = useEmployerStore(state => state.ads);
  const token = getEmployerAccessToken();
  const [serverResult, setServerResult] = useState<{ token: string | null; ads: EmployerAd[] }>({ token: null, ads: [] });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reload, setReload] = useState(0);
  const [tab, setTab] = useState<EmployerAdsTab>("all");
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<EmployerAdsSort>("newest");

  useEffect(() => {
    let active = true;
    setServerResult({ token, ads: [] });
    setLoading(true);
    setError("");
    async function loadAds() {
      try {
        if (!token) throw new Error("برای دریافت آگهی‌های واقعی وارد حساب کارفرما شوید.");
        const postings = await getEmployerPostings(token);
        if (active) setServerResult({ token, ads: postings.map(summaryToAd) });
      } catch (reason) {
        if (active) setError(postingApiErrorMessage(reason));
      } finally {
        if (active) setLoading(false);
      }
    }
    void loadAds();
    return () => { active = false; };
  }, [reload, token]);

  const allAds = useMemo(() => [...(serverResult.token === token && token ? serverResult.ads : []), ...demoAds.filter(ad => ad.id.startsWith("mock-") && ad.source !== "backend")], [serverResult, token, demoAds]);
  const ads = useMemo(() => {
    let result = [...allAds];
    if (tab === "inactive") {
      result = result.filter(ad => ["closed", "expired"].includes(getEffectiveAdStatus(ad, today)));
    } else if (tab !== "all") {
      result = result.filter(ad => getEffectiveAdStatus(ad, today) === tab);
    }
    const search = query.trim().toLowerCase();
    if (search) result = result.filter(ad => ad.title.toLowerCase().includes(search));
    result.sort((a, b) => sort === "most-applicants" ? b.applicantsCount - a.applicantsCount : sort === "oldest" ? a.createdAt.localeCompare(b.createdAt) : b.createdAt.localeCompare(a.createdAt));
    return result;
  }, [allAds, tab, query, sort, today]);

  function clearFilters() { setTab("all"); setQuery(""); setSort("newest"); }
  function refresh() { setReload(value => value + 1); }
  return { ads, allAds, loading, error, refresh, tab, setTab, query, setQuery, sort, setSort, clearFilters };
}
