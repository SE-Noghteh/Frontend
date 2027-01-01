import * as Sentry from "@sentry/react";
import { sanitizeErrorEvent } from "./monitoring/privacy";

const dsn = import.meta.env.VITE_SENTRY_DSN;
const enabled = Boolean(dsn) && (import.meta.env.VITE_SENTRY_ENABLED === "true" ||
  (import.meta.env.DEV && import.meta.env.VITE_SENTRY_ENABLED !== "false"));

Sentry.init({
  dsn,
  enabled,
  environment: import.meta.env.MODE,
  dataCollection: {
    userInfo: false,
    cookies: false,
    httpHeaders: false,
    httpBodies: [],
    urlQueryParams: false,
    stackFrameVariables: false,
    frameContextLines: 0,
    graphQL: { document: false, variables: false },
    genAI: { inputs: false, outputs: false },
  },
  sampleRate: 1.0,
  tracesSampleRate: 0,
  sendClientReports: false,
  maxBreadcrumbs: 0,
  integrations: defaults => defaults.filter(integration =>
    !["BrowserSession", "Breadcrumbs", "HttpContext", "ExtraErrorData", "Replay", "BrowserTracing"].includes(integration.name)),
  beforeSend(event, hint) {
    return sanitizeErrorEvent(event, hint, window.location, import.meta.env.VITE_SENTRY_INCLUDE_USER_ID === "true");
  },
});
if (
  import.meta.env.PROD &&
  window.location.hostname === "localhost" &&
  new URLSearchParams(window.location.search).has("sentry-test")
) {
  setTimeout(() => {
    throw new Error("Sentry production verification");
  }, 3000);
}