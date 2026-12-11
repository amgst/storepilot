/**
 * End-to-end API tests with Shopify's HTTP API mocked.
 * Run: npm test
 */
import { after, before, describe, it } from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";
import type { AddressInfo } from "node:net";
import type { Server } from "node:http";

const SECRET = "shpss_test_secret";
const WHSEC = "whsec_test_secret";
Object.assign(process.env, {
  NODE_ENV: "test",
  PGLITE_DIR: "memory://",
  APP_URL: "http://localhost:5999",
  ENCRYPTION_KEY: crypto.randomBytes(32).toString("hex"),
  SHOPIFY_API_KEY: "test_client_id",
  SHOPIFY_API_SECRET: SECRET,
  STRIPE_SECRET_KEY: "sk_test_dummy",
  STRIPE_WEBHOOK_SECRET: WHSEC,
  REQUIRE_PAYMENT_FOR_PUBLISH: "true",
  ANTHROPIC_API_KEY: "",
});

// --- Mock Shopify (only *.myshopify.com calls are intercepted) ---
const realFetch = globalThis.fetch;
const shopifyCalls: { url: string; body: any }[] = [];
let productSeq = 1;
globalThis.fetch = (async (input: any, init?: any) => {
  const url = String(input);
  if (!/\.myshopify\.com\//.test(url)) return realFetch(input, init);
  const body = init?.body ? JSON.parse(init.body) : null;
  shopifyCalls.push({ url, body });
  const json = (o: unknown, status = 200) => new Response(JSON.stringify(o), { status, headers: { "content-type": "application/json" } });
  if (url.endsWith("/admin/oauth/access_token")) {
    assert.equal(body.client_secret, SECRET);
    return json({ access_token: "shpat_mock_token", scope: "write_products" });
  }
  if (url.includes("/graphql.json")) {
    assert.equal(init.headers["X-Shopify-Access-Token"], "shpat_mock_token");
    if (body.query.includes("productCreate")) {
      const id = `gid://shopify/Product/${productSeq++}`;
      return json({ data: { productCreate: { product: { id, variants: { nodes: [{ id: `${id}-v` }] } }, userErrors: [] } } });
    }
    return json({ data: { productVariantsBulkUpdate: { userErrors: [] } } });
  }
  return json({}, 204);
}) as typeof fetch;

let base = "";
let server: Server;
let cookie = "";
let db: typeof import("../db").db;

async function api(path: string, opts: { method?: string; body?: unknown; headers?: Record<string, string> } = {}) {
  const res = await realFetch(base + path, {
    method: opts.method ?? (opts.body ? "POST" : "GET"),
    redirect: "manual",
    headers: { "content-type": "application/json", cookie, ...opts.headers },
    body: opts.body === undefined ? undefined : typeof opts.body === "string" ? opts.body : JSON.stringify(opts.body),
  });
  const set = res.headers.get("set-cookie");
  if (set) cookie = set.split(";")[0];
  const text = await res.text();
  let data: any = text;
  try {
    data = JSON.parse(text);
  } catch {
    /* not json */
  }
  return { status: res.status, data, location: res.headers.get("location") };
}

function signQuery(params: Record<string, string>) {
  const msg = Object.keys(params).sort().map((k) => `${k}=${params[k]}`).join("&");
  return { ...params, hmac: crypto.createHmac("sha256", SECRET).update(msg).digest("hex") };
}

before(async () => {
  const mod = await import("../index");
  db = (await import("../db")).db;
  server = mod.app.listen(0);
  base = `http://localhost:${(server.address() as AddressInfo).port}`;
  const r = await api("/api/auth/register", { body: { name: "Test User", email: "t@example.com", password: "Password1" } });
  assert.equal(r.status, 201);
  await api("/api/draft", { method: "PUT", body: { draft: { nicheId: "pets", brandName: "Pawly", productIds: ["pet-1", "pet-4", "pet-5"] } } });
});
after(() => server.close());

describe("config", () => {
  it("reports what is configured", async () => {
    const r = await api("/api/config");
    assert.deepEqual(r.data, { ai: false, shopify: true, payments: true });
  });
});

describe("shopify oauth", () => {
  let state = "";

  it("rejects bad shop domains", async () => {
    const r = await api("/api/shopify/install?shop=evil.com");
    assert.equal(r.status, 400);
  });

  it("redirects to Shopify consent with a state", async () => {
    const r = await api("/api/shopify/install?shop=pawly-test.myshopify.com");
    assert.equal(r.status, 302);
    const u = new URL(r.location!);
    assert.equal(u.host, "pawly-test.myshopify.com");
    assert.equal(u.searchParams.get("client_id"), "test_client_id");
    assert.equal(u.searchParams.get("redirect_uri"), "http://localhost:5999/api/shopify/callback");
    state = u.searchParams.get("state")!;
    assert.ok(state.length > 20);
  });

  it("rejects a callback with a forged hmac", async () => {
    const q = new URLSearchParams({ shop: "pawly-test.myshopify.com", code: "c", state, timestamp: "1", hmac: "00" });
    const r = await api(`/api/shopify/callback?${q}`);
    assert.match(r.location!, /error=invalid_hmac/);
  });

  it("rejects a callback with an unknown state", async () => {
    const q = new URLSearchParams(signQuery({ shop: "pawly-test.myshopify.com", code: "c", state: "wrong", timestamp: "1" }));
    const r = await api(`/api/shopify/callback?${q}`);
    assert.match(r.location!, /error=invalid_state/);
  });

  it("connects with a valid hmac + state and stores the token encrypted", async () => {
    const q = new URLSearchParams(signQuery({ shop: "pawly-test.myshopify.com", code: "c", state, timestamp: "1" }));
    const r = await api(`/api/shopify/callback?${q}`);
    assert.match(r.location!, /connected=1/);
    const [row] = await db.query<{ token_enc: string }>("select token_enc from shopify_connections");
    assert.ok(!row.token_enc.includes("shpat_mock_token"), "token must not be stored in plain text");
    const s = await api("/api/shopify/status");
    assert.equal(s.data.connected, true);
    assert.equal(s.data.shop, "pawly-test.myshopify.com");
  });

  it("refuses to reuse a state", async () => {
    const q = new URLSearchParams(signQuery({ shop: "pawly-test.myshopify.com", code: "c", state, timestamp: "1" }));
    const r = await api(`/api/shopify/callback?${q}`);
    assert.match(r.location!, /error=invalid_state/);
  });
});

describe("payments + publishing", () => {
  it("blocks publishing until the $1 fee is paid", async () => {
    const r = await api("/api/shopify/publish-products", { body: {} });
    assert.equal(r.status, 402);
  });

  it("rejects a Stripe webhook with a bad signature", async () => {
    const r = await api("/api/stripe/webhook", { body: "{}", headers: { "stripe-signature": "t=1,v1=bad" } });
    assert.equal(r.status, 400);
  });

  it("marks the fee paid from a signed Stripe webhook", async () => {
    const [user] = await db.query<{ id: string }>("select id from users");
    await db.query("insert into payments (id, user_id, status, amount_cents) values ('cs_test_1', $1, 'pending', 100)", [user.id]);
    const { default: Stripe } = await import("stripe");
    const payload = JSON.stringify({
      id: "evt_1",
      object: "event",
      type: "checkout.session.completed",
      data: { object: { id: "cs_test_1", object: "checkout.session", payment_status: "paid", metadata: { purpose: "storepilot_setup" } } },
    });
    const sig = new Stripe("sk_test_dummy").webhooks.generateTestHeaderString({ payload, secret: WHSEC });
    const r = await api("/api/stripe/webhook", { body: payload, headers: { "stripe-signature": sig } });
    assert.equal(r.status, 200);
    const b = await api("/api/billing/status");
    assert.equal(b.data.paid, true);
  });

  it("creates shortlisted products as Shopify drafts with prices", async () => {
    const r = await api("/api/shopify/publish-products", { body: {} });
    assert.equal(r.status, 200, JSON.stringify(r.data));
    assert.equal(r.data.created.length, 3);
    assert.equal(r.data.errors.length, 0);
    const creates = shopifyCalls.filter((c) => c.body?.query?.includes("productCreate"));
    assert.equal(creates[0].body.variables.product.status, "DRAFT");
    assert.equal(creates[0].body.variables.product.vendor, "Pawly");
    const price = shopifyCalls.find((c) => c.body?.query?.includes("productVariantsBulkUpdate"));
    assert.equal(price!.body.variables.variants[0].price, "42.00");
    assert.match(shopifyCalls[1].url, /\/admin\/api\/2026-10\/graphql\.json$/);
  });

  it("does not create duplicates on a second publish", async () => {
    const r = await api("/api/shopify/publish-products", { body: {} });
    assert.equal(r.data.created.length, 0);
    assert.equal(r.data.skipped, 3);
  });
});

describe("shopify webhooks", () => {
  it("rejects unsigned webhooks", async () => {
    const r = await api("/api/shopify/webhooks", { body: "{}", headers: { "x-shopify-topic": "app/uninstalled" } });
    assert.equal(r.status, 401);
  });

  it("removes the connection on app/uninstalled", async () => {
    const body = JSON.stringify({ id: 1 });
    const hmac = crypto.createHmac("sha256", SECRET).update(body).digest("base64");
    const r = await api("/api/shopify/webhooks", {
      body,
      headers: { "x-shopify-topic": "app/uninstalled", "x-shopify-shop-domain": "pawly-test.myshopify.com", "x-shopify-hmac-sha256": hmac },
    });
    assert.equal(r.status, 200);
    const s = await api("/api/shopify/status");
    assert.equal(s.data.connected, false);
  });
});

describe("auth guards", () => {
  it("blocks cross-origin writes", async () => {
    const r = await api("/api/draft", { method: "PUT", body: { draft: {} }, headers: { origin: "https://evil.example" } });
    assert.equal(r.status, 403);
  });
  it("requires login after logout", async () => {
    await api("/api/auth/logout", { body: {} });
    cookie = "";
    const r = await api("/api/draft");
    assert.equal(r.status, 401);
  });
});
