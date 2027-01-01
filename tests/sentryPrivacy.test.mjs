import test from "node:test";
import assert from "node:assert/strict";
import { safePath, sanitizeErrorEvent, setMonitoringIdentityProvider } from "../src/monitoring/privacy.ts";

const location = { origin: "http://localhost:5173", pathname: "/seeker/support/123" };
const event = {
  exception: { values: [{ type: "TypeError", value: "private@example.com secret", mechanism: { type: "generic", handled: false },
    stacktrace: { frames: [{ abs_path: "http://localhost:5173/src/main.tsx?token=secret", lineno: 23, vars: { password: "secret" }, context_line: "secret" }] } }] },
  request: { url: "http://localhost:5173/?token=secret", headers: { Authorization: "secret" } },
  user: { email: "private@example.com", ip_address: "127.0.0.1" }, extra: { password: "secret" }, breadcrumbs: [{ message: "secret" }],
  tags: { source: "api", http_method: "GET", http_status: "500", api_path: "/job-seekers/finance/contracts/42?token=secret" },
};
test("redacts dynamic segments, credentials, query and fragment", () => {
  assert.equal(safePath("https://user:secret@example.com/v1/contracts/42?token=secret#secret"), "/v1/contracts/:param");
});
test("outbound event is allowlisted while line numbers are retained", () => {
  const sanitized = sanitizeErrorEvent(event, {}, location, false);
  const encoded = JSON.stringify(sanitized);
  assert.doesNotMatch(encoded, /secret|private@example|127\.0\.0\.1|Authorization|password/);
  assert.equal(sanitized.exception.values[0].stacktrace.frames[0].lineno, 23);
  assert.equal(sanitized.request.url, "http://localhost:5173/seeker/support/:param");
  assert.equal(sanitized.tags.api_path, "/job-seekers/finance/contracts/:param");
});
test("raw Axios exceptions never leave the browser", () => {
  assert.equal(sanitizeErrorEvent(event, { originalException: { isAxiosError: true } }, location, false), null);
});
test("role-scoped numeric user id is opt-in and clears when no identity", () => {
  setMonitoringIdentityProvider(() => ({ role: "parent", id: "parent:42" }));
  assert.equal(sanitizeErrorEvent(event, {}, location, false).user, undefined);
  assert.deepEqual(sanitizeErrorEvent(event, {}, location, true).user, { id: "parent:42" });
  setMonitoringIdentityProvider(() => undefined);
  assert.equal(sanitizeErrorEvent(event, {}, location, true).user, undefined);
});
test("arbitrary message attachments and foreign frame URLs are removed", () => {
  const hint = { attachments: [{ filename: "personal.txt" }] };
  const result = sanitizeErrorEvent({ exception: { values: [{ type: "Error", value: "private", stacktrace: { frames: [{ filename: "https://external.test/private.js?token=secret" }] } }] } }, hint, location, false);
  assert.deepEqual(hint.attachments, []);
  assert.equal(result.exception.values[0].stacktrace.frames[0].filename, "[external]");
});
test("source map debug IDs survive with matching first-party code URLs", () => {
  const id = "ff76c086-236d-4c8f-b7a1-4fa2a9149876";
  const result = sanitizeErrorEvent({ ...event, debug_meta: { images: [{ type: "sourcemap", debug_id: id, code_file: "http://localhost:5173/assets/index-ABC.js" }] } }, {}, location, false);
  assert.equal(result.debug_meta.images[0].debug_id, id);
});
