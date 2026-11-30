# Parent Auth Persian Error Messages

This patch replaces one file:

`src/services/Auth/Parent/parentAuthService.ts`

Extract the ZIP into the frontend project root and choose **Replace all**.

What changes:
- Known English Parent Auth API errors are translated to Persian.
- Unknown English API messages are not shown raw; Persian status-based messages are used instead.
- Persian messages already returned by the backend are preserved.
- Network errors and timeouts receive Persian messages.
- API endpoints, request payloads, response types, and authentication flow are unchanged.

No backend or Swagger changes are included.
