# Vite API Proxy hotfix

Extract this ZIP directly into:

C:\Noghteh\Frontend

Choose Replace all.

## What changes

In Vite development:

Frontend request:
POST http://localhost:5173/api/parents/invitations/validate

Vite forwards it server-side to:
POST https://senoghteh.fpna.ir/v1/parents/invitations/validate

Because the browser only talks to localhost:5173, it no longer performs a cross-origin
CORS preflight against senoghteh.fpna.ir.

The same proxy is used by:
- job seeker APIs through httpClient
- parent APIs through parentHttpClient

## Important

After replacing these files, STOP the current Vite server and start it again.
Changing vite.config.ts is not reliably applied by a normal page refresh.

Run:

pnpm dev

Then test /parent/signup again.

In DevTools > Network you should see the frontend request URL beginning with:

http://localhost:5173/api/...

You should NOT see a browser preflight request directly to:

https://senoghteh.fpna.ir/v1/...

## Production

This proxy only exists in the Vite development server.

Production continues to use:
VITE_API_BASE_URL=https://senoghteh.fpna.ir/v1

If the deployed frontend and API are on different origins, production still needs either:
- backend CORS configuration, or
- a reverse proxy at deployment level.
