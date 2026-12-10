import { api } from "@/lib/api";

export const getBillingStatus = () => api<{ paid: boolean; configured: boolean }>("/billing/status");

/** Creates the $1 Stripe Checkout session on the server and redirects to it. */
export async function startSetupCheckout() {
  const { url } = await api<{ url: string }>("/billing/checkout", { body: {} });
  window.location.assign(url);
}
