import { Link } from "react-router-dom";
import { CircleDashed, CheckCircle2, ExternalLink, Info } from "lucide-react";
import { cn } from "@/lib/utils";
import { INTEGRATION_LABELS, type IntegrationKey } from "@/services/integrations";
import { useConfig } from "@/context/auth";

export function Logo({ className, light = false }: { className?: string; light?: boolean }) {
  return (
    <Link to="/" className={cn("group inline-flex items-center gap-2.5 font-extrabold", className)} aria-label="StorePilot AI home">
      <span className="relative grid h-9 w-9 place-items-center rounded-xl bg-[linear-gradient(135deg,#2742e0,#5a84fb_55%,#14c99a)] shadow-lg shadow-brand-500/30 transition-transform group-hover:rotate-[-6deg]">
        <svg viewBox="0 0 24 24" className="h-5 w-5 text-white" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          <path d="M3 11l18-8-8 18-2-8-8-2z" />
        </svg>
      </span>
      <span className={cn("text-[17px] tracking-tight", light ? "text-white" : "text-foreground")}>
        StorePilot<span className="text-gradient"> AI</span>
      </span>
    </Link>
  );
}

export function IntegrationPill({ k, className }: { k: IntegrationKey; className?: string }) {
  const on = useConfig()[k];
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold",
        on ? "border-emerald-200 bg-emerald-50 text-emerald-700" : "border-amber-200 bg-amber-50 text-amber-800",
        className,
      )}
    >
      {on ? <CheckCircle2 className="h-3.5 w-3.5" /> : <CircleDashed className="h-3.5 w-3.5" />}
      {INTEGRATION_LABELS[k]}: {on ? "Configured" : "Not connected"}
    </span>
  );
}

export function Notice({ children, className, tone = "info" }: { children: React.ReactNode; className?: string; tone?: "info" | "warn" }) {
  return (
    <div
      className={cn(
        "flex gap-3 rounded-xl border p-3.5 text-sm leading-relaxed",
        tone === "warn" ? "border-amber-200 bg-amber-50/70 text-amber-900" : "border-brand-100 bg-brand-50/60 text-brand-900",
        className,
      )}
    >
      <Info className="mt-0.5 h-4 w-4 shrink-0" />
      <div>{children}</div>
    </div>
  );
}

export const PRICING_NOTE =
  "StorePilot AI is free. You buy your Shopify plan directly from Shopify, and apps, themes, domains, payment processing and supplier costs are billed by those providers. StorePilot never charges you.";

/** Opens Shopify's own signup (our Partner referral link) in a new tab. */
export function ShopifySignupLink({ children, className }: { children: React.ReactNode; className?: string }) {
  const url = useConfig().shopifySignupUrl;
  return (
    <a href={url} target="_blank" rel="noopener sponsored" className={cn("inline-flex items-center gap-1", className)}>
      {children}
      <ExternalLink className="h-3.5 w-3.5" />
    </a>
  );
}
