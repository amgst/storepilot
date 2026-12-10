import { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  ArrowLeft, ArrowRight, Check, CreditCard, Loader2, Package, Palette as PaletteIcon, RefreshCw, Rocket, Sparkles, Target, Wand2, Lightbulb,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { IntegrationPill, Notice, FEE_DISCLAIMER } from "@/components/shared";
import { StorefrontPreview } from "@/components/StorefrontPreview";
import { MIN_PRODUCTS, useStoreDraft, type StoreDraft } from "@/context/store-draft";
import { useConfig } from "@/context/auth";
import { EXAMPLE_PRODUCTS, NICHES, PALETTES, STYLES } from "@/data/catalog";
import { generateBrandNamesWithAI, templateBrandNames } from "@/services/brand";
import { startSetupCheckout } from "@/services/checkout";
import { cn } from "@/lib/utils";

const STEPS = [
  { title: "Niche", icon: Target },
  { title: "Brand name", icon: Wand2 },
  { title: "Style", icon: PaletteIcon },
  { title: "Products", icon: Package },
  { title: "Review", icon: Rocket },
];

type StepProps = { draft: StoreDraft; update: (p: Partial<StoreDraft>) => void };

/* ---------- Step 1: Niche ---------- */
function NicheStep({ draft, update }: StepProps) {
  return (
    <div className="space-y-6">
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {NICHES.map((n) => {
          const active = draft.nicheId === n.id;
          return (
            <button
              key={n.id}
              type="button"
              onClick={() => update({ nicheId: n.id, customNiche: "", productIds: active ? draft.productIds : [] })}
              className={cn(
                "group relative rounded-2xl border bg-white p-4 text-left transition-all hover:-translate-y-0.5 hover:shadow-lg",
                active ? "border-brand-400 ring-2 ring-brand-200" : "hover:border-brand-200",
              )}
              aria-pressed={active}
            >
              {active && <span className="absolute right-3 top-3 grid h-5 w-5 place-items-center rounded-full bg-primary text-white"><Check className="h-3 w-3" /></span>}
              <span className={cn("grid h-10 w-10 place-items-center rounded-xl transition-colors", active ? "bg-primary text-white" : "bg-secondary text-brand-600 group-hover:bg-brand-50")}>
                <n.icon className="h-5 w-5" />
              </span>
              <p className="mt-3 font-bold">{n.name}</p>
              <p className="mt-0.5 text-xs text-muted-foreground">{n.blurb}</p>
            </button>
          );
        })}
      </div>
      {draft.nicheId && (
        <Notice className="animate-fade-up">
          <span className="font-semibold">Planning note:</span> {NICHES.find((n) => n.id === draft.nicheId)?.notes} <span className="opacity-70">(General guidance, not live market data.)</span>
        </Notice>
      )}
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="custom">Or describe your own niche</Label>
          <Input id="custom" placeholder="e.g. Minimalist camping gear" value={draft.customNiche} onChange={(e) => update({ customNiche: e.target.value, nicheId: e.target.value ? null : draft.nicheId })} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="aud">Target audience <span className="font-normal text-muted-foreground">(optional)</span></Label>
          <Input id="aud" placeholder="e.g. Busy professionals aged 25–40" value={draft.audience} onChange={(e) => update({ audience: e.target.value })} />
        </div>
      </div>
    </div>
  );
}

/* ---------- Step 2: Brand name ---------- */
const TONES = [
  { id: "modern", label: "Modern" },
  { id: "premium", label: "Premium" },
  { id: "playful", label: "Playful" },
  { id: "natural", label: "Natural" },
];

function BrandStep({ draft, update }: StepProps) {
  const niche = NICHES.find((n) => n.id === draft.nicheId);
  const keywords = niche?.keywords ?? draft.customNiche.toLowerCase().split(/[^a-z]+/).filter((w) => w.length > 2);
  const [seed, setSeed] = useState(1);
  const [source, setSource] = useState<"template" | "ai">("template");
  const [aiNames, setAiNames] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const aiOn = useConfig().ai;

  const templateNames = useMemo(
    () => templateBrandNames(keywords.length ? keywords : ["shop", "store"], draft.tone, seed, draft.audience),
    [keywords.join(","), draft.tone, seed, draft.audience],
  );
  const names = source === "ai" ? aiNames : templateNames;

  async function runAI() {
    setError("");
    setLoading(true);
    try {
      const result = await generateBrandNamesWithAI({ niche: niche?.name ?? draft.customNiche, keywords, tone: draft.tone, audience: draft.audience || undefined });
      setAiNames(result);
      setSource("ai");
    } catch (e) {
      setError(e instanceof Error ? e.message : "AI request failed.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <Label>Brand tone</Label>
        <div className="flex flex-wrap gap-2">
          {TONES.map((t) => (
            <button key={t.id} type="button" onClick={() => { update({ tone: t.id }); setSource("template"); }}
              className={cn("rounded-full border px-4 py-1.5 text-sm font-semibold transition-all", draft.tone === t.id ? "border-primary bg-primary text-white shadow-md shadow-brand-500/20" : "bg-white hover:border-brand-200")}>
              {t.label}
            </button>
          ))}
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <Button type="button" variant="gradient" onClick={runAI} disabled={!aiOn || loading} title={aiOn ? "" : "Connect an AI provider to enable"}>
          {loading ? <Loader2 className="animate-spin" /> : <Sparkles />} Generate with AI
        </Button>
        <Button type="button" variant="outline" onClick={() => { setSource("template"); setSeed((s) => s + 1); }}>
          <RefreshCw /> Shuffle template ideas
        </Button>
        <IntegrationPill k="ai" className="ml-auto" />
      </div>
      {!aiOn && (
        <Notice tone="warn">
          AI generation isn’t connected, so the ideas below come from an offline template generator (keyword + suffix rules) — not AI. Add <code className="rounded bg-white/70 px-1">ANTHROPIC_API_KEY</code> on the server to enable it.
        </Notice>
      )}
      {error && <p role="alert" className="text-sm font-medium text-destructive">{error}</p>}

      <div>
        <div className="mb-3 flex items-center gap-2">
          <p className="text-sm font-semibold">Suggestions</p>
          <Badge variant={source === "ai" ? "success" : "secondary"}>{source === "ai" ? "AI-generated" : "Template-based"}</Badge>
        </div>
        <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
          {names.map((n, i) => {
            const active = draft.brandName === n;
            return (
              <button key={n} type="button" onClick={() => update({ brandName: n })} style={{ animationDelay: `${i * 40}ms` }}
                className={cn("animate-fade-up rounded-xl border bg-white px-4 py-3.5 text-left font-bold transition-all hover:-translate-y-0.5 hover:shadow-md", active ? "border-brand-400 ring-2 ring-brand-200" : "hover:border-brand-200")}>
                <span className="flex items-center justify-between gap-2">{n}{active && <Check className="h-4 w-4 text-primary" />}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="max-w-md space-y-2">
        <Label htmlFor="brand">Brand name</Label>
        <Input id="brand" value={draft.brandName} onChange={(e) => update({ brandName: e.target.value })} placeholder="Type your own or pick one above" maxLength={40} />
        <p className="text-xs text-muted-foreground">Check trademark and domain availability yourself before you commit — StorePilot doesn’t verify this.</p>
      </div>
    </div>
  );
}

/* ---------- Step 3: Style ---------- */
function StyleStep({ draft, update }: StepProps) {
  return (
    <div className="grid gap-8 xl:grid-cols-[1.2fr_1fr]">
      <div className="space-y-7">
        <div>
          <p className="mb-3 text-sm font-semibold">Brand colors</p>
          <div className="grid gap-3 sm:grid-cols-2">
            {PALETTES.map((p) => {
              const active = draft.paletteId === p.id;
              return (
                <button key={p.id} type="button" onClick={() => update({ paletteId: p.id })} aria-pressed={active}
                  className={cn("rounded-2xl border bg-white p-3 text-left transition-all hover:shadow-md", active ? "border-brand-400 ring-2 ring-brand-200" : "hover:border-brand-200")}>
                  <div className="flex h-12 overflow-hidden rounded-lg">
                    {p.colors.map((c) => <span key={c} className="flex-1" style={{ background: c }} />)}
                  </div>
                  <div className="mt-2.5 flex items-center justify-between text-sm font-semibold">{p.name}{active && <Check className="h-4 w-4 text-primary" />}</div>
                </button>
              );
            })}
          </div>
        </div>
        <div>
          <p className="mb-3 text-sm font-semibold">Visual style</p>
          <div className="grid gap-3 sm:grid-cols-2">
            {STYLES.map((s) => {
              const active = draft.styleId === s.id;
              return (
                <button key={s.id} type="button" onClick={() => update({ styleId: s.id })} aria-pressed={active}
                  className={cn("rounded-2xl border bg-white p-4 text-left transition-all hover:shadow-md", active ? "border-brand-400 ring-2 ring-brand-200" : "hover:border-brand-200")}>
                  <p className="text-lg font-bold" style={{ fontFamily: s.font }}>Aa {s.name}</p>
                  <p className="mt-1 text-xs text-muted-foreground">{s.description}</p>
                </button>
              );
            })}
          </div>
        </div>
      </div>
      <div className="xl:sticky xl:top-6 xl:self-start">
        <p className="mb-3 text-sm font-semibold">Live preview</p>
        <StorefrontPreview draft={draft} />
        <p className="mt-2 text-xs text-muted-foreground">Preview only — your final Shopify theme is applied after connecting.</p>
      </div>
    </div>
  );
}

/* ---------- Step 4: Products ---------- */
function ProductsStep({ draft, update }: StepProps) {
  const [filter, setFilter] = useState<string>(draft.nicheId ?? "all");
  const list = filter === "all" ? EXAMPLE_PRODUCTS : EXAMPLE_PRODUCTS.filter((p) => p.niche === filter);
  const selected = EXAMPLE_PRODUCTS.filter((p) => draft.productIds.includes(p.id));
  const avgMargin = selected.length ? Math.round((selected.reduce((s, p) => s + (p.suggestedPrice - p.estCost) / p.suggestedPrice, 0) / selected.length) * 100) : 0;
  const toggle = (id: string) => update({ productIds: draft.productIds.includes(id) ? draft.productIds.filter((x) => x !== id) : [...draft.productIds, id] });

  return (
    <div className="space-y-5">
      <Notice tone="warn">
        These are <strong>example products</strong> with estimated costs to help you plan — not live supplier listings. Real products, costs and stock appear once a supplier integration is connected.
      </Notice>
      <div className="flex flex-wrap gap-2">
        {[{ id: "all", name: "All" }, ...NICHES].map((n) => (
          <button key={n.id} type="button" onClick={() => setFilter(n.id)}
            className={cn("rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-all", filter === n.id ? "border-primary bg-primary text-white" : "bg-white hover:border-brand-200")}>
            {n.name}
          </button>
        ))}
      </div>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {list.map((p) => {
          const active = draft.productIds.includes(p.id);
          const margin = Math.round(((p.suggestedPrice - p.estCost) / p.suggestedPrice) * 100);
          return (
            <button key={p.id} type="button" onClick={() => toggle(p.id)} aria-pressed={active}
              className={cn("flex items-center gap-4 rounded-2xl border bg-white p-4 text-left transition-all hover:-translate-y-0.5 hover:shadow-md", active ? "border-brand-400 ring-2 ring-brand-200" : "hover:border-brand-200")}>
              <span className="grid h-14 w-14 shrink-0 place-items-center rounded-xl bg-secondary text-2xl">{p.emoji}</span>
              <span className="min-w-0 flex-1">
                <span className="line-clamp-2 text-sm font-bold">{p.name}</span>
                <span className="mt-1 block text-xs text-muted-foreground">Est. cost ${p.estCost} · Sell ${p.suggestedPrice}</span>
                <span className="mt-0.5 block text-xs font-semibold text-emerald-600">~{margin}% est. margin</span>
              </span>
              <span className={cn("grid h-6 w-6 shrink-0 place-items-center rounded-full border transition-all", active ? "border-primary bg-primary text-white" : "")}>
                {active && <Check className="h-3.5 w-3.5" />}
              </span>
            </button>
          );
        })}
      </div>
      <div className="sticky bottom-4 z-10 flex flex-wrap items-center justify-between gap-3 rounded-2xl border bg-white/90 p-4 shadow-lg backdrop-blur">
        <p className="text-sm"><span className="font-bold">{selected.length}</span> selected {selected.length < MIN_PRODUCTS && <span className="text-muted-foreground">· pick at least {MIN_PRODUCTS}</span>}</p>
        {selected.length > 0 && <p className="text-sm text-muted-foreground">Avg. est. margin <span className="font-bold text-emerald-600">{avgMargin}%</span> <span className="text-xs">(before fees, shipping & ads)</span></p>}
      </div>
    </div>
  );
}

/* ---------- Step 5: Review ---------- */
function ReviewStep({ draft }: StepProps) {
  const { status, refreshStatus } = useStoreDraft();
  const [params] = useSearchParams();
  const checkout = params.get("checkout");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const payOn = useConfig().payments;

  // Returning from Stripe: re-check payment (the server also confirms with Stripe directly).
  useEffect(() => {
    if (checkout === "success") refreshStatus();
  }, [checkout, refreshStatus]);
  const niche = NICHES.find((n) => n.id === draft.nicheId)?.name ?? draft.customNiche;
  const rows = [
    { label: "Niche", value: niche || "—", step: 0 },
    { label: "Audience", value: draft.audience || "—", step: 0 },
    { label: "Brand name", value: draft.brandName || "—", step: 1 },
    { label: "Colors", value: PALETTES.find((p) => p.id === draft.paletteId)?.name ?? "—", step: 2 },
    { label: "Visual style", value: STYLES.find((s) => s.id === draft.styleId)?.name ?? "—", step: 2 },
    { label: "Products", value: `${draft.productIds.length} shortlisted`, step: 3 },
  ];

  async function pay() {
    setError("");
    setLoading(true);
    try {
      await startSetupCheckout();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Checkout failed.");
      setLoading(false);
    }
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[1.2fr_1fr]">
      <Card>
        <CardHeader><CardTitle>Store summary</CardTitle><CardDescription>Jump back to any step to make changes.</CardDescription></CardHeader>
        <CardContent>
          <dl className="divide-y">
            {rows.map((r) => (
              <div key={r.label} className="flex items-center justify-between gap-4 py-3 text-sm">
                <dt className="text-muted-foreground">{r.label}</dt>
                <dd className="flex items-center gap-3 text-right font-semibold">
                  {r.value}
                  <Link to={`/app/wizard?step=${r.step}`} className="text-xs font-semibold text-primary hover:underline">Edit</Link>
                </dd>
              </div>
            ))}
          </dl>
          <div className="mt-5"><StorefrontPreview draft={draft} /></div>
        </CardContent>
      </Card>

      <div className="space-y-6">
        <Card className="overflow-hidden">
          <div className="bg-[linear-gradient(120deg,#1e2c70,#2742e0_55%,#0f8f72)] p-6 text-white">
            <Badge className="border-white/20 bg-white/15 text-white">Introductory offer</Badge>
            <p className="mt-3 text-sm text-white/75">StorePilot AI setup fee</p>
            <p className="text-4xl font-extrabold">$1.00 <span className="text-base font-medium text-white/70">one-time</span></p>
          </div>
          <CardContent className="space-y-4 p-6">
            <p className="text-xs leading-relaxed text-muted-foreground">{FEE_DISCLAIMER}</p>
            {status.paid ? (
              <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3.5 text-sm font-semibold text-emerald-700">
                <Check className="h-4 w-4" /> Setup fee paid — thank you!
              </div>
            ) : (
              <>
                <Button className="w-full" size="lg" variant="gradient" onClick={pay} disabled={!payOn || loading}>
                  {loading ? <Loader2 className="animate-spin" /> : <CreditCard />} Pay $1 setup fee
                </Button>
                {checkout === "success" && <Notice>Payment received by Stripe — confirming… refresh in a few seconds if this doesn’t update.</Notice>}
                {checkout === "cancelled" && <Notice tone="warn">Checkout was cancelled. You haven’t been charged.</Notice>}
                <IntegrationPill k="payments" />
                {!payOn && <Notice tone="warn">Payments aren’t connected, so no charge can be made yet. Add Stripe keys on the server to enable checkout.</Notice>}
              </>
            )}
            {error && <p role="alert" className="text-sm font-medium text-destructive">{error}</p>}
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex items-start gap-4 p-6">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-brand-50 text-brand-600"><Lightbulb className="h-5 w-5" /></span>
            <div>
              <p className="font-bold">Next: connect Shopify</p>
              <p className="mt-1 text-sm text-muted-foreground">Your theme and products can only be published after you connect your Shopify store.</p>
              <Button asChild variant="outline" className="mt-4"><Link to="/app/shopify">Go to Shopify connection <ArrowRight /></Link></Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

/* ---------- Wizard shell ---------- */
export default function Wizard() {
  const { draft, update } = useStoreDraft();
  const [params, setParams] = useSearchParams();
  const urlStep = Number(params.get("step"));
  const step = Number.isInteger(urlStep) && urlStep >= 0 && urlStep < STEPS.length && params.has("step") ? urlStep : draft.step;

  useEffect(() => {
    if (step !== draft.step) update({ step });
  }, [step, draft.step, update]);

  const go = (s: number) => {
    setParams({ step: String(s) });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const canProceed = [
    Boolean(draft.nicheId || draft.customNiche.trim().length > 2),
    draft.brandName.trim().length > 1,
    Boolean(draft.paletteId && draft.styleId),
    draft.productIds.length >= MIN_PRODUCTS,
    true,
  ][step];

  const hints = ["Choose a niche or describe your own to continue.", "Pick or type a brand name to continue.", "Choose both a palette and a visual style.", `Select at least ${MIN_PRODUCTS} products.`, ""];
  const furthest = [0, 1, 2, 3].findIndex((i) => ![Boolean(draft.nicheId || draft.customNiche.trim().length > 2), draft.brandName.trim().length > 1, Boolean(draft.paletteId && draft.styleId), draft.productIds.length >= MIN_PRODUCTS][i]);
  const maxReachable = furthest === -1 ? 4 : furthest;

  const props = { draft, update };
  const descriptions = [
    "What will your store sell, and to whom?",
    "Find a name that fits your niche and tone.",
    "Set the colors and look of your storefront.",
    "Build your starter catalog.",
    "Check everything before you connect Shopify.",
  ];

  return (
    <div className="space-y-8">
      <div>
        <p className="text-sm font-semibold text-primary">Store creation wizard</p>
        <h1 className="mt-1 text-3xl font-extrabold">{STEPS[step].title}</h1>
        <p className="mt-1 text-muted-foreground">{descriptions[step]}</p>
      </div>

      {/* Stepper */}
      <ol className="grid grid-cols-5 gap-2" aria-label="Wizard steps">
        {STEPS.map((s, i) => {
          const done = i < step;
          const current = i === step;
          const reachable = i <= maxReachable;
          return (
            <li key={s.title}>
              <button type="button" disabled={!reachable} onClick={() => go(i)} aria-current={current ? "step" : undefined}
                className="group w-full text-left disabled:cursor-not-allowed">
                <div className={cn("h-1.5 rounded-full transition-all duration-500", done || current ? "bg-[linear-gradient(90deg,#2742e0,#14c99a)]" : "bg-border")} />
                <div className="mt-2.5 flex items-center gap-2">
                  <span className={cn("grid h-7 w-7 shrink-0 place-items-center rounded-lg text-xs font-bold transition-all",
                    current ? "bg-primary text-white shadow-md shadow-brand-500/30" : done ? "bg-emerald-50 text-emerald-600" : "bg-secondary text-muted-foreground")}>
                    {done ? <Check className="h-3.5 w-3.5" /> : <s.icon className="h-3.5 w-3.5" />}
                  </span>
                  <span className={cn("hidden text-sm font-semibold md:block", current ? "text-foreground" : "text-muted-foreground")}>{s.title}</span>
                </div>
              </button>
            </li>
          );
        })}
      </ol>

      <div key={step} className="animate-fade-up">
        {step === 0 && <NicheStep {...props} />}
        {step === 1 && <BrandStep {...props} />}
        {step === 2 && <StyleStep {...props} />}
        {step === 3 && <ProductsStep {...props} />}
        {step === 4 && <ReviewStep {...props} />}
      </div>

      <div className="flex flex-col-reverse items-stretch justify-between gap-3 border-t pt-6 sm:flex-row sm:items-center">
        <Button variant="ghost" onClick={() => go(step - 1)} disabled={step === 0}><ArrowLeft /> Back</Button>
        <div className="flex flex-col items-stretch gap-2 sm:flex-row sm:items-center">
          {!canProceed && <p className="text-sm text-muted-foreground">{hints[step]}</p>}
          {step < STEPS.length - 1 ? (
            <Button variant="gradient" size="lg" onClick={() => go(step + 1)} disabled={!canProceed}>Continue <ArrowRight /></Button>
          ) : (
            <Button asChild variant="gradient" size="lg"><Link to="/app">Back to overview <ArrowRight /></Link></Button>
          )}
        </div>
      </div>
    </div>
  );
}
