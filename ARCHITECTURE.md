# SnapSlot Architecture

## Runtime

- **Frontend:** React and Vite, built as static assets and hosted on Vercel.
- **API:** Vercel serverless functions under `api/`, sharing the backend router.
- **Authentication and database:** Supabase Auth and PostgreSQL. Supabase is authoritative for persisted account and booking data.
- **Email:** Resend, called from server-side API code.
- **Chat:** Gemini and/or Groq through server-side API keys; never expose these keys through `VITE_*` variables.

## Request flow

The browser calls `/api/...` on the same origin. Vercel routes API requests to the serverless handler and sends other paths to the SPA. The API verifies Supabase access tokens and uses Supabase-backed database operations where supported.

## Security and source of truth

Browser state is for presentation only. Booking, payment, check-in, and user permissions must be validated by trusted server code and database policies/functions. Never put Supabase server keys, Resend keys, chat provider keys, or payment secrets in the client bundle.

## Local development

`npm run dev` starts Vite with the local API middleware. `npm run build` generates the API bundle, type-checks the project, and builds the Vite frontend.
