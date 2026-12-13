import { useEffect, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { CheckCircle2, Circle, Loader2, Sparkles, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Notice } from "@/components/shared";
import { useStoreDraft } from "@/context/store-draft";
import { cn } from "@/lib/utils";
import {
  cancelStoreRequest, createStoreRequest, getMyStoreRequest, OPEN_STATUSES, STATUS_LABELS, type StoreRequest,
} from "@/services/store-requests";

const STEPS: { status: StoreRequest["status"]; title: string; body: string }[] = [
  { status: "new", title: "Request received", body: "We have your brand, niche and products." },
  { status: "building", title: "We build your store", body: "We set up your Shopify store for you." },
  {
    status: "transfer_sent",
    title: "Accept the store",
    body: "Shopify emails you an ownership transfer invite. Accept it and choose a plan. The store is then yours.",
  },
  { status: "done", title: "Store is yours", body: "Connect it on this page to add your products." },
];

/** "Build my store for me": the user asks the StorePilot team to set up their Shopify store. */
export function BuildForMe() {
  const { draft } = useStoreDraft();
  const [request, setRequest] = useState<StoreRequest | null>(null);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [contact, setContact] = useState("");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    getMyStoreRequest()
      .then((r) => setRequest(r.request))
      .catch(() => undefined)
      .finally(() => setLoading(false));
  }, []);

  const hasNiche = Boolean(draft.nicheId || draft.customNiche.trim());

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      setRequest((await createStoreRequest({ contact, note })).request);
      setOpen(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not send your request.");
    } finally {
      setBusy(false);
    }
  }

  async function onCancel() {
    setBusy(true);
    setError("");
    try {
      setRequest((await cancelStoreRequest()).request);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not cancel.");
    } finally {
      setBusy(false);
    }
  }

  if (loading) return null;

  // An open or finished request: show its progress.
  if (request && (OPEN_STATUSES.includes(request.status) || request.status === "done")) {
    const current = STEPS.findIndex((s) => s.status === request.status);
    return (
      <div className="space-y-4 rounded-xl border border-brand-100 bg-brand-50/40 p-4">
        <div className="flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-brand-600" />
          <p className="flex-1 text-sm font-bold">We’re building your store</p>
          <Badge variant={request.status === "done" ? "success" : "soft"}>{STATUS_LABELS[request.status]}</Badge>
        </div>
        <ol className="space-y-3">
          {STEPS.map((s, i) => (
            <li key={s.status} className="flex gap-3 text-sm">
              {i <= current ? <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" /> : <Circle className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground/50" />}
              <div className={cn(i > current && "text-muted-foreground")}>
                <p className="font-semibold">{s.title}</p>
                <p className="text-xs leading-relaxed text-muted-foreground">{s.body}</p>
              </div>
            </li>
          ))}
        </ol>
        {request.shop && (
          <p className="text-sm">
            Your store address: <span className="font-semibold">{request.shop}</span>
          </p>
        )}
        {request.message && <Notice>{request.message}</Notice>}
        {request.status === "new" && (
          <Button variant="ghost" size="sm" onClick={onCancel} disabled={busy}>
            {busy ? <Loader2 className="animate-spin" /> : <X />} Cancel request
          </Button>
        )}
        {error && <p role="alert" className="text-sm font-medium text-destructive">{error}</p>}
      </div>
    );
  }

  return (
    <div className="space-y-3 rounded-xl border border-brand-100 bg-brand-50/40 p-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="flex-1 text-sm">
          <p className="flex items-center gap-1.5 font-semibold"><Sparkles className="h-4 w-4 text-brand-600" /> Build my store for me</p>
          <p className="text-muted-foreground">No store yet? We create your Shopify store from your plan and hand it over to you. Free.</p>
        </div>
        {!open && (
          <Button variant="gradient" onClick={() => setOpen(true)} disabled={!hasNiche}>
            Request my store
          </Button>
        )}
      </div>
      {!hasNiche && (
        <p className="text-xs text-muted-foreground">
          First <Link to="/app/wizard" className="font-semibold text-primary hover:underline">pick a niche in the store wizard</Link>, so we know what to build.
        </p>
      )}
      {open && (
        <form onSubmit={onSubmit} className="space-y-3">
          <div className="space-y-1.5">
            <Label htmlFor="bfm-contact">Phone or WhatsApp (optional)</Label>
            <Input id="bfm-contact" value={contact} onChange={(e) => setContact(e.target.value)} maxLength={120} placeholder="We’ll use your email if left empty" />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="bfm-note">Anything we should know? (optional)</Label>
            <textarea
              id="bfm-note"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              maxLength={1000}
              rows={3}
              placeholder="For example: the country you sell in, or a style you like"
              className="flex w-full rounded-lg border border-input bg-background px-3.5 py-2 text-sm shadow-sm placeholder:text-muted-foreground focus-visible:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40"
            />
          </div>
          <p className="text-xs text-muted-foreground">
            We use your brand name, niche and products from the wizard. When the store is ready, Shopify emails you an invite to take ownership. You choose and pay for your Shopify plan directly with Shopify.
          </p>
          <div className="flex gap-2">
            <Button type="submit" variant="gradient" disabled={busy}>
              {busy && <Loader2 className="animate-spin" />} Send request
            </Button>
            <Button type="button" variant="ghost" onClick={() => setOpen(false)} disabled={busy}>Cancel</Button>
          </div>
        </form>
      )}
      {request?.status === "cancelled" && !open && <p className="text-xs text-muted-foreground">Your earlier request was cancelled. You can send a new one.</p>}
      {error && <p role="alert" className="text-sm font-medium text-destructive">{error}</p>}
    </div>
  );
}
