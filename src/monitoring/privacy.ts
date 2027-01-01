import type { ErrorEvent, EventHint, StackFrame } from "@sentry/react";

export type MonitoringIdentity = { role: string; id?: string };
let identityProvider: () => MonitoringIdentity | undefined = () => undefined;
export function setMonitoringIdentityProvider(provider: typeof identityProvider) {
  identityProvider = provider;
}

const segments = new Set((
  "api v1 auth admin job-seekers jobseekerlogin employerlogin employer individual-employers legal-employers " +
  "adminlogin parent parents parentlogin seeker children contracts contract-approvals work-agreements work-collaborations " +
  "job-postings internship-postings opportunities profile finance summary transactions withdrawals destinations " +
  "top-ups invoices fund tickets categories messages attachments payment-schedule settlement search faq support about " +
  "login logout signup terms forgot-password reset-password verify-otp otp review status edit-info case edit dashboard " +
  "ads requests new passport wallet calendar collabs agreements internship internships work chat employers published " +
  "create collaboration error 401 403 404 500 502 503 report print cancel default publish payments me"
).split(" "));
export function safePath(path: string): string {
  try {
    const url = new URL(path, "https://local.invalid");
    return url.pathname.split("/").map(part => !part || segments.has(part) ? part : ":param").join("/").slice(0, 250);
  } catch { return "/:param"; }
}

const errorTypes = new Set(["Error", "TypeError", "RangeError", "ReferenceError", "SyntaxError", "URIError", "EvalError", "AggregateError"]);
const fixedMessage = /^(?:Sentry frontend test|Sentry React test|API request failed: (?:HTTP 5\d{2}|Network error)|Route request failed: HTTP 5\d{2}|Unexpected route error)$/;
const uuid = /^[a-f\d]{8}-[a-f\d]{4}-[a-f\d]{4}-[a-f\d]{4}-[a-f\d]{12}$/i;

function safeSource(value: string | undefined, origin: string): string | undefined {
  if (!value) return undefined;
  try {
    const parsed = new URL(value, origin);
    if (parsed.origin !== origin || !/^\/(?:assets|src|node_modules\/\.vite)(?:\/[A-Za-z0-9_@.\-]+)+\.(?:[cm]?js|jsx|tsx?)$/.test(parsed.pathname)) return undefined;
    return parsed.origin + parsed.pathname;
  } catch { return undefined; }
}
function cleanFrame(frame: StackFrame, origin: string): StackFrame {
  const file = safeSource(frame.abs_path ?? frame.filename, origin);
  return {
    filename: file ?? "[external]",
    abs_path: file,
    lineno: typeof frame.lineno === "number" ? frame.lineno : undefined,
    colno: typeof frame.colno === "number" ? frame.colno : undefined,
    in_app: Boolean(file && frame.in_app),
    function: frame.function && /^[A-Za-z_$][\w$ .<>-]{0,100}$/.test(frame.function) ? frame.function : undefined,
    debug_id: frame.debug_id && uuid.test(frame.debug_id) ? frame.debug_id : undefined,
  };
}
export function sanitizeErrorEvent(
  event: ErrorEvent, hint: EventHint, 
  location: { origin: string; pathname: string },
  includeUserId: boolean,
): ErrorEvent | null {
  // Axios errors are reported as purpose-built errors by our interceptor, not raw request objects.
  const original = hint.originalException;
  if (typeof original === "object" && original !== null && "isAxiosError" in original && original.isAxiosError === true) return null;
  if (hint.attachments) hint.attachments = [];
  const route = safePath(location.pathname);
  const tags: NonNullable<ErrorEvent["tags"]> = { source: "frontend", route };
  const source = event.tags?.source;
  if (source === "api" || source === "router" || source === "react") tags.source = source;
  const method = event.tags?.http_method;
  if (typeof method === "string" && /^(GET|POST|PUT|PATCH|DELETE|HEAD|OPTIONS|UNKNOWN)$/.test(method)) tags.http_method = method;
  const status = event.tags?.http_status;
  if (typeof status === "string" && /^(5\d{2}|network)$/.test(status)) tags.http_status = status;
  const apiPath = event.tags?.api_path;
  if (typeof apiPath === "string") tags.api_path = safePath(apiPath);

  let identity: MonitoringIdentity | undefined;
  try { identity = identityProvider(); } catch { /* No identity if session state is inaccessible. */ }
  if (identity && /^(jobseeker|employer|parent|admin)$/.test(identity.role)) tags.role = identity.role;
  const user = includeUserId && tags.role && identity?.id && /^(jobseeker|parent|employer:(individual|legal)):[1-9]\d{0,14}$/.test(identity.id) && identity.id.startsWith(String(tags.role) + ":")
    ? { id: identity.id } : undefined;

  // Build an allowlisted event instead of forwarding arbitrary error messages, breadcrumbs or request payloads.
  const values = event.exception?.values?.map(exception => {
    const type = exception.type && errorTypes.has(exception.type) ? exception.type : "Error";
    const value = exception.value && fixedMessage.test(exception.value)
      ? exception.value : type === "TypeError" ? "Unexpected JavaScript type error" : "Unexpected " + type;
    const frames = exception.stacktrace?.frames?.map(frame => cleanFrame(frame, location.origin));
    return {
      type, value,
      mechanism: exception.mechanism ? {
        type: /^[a-zA-Z0-9_.-]{1,100}$/.test(exception.mechanism.type) ? exception.mechanism.type : "generic",
        handled: exception.mechanism.handled,
      } : undefined,
      stacktrace: frames ? { frames } : undefined,
    };
  });
  if (!values?.length) return null;
  const images = event.debug_meta?.images?.flatMap(image => {
    const code = safeSource(image.code_file, location.origin);
    return image.type === "sourcemap" && uuid.test(image.debug_id) && code
      ? [{ type: "sourcemap" as const, debug_id: image.debug_id, code_file: code }] : [];
  });
  return {
    type: undefined,
    event_id: event.event_id,
    timestamp: event.timestamp,
    platform: "javascript",
    level: event.level,
    environment: event.environment,
    release: event.release,
    exception: { values },
    request: { url: location.origin + route },
    tags,
    user,
    debug_meta: images?.length ? { images } : undefined,
    fingerprint: tags.source === "api" ? ["api-error", String(tags.http_method ?? "UNKNOWN"), String(tags.api_path ?? "/:param"), String(tags.http_status ?? "network")] : undefined,
  };
}
