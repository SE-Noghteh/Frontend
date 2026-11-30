# Parent signup flow refinement

Extract directly into:
C:\Noghteh\Frontend

Choose Replace all.

## Changes

- Signup is now four stages:
  1. کد دعوت
  2. اطلاعات والد
  3. حساب کاربری
  4. پایان

- Account credentials are in their own stage.
- Password rules match the supplied reference:
  - at least 8 characters
  - uppercase and lowercase Latin letters
  - at least one digit
  - at least one symbol
- Existing backend 72-byte maximum is still enforced.
- Primary and Back buttons use the supplied wide/narrow desktop ratio.
- Terms/privacy text is now a clickable link.
- New sample route:
  /parent/terms
- Consent-video selection is now a real two-step action:
  choose/record -> preview -> "استفاده از این ویدیو".
  The form only receives the video after that confirmation button is clicked.
- OTP still uses backend-provided expires_in and resend_after.
- OTP verification moves the signup stepper to "پایان".

After replacing:
pnpm lint
pnpm build
pnpm dev
