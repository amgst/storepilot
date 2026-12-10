import { Link } from "react-router-dom";
import { ArrowRight, CheckCircle2, Circle, Lock, Sparkles, Store, CreditCard } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { IntegrationPill, Notice, FEE_DISCLAIMER } from "@/components/shared";
import { StorefrontPreview } from "@/components/StorefrontPreview";
import { useAuth, useConfig } from "@/context/auth";
import { useStoreDraft } from "@/context/store-draft";
import { NICHES, PALETTES, STYLES } from "@/data/catalog";

export default function Overview() {
  const { user } = useAuth();
  const config = useConfig();
  const { draft, checklist, percent } = useStoreDraft();
  const next = checklist.find((c) => !c.done && !c.blocked) ?? checklist.find((c) => !c.done);
  const niche = NICHES.find((n) => n.id === draft.nicheId)?.name ?? (draft.customNiche || "—");
  const firstName = user?.name.split(" ")[0] ?? "there";

  return (
    <div className="space-y-8 animate-fade-up">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-sm font-semibold text-primary">Dashboard</p>
          <h1 className="mt-1 text-3xl font-extrabold sm:text-4xl">Welcome, {firstName} 👋</h1>
          <p className="mt-2 text-muted-foreground">Here’s where your store setup stands.</p>
        </div>
        {next && (
          <Button asChild variant="gradient" size="lg">
            <Link to={next.to}>{next.blocked ? "Review next step" : "Continue setup"} <ArrowRight /></Link>
          </Button>
        )}
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        <Card>
          <CardHeader className="pb-4">
            <div className="flex items-center justify-between">
              <CardTitle>Store setup progress</CardTitle>
              <span className="text-2xl font-extrabold text-primary">{percent}%</span>
            </div>
            <Progress value={percent} className="mt-3" />
          </CardHeader>
          <CardContent>
            <ul className="divide-y">
              {checklist.map((c) => (
                <li key={c.id}>
                  <Link to={c.to} className="group flex items-center gap-3 py-3 text-sm">
                    {c.done ? (
                      <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-500" />
                    ) : c.blocked ? (
                      <Lock className="h-5 w-5 shrink-0 text-amber-500" />
                    ) : (
                      <Circle className="h-5 w-5 shrink-0 text-muted-foreground/50" />
                    )}
                    <span className={c.done ? "text-muted-foreground line-through decoration-muted-foreground/40" : "font-medium"}>{c.label}</span>
                    {c.blocked && !c.done && <Badge variant="warning" className="ml-auto">{c.blocked}</Badge>}
                    {!c.blocked && !c.done && <ArrowRight className="ml-auto h-4 w-4 text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100" />}
                  </Link>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>

        <div className="space-y-6">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base">Storefront preview</CardTitle>
              <CardDescription>Updates as you make choices in the wizard.</CardDescription>
            </CardHeader>
            <CardContent><StorefrontPreview draft={draft} /></CardContent>
          </Card>
        </div>
      </div>

      <div className="grid gap-6 md:grid-cols-3">
        <Card>
          <CardContent className="space-y-1 p-6">
            <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Store draft</p>
            <p className="text-xl font-extrabold">{draft.brandName || "Unnamed store"}</p>
            <p className="text-sm text-muted-foreground">Niche: {niche}</p>
            <p className="text-sm text-muted-foreground">
              Style: {STYLES.find((s) => s.id === draft.styleId)?.name ?? "—"} · {PALETTES.find((p) => p.id === draft.paletteId)?.name ?? "—"}
            </p>
            <p className="text-sm text-muted-foreground">Products shortlisted: {draft.productIds.length}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="space-y-3 p-6">
            <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Integrations</p>
            <div className="flex flex-col items-start gap-2">
              <IntegrationPill k="ai" />
              <IntegrationPill k="shopify" />
              <IntegrationPill k="payments" />
            </div>
          </CardContent>
        </Card>
        <Card className="bg-gradient-to-br from-brand-600 to-brand-800 text-white">
          <CardContent className="flex h-full flex-col p-6">
            <Store className="h-6 w-6 text-mint-400" />
            <p className="mt-3 text-lg font-bold">Connect Shopify</p>
            <p className="mt-1 flex-1 text-sm text-white/75">Link your Shopify store to publish your theme and products.</p>
            <Button asChild variant="secondary" className="mt-4 w-fit"><Link to="/app/shopify">Open connection <ArrowRight /></Link></Button>
          </CardContent>
        </Card>
      </div>

      {(!config.ai || !config.payments) && (
        <div className="grid gap-4 md:grid-cols-2">
          {!config.ai && (
            <Notice tone="warn"><span className="inline-flex items-center gap-1 font-semibold"><Sparkles className="h-3.5 w-3.5" /> AI isn’t connected.</span> Brand-name suggestions use offline templates and are labelled as such. Add ANTHROPIC_API_KEY on the server to enable it.</Notice>
          )}
          {!config.payments && (
            <Notice tone="warn"><span className="inline-flex items-center gap-1 font-semibold"><CreditCard className="h-3.5 w-3.5" /> Payments aren’t connected.</span> No charge can be made yet. {FEE_DISCLAIMER}</Notice>
          )}
        </div>
      )}
    </div>
  );
}
