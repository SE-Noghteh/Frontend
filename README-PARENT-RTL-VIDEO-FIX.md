# Parent Auth RTL + recorded WebM fix

Extract into:
C:\Noghteh\Frontend

Choose **Replace all**.

## Fix 1 — recorded video

Browser MediaRecorder may internally report MIME values such as:

`video/webm;codecs=vp8,opus`

The old validation required an exact `video/webm` match, which caused a
browser-recorded WebM video to be rejected even though it was valid.

This patch:
- keeps the real recorded WebM bytes,
- exposes recorded files with canonical `video/webm`,
- accepts MP4 / MOV / WebM MIME types even when a MIME parameter is present,
- falls back to `.mp4`, `.mov`, `.webm` filename extensions for uploaded files.

## Fix 2 — RTL inputs

Every `AuthField` in Parent Auth is now forced to RTL:
- invitation code
- phone
- passwords
- names
- forgot-password fields
- read-only parent fields

Even if an old caller still passes `dir="ltr"`, the shared input component
renders it RTL.

OTP boxes are also RTL; entry starts from the right side.

## Test

After Replace all:

```cmd
pnpm lint
pnpm build
pnpm dev
```

Then:
1. Open `/parent/signup`.
2. Confirm invitation code starts from the right side.
3. Confirm phone/password fields start from the right.
4. Record a video in the browser.
5. Click `استفاده از این ویدیو`.
6. Move to the next step; the WebM format error should no longer appear.
