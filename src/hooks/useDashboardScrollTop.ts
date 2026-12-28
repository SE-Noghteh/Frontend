import { useLayoutEffect } from "react";
import { useLocation } from "react-router-dom";

/** Reset on navigation, not on polling or changing filters. */
export function useDashboardScrollTop() {
  const { pathname, search, hash } = useLocation();
  const params = new URLSearchParams(search);
  const pageKey = JSON.stringify([pathname, ...["tab", "child", "contract", "contractId", "ticket", "financeRecord", "transaction"].map(key => params.get(key))]);
  useLayoutEffect(() => {
    if (!hash) window.scrollTo({ top: 0, left: 0, behavior: "instant" });
  }, [pageKey, hash]);
}
