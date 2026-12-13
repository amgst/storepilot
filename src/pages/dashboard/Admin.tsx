import { useCallback, useEffect, useState } from "react";
import { Navigate } from "react-router-dom";
import { Loader2, RefreshCw, Save } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Notice } from "@/components/shared";
import { useAuth } from "@/context/auth";
import { EXAMPLE_PRODUCTS, NICHES, PALETTES, STYLES } from "@/data/catalog";
import {
  listStoreRequests, OPEN_STATUSES, STATUS_LABELS, updateStoreRequest, type AdminStoreRequest, type StoreRequestStatus,
} from "@/services/store-requests";

const HOW_TO = [
  "In the Shopify Partner Dashboard, open Stores and create a development store (for a client) named after the brand.",
  "Set this request to “Building” and enter the store address, so the user sees progress.",
  "Build the store: theme, colors, pages and the products listed here.",
  "In the Partner Dashboard, transfer ownership of the store to the user’s email. Then set the request to “Transfer sent”.",
  "When the user has accepted and picked a plan, set it to “Done”. Shopify pays your referral commission on the paid plan.",
];

const STATUS_OPTIONS = Object.keys(STATUS_LABELS) as StoreRequestStatus[];
const fmtDate = (s: string) => new Date(s).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });

function RequestCard({ req, onSaved }: { req: AdminStoreRequest; onSaved: () => void }) {
  const [status, setStatus] = useState(req.status);
  const [shop, setShop] = useState(req.shop ?? "");
  const [message, setMessage] = useState(req.message);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);

  const d = req.draft;
  const niche = d.customNiche || NICHES.find((n) => n.id === d.nicheId)?.name || d.nicheId || "—";
  const palette = PALETTES.find((p) => p.id === d.paletteId);
  const style = STYLES.find((s) => s.id === d.styleId);
  const products = EXAMPLE_PRODUCTS.filter((p) => d.productIds.includes(p.id));
  const dirty = status !== req.status || shop !== (req.shop ?? "") || message !== req.message;

  async function save() {
    setBusy(true);
    setError("");
    setSaved(false);
    try {
      await updateStoreRequest(req.id, { status, shop, message });
      setSaved(true);
      onSaved();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card>
      <CardHeader className="pb-3">
        <div className="flex flex-wrap items-start gap-3">
          <div className="min-w-0 flex-1">
            <CardTitle className="text-base">{d.brandName || "(no brand name)"} · {niche}</CardTitle>
            <CardDescription>
              {req.user.name} · <a href={`mailto:${req.user.email}`} className="text-primary hover:underline">{req.user.email}</a>
              {req.contact && <> · {req.contact}</>} · {fmtDate(req.createdAt)}
            </CardDescription>
          </div>
          <Badge variant={OPEN_STATUSES.includes(req.status) ? "warning" : req.status === "done" ? "success" : "secondary"}>{STATUS_LABELS[req.status]}</Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <dl className="grid gap-x-6 gap-y-2 text-sm sm:grid-cols-2">
          <div><dt className="text-xs text-muted-foreground">Audience</dt><dd>{d.audience || "—"}</dd></div>
          <div><dt className="text-xs text-muted-foreground">Tone</dt><dd className="capitalize">{d.tone || "—"}</dd></div>
          <div>
            <dt className="text-xs text-muted-foreground">Palette</dt>
            <dd className="flex items-center gap-2">
              {palette ? (
                <>
                  <span className="flex">{palette.colors.map((c) => <span key={c} className="h-4 w-4 border border-white first:rounded-l last:rounded-r" style={{ background: c }} title={c} />)}</span>
                  {palette.name} <span className="text-xs text-muted-foreground">{palette.colors.join(" ")}</span>
                </>
              ) : "—"}
            </dd>
          </div>
          <div><dt className="text-xs text-muted-foreground">Style</dt><dd>{style ? `${style.name} (${style.font})` : "—"}</dd></div>
        </dl>
        <div>
          <p className="text-xs text-muted-foreground">Products ({products.length})</p>
          {products.length ? (
            <ul className="mt-1 divide-y rounded-lg border text-sm">
              {products.map((p) => (
                <li key={p.id} className="flex items-center gap-2 px-3 py-1.5">
                  <span>{p.emoji}</span><span className="flex-1">{p.name}</span><span className="text-muted-foreground">${p.suggestedPrice}</span>
                </li>
              ))}
            </ul>
          ) : <p className="text-sm">None picked</p>}
        </div>
        {req.note && <div><p className="text-xs text-muted-foreground">User’s note</p><p className="whitespace-pre-wrap text-sm">{req.note}</p></div>}

        <div className="grid gap-3 border-t pt-4 sm:grid-cols-[180px_1fr]">
          <div className="space-y-1.5">
            <Label htmlFor={`st-${req.id}`}>Status</Label>
            <select
              id={`st-${req.id}`}
              value={status}
              onChange={(e) => setStatus(e.target.value as StoreRequestStatus)}
              className="flex h-11 w-full rounded-lg border border-input bg-background px-3 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40"
            >
              {STATUS_OPTIONS.map((s) => <option key={s} value={s}>{STATUS_LABELS[s]}</option>)}
            </select>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor={`shop-${req.id}`}>Store address</Label>
            <Input id={`shop-${req.id}`} value={shop} onChange={(e) => setShop(e.target.value)} placeholder="brand-name.myshopify.com" />
          </div>
          <div className="space-y-1.5 sm:col-span-2">
            <Label htmlFor={`msg-${req.id}`}>Message to the user (they see this)</Label>
            <textarea
              id={`msg-${req.id}`}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              maxLength={1000}
              rows={2}
              placeholder="For example: Your store is ready. Check your email for Shopify’s transfer invite."
              className="flex w-full rounded-lg border border-input bg-background px-3.5 py-2 text-sm shadow-sm placeholder:text-muted-foreground focus-visible:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40"
            />
          </div>
        </div>
        <div className="flex items-center gap-3">
          <Button onClick={save} disabled={busy || !dirty}>{busy ? <Loader2 className="animate-spin" /> : <Save />} Save</Button>
          {saved && !dirty && <span className="text-sm text-emerald-700">Saved</span>}
          {error && <p role="alert" className="text-sm font-medium text-destructive">{error}</p>}
        </div>
      </CardContent>
    </Card>
  );
}

export default function AdminPage() {
  const { user } = useAuth();
  const [requests, setRequests] = useState<AdminStoreRequest[] | null>(null);
  const [error, setError] = useState("");
  const [showClosed, setShowClosed] = useState(false);

  const load = useCallback(() => {
    setError("");
    listStoreRequests()
      .then((r) => setRequests(r.requests))
      .catch((e) => setError(e instanceof Error ? e.message : "Could not load requests."));
  }, []);

  useEffect(() => {
    if (user?.isAdmin) load();
  }, [user?.isAdmin, load]);

  if (!user?.isAdmin) return <Navigate to="/app" replace />;

  const open = requests?.filter((r) => OPEN_STATUSES.includes(r.status)) ?? [];
  const closed = requests?.filter((r) => !OPEN_STATUSES.includes(r.status)) ?? [];

  return (
    <div className="space-y-8 animate-fade-up">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-sm font-semibold text-primary">Admin</p>
          <h1 className="mt-1 text-3xl font-extrabold">Store requests</h1>
          <p className="mt-1 text-muted-foreground">Users who asked you to build their Shopify store.</p>
        </div>
        <Button variant="outline" onClick={load}><RefreshCw /> Refresh</Button>
      </div>

      <Card>
        <CardHeader className="pb-3"><CardTitle className="text-base">How to handle a request</CardTitle></CardHeader>
        <CardContent>
          <ol className="list-decimal space-y-1.5 pl-5 text-sm text-muted-foreground">
            {HOW_TO.map((s) => <li key={s}>{s}</li>)}
          </ol>
        </CardContent>
      </Card>

      {error && <Notice tone="warn">{error}</Notice>}
      {!requests && !error && <Loader2 className="h-6 w-6 animate-spin text-primary" aria-label="Loading" />}

      {requests && (
        <>
          <section className="space-y-4">
            <h2 className="text-lg font-bold">Open ({open.length})</h2>
            {open.length === 0 ? <p className="text-sm text-muted-foreground">No open requests.</p> : open.map((r) => <RequestCard key={r.id} req={r} onSaved={load} />)}
          </section>
          {closed.length > 0 && (
            <section className="space-y-4">
              <Button variant="ghost" onClick={() => setShowClosed((v) => !v)}>
                {showClosed ? "Hide" : "Show"} done and cancelled ({closed.length})
              </Button>
              {showClosed && closed.map((r) => <RequestCard key={r.id} req={r} onSaved={load} />)}
            </section>
          )}
        </>
      )}
    </div>
  );
}
