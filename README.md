# StorePilot AI

Helps entrepreneurs plan and set up Shopify dropshipping stores.

- **Web app:** React 18, TypeScript, Vite, Tailwind CSS, shadcn/ui
- **API:** Node + Express 5, TypeScript (run with `tsx`), Postgres
- **Integrations:** Shopify OAuth and Admin GraphQL, Stripe Checkout ($1 setup fee), Anthropic API (brand names)

## Quick start (no accounts needed)

```bash
npm install
cp .env.example .env
npm run dev        # web on http://localhost:5173, API on :8787 (proxied at /api)
```

With an empty `.env` you get a working app: real accounts, sessions and saved drafts in an embedded Postgres database (PGlite, stored in `./.data`).
Shopify, payments and AI show **Not connected** until you add their keys.

```bash
npm test           # 16 API tests (Shopify is mocked; no network needed)
npm run typecheck
npm run build      # builds the web app into dist/
npm start          # production: one server serves the API and the built app
```

## Turning on each integration

| Integration | Server env vars | What happens when it's set |
|---|---|---|
| Database | `DATABASE_URL` | Uses your Postgres, e.g. Supabase (session pooler URL). Tables are created on start. |
| Shopify | `SHOPIFY_API_KEY`, `SHOPIFY_API_SECRET`, `ENCRYPTION_KEY` | Connects stores through OAuth and adds shortlisted products to Shopify as **drafts** with prices |
| Payments | `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET` | Charges the $1 setup fee through Stripe Checkout. A signed webhook marks it paid. |
| AI | `ANTHROPIC_API_KEY` | Turns on the "Generate with AI" brand names (otherwise you get template ideas, clearly labelled) |

### Shopify app setup
1. In the Shopify Dev Dashboard, create an app and copy its client ID and secret into `.env`.
2. Allow-list the redirect URL `<APP_URL>/api/shopify/callback`.
3. Subscribe these webhooks to `<APP_URL>/api/shopify/webhooks`: `app/uninstalled`, `customers/data_request`, `customers/redact`, `shop/redact`.
4. Scopes default to `write_products` (`SHOPIFY_SCOPES`). The API version defaults to `2026-10` (`SHOPIFY_API_VERSION`).

For local testing, Shopify needs a public HTTPS URL. Use a tunnel such as Cloudflare Tunnel or ngrok and set `APP_URL` to it.

### Stripe setup
Create a webhook endpoint at `<APP_URL>/api/stripe/webhook` for `checkout.session.completed` and `checkout.session.async_payment_succeeded`.
Locally, run `stripe listen --forward-to localhost:8787/api/stripe/webhook` and copy its `whsec_…` into `.env`.

## API

| Method | Path | Notes |
|---|---|---|
| GET | `/api/config` | `{ ai, shopify, payments }`: what the server has configured |
| POST | `/api/auth/register` · `/login` · `/logout` | bcrypt passwords and an httpOnly session cookie (30 days) |
| GET | `/api/auth/me` | Current user or `null` |
| GET/PUT | `/api/draft` | The user's store draft (checked with zod) |
| GET | `/api/billing/status` | `{ paid }`. Also double-checks pending sessions with Stripe. |
| POST | `/api/billing/checkout` | Creates the $1 Checkout session and returns `{ url }` |
| GET | `/api/shopify/install?shop=` | Starts OAuth (state saved in the DB, valid 10 min, single use) |
| GET | `/api/shopify/callback` | Verifies HMAC and state, exchanges the code, stores the token encrypted (AES-256-GCM) |
| GET | `/api/shopify/status` | Connection and which products have been added |
| POST | `/api/shopify/disconnect` | Revokes the token at Shopify and deletes it |
| POST | `/api/shopify/publish-products` | Creates draft products and sets prices. Requires the paid fee. Never creates duplicates. |
| POST | `/api/shopify/webhooks` | Checks the HMAC. Handles uninstall and the privacy webhooks. |
| POST | `/api/stripe/webhook` | Checks the Stripe signature and marks the fee paid |
| POST | `/api/ai/brand-names` | Anthropic-backed names. Returns 503 when not configured. |

**Security:** state-changing requests from other sites are rejected (Origin check); cookies are `SameSite=Lax`, `HttpOnly`, and `Secure` in production; login and AI requests are rate-limited; webhook signatures are compared in constant time; secrets live only on the server.

## Honest states

The UI never fakes a result. Each integration reads its status from `/api/config`.
The progress checklist only marks payment, Shopify and products as done when the server confirms them.
Example products are planning placeholders, not supplier listings. The $1 fee covers StorePilot AI setup only: Shopify subscription and third-party charges are separate.

## Still to build

- Applying brand colors and style to the Shopify theme (shown as "Coming next" in the UI)
- A real supplier/product source (catalog is examples)
- Password reset and email verification
- Swap the in-memory rate limiter for Redis when running multiple instances

## Deploy

Any Node 20+ host (Render, Railway, Fly.io, a VPS): `npm ci && npm run build && npm start`, with the env vars set and `APP_URL` set to the public URL.
Use Supabase or another hosted Postgres for `DATABASE_URL`. Don't rely on PGlite on hosts with ephemeral disks.

### Vercel
Import the Git repo in Vercel; `vercel.json` sets the build and sends `/api/*` to the Express app (`api/index.ts`).
In the project's Environment Variables set `DATABASE_URL` (Neon or Supabase pooler URL; required), `APP_URL` (your Vercel address, e.g. `https://storepilot.vercel.app`, no trailing slash), and the integration keys you use.
Form submissions are only accepted from `APP_URL`, so use that address (not a preview URL) to sign up and log in.
