import { useEffect, useMemo, useState } from "react";

import {
  getEmployerPostings,
  postingApiErrorMessage,
  type EmployerPostingSummary,
} from "@/services/Employer/postingApi";

import { getEffectiveAdStatus } from "@/utils/employerAdStatus";
import { useAdClock } from "@/hooks/useAdClock";

import type {
  EmployerAd,
  EmployerAdStatus,
  EmployerAdsTab,
  EmployerAdsSort,
} from "@/types/Employer/employer";

function mapPosting(item: EmployerPostingSummary): EmployerAd {
  const knownStatuses: EmployerAdStatus[] = [
    "published",
    "collaboration",
    "expired",
    "closed",
  ];

  const status: EmployerAdStatus = knownStatuses.includes(
    item.status as EmployerAdStatus,
  )
    ? (item.status as EmployerAdStatus)
    : "unknown";

  return {
    id: String(item.id),
    title: item.title,
    kind: item.opportunity_type,
    status,
    createdAt: item.published_at || item.created_at,
    deadline: item.apply_deadline ?? "",

    // Swagger currently provides no applicant statistics.
    applicants: [],
    applicantsCount: 0,
    newApplicantsCount: 0,

    source: "backend",
  };
}

export function useEmployerAds() {
  const today = useAdClock();

  const [allAds, setAllAds] = useState<EmployerAd[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reload, setReload] = useState(0);

  const [tab, setTab] = useState<EmployerAdsTab>("all");
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<EmployerAdsSort>("newest");

  useEffect(() => {
    let active = true;

    async function loadAds() {
      setLoading(true);
      setError("");

      try {
        const postings = await getEmployerPostings();

        if (active) {
          setAllAds(postings.map(mapPosting));
        }
      } catch (reason) {
        if (active) {
          setAllAds([]);
          setError(postingApiErrorMessage(reason));
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    void loadAds();

    return () => {
      active = false;
    };
  }, [reload]);

  const ads = useMemo(() => {
    let result = [...allAds];

    if (tab === "inactive") {
      result = result.filter(ad => {
        const status = getEffectiveAdStatus(ad, today);
        return status === "closed" || status === "expired";
      });
    } else if (tab !== "all") {
      result = result.filter(
        ad => getEffectiveAdStatus(ad, today) === tab,
      );
    }

    const search = query.trim().toLowerCase();

    if (search) {
      result = result.filter(ad =>
        ad.title.toLowerCase().includes(search),
      );
    }

    result.sort((a, b) => {
      switch (sort) {
        case "oldest":
          return a.createdAt.localeCompare(b.createdAt);

        case "most-applicants":
          return b.applicantsCount - a.applicantsCount;

        default:
          return b.createdAt.localeCompare(a.createdAt);
      }
    });

    return result;
  }, [allAds, tab, query, sort, today]);

  function clearFilters() {
    setTab("all");
    setQuery("");
    setSort("newest");
  }

  function refresh() {
    setReload(value => value + 1);
  }

  return {
    ads,
    allAds,
    loading,
    error,
    refresh,
    tab,
    setTab,
    query,
    setQuery,
    sort,
    setSort,
    clearFilters,
  };
}