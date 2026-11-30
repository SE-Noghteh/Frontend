# Parent approval gate + temporary dashboard

Target branch: `feat/parent-auth`

Extract the ZIP at the repository root and choose **Replace all**. This patch is based on the current `feat/parent-auth` branch.

## Behavior

- `POST /parents/login` returns the parent account, including `admin_approval_status` and `admin_review_message`.
- `approved` -> `/parent/dashboard`.
- `pending` or missing status -> `/parent/case` (fail closed; no dashboard access).
- `rejected` -> `/parent/case`, where the admin message and correction action are shown.
- `/parent/dashboard` independently calls `GET /parents/me` and allows the dashboard only when the server status is exactly `approved`. Direct URL navigation cannot bypass this check.
- `/parent/case` remains available for tracking and is linked from the approved dashboard.
- The approved case page includes a direct link to the dashboard.

## Rejected-document correction

The correction form now lets the parent select only the document(s) mentioned by the admin. Signup behavior is unchanged: the identity document and consent video remain required by default.

The current Swagger has no parent document replacement/resubmission endpoint. The correction page therefore validates selected file type and size locally, but does not upload files or claim that the case was resubmitted. The UI explicitly explains this limitation. No endpoint or payload has been invented.

## Files in this patch

- `src/components/features/Auth/Parent/ParentLoginForm.tsx`
- `src/components/features/Auth/Parent/ParentCaseCorrectionForm.tsx`
- `src/components/features/Auth/Parent/ParentDocumentUpload.tsx`
- `src/components/features/Auth/Parent/ParentConsentVideo.tsx`
- `src/pages/ParentCasePage.tsx`
- `src/pages/ParentDashboardPage.tsx` (new)
- `src/routes/routes.tsx`

## Validation

Run from the repository root:

```bash
pnpm lint
pnpm build
```

Manual checks:

1. Log in with a parent whose API response status is `pending`: only the case-tracking page should open.
2. Log in with `rejected`: the admin message and correction form should open; select only one document and verify local validation.
3. Log in with `approved`: the dashboard should open.
4. While logged in as `pending` or `rejected`, open `/parent/dashboard` directly: it must redirect to `/parent/case`.
5. While logged in as `approved`, open `/parent/case` and use the dashboard action.
6. Verify that job-seeker authentication/token storage is unchanged.
7. Confirm that the correction page clearly says files are not sent because the backend endpoint does not exist.
