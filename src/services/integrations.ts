/**
 * Which external services the SERVER has configured (from GET /api/config).
 * The UI shows "Not connected" for anything false and never simulates a result.
 */
export type IntegrationKey = "ai" | "shopify";
export type IntegrationConfig = Record<IntegrationKey, boolean> & {
  /** Shopify signup page (the Partner referral link) for merchants who don't have a store yet. */
  shopifySignupUrl: string;
};

export const INTEGRATION_LABELS: Record<IntegrationKey, string> = {
  ai: "AI generation",
  shopify: "Shopify",
};
