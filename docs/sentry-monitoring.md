# Frontend Sentry

## Local setup

Install dependencies with pnpm. In the existing ignored .env.local set VITE_SENTRY_DSN to the public frontend DSN from Sentry. Development enables monitoring when a DSN is present; set VITE_SENTRY_ENABLED=false to disable it. Production requires VITE_SENTRY_ENABLED=true. Set VITE_SENTRY_INCLUDE_USER_ID=true only after the project owner approves sharing internal numeric IDs with the monitoring provider. Account IDs are role-prefixed, and no username, email, phone, token or account data is sent. Admin API returns no numeric ID; only admin role is sent. Employer ID is available after login or successful existing profile retrieval. No auth tokens are sent or persisted by monitoring.

The outbound event uses an allowlist: safe paths, error type, safe API method/status, role, optional internal ID, and first-party stack frames/debug IDs. Untrusted error text is replaced with generic text, no session replay, logs, request headers/body, cookies, query parameters, breadcrumbs or raw Axios errors. Sentry may derive geography at ingestion; check project/org privacy settings and enable IP address storage prevention and suitable data scrubbing before production. Anonymized error messages trade detail for privacy; re-evaluate only with explicit privacy review.

## Verification

`pnpm test:sentry`

`pnpm exec tsc --noEmit -p tsconfig.app.json`

`pnpm build`

In a development-only browser with a test account (or no account), temporarily add the following to instrument.ts and refresh once:

```ts
if (import.meta.env.DEV) {
  setTimeout(() => { throw new Error("Sentry frontend test"); }, 3000);
}
```

Remove it immediately after verifying the event, environment, stack and sanitized path in Sentry Issues. For API verification use a mocked 500 with test data, not a production request. Confirm 401/403/422 and cancellations do not produce API reports.

## Production and source maps

Set the public VITE_SENTRY_DSN and VITE_SENTRY_ENABLED=true in the build environment. Set SENTRY_AUTH_TOKEN, SENTRY_ORG and SENTRY_PROJECT as server-side environment variables (deployment secrets), never as VITE_ variables or committed files. The existing CI PR build is unchanged.

`pnpm build:sentry`

This builds hidden maps, injects debug IDs, uploads artifacts using the Sentry CLI and removes .map files before deployment. The CLI must be downloadable and credentials must have upload permission. Stop deployment if this command fails; deploy only the exact successful dist. In Sentry Project Settings > Source Maps, verify the artifact bundle, then trigger a controlled error in a test deployment to verify the mapped line.

## Alerts and dashboard

Create an issue alert for new errors in the frontend project, scoped to the production environment if desired, with an email action to the team. Test email delivery with a controlled issue, then remove the test trigger and mark the issue resolved. Alerts are configured in the Sentry dashboard, not in this repository. Backend monitoring belongs in a separate Sentry project.
