# Parent dashboard routing patch

Target:
`feat/parent-auth`

Extract into:
`C:\Noghteh\Frontend`

Choose **Replace all**.

## Routing after this patch

- `/parent/login`
  - successful login -> `/parent/dashboard`

- `/parent`
  - redirects -> `/parent/dashboard`

- `/parent/dashboard`
  - temporary dashboard placeholder
  - requires an authenticated parent session
  - unauthenticated access -> `/parent/login`

- `/parent/case`
  - parent case/review tracking page
  - accessible from the temporary dashboard

- `/parent/case/edit`
  - parent case correction page

The tracking page is no longer the default destination after login.
