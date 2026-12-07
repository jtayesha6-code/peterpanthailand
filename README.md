# PeterPan Thailand

Premium AI landing page for PETERPAN INTERNATIONAL CO., LTD.

## Local development

1. Install dependencies with `npm install`.
2. Set the required values in the ignored local `.env` file.
3. Run `npm run dev` for local development or `npm run build` for a production build.

Never commit `.env` or expose `XAI_API_KEY` to client-side code.

## Cloudflare Pages

The production project is connected to the `main` branch of this repository. Builds use `npm run build` and publish `dist`. Configure runtime values in the Cloudflare Pages production environment:

- `XAI_API_KEY` (secret)
- `XAI_BASE_URL`
- `XAI_MODEL`
- `APP_NAME`
- `APP_URL`
- `COMPANY_NAME`
- `CONTACT_EMAIL`

The chat endpoint uses demo mode until a valid xAI key and supported model are configured.