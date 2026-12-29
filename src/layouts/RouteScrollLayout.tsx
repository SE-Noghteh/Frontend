import { Outlet, useLocation } from "react-router-dom";
import { useLayoutEffect } from "react";

export default function RouteScrollLayout() {
  const { pathname, search, hash } = useLocation();
  const params = new URLSearchParams(search);
  const pageKey = JSON.stringify([pathname, ...["mode", "tab", "child", "contract", "contractId", "ticket", "financeRecord", "transaction"].map(key => params.get(key))]);
  useLayoutEffect(() => {
    if (hash) {
      const frame = requestAnimationFrame(() => document.getElementById(hash.slice(1))?.scrollIntoView({ block: "start" }));
      return () => cancelAnimationFrame(frame);
    }
    window.scrollTo({ top: 0, left: 0, behavior: "instant" });
    const frame = requestAnimationFrame(() => window.scrollTo({ top: 0, left: 0, behavior: "instant" }));
    return () => cancelAnimationFrame(frame);
  }, [pageKey, hash]);
  return <Outlet/>;
}
