import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight, Check, Compass, Menu, Palette, PackageSearch, Rocket, ShieldCheck, Sparkles, Store, Wand2, X, BarChart3, Gauge,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Logo, PRICING_NOTE, ShopifySignupLink } from "@/components/shared";
import { useAuth } from "@/context/auth";
import { cn } from "@/lib/utils";

// HashRouter owns the URL hash, so in-page navigation scrolls by id instead of using #anchors.
const scrollTo = (id: string) => document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });

const NAV = [
  { id: "features", label: "Features" },
  { id: "how", label: "How it works" },
  { id: "pricing", label: "Pricing" },
  { id: "faq", label: "FAQ" },
];

function Navbar() {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header className={cn("sticky top-0 z-50 transition-all", scrolled ? "glass border-b shadow-sm" : "bg-transparent")}>
      <div className="container flex h-16 items-center justify-between">
        <Logo />
        <nav className="hidden items-center gap-1 md:flex" aria-label="Main">
          {NAV.map((n) => (
            <button key={n.id} onClick={() => scrollTo(n.id)} className="rounded-lg px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-foreground">
              {n.label}
            </button>
          ))}
        </nav>
        <div className="hidden items-center gap-2 md:flex">
          {user ? (
            <Button asChild variant="gradient">
              <Link to="/app">Open dashboard <ArrowRight /></Link>
            </Button>
          ) : (
            <>
              <Button asChild variant="ghost"><Link to="/login">Log in</Link></Button>
              <Button asChild variant="gradient"><Link to="/register">Start free <ArrowRight /></Link></Button>
            </>
          )}
        </div>
        <Button variant="ghost" size="icon" className="md:hidden" onClick={() => setOpen((o) => !o)} aria-label="Toggle menu" aria-expanded={open}>
          {open ? <X /> : <Menu />}
        </Button>
      </div>
      {open && (
        <div className="glass animate-in slide-in-from-top-2 border-b md:hidden">
          <div className="container flex flex-col gap-1 py-3">
            {NAV.map((n) => (
              <button key={n.id} onClick={() => { setOpen(false); setTimeout(() => scrollTo(n.id), 50); }} className="rounded-lg px-3 py-2.5 text-left text-sm font-medium hover:bg-accent">
                {n.label}
              </button>
            ))}
            <div className="mt-2 grid grid-cols-2 gap-2">
              {user ? (
                <Button asChild variant="gradient" className="col-span-2"><Link to="/app">Open dashboard</Link></Button>
              ) : (
                <>
                  <Button asChild variant="outline"><Link to="/login">Log in</Link></Button>
                  <Button asChild variant="gradient"><Link to="/register">Start free</Link></Button>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </header>
  );
}

function HeroMockup() {
  return (
    <div className="relative mx-auto w-full max-w-[540px] animate-fade-up delay-3">
      <div className="absolute -inset-6 -z-10 rounded-[2rem] bg-[radial-gradient(circle_at_30%_20%,rgba(90,132,251,.35),transparent_60%),radial-gradient(circle_at_80%_80%,rgba(20,201,154,.28),transparent_55%)] blur-2xl" />
      <Card className="overflow-hidden border-white/60 shadow-2xl shadow-brand-900/10">
        <div className="flex items-center gap-1.5 border-b bg-secondary/60 px-4 py-3">
          <span className="h-2.5 w-2.5 rounded-full bg-rose-300" />
          <span className="h-2.5 w-2.5 rounded-full bg-amber-300" />
          <span className="h-2.5 w-2.5 rounded-full bg-emerald-300" />
          <span className="ml-3 text-xs font-medium text-muted-foreground">Store wizard · Step 3 of 5</span>
        </div>
        <div className="space-y-5 p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Brand</p>
              <p className="text-2xl font-extrabold">Pawly & Co</p>
            </div>
            <Badge variant="soft"><Sparkles /> Pet Accessories</Badge>
          </div>
          <div>
            <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">Palette</p>
            <div className="flex gap-2">
              {["#062a33", "#14c99a", "#d6f5ec", "#f7fffc"].map((c) => (
                <span key={c} className="h-10 flex-1 rounded-lg border" style={{ background: c }} />
              ))}
            </div>
          </div>
          <div className="grid grid-cols-3 gap-3">
            {["🛏️", "🧩", "🦮"].map((e, i) => (
              <div key={i} className="rounded-xl border bg-secondary/50 p-3 text-center">
                <div className="text-2xl">{e}</div>
                <div className="mx-auto mt-2 h-1.5 w-3/4 rounded bg-border" />
                <div className="mx-auto mt-1.5 h-1.5 w-1/2 rounded bg-border" />
              </div>
            ))}
          </div>
          <div>
            <div className="mb-1.5 flex justify-between text-xs font-semibold"><span>Setup progress</span><span className="text-primary">62%</span></div>
            <div className="h-2 overflow-hidden rounded-full bg-secondary"><div className="h-full w-[62%] rounded-full bg-[linear-gradient(90deg,#2742e0,#5a84fb,#14c99a)]" /></div>
          </div>
        </div>
      </Card>
      <div className="absolute -left-6 bottom-10 hidden animate-float rounded-xl border bg-white p-3 shadow-xl sm:block">
        <div className="flex items-center gap-2 text-xs font-semibold"><span className="grid h-7 w-7 place-items-center rounded-lg bg-emerald-50 text-emerald-600"><Check className="h-4 w-4" /></span>Niche chosen</div>
      </div>
      <div className="absolute -right-4 top-16 hidden animate-float rounded-xl border bg-white p-3 shadow-xl [animation-delay:1.5s] sm:block">
        <div className="flex items-center gap-2 text-xs font-semibold"><span className="grid h-7 w-7 place-items-center rounded-lg bg-brand-50 text-brand-600"><Palette className="h-4 w-4" /></span>Brand style set</div>
      </div>
      <p className="mt-3 text-center text-[11px] text-muted-foreground">Illustration of the in-app wizard</p>
    </div>
  );
}

const FEATURES = [
  { icon: Compass, title: "Guided niche selection", body: "Compare curated niches with planning notes, or bring your own idea and target audience." },
  { icon: Wand2, title: "Brand name generation", body: "Get name ideas tuned to your niche and tone. Connect an AI provider for richer suggestions." },
  { icon: Palette, title: "Colors & visual style", body: "Pick a palette and a design direction and preview your storefront look instantly." },
  { icon: PackageSearch, title: "Product shortlisting", body: "Build a starter catalog with estimated costs, suggested prices and margins at a glance." },
  { icon: Gauge, title: "Setup progress tracking", body: "A clear checklist shows exactly what’s done and what still needs your attention." },
  { icon: Store, title: "Shopify connection", body: "Securely connect your own Shopify store via official OAuth when you’re ready to publish." },
];

const STEPS = [
  { icon: Compass, title: "Pick your niche", body: "Choose a market and describe who you’re selling to." },
  { icon: Sparkles, title: "Shape your brand", body: "Generate a name, then lock in colors and visual style." },
  { icon: PackageSearch, title: "Shortlist products", body: "Select starter products and review your margins." },
  { icon: Rocket, title: "Connect & launch", body: "Link your Shopify store and push your setup live." },
];

const PLANS = [
  {
    name: "StorePilot AI",
    price: "$0",
    cadence: "free",
    badge: "No fees",
    highlight: true,
    description: "Everything you need to plan and set up your store.",
    features: ["Full store creation wizard", "Niche & audience planning", "Brand name ideas", "Colors & visual style", "Starter product shortlist", "Shopify connection & product drafts"],
  },
  {
    name: "Your Shopify plan",
    price: "From Shopify",
    cadence: "",
    description: "Your store runs on your own Shopify account, bought directly from Shopify.",
    features: ["Start with Shopify’s free trial", "Pick any Shopify plan", "Billed by Shopify, not by us", "Cancel or change plans in Shopify", "You own the store and its data"],
  },
];

const FAQS = [
  { q: "Is StorePilot AI really free?", a: PRICING_NOTE },
  { q: "Do I need a Shopify account?", a: "Yes. StorePilot AI helps you plan and configure your store, but the store itself runs on your own Shopify account. If you don’t have one, start a trial directly with Shopify from inside the app. Shopify’s plans and pricing are set by Shopify and billed by them directly." },
  { q: "Is the AI generation live?", a: "AI features only run once an AI provider is connected to your StorePilot workspace. Until then, the app clearly labels any suggestions as template-based so you always know where they came from." },
  { q: "Are the products real supplier listings?", a: "The starter catalog shows example products with estimated costs to help you plan. Real supplier listings, costs and stock levels appear only after a supplier integration is connected." },
  { q: "Can I cancel or edit my store later?", a: "Your store draft is saved as you go, and you can return to any step of the wizard to change your niche, brand, style or products before publishing." },
  { q: "Will StorePilot guarantee sales?", a: "No tool can guarantee sales. StorePilot speeds up the setup work so you can spend your time on marketing, customer service and testing products." },
];

export default function Landing() {
  return (
    <div className="min-h-screen overflow-x-hidden">
      <Navbar />

      {/* Hero */}
      <section className="relative">
        <div className="bg-grid absolute inset-0 -z-10" />
        <div className="container grid items-center gap-14 pb-20 pt-12 lg:grid-cols-[1.05fr_1fr] lg:pb-28 lg:pt-20">
          <div>
            <button onClick={() => scrollTo("offer")} className="group mb-6 inline-flex animate-fade-up items-center gap-2 rounded-full border border-brand-200 bg-white/80 py-1 pl-1 pr-3 text-xs font-semibold text-brand-700 shadow-sm backdrop-blur">
              <span className="rounded-full bg-brand-600 px-2 py-0.5 text-white">Free</span>
              StorePilot AI costs nothing to use
              <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
            </button>
            <h1 className="animate-fade-up delay-1 text-[2.6rem] font-extrabold leading-[1.05] sm:text-6xl lg:text-[4.1rem]">
              Launch Your <span className="text-gradient">Shopify Store</span> with AI.
            </h1>
            <p className="mt-6 max-w-xl animate-fade-up delay-2 text-lg leading-relaxed text-muted-foreground">
              StorePilot AI walks you from idea to a launch-ready dropshipping store — niche, brand name, colors, products and Shopify setup — in one guided workflow.
            </p>
            <div className="mt-8 flex animate-fade-up delay-3 flex-col gap-3 sm:flex-row">
              <Button asChild size="lg" variant="gradient"><Link to="/register">Start my store free <ArrowRight /></Link></Button>
              <Button size="lg" variant="outline" onClick={() => scrollTo("how")}>See how it works</Button>
            </div>
            <div className="mt-8 flex animate-fade-up delay-4 flex-wrap gap-x-6 gap-y-2 text-sm text-muted-foreground">
              {["No design skills needed", "Your store, your Shopify account", "Edit anytime"].map((t) => (
                <span key={t} className="inline-flex items-center gap-1.5"><Check className="h-4 w-4 text-mint-500" />{t}</span>
              ))}
            </div>
            <p className="mt-6 max-w-lg text-xs leading-relaxed text-muted-foreground/90">
              StorePilot AI is free. Your Shopify plan is bought directly from Shopify.
            </p>
          </div>
          <HeroMockup />
        </div>
      </section>

      {/* Value strip */}
      <section className="border-y bg-white/60">
        <div className="container grid grid-cols-2 gap-6 py-8 text-center md:grid-cols-4">
          {[
            ["Niche", "research & planning"],
            ["Brand", "name, colors & style"],
            ["Catalog", "starter product shortlist"],
            ["Shopify", "secure OAuth connection"],
          ].map(([a, b]) => (
            <div key={a}>
              <p className="text-xl font-extrabold">{a}</p>
              <p className="text-sm text-muted-foreground">{b}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Features */}
      <section id="features" className="scroll-mt-20 py-24">
        <div className="container">
          <div className="mx-auto max-w-2xl text-center">
            <Badge variant="soft" className="mb-4">Features</Badge>
            <h2 className="text-3xl font-extrabold sm:text-5xl">Everything to go from idea to storefront</h2>
            <p className="mt-4 text-lg text-muted-foreground">One workspace replaces the spreadsheets, name generators and mood boards.</p>
          </div>
          <div className="mt-14 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map((f) => (
              <Card key={f.title} className="card-hover group relative overflow-hidden">
                <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-brand-400/60 to-transparent opacity-0 transition-opacity group-hover:opacity-100" />
                <CardContent className="p-7">
                  <div className="mb-5 grid h-12 w-12 place-items-center rounded-xl bg-gradient-to-br from-brand-50 to-emerald-50 text-brand-600 ring-1 ring-brand-100 transition-transform group-hover:scale-110">
                    <f.icon className="h-6 w-6" />
                  </div>
                  <h3 className="text-lg font-bold">{f.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{f.body}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* How it works */}
      <section id="how" className="scroll-mt-20 bg-[linear-gradient(180deg,#0b1437,#101c4d)] py-24 text-white">
        <div className="container">
          <div className="mx-auto max-w-2xl text-center">
            <Badge className="mb-4 border-white/20 bg-white/10 text-white">How it works</Badge>
            <h2 className="text-3xl font-extrabold sm:text-5xl">Four steps to a launch-ready store</h2>
            <p className="mt-4 text-lg text-white/70">Save your progress at every step and come back whenever you like.</p>
          </div>
          <div className="relative mt-16 grid gap-6 md:grid-cols-4">
            <div className="absolute left-[12%] right-[12%] top-7 hidden h-px bg-gradient-to-r from-brand-400/0 via-brand-400/60 to-mint-400/0 md:block" />
            {STEPS.map((s, i) => (
              <div key={s.title} className="relative text-center">
                <div className="relative mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-white/10 ring-1 ring-white/20 backdrop-blur">
                  <s.icon className="h-6 w-6 text-mint-400" />
                  <span className="absolute -right-2 -top-2 grid h-6 w-6 place-items-center rounded-full bg-brand-500 text-xs font-bold">{i + 1}</span>
                </div>
                <h3 className="mt-5 text-lg font-bold">{s.title}</h3>
                <p className="mx-auto mt-2 max-w-[220px] text-sm text-white/65">{s.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Free + Shopify */}
      <section id="offer" className="scroll-mt-20 py-24">
        <div className="container">
          <div className="relative overflow-hidden rounded-3xl border bg-[radial-gradient(circle_at_0%_0%,#dbe6ff,transparent_50%),radial-gradient(circle_at_100%_100%,#d6f5ec,transparent_50%)] p-8 sm:p-12">
            <div className="grid items-center gap-10 lg:grid-cols-[1.3fr_1fr]">
              <div>
                <Badge variant="soft" className="mb-4"><Sparkles /> Free to use</Badge>
                <h2 className="text-3xl font-extrabold sm:text-4xl">StorePilot is <span className="text-gradient">free</span>. Your store runs on Shopify.</h2>
                <p className="mt-4 max-w-xl text-muted-foreground">Plan your niche, brand, style and products with StorePilot at no cost, then launch on your own Shopify plan. Don’t have one yet? Start a trial directly with Shopify.</p>
                <div className="mt-6 flex flex-col gap-3 sm:flex-row">
                  <Button asChild size="lg" variant="gradient"><Link to="/register">Start planning free <ArrowRight /></Link></Button>
                  <Button asChild size="lg" variant="outline"><ShopifySignupLink>Start a Shopify trial</ShopifySignupLink></Button>
                </div>
              </div>
              <Card className="bg-white/80 backdrop-blur">
                <CardContent className="space-y-3 p-6 text-sm">
                  <div className="flex items-center gap-2 font-bold"><ShieldCheck className="h-5 w-5 text-mint-500" /> Billed by their providers, never by us</div>
                  <p className="text-muted-foreground">StorePilot never charges you. These are paid directly to their providers:</p>
                  <ul className="space-y-1.5">
                    {["Shopify subscription plan (from Shopify)", "Shopify apps and paid themes", "Custom domain", "Payment processing fees", "Product & shipping costs from suppliers"].map((x) => (
                      <li key={x} className="flex gap-2"><span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-brand-400" />{x}</li>
                    ))}
                  </ul>
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      </section>

      {/* Pricing */}
      <section id="pricing" className="scroll-mt-20 pb-24">
        <div className="container">
          <div className="mx-auto max-w-2xl text-center">
            <Badge variant="soft" className="mb-4">Pricing</Badge>
            <h2 className="text-3xl font-extrabold sm:text-5xl">Simple, transparent pricing</h2>
            <p className="mt-4 text-lg text-muted-foreground">StorePilot is free. You only pay Shopify for your own store.</p>
          </div>
          <div className="mx-auto mt-14 grid max-w-4xl gap-6 md:grid-cols-2">
            {PLANS.map((p) => (
              <Card key={p.name} className={cn("card-hover relative flex flex-col", p.highlight && "border-brand-300 shadow-xl shadow-brand-500/10 ring-1 ring-brand-200")}>
                {p.badge && <div className="absolute -top-3 left-1/2 -translate-x-1/2"><Badge variant="default" className="shadow-md">{p.badge}</Badge></div>}
                <CardContent className="flex flex-1 flex-col p-8">
                  <h3 className="text-lg font-bold">{p.name}</h3>
                  <p className="mt-1 text-sm text-muted-foreground">{p.description}</p>
                  <div className="mt-6 flex items-baseline gap-1">
                    <span className="text-5xl font-extrabold tracking-tight">{p.price}</span>
                    <span className="text-sm font-medium text-muted-foreground">{p.cadence}</span>
                  </div>
                  <ul className="mt-6 flex-1 space-y-3 text-sm">
                    {p.features.map((f) => (
                      <li key={f} className="flex gap-2.5"><Check className="mt-0.5 h-4 w-4 shrink-0 text-mint-500" />{f}</li>
                    ))}
                  </ul>
                  <Button asChild className="mt-8 w-full" size="lg" variant={p.highlight ? "gradient" : "outline"}>
                    {p.highlight ? <Link to="/register">Start free</Link> : <ShopifySignupLink>Start a Shopify trial</ShopifySignupLink>}
                  </Button>
                </CardContent>
              </Card>
            ))}
          </div>
          <p className="mx-auto mt-8 max-w-3xl text-center text-xs leading-relaxed text-muted-foreground">
            {PRICING_NOTE} AI features require a connected AI provider.
          </p>
        </div>
      </section>

      {/* FAQ */}
      <section id="faq" className="scroll-mt-20 border-t bg-white/60 py-24">
        <div className="container grid gap-12 lg:grid-cols-[1fr_1.4fr]">
          <div>
            <Badge variant="soft" className="mb-4">FAQ</Badge>
            <h2 className="text-3xl font-extrabold sm:text-4xl">Questions, answered</h2>
            <p className="mt-4 text-muted-foreground">Straight answers about what StorePilot does — and doesn’t — do.</p>
          </div>
          <Accordion type="single" collapsible className="w-full">
            {FAQS.map((f, i) => (
              <AccordionItem key={f.q} value={`f${i}`}>
                <AccordionTrigger>{f.q}</AccordionTrigger>
                <AccordionContent>{f.a}</AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </div>
      </section>

      {/* Final CTA */}
      <section className="py-24">
        <div className="container">
          <div className="relative overflow-hidden rounded-3xl bg-[linear-gradient(120deg,#1e2c70,#2742e0_50%,#0f8f72)] px-8 py-16 text-center text-white shadow-2xl shadow-brand-900/20">
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_-20%,rgba(255,255,255,.25),transparent_60%)]" />
            <div className="relative">
              <BarChart3 className="mx-auto mb-5 h-10 w-10 text-mint-400" />
              <h2 className="mx-auto max-w-2xl text-3xl font-extrabold sm:text-5xl">Your store plan is 10 minutes away</h2>
              <p className="mx-auto mt-4 max-w-xl text-white/75">Create your account, run the wizard and connect Shopify when you’re ready.</p>
              <Button asChild size="lg" className="mt-8 bg-white text-brand-800 shadow-xl hover:bg-white/90">
                <Link to="/register">Get started free <ArrowRight /></Link>
              </Button>
            </div>
          </div>
        </div>
      </section>

      <footer className="border-t py-10">
        <div className="container flex flex-col items-center justify-between gap-4 text-sm text-muted-foreground md:flex-row">
          <Logo />
          <p className="text-center">© {new Date().getFullYear()} StorePilot AI. Not affiliated with or endorsed by Shopify Inc.</p>
          <div className="flex gap-4">
            <Link to="/login" className="hover:text-foreground">Log in</Link>
            <Link to="/register" className="hover:text-foreground">Sign up</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
