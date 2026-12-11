import crypto from "node:crypto";
import { Router, raw } from "express";
import { z } from "zod";
import { db } from "../db.js";
import { env, features } from "../env.js";
import { decrypt, encrypt, randomToken, rateLimit, safeEqual } from "../security.js";
import { requireUser } from "./auth.js";
import { getDraft } from "./draft.js";
import { hasPaid } from "./billing.js";
import { EXAMPLE_PRODUCTS } from "../../src/data/products.js";

const SHOP_RE = /^[a-z0-9][a-z0-9-]*\.myshopify\.com$/;
const STATE_TTL_MIN = 10;

/** Verify the `hmac` on an OAuth redirect query string (Shopify docs: sorted params, hex HMAC-SHA256). */
export function verifyQueryHmac(query: Record<string, unknown>, secret: string) {
  const { hmac, ...rest } = query;
  if (typeof hmac !== "string") return false;
  const message = Object.keys(rest)
    .sort()
    .map((k) => `${k}=${Array.isArray(rest[k]) ? (rest[k] as string[]).join(",") : String(rest[k])}`)
    .join("&");
  const digest = crypto.createHmac("sha256", secret).update(message).digest("hex");
  return safeEqual(digest, hmac);
}

/** Verify X-Shopify-Hmac-Sha256 on webhooks (base64 HMAC of the raw body). */
export function verifyWebhookHmac(rawBody: Buffer, header: string | undefined, secret: string) {
  if (!header) return false;
  const digest = crypto.createHmac("sha256", secret).update(rawBody).digest("base64");
  return safeEqual(digest, header);
}

async function getConnection(userId: string) {
  const [row] = await db.query<{ shop: string; token_enc: string; scope: string; connected_at: string }>(
    "select shop, token_enc, scope, connected_at from shopify_connections where user_id = $1",
    [userId],
  );
  return row ?? null;
}

async function adminGraphql<T>(shop: string, token: string, query: string, variables: Record<string, unknown>): Promise<T> {
  const res = await fetch(`https://${shop}/admin/api/${env.SHOPIFY_API_VERSION}/graphql.json`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "X-Shopify-Access-Token": token },
    body: JSON.stringify({ query, variables }),
  });
  if (res.status === 401) throw Object.assign(new Error("Shopify access was revoked. Please reconnect."), { status: 401 });
  const json = (await res.json()) as { data?: T; errors?: { message: string }[] };
  if (!res.ok || json.errors?.length) throw new Error(json.errors?.[0]?.message ?? `Shopify returned ${res.status}`);
  return json.data as T;
}

export const shopifyRouter = Router();

/* ---------- OAuth: step 1 — redirect merchant to Shopify's consent screen ---------- */
shopifyRouter.get("/install", requireUser, async (req, res) => {
  if (!features.shopify) return res.status(503).send("Shopify is not connected yet.");
  const shop = String(req.query.shop ?? "").toLowerCase();
  if (!SHOP_RE.test(shop)) return res.status(400).send("Invalid shop domain.");
  const state = randomToken(24);
  await db.query("delete from shopify_states where created_at < now() - interval '1 hour'");
  await db.query("insert into shopify_states (state, user_id, shop) values ($1, $2, $3)", [state, req.user!.id, shop]);
  const url = new URL(`https://${shop}/admin/oauth/authorize`);
  url.searchParams.set("client_id", env.SHOPIFY_API_KEY!);
  url.searchParams.set("scope", env.SHOPIFY_SCOPES);
  url.searchParams.set("redirect_uri", `${env.APP_URL}/api/shopify/callback`);
  url.searchParams.set("state", state);
  res.redirect(url.toString());
});

/* ---------- OAuth: step 2 — verify and exchange the code for an offline token ---------- */
shopifyRouter.get("/callback", requireUser, async (req, res) => {
  const back = (q: string) => res.redirect(`${env.APP_URL}/#/app/shopify?${q}`);
  if (!features.shopify) return back("error=not_configured");
  const { shop, code, state } = req.query as Record<string, string | undefined>;
  if (!shop || !code || !state || !SHOP_RE.test(shop)) return back("error=invalid_request");
  if (!verifyQueryHmac(req.query as Record<string, unknown>, env.SHOPIFY_API_SECRET!)) return back("error=invalid_hmac");

  const [st] = await db.query<{ user_id: string; shop: string }>(
    `delete from shopify_states where state = $1 and created_at > now() - interval '${STATE_TTL_MIN} minutes' returning user_id, shop`,
    [state],
  );
  if (!st || st.user_id !== req.user!.id || st.shop !== shop) return back("error=invalid_state");

  const tokenRes = await fetch(`https://${shop}/admin/oauth/access_token`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify({ client_id: env.SHOPIFY_API_KEY, client_secret: env.SHOPIFY_API_SECRET, code }),
  });
  if (!tokenRes.ok) return back("error=token_exchange_failed");
  const tok = (await tokenRes.json()) as { access_token?: string; scope?: string };
  if (!tok.access_token) return back("error=token_exchange_failed");

  await db.query(
    `insert into shopify_connections (user_id, shop, token_enc, scope) values ($1, $2, $3, $4)
     on conflict (user_id) do update set shop = excluded.shop, token_enc = excluded.token_enc, scope = excluded.scope, connected_at = now()`,
    [req.user!.id, shop, encrypt(tok.access_token), tok.scope ?? ""],
  );
  back("connected=1");
});

shopifyRouter.get("/status", requireUser, async (req, res) => {
  const conn = await getConnection(req.user!.id);
  const published = conn
    ? await db.query<{ product_key: string }>("select product_key from published_products where user_id = $1 and shop = $2", [req.user!.id, conn.shop])
    : [];
  res.json({
    configured: features.shopify,
    connected: Boolean(conn),
    shop: conn?.shop ?? null,
    scope: conn?.scope ?? null,
    connectedAt: conn?.connected_at ?? null,
    publishedProductIds: published.map((p) => p.product_key),
  });
});

shopifyRouter.post("/disconnect", requireUser, async (req, res) => {
  const conn = await getConnection(req.user!.id);
  if (conn && features.shopify) {
    // Revoke the token on Shopify's side too (best effort).
    try {
      await fetch(`https://${conn.shop}/admin/api_permissions/current.json`, {
        method: "DELETE",
        headers: { "X-Shopify-Access-Token": decrypt(conn.token_enc) },
      });
    } catch {
      /* ignore */
    }
  }
  await db.query("delete from shopify_connections where user_id = $1", [req.user!.id]);
  res.json({ ok: true });
});

/* ---------- Publish shortlisted products to Shopify as DRAFT products ---------- */
const PRODUCT_CREATE = `mutation CreateProduct($product: ProductCreateInput!) {
  productCreate(product: $product) {
    product { id variants(first: 1) { nodes { id } } }
    userErrors { field message }
  }
}`;
const VARIANT_PRICE = `mutation SetPrice($productId: ID!, $variants: [ProductVariantsBulkInput!]!) {
  productVariantsBulkUpdate(productId: $productId, variants: $variants) {
    userErrors { field message }
  }
}`;

shopifyRouter.post("/publish-products", requireUser, rateLimit(5, 60_000), async (req, res) => {
  const userId = req.user!.id;
  if (!features.shopify) return res.status(503).json({ error: "Shopify is not connected yet." });
  if (env.REQUIRE_PAYMENT_FOR_PUBLISH === "true" && !(await hasPaid(userId))) {
    return res.status(402).json({ error: "Please complete the $1 StorePilot setup payment first." });
  }
  const conn = await getConnection(userId);
  if (!conn) return res.status(409).json({ error: "Connect your Shopify store first." });

  const draft = await getDraft(userId);
  const done = new Set(
    (await db.query<{ product_key: string }>("select product_key from published_products where user_id = $1 and shop = $2", [userId, conn.shop])).map(
      (r) => r.product_key,
    ),
  );
  const todo = EXAMPLE_PRODUCTS.filter((p) => draft.productIds.includes(p.id) && !done.has(p.id));
  if (!todo.length) return res.json({ created: [], skipped: draft.productIds.length, errors: [] });

  const token = decrypt(conn.token_enc);
  const created: { id: string; shopifyId: string }[] = [];
  const errors: { id: string; message: string }[] = [];

  for (const p of todo) {
    try {
      const data = await adminGraphql<{
        productCreate: { product: { id: string; variants: { nodes: { id: string }[] } } | null; userErrors: { message: string }[] };
      }>(conn.shop, token, PRODUCT_CREATE, {
        product: {
          title: p.name,
          descriptionHtml: `<p>${p.name}. Added by StorePilot AI — review the description, images and supplier details before publishing.</p>`,
          vendor: draft.brandName || undefined,
          productType: draft.nicheId ?? undefined,
          status: "DRAFT",
          tags: ["storepilot"],
        },
      });
      const prod = data.productCreate.product;
      if (!prod) throw new Error(data.productCreate.userErrors[0]?.message ?? "Product not created");
      const variantId = prod.variants.nodes[0]?.id;
      if (variantId) {
        await adminGraphql(conn.shop, token, VARIANT_PRICE, {
          productId: prod.id,
          variants: [{ id: variantId, price: p.suggestedPrice.toFixed(2) }],
        });
      }
      await db.query("insert into published_products (user_id, shop, product_key, shopify_product_id) values ($1, $2, $3, $4) on conflict do nothing", [
        userId,
        conn.shop,
        p.id,
        prod.id,
      ]);
      created.push({ id: p.id, shopifyId: prod.id });
    } catch (e) {
      const err = e as Error & { status?: number };
      if (err.status === 401) {
        await db.query("delete from shopify_connections where user_id = $1", [userId]);
        return res.status(401).json({ error: err.message, created, errors });
      }
      errors.push({ id: p.id, message: err.message });
    }
  }
  res.json({ created, skipped: done.size, errors });
});

/* ---------- Webhooks (raw body) — mount BEFORE express.json() ---------- */
const webhookTopic = z.enum(["app/uninstalled", "customers/data_request", "customers/redact", "shop/redact"]);

export const shopifyWebhooks = Router().post("/", raw({ type: "*/*" }), async (req, res) => {
  if (!features.shopify) return res.status(503).end();
  if (!verifyWebhookHmac(req.body as Buffer, req.get("x-shopify-hmac-sha256"), env.SHOPIFY_API_SECRET!)) return res.status(401).end();
  const topic = webhookTopic.safeParse(req.get("x-shopify-topic"));
  const shop = req.get("x-shopify-shop-domain") ?? "";
  if (topic.success && (topic.data === "app/uninstalled" || topic.data === "shop/redact")) {
    await db.query("delete from shopify_connections where shop = $1", [shop]);
    if (topic.data === "shop/redact") await db.query("delete from published_products where shop = $1", [shop]);
  }
  // customers/* : StorePilot stores no Shopify customer data, so there is nothing to return or erase.
  res.status(200).end();
});
