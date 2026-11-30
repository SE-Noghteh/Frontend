# Parent Auth visual fidelity patch

Extract directly into:
C:\Noghteh\Frontend

Choose Replace all.

## What this patch changes

### Direction
- Invitation code is explicitly LTR and left-aligned.
- Phone, passwords and OTP use LTR input direction.
- Persian names/labels remain RTL.

### Parent signup form
- Single-column field layout matching the supplied Figma screenshots.
- Read-only name and locked phone styling.
- Invitation summary uses backend `expires_at` to show remaining invitation days.
- Identity-document card matches the supplied bordered preview design.
- Consent-video section includes the sentence-to-read callout, video preview, replace/record/delete actions and private-use notes.
- Primary "next" buttons are no longer stretched across the whole desktop form.

### OTP timing
The timers are backend-driven:
- OTP validity: `expires_in`
- resend cooldown: `resend_after`
Both are returned by the backend OTP response.
The timer now resets correctly after a successful resend even when the backend returns the same numeric values.

### Parent case tracking
- Rebuilt to match the previously supplied "پیگیری و اصلاح پرونده والد" Figma board:
  - compact status badge,
  - status-specific notice,
  - flat information rows,
  - short primary actions,
  - separate pending / approved / rejected states.
- Correction page reuses the same identity-document and video components.

### Invitation validity
The validation endpoint returns `expires_at`.
The UI calculates the remaining invitation days from that backend timestamp.
Swagger does not return the job seeker's age, so the UI does not invent an age value.

## Backend facts used
- `POST /parents/invitations/validate` -> invitation info + `expires_at`
- `POST /parents/signup` -> OTP response
- OTP response -> `expires_in`, `resend_after`
- `POST /parents/otp` -> resend OTP + new timing values
- `GET /parents/me` -> case status and review message

## Test
After replacing:

pnpm lint
pnpm build
pnpm dev

Check:
- /parent/signup
- OTP resend timer
- /parent/case with pending/approved/rejected users
- /parent/case/edit
- desktop and mobile widths
