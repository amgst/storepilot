# StorePilot AI

Helps entrepreneurs plan and set up Shopify dropshipping stores.

- **Web app:** React 18, TypeScript, Vite, Tailwind CSS, shadcn/ui
- **API:** Node + Express 5, TypeScript (run with `tsx`), Postgres
- **Integrations:** Shopify OAuth and Admin GraphQL, Shopify Partner referral link (store signup), Anthropic API (brand names)

## Quick start (no accounts needed)

```bash
npm install
cp .env.example .env
npm run dev        # web on http://localhost:5173, API on :8787 (proxied at /api)
```

With an empty `.env` you get a working app: real accounts, sessions and saved drafts in an embedded Postgres database (PGlite, stored in `./.data`).
Shopify and AI show **Not connected** until you add their keys.

```bash
npm test           # API tests (Shopify is mocked; no network needed)
npm run typecheck
npm run build      # builds the web app into dist/
npm start          # production: one server serves the API and the built app
```

## Turning on each integration

| Integration | Server env vars | What happens when it's set |
|---|---|---|
| Database | `DATABASE_URL` | Uses your Postgres, e.g. Supabase (session pooler URL). Tables are created on start. |
| Shopify | `SHOPIFY_API_KEY`, `SHOPIFY_API_SECRET`, `ENCRYPTION_KEY` | Connects stores through OAuth and adds shortlisted products to Shopify as **drafts** with prices |
| Shopify referral | `SHOPIFY_REFERRAL_URL` | Your Shopify Partner referral link. Every "Create your Shopify store" button uses it (defaults to Shopify's plain free-trial page, which earns nothing). |
| Store requests | `ADMIN_EMAILS`, optional `RESEND_API_KEY` | Accounts with these emails see the **Store requests** admin page. With a Resend key, they also get an email for each new request. |
| AI | `ANTHROPIC_API_KEY` | Turns on the "Generate with AI" brand names (otherwise you get template ideas, clearly labelled) |

### Shopify app setup
1. In the Shopify Dev Dashboard, create an app and copy its client ID and secret into `.env`.
2. Allow-list the redirect URL `<APP_URL>/api/shopify/callback`.
3. Subscribe these webhooks to `<APP_URL>/api/shopify/webhooks`: `app/uninstalled`, `customers/data_request`, `customers/redact`, `shop/redact`.
4. Scopes default to `write_products` (`SHOPIFY_SCOPES`). The API version defaults to `2026-10` (`SHOPIFY_API_VERSION`).

For local testing, Shopify needs a public HTTPS URL. Use a tunnel such as Cloudflare Tunnel or ngrok and set `APP_URL` to it.

### Pricing model
StorePilot AI is free for merchants. StorePilot never takes payment itself. You earn from Shopify in one of two ways:

- **Build my store for me** (no affiliate approval needed): the user sends a request from the Shopify connection page. You create a development store in the Shopify Partner Dashboard, build it, and transfer ownership to the user. When they pick a paid plan, Shopify pays your Partner account a referral commission. Manage requests at `/#/app/admin` (accounts in `ADMIN_EMAILS`). Request statuses: Received → Building → Transfer sent → Done (or Cancelled). The user sees each status and your message.
- **Referral link**: users who create their own store go through `SHOPIFY_REFERRAL_URL`, which earns a commission only if it's an approved Shopify affiliate link.

## API

| Method | Path | Notes |
|---|---|---|
| GET | `/api/config` | `{ ai, shopify, shopifySignupUrl }`: what the server has configured, and the referral link for new stores |
| POST | `/api/auth/register` · `/login` · `/logout` | bcrypt passwords and an httpOnly session cookie (30 days) |
| GET | `/api/auth/me` | Current user or `null` |
| GET/PUT | `/api/draft` | The user's store draft (checked with zod) |
| GET | `/api/shopify/install?shop=` | Starts OAuth (state saved in the DB, valid 10 min, single use) |
| GET | `/api/shopify/callback` | Verifies HMAC and state, exchanges the code, stores the token encrypted (AES-256-GCM) |
| GET | `/api/shopify/status` | Connection and which products have been added |
| POST | `/api/shopify/disconnect` | Revokes the token at Shopify and deletes it |
| POST | `/api/shopify/publish-products` | Creates draft products and sets prices. Never creates duplicates. |
| POST | `/api/shopify/webhooks` | Checks the HMAC. Handles uninstall and the privacy webhooks. |
| GET/POST | `/api/store-request` | The user's latest "build my store" request, or create one (one open request per user; needs a niche in the draft) |
| POST | `/api/store-request/cancel` | Cancels a request that's still "Received" |
| GET | `/api/admin/store-requests` | Admins only: all requests with the user and their draft |
| PATCH | `/api/admin/store-requests/:id` | Admins only: set `status`, `shop`, `message` |
| POST | `/api/ai/brand-names` | Anthropic-backed names. Returns 503 when not configured. |

**Security:** state-changing requests from other sites are rejected (Origin check); cookies are `SameSite=Lax`, `HttpOnly`, and `Secure` in production; login and AI requests are rate-limited; webhook signatures are compared in constant time; secrets live only on the server.

## Honest states

The UI never fakes a result. Each integration reads its status from `/api/config`.
The progress checklist only marks Shopify and products as done when the server confirms them.
Example products are planning placeholders, not supplier listings. StorePilot AI is free; the Shopify plan, apps, themes and domain are bought directly from Shopify and other providers.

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
