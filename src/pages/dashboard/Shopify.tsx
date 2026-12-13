import { useEffect, useState, type FormEvent } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { CheckCircle2, ExternalLink, KeyRound, Link2, Loader2, Lock, PackagePlus, Server, ShieldCheck, Store, Unplug } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { IntegrationPill, Notice, PRICING_NOTE, ShopifySignupLink } from "@/components/shared";
import { BuildForMe } from "@/components/BuildForMe";
import { useConfig } from "@/context/auth";
import { useStoreDraft } from "@/context/store-draft";
import { EXAMPLE_PRODUCTS } from "@/data/catalog";
import {
  disconnectShopify, normalizeShopDomain, publishProducts, startShopifyConnect, SHOPIFY_ERRORS, type PublishResult,
} from "@/services/shopify";

const SETUP_STEPS = [
  { icon: KeyRound, title: "Create a Shopify app", body: "In the Shopify Dev Dashboard, create an app. Set the redirect URL to <APP_URL>/api/shopify/callback." },
  { icon: Server, title: "Add the keys to the server", body: "Set SHOPIFY_API_KEY, SHOPIFY_API_SECRET and ENCRYPTION_KEY in the server’s .env, then restart it." },
  { icon: Link2, title: "Register webhooks", body: "Point app/uninstalled and the privacy webhooks at <APP_URL>/api/shopify/webhooks." },
];

export default function ShopifyPage() {
  const config = useConfig();
  const { draft, update, status, refreshStatus } = useStoreDraft();
  const [params, setParams] = useSearchParams();
  const [input, setInput] = useState(draft.shopDomain.replace(/\.myshopify\.com$/, ""));
  const [error, setError] = useState("");
  const [busy, setBusy] = useState<"" | "connect" | "disconnect" | "publish">("");
  const [result, setResult] = useState<PublishResult | null>(null);

  const shop = status.shopify;
  const connected = Boolean(shop?.connected);
  const normalized = normalizeShopDomain(input);
  const justConnected = params.get("connected") === "1";
  const callbackError = params.get("error");

  useEffect(() => {
    if (justConnected || callbackError) refreshStatus();
  }, [justConnected, callbackError, refreshStatus]);

  useEffect(() => {
    if (!input && draft.shopDomain) setInput(draft.shopDomain.replace(/\.myshopify\.com$/, ""));
  }, [draft.shopDomain, input]);

  function onConnect(e: FormEvent) {
    e.preventDefault();
    setError("");
    if (!normalized) return setError("Enter a valid store handle, e.g. my-store or my-store.myshopify.com");
    update({ shopDomain: normalized });
    setBusy("connect");
    startShopifyConnect(normalized);
  }

  async function onDisconnect() {
    setBusy("disconnect");
    setError("");
    try {
      await disconnectShopify();
      setParams({});
      await refreshStatus();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not disconnect.");
    } finally {
      setBusy("");
    }
  }

  async function onPublish() {
    setBusy("publish");
    setError("");
    setResult(null);
    try {
      setResult(await publishProducts());
    } catch (e) {
      setError(e instanceof Error ? e.message : "Publishing failed.");
    } finally {
      await refreshStatus();
      setBusy("");
    }
  }

  const selected = EXAMPLE_PRODUCTS.filter((p) => draft.productIds.includes(p.id));
  const published = new Set(shop?.publishedProductIds ?? []);
  const remaining = selected.filter((p) => !published.has(p.id));

  return (
    <div className="space-y-8 animate-fade-up">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-sm font-semibold text-primary">Shopify connection</p>
          <h1 className="mt-1 text-3xl font-extrabold">{connected ? "Your Shopify store" : "Connect your Shopify store"}</h1>
          <p className="mt-1 text-muted-foreground">Publishing your products requires a secure connection to your own store.</p>
        </div>
        <IntegrationPill k="shopify" />
      </div>

      {justConnected && connected && <Notice>Shopify connected successfully.</Notice>}
      {callbackError && <Notice tone="warn">{SHOPIFY_ERRORS[callbackError] ?? "Shopify connection failed. Please try again."}</Notice>}

      <div className="grid gap-6 lg:grid-cols-[1.25fr_1fr]">
        <Card>
          <CardHeader>
            <div className="flex items-center gap-3">
              <span className="grid h-11 w-11 place-items-center rounded-xl bg-emerald-50 text-emerald-600"><Store className="h-5 w-5" /></span>
              <div>
                <CardTitle>Store connection</CardTitle>
                <CardDescription>
                  Status:{" "}
                  {connected ? <span className="font-semibold text-emerald-700">Connected to {shop?.shop}</span> : <span className="font-semibold text-amber-700">Not connected</span>}
                </CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-5">
            {connected ? (
              <>
                <div className="flex flex-wrap items-center gap-3 rounded-xl border border-emerald-200 bg-emerald-50/60 p-4 text-sm">
                  <CheckCircle2 className="h-5 w-5 text-emerald-600" />
                  <span className="font-semibold">{shop?.shop}</span>
                  {shop?.scope && <code className="rounded bg-white px-1.5 py-0.5 text-xs">{shop.scope}</code>}
                  <Button variant="outline" size="sm" className="ml-auto" onClick={onDisconnect} disabled={busy !== ""}>
                    {busy === "disconnect" ? <Loader2 className="animate-spin" /> : <Unplug />} Disconnect
                  </Button>
                </div>

                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-3">
                    <p className="text-sm font-semibold">Products to add ({selected.length})</p>
                  </div>
                  {selected.length === 0 ? (
                    <p className="text-sm text-muted-foreground">
                      No products shortlisted yet. <Link to="/app/wizard?step=3" className="font-semibold text-primary hover:underline">Pick products</Link>
                    </p>
                  ) : (
                    <ul className="divide-y rounded-xl border">
                      {selected.map((p) => (
                        <li key={p.id} className="flex items-center gap-3 px-4 py-2.5 text-sm">
                          <span className="text-xl">{p.emoji}</span>
                          <span className="flex-1">{p.name}</span>
                          <span className="text-muted-foreground">${p.suggestedPrice}</span>
                          {published.has(p.id) ? <Badge variant="success">In Shopify</Badge> : <Badge variant="secondary">Pending</Badge>}
                        </li>
                      ))}
                    </ul>
                  )}
                  <Button variant="gradient" size="lg" className="w-full" onClick={onPublish} disabled={busy !== "" || remaining.length === 0}>
                    {busy === "publish" ? <Loader2 className="animate-spin" /> : <PackagePlus />}
                    {remaining.length ? `Add ${remaining.length} product${remaining.length > 1 ? "s" : ""} to Shopify as drafts` : "All products added"}
                  </Button>
                  <p className="text-xs text-muted-foreground">
                    Products are created as <strong>drafts</strong> with your suggested prices. Add images, descriptions and a supplier in Shopify before making them active.
                  </p>
                  {result && (
                    <Notice tone={result.errors.length ? "warn" : "info"}>
                      Added {result.created.length} product{result.created.length === 1 ? "" : "s"}.
                      {result.errors.length > 0 && ` ${result.errors.length} failed: ${result.errors.map((e) => e.message).join("; ")}`}
                    </Notice>
                  )}
                </div>
              </>
            ) : (
              <>
                <form onSubmit={onConnect} className="space-y-3" noValidate>
                  <Label htmlFor="shop">Your Shopify store address</Label>
                  <div className="flex flex-col gap-2 sm:flex-row">
                    <div className="flex flex-1 items-center rounded-lg border border-input bg-background shadow-sm focus-within:border-primary focus-within:ring-2 focus-within:ring-ring/40">
                      <Input id="shop" value={input} onChange={(e) => setInput(e.target.value)} placeholder="my-store" className="border-0 shadow-none focus-visible:ring-0" autoComplete="off" />
                      <span className="pr-3.5 text-sm text-muted-foreground">.myshopify.com</span>
                    </div>
                    <Button type="submit" variant="gradient" disabled={!input.trim() || !config.shopify || busy !== ""}>
                      {busy === "connect" ? <Loader2 className="animate-spin" /> : <Link2 />} Connect Shopify
                    </Button>
                  </div>
                  {input && normalized && <p className="text-xs text-muted-foreground">Will connect to <span className="font-semibold text-foreground">{normalized}</span></p>}
                </form>
                <BuildForMe />
                <div className="flex flex-col gap-3 rounded-xl border border-dashed p-4 sm:flex-row sm:items-center">
                  <div className="flex-1 text-sm">
                    <p className="font-semibold">Prefer to do it yourself?</p>
                    <p className="text-muted-foreground">Start a trial directly with Shopify, then connect it here.</p>
                  </div>
                  <Button asChild variant="outline"><ShopifySignupLink>Create your Shopify store</ShopifySignupLink></Button>
                </div>
                {!config.shopify && (
                  <Notice tone="warn">Shopify isn’t configured on the server yet, so a store can’t be connected. The developer steps are on the right.</Notice>
                )}
                <div className="flex items-start gap-3 rounded-xl bg-brand-50/60 p-4 text-sm">
                  <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-brand-600" />
                  <p className="text-brand-900">You’ll approve access on Shopify’s own page. StorePilot never asks for your Shopify password, stores its access token encrypted, and you can remove access at any time.</p>
                </div>
              </>
            )}
            {error && <p role="alert" className="text-sm font-medium text-destructive">{error}</p>}
          </CardContent>
        </Card>

        <div className="space-y-6">
          {!config.shopify && (
            <Card>
              <CardHeader className="pb-4">
                <div className="flex items-center gap-2"><CardTitle className="text-base">Developer setup</CardTitle><Badge variant="warning">Required</Badge></div>
                <CardDescription>What’s needed to turn the connection on.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {SETUP_STEPS.map((s, i) => (
                  <div key={s.title} className="flex gap-3">
                    <span className="relative grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-secondary text-brand-600">
                      <s.icon className="h-4 w-4" />
                      <span className="absolute -right-1.5 -top-1.5 grid h-4 w-4 place-items-center rounded-full bg-primary text-[10px] font-bold text-white">{i + 1}</span>
                    </span>
                    <div>
                      <p className="text-sm font-bold">{s.title}</p>
                      <p className="text-xs leading-relaxed text-muted-foreground">{s.body}</p>
                    </div>
                  </div>
                ))}
                <a href="https://shopify.dev/docs/apps/build/authentication-authorization" target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-sm font-semibold text-primary hover:underline">
                  Shopify auth docs <ExternalLink className="h-3.5 w-3.5" />
                </a>
              </CardContent>
            </Card>
          )}

          <Card>
            <CardHeader className="pb-3"><CardTitle className="text-base">What StorePilot does in Shopify</CardTitle></CardHeader>
            <CardContent className="space-y-2.5">
              <div className="flex items-center gap-3 rounded-xl border px-3 py-2.5 text-sm">
                {connected ? <CheckCircle2 className="h-4 w-4 text-emerald-500" /> : <Lock className="h-4 w-4 text-amber-500" />}
                Create your shortlisted products as drafts
              </div>
              <div className="flex items-center gap-3 rounded-xl border px-3 py-2.5 text-sm text-muted-foreground">
                <Lock className="h-4 w-4" /> Apply theme colors & style <Badge variant="secondary" className="ml-auto">Coming next</Badge>
              </div>
              <p className="pt-2 text-xs leading-relaxed text-muted-foreground">{PRICING_NOTE}</p>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
