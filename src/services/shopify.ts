import { api } from "@/lib/api";

/** Accepts "mystore", "mystore.myshopify.com" or "https://mystore.myshopify.com/". */
export function normalizeShopDomain(input: string): string | null {
  const cleaned = input.trim().toLowerCase().replace(/^https?:\/\//, "").replace(/\/.*$/, "");
  const handle = cleaned.endsWith(".myshopify.com") ? cleaned.slice(0, -".myshopify.com".length) : cleaned;
  if (!/^[a-z0-9][a-z0-9-]{1,58}[a-z0-9]$/.test(handle)) return null;
  return `${handle}.myshopify.com`;
}

export type ShopifyStatus = {
  configured: boolean;
  connected: boolean;
  shop: string | null;
  scope: string | null;
  connectedAt: string | null;
  publishedProductIds: string[];
};

export const getShopifyStatus = () => api<ShopifyStatus>("/shopify/status");

/** Full-page redirect: server verifies the shop, stores a state and sends the merchant to Shopify. */
export function startShopifyConnect(shop: string) {
  window.location.assign(`/api/shopify/install?shop=${encodeURIComponent(shop)}`);
}

export const disconnectShopify = () => api<{ ok: true }>("/shopify/disconnect", { body: {} });

export type PublishResult = { created: { id: string; shopifyId: string }[]; skipped: number; errors: { id: string; message: string }[] };
export const publishProducts = () => api<PublishResult>("/shopify/publish-products", { body: {} });

export const SHOPIFY_ERRORS: Record<string, string> = {
  not_configured: "Shopify isn’t configured on the server yet.",
  invalid_request: "Shopify sent an incomplete response. Please try again.",
  invalid_hmac: "We couldn’t verify that response came from Shopify. Please try again.",
  invalid_state: "That connection link expired or was already used. Please start again.",
  token_exchange_failed: "Shopify didn’t issue an access token. Please try again.",
};
