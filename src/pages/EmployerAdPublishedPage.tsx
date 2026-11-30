import { Navigate, useLocation, useParams, useSearchParams } from "react-router-dom";

/** Legacy publication URLs use the same detail view as all other employer ads. */
export default function EmployerAdPublishedPage() {
  const { adId = "" } = useParams<{ adId: string }>();
  const { state } = useLocation();
  const [params] = useSearchParams();
  const next = new URLSearchParams({ source: "backend" });
  const kind = params.get("kind");
  if (kind === "work" || kind === "internship") next.set("kind", kind);
  const publicationSucceeded = params.get("view") !== "detail" && state?.backendPublication === true;
  return <Navigate replace to={`/employer/ads/${encodeURIComponent(adId)}?${next.toString()}`}
    state={{ ...state, publicationSucceeded }} />;
}
