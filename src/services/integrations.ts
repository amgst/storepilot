/**
 * Which external services the SERVER has configured (from GET /api/config).
 * The UI shows "Not connected" for anything false and never simulates a result.
 */
export type IntegrationKey = "ai" | "shopify" | "payments";
export type IntegrationConfig = Record<IntegrationKey, boolean>;

export const INTEGRATION_LABELS: Record<IntegrationKey, string> = {
  ai: "AI generation",
  shopify: "Shopify",
  payments: "Payments",
};
