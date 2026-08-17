# YAS production deployment

## Prerequisites

- Vercel project connected to this repository and a production domain with managed HTTPS.
- PostgreSQL database with automated backups and point-in-time recovery where available.
- Provider accounts for Cloudinary, Resend, Qikink and Razorpay as required by the release.

## Environment variables

Required at build/runtime:

- `DATABASE_URL`
- `AUTH_SECRET` (at least 32 random characters)
- `NEXT_PUBLIC_SITE_URL` (the public HTTPS origin, without a path)
- `YAS_VALIDATE_PRODUCTION_ENV=true` on non-Vercel production build systems (`VERCEL_ENV=production` enables this automatically)

Email only:

- `RESEND_API_KEY`
- `EMAIL_FROM` (a verified sender on the production domain)
- `ADMIN_EMAIL` when support/admin notifications are wanted
- `EMAIL_ADAPTER` (omit or set to the production adapter)

Qikink only:

- `QIKINK_MODE`
- `QIKINK_LIVE_ENABLED`
- `QIKINK_API_URL` and/or `QIKINK_SANDBOX_URL`
- `QIKINK_CLIENT_ID`
- `QIKINK_CLIENT_SECRET`

Razorpay only:

- `RAZORPAY_KEY_ID`
- `RAZORPAY_KEY_SECRET`
- `RAZORPAY_WEBHOOK_SECRET`

Cloudinary uploads:

- `CLOUDINARY_CLOUD_NAME`
- `CLOUDINARY_API_KEY`
- `CLOUDINARY_API_SECRET`

Optional public contact/branding values (never store secrets here):

- `NEXT_PUBLIC_SUPPORT_EMAIL`
- `NEXT_PUBLIC_WHATSAPP_NUMBER`
- `NEXT_PUBLIC_INSTAGRAM_URL`
- `NEXT_PUBLIC_FACEBOOK_URL`
- `NEXT_PUBLIC_PINTEREST_URL`

Other operational values include `CRON_SECRET` and the initial admin credentials documented in `.env.example`. Configure secrets in Vercel, never in source control.

## Deploy

1. Take or verify a recent database backup.
2. Install locked dependencies with `npm ci`.
3. Validate with `npx prisma validate`, `npx tsc --noEmit --incremental false`, `npx eslint .`, and `npx vitest run`.
4. Apply additive migrations with `npx prisma migrate deploy`. Never use `prisma migrate reset` in production.
5. Build with `npm run build`, then deploy through Vercel.
6. Point the production domain at Vercel and confirm SSL before enabling live provider actions.

## Smoke tests

- Open `/`, category pages, `/product/unisex-oversized-raglan`, `/sitemap.xml`, and `/robots.txt`.
- Confirm `/api/health` returns HTTP 200 and only the safe status payload.
- Verify admin/account redirects, Cloudinary image delivery, signup verification, password recovery, and contact email delivery.
- Use provider sandbox/test modes for checkout, Razorpay and Qikink checks. Do not enable live fulfilment during a general deployment smoke test.
- Confirm security headers and that the Razorpay checkout and Cloudinary upload paths remain functional.

## Monitoring and rollback

- Capture structured application logs from Vercel and alert on elevated 5xx rates, health failures, payment webhook failures and fulfilment sync failures.
- Add an error-monitoring provider later through the logger boundary; no paid provider is currently required.
- Retain PostgreSQL backups and test restoration regularly.
- Roll back application code by promoting the previous healthy Vercel deployment. Database rollback requires a reviewed forward-fix migration; do not reverse or reset production data automatically.
