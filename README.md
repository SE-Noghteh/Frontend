# Parent Auth Layout – fixed desktop hero

## Included file

Replace:

`src/components/features/Auth/Parent/ParentAuthLayout.tsx`

## Changes

- Desktop layout is constrained to the viewport height.
- The right-side hero image stays fixed at the full available desktop height.
- Only the left-side form/content region scrolls; the desktop brand header and footer remain fixed.
- The hero image uses a lower object position (`center 72%`) so its embedded copy is shifted upward in the visible frame and the lower edge is trimmed slightly.
- Mobile layout keeps its normal document scrolling and stacked image/header behavior.
- Because `ParentCaseEditPage` uses `ParentAuthLayout`, the same fixed-image/scrolling-form behavior applies to the case-correction page without duplicating layout code.

## Apply

Replace the file above, then restart the Vite dev server and test:

1. `/parent/login`
2. `/parent/case/edit`

Check desktop and mobile widths. On desktop, scroll the form on the left and confirm the right image does not move.
