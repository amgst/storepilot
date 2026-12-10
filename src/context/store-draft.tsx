import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { api } from "@/lib/api";
import { useAuth } from "./auth";
import { getBillingStatus } from "@/services/checkout";
import { getShopifyStatus, type ShopifyStatus } from "@/services/shopify";

export type StoreDraft = {
  step: number;
  nicheId: string | null;
  customNiche: string;
  audience: string;
  tone: string;
  brandName: string;
  paletteId: string | null;
  styleId: string | null;
  productIds: string[];
  shopDomain: string;
};

export const EMPTY_DRAFT: StoreDraft = {
  step: 0,
  nicheId: null,
  customNiche: "",
  audience: "",
  tone: "modern",
  brandName: "",
  paletteId: null,
  styleId: null,
  productIds: [],
  shopDomain: "",
};

export const MIN_PRODUCTS = 3;

type SaveState = "idle" | "saving" | "saved" | "error";
type Status = { paid: boolean; shopify: ShopifyStatus | null };

type DraftCtx = {
  draft: StoreDraft;
  ready: boolean;
  saveState: SaveState;
  update: (patch: Partial<StoreDraft>) => void;
  status: Status;
  refreshStatus: () => Promise<void>;
  checklist: { id: string; label: string; done: boolean; blocked?: string; to: string }[];
  percent: number;
};

const Ctx = createContext<DraftCtx | null>(null);

export function StoreDraftProvider({ children }: { children: ReactNode }) {
  const { user, config } = useAuth();
  const [draft, setDraft] = useState<StoreDraft>(EMPTY_DRAFT);
  const [ready, setReady] = useState(false);
  const [saveState, setSaveState] = useState<SaveState>("idle");
  const [status, setStatus] = useState<Status>({ paid: false, shopify: null });
  const dirty = useRef(false);

  const refreshStatus = useCallback(async () => {
    const [b, s] = await Promise.allSettled([getBillingStatus(), getShopifyStatus()]);
    setStatus({
      paid: b.status === "fulfilled" ? b.value.paid : false,
      shopify: s.status === "fulfilled" ? s.value : null,
    });
  }, []);

  // Load the draft + status whenever the signed-in user changes.
  useEffect(() => {
    dirty.current = false;
    setReady(false);
    setDraft(EMPTY_DRAFT);
    setStatus({ paid: false, shopify: null });
    if (!user) return;
    let cancelled = false;
    api<{ draft: StoreDraft }>("/draft")
      .then(({ draft }) => !cancelled && setDraft({ ...EMPTY_DRAFT, ...draft }))
      .catch(() => undefined)
      .finally(() => !cancelled && setReady(true));
    refreshStatus();
    return () => {
      cancelled = true;
    };
  }, [user, refreshStatus]);

  // Debounced autosave to the server.
  useEffect(() => {
    if (!user || !ready || !dirty.current) return;
    setSaveState("saving");
    const t = setTimeout(() => {
      api("/draft", { method: "PUT", body: { draft } })
        .then(() => setSaveState("saved"))
        .catch(() => setSaveState("error"));
    }, 600);
    return () => clearTimeout(t);
  }, [draft, user, ready]);

  const update = useCallback((patch: Partial<StoreDraft>) => {
    dirty.current = true;
    setDraft((d) => ({ ...d, ...patch }));
  }, []);

  const checklist = useMemo(() => {
    const shop = status.shopify;
    const publishedAll = Boolean(shop?.connected && draft.productIds.length && draft.productIds.every((id) => shop.publishedProductIds.includes(id)));
    return [
      { id: "account", label: "Create your StorePilot account", done: Boolean(user), to: "/app" },
      { id: "niche", label: "Choose a niche", done: Boolean(draft.nicheId || draft.customNiche.trim()), to: "/app/wizard?step=0" },
      { id: "brand", label: "Pick a brand name", done: draft.brandName.trim().length > 1, to: "/app/wizard?step=1" },
      { id: "style", label: "Set brand colors & visual style", done: Boolean(draft.paletteId && draft.styleId), to: "/app/wizard?step=2" },
      { id: "products", label: `Shortlist at least ${MIN_PRODUCTS} products`, done: draft.productIds.length >= MIN_PRODUCTS, to: "/app/wizard?step=3" },
      {
        id: "payment",
        label: "Pay $1 StorePilot setup fee",
        done: status.paid,
        blocked: config.payments ? undefined : "Payments not connected",
        to: "/app/wizard?step=4",
      },
      {
        id: "shopify",
        label: "Connect your Shopify store",
        done: Boolean(shop?.connected),
        blocked: config.shopify ? undefined : "Shopify not connected",
        to: "/app/shopify",
      },
      {
        id: "publish",
        label: "Add your products to Shopify",
        done: publishedAll,
        blocked: !config.shopify ? "Requires Shopify" : !shop?.connected ? "Connect Shopify first" : undefined,
        to: "/app/shopify",
      },
    ];
  }, [draft, user, status, config]);

  const percent = Math.round((checklist.filter((c) => c.done).length / checklist.length) * 100);

  const value = useMemo(
    () => ({ draft, ready, saveState, update, status, refreshStatus, checklist, percent }),
    [draft, ready, saveState, update, status, refreshStatus, checklist, percent],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useStoreDraft() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useStoreDraft must be used inside StoreDraftProvider");
  return ctx;
}
