# PeterPan Thailand Travel

Tourism and travel-agency website for PETERPAN INTERNATIONAL CO., LTD., with multilingual AI-assisted trip planning and a Stripe Sandbox catalog for one-time sample products.

The supplied Department of Business Development (DBD) certificate identifies บริษัท ปีเตอร์แพน อินเตอร์เนชั่นแนล จำกัด (PETERPAN INTERNATIONAL CO., LTD.), registration no. 0205567027344, registered office 24/85 Moo 9, Nong Prue, Bang Lamung, Chonburi, Thailand. It is dated 7 December 2026; authenticity has not been independently checked. The certificate records a tourism-business objective, but is not evidence of a current tourism licence. It also notes that the company had not filed its 2569 financial statements as of the certificate date.

Products and prices are examples, not confirmed commercial offers. Live sales remain disabled until the certificate and current tourism licensing are verified.

## Local development

1. Install dependencies with `npm install`.
2. Set the required values in the ignored local `.env` file.
3. Run `npm run dev` for local development or `npm run build` for a production build.

Never commit `.env` or expose `XAI_API_KEY`, `STRIPE_SECRET_KEY`, or `STRIPE_WEBHOOK_SECRET` to client-side code.

## Cloudflare Pages

The production project is connected to the `main` branch of this repository. Builds use `npm run build` and publish `dist`. Configure runtime values in the Cloudflare Pages production environment:

- `XAI_API_KEY` (secret)
- `XAI_BASE_URL`
- `XAI_MODEL`
- `APP_NAME`
- `APP_URL`
- `COMPANY_NAME`
- `CONTACT_EMAIL`
- `STRIPE_SECRET_KEY` (secret; use a test key while Live Mode is disabled)
- `STRIPE_PUBLISHABLE_KEY`
- `STRIPE_WEBHOOK_SECRET` (secret)
- `STRIPE_MODE` (`test` for the current Sandbox setup)
- `STRIPE_LIVE_SALES_ENABLED` (`true` is required in addition to live credentials before Live Mode requests are accepted)

The chat endpoint uses demo mode until a valid xAI key and supported model are configured. The checkout catalog lists active one-time Stripe prices only. Checkout uses Stripe-hosted payment pages with invoice creation enabled, and the success page verifies payment status against Stripe. Webhook events are signature-verified and recorded in the configured D1 database.