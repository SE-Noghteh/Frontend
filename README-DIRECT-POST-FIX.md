# Parent API direct POST fix (local development)

This patch changes only two existing frontend files:

- `src/services/Auth/Parent/parentHttpClient.ts`
- `vite.config.ts`

## Why the browser sent OPTIONS

The parent login request sends a JSON body (`Content-Type: application/json`) to a different origin. Browsers automatically issue a CORS preflight (`OPTIONS`) before that cross-origin request. The frontend did not call an `options()` method itself.

## What this patch does

During `pnpm dev`, the parent API client uses the same-origin URL `/api/v1`. Vite proxies that path to `https://senoghteh.fpna.ir` and rewrites `/api/v1/...` to `/v1/...`.

The browser therefore sends a same-origin `POST` to `http://localhost:5173/api/v1/parents/login`; Vite forwards the actual `POST` to `https://senoghteh.fpna.ir/v1/parents/login`. The browser does not need a CORS preflight for this local proxied request.

The JSON request body and API contract remain unchanged. No `text/plain` workaround is used, so the backend continues receiving JSON.

## Apply

1. Extract this ZIP at `C:\Noghteh\Frontend` and replace the two files.
2. Stop the Vite server (`Ctrl+C`).
3. Restart it with `pnpm dev` (Vite proxy changes require a restart).
4. Open DevTools > Network > Fetch/XHR and try parent login.

Expected browser request URL:
`http://localhost:5173/api/v1/parents/login`

Expected method:
`POST`

Vite forwards it to:
`https://senoghteh.fpna.ir/v1/parents/login`

## Production note

This proxy is for the local Vite development server. A production deployment needs an equivalent reverse-proxy route (`/api/v1` -> API `/v1`) or the backend must allow the deployed frontend origin through CORS. A frontend-only cross-origin JSON POST cannot suppress the browser's CORS preflight safely.
