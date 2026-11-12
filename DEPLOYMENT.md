# Vercel Deployment

## Build settings

- Framework: Vite
- Build command: `npm run build`
- Output directory: `dist`
- Install command: `npm install`

The build generates the API bundle used by `api/[...path].ts`; keep the `build:api` step in the build script.

## Environment variables

Set these in Vercel Project Settings. Only the two public Supabase values belong in the client bundle:

- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_ANON_KEY`
- `SUPABASE_URL`
- `SUPABASE_SECRET_KEY`
- `RESEND_API_KEY` and `RESEND_FROM_EMAIL`
- `GEMINI_API_KEY` and/or `GROQ_API_KEY`
- `CORS_ALLOWED_ORIGINS`
- `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, and `RAZORPAY_WEBHOOK_SECRET` when enabling Razorpay
- `VITE_RAZORPAY_KEY_ID` when enabling client-side Razorpay checkout

Never set Supabase server keys, Resend keys, chat API keys, or Razorpay secrets as `VITE_*` variables.

## Supabase migrations

Apply `supabase/migrations/001_initial_schema.sql` through `006_partner_ownership_and_privileged_rpc_lockdown.sql` in numeric order using the Supabase SQL Editor. Verify Row Level Security policies and RPC permissions before production use.

## Verification

Run `npm run build`, `npm test`, and `npm run test:api` before deploying. These local QA suites are not a substitute for verifying hosted Supabase policies, payment webhooks, and production booking persistence.
