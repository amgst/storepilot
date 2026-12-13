import { useState } from "react";
import { NavLink, Outlet, useNavigate } from "react-router-dom";
import { Inbox, LayoutDashboard, LogOut, Menu, Store, Wand2, X } from "lucide-react";
import { Logo } from "@/components/shared";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { useAuth } from "@/context/auth";
import { useStoreDraft } from "@/context/store-draft";
import { cn } from "@/lib/utils";

const NAV = [
  { to: "/app", label: "Overview", icon: LayoutDashboard, end: true },
  { to: "/app/wizard", label: "Store wizard", icon: Wand2, end: false },
  { to: "/app/shopify", label: "Shopify connection", icon: Store, end: false },
];
const ADMIN_NAV = { to: "/app/admin", label: "Store requests", icon: Inbox, end: false };

function SidebarContent({ onNavigate }: { onNavigate?: () => void }) {
  const { user, logout } = useAuth();
  const { percent } = useStoreDraft();
  const navigate = useNavigate();
  const initials = (user?.name ?? "?").split(" ").map((p) => p[0]).slice(0, 2).join("").toUpperCase();

  return (
    <div className="flex h-full flex-col">
      <div className="px-5 py-5"><Logo /></div>
      <nav className="flex-1 space-y-1 px-3" aria-label="Dashboard">
        {(user?.isAdmin ? [...NAV, ADMIN_NAV] : NAV).map((n) => (
          <NavLink
            key={n.to}
            to={n.to}
            end={n.end}
            onClick={onNavigate}
            className={({ isActive }) =>
              cn(
                "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition-all",
                isActive ? "bg-brand-50 text-brand-700 shadow-[inset_0_0_0_1px_theme(colors.brand.100)]" : "text-muted-foreground hover:bg-secondary hover:text-foreground",
              )
            }
          >
            <n.icon className="h-[18px] w-[18px]" />
            {n.label}
          </NavLink>
        ))}
      </nav>
      <div className="m-3 rounded-2xl border bg-gradient-to-br from-brand-50 to-emerald-50/60 p-4">
        <div className="flex justify-between text-xs font-semibold"><span>Store setup</span><span className="text-primary">{percent}%</span></div>
        <Progress value={percent} className="mt-2 bg-white" />
      </div>
      <div className="flex items-center gap-3 border-t p-4">
        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-[linear-gradient(135deg,#2742e0,#14c99a)] text-xs font-bold text-white">{initials}</span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold">{user?.name}</p>
          <p className="truncate text-xs text-muted-foreground">{user?.email}</p>
        </div>
        <Button variant="ghost" size="icon" aria-label="Log out" onClick={async () => { await logout(); navigate("/"); }}>
          <LogOut />
        </Button>
      </div>
    </div>
  );
}

export default function DashboardLayout() {
  const [open, setOpen] = useState(false);
  return (
    <div className="min-h-screen bg-[hsl(225_40%_98%)]">
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 border-r bg-white lg:block">
        <SidebarContent />
      </aside>

      {/* Mobile top bar */}
      <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b bg-white/90 px-4 backdrop-blur lg:hidden">
        <Logo />
        <Button variant="ghost" size="icon" onClick={() => setOpen(true)} aria-label="Open menu"><Menu /></Button>
      </header>
      {open && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-black/30 animate-in fade-in" onClick={() => setOpen(false)} />
          <div className="absolute inset-y-0 left-0 w-72 bg-white shadow-2xl animate-in slide-in-from-left">
            <Button variant="ghost" size="icon" className="absolute right-2 top-4" onClick={() => setOpen(false)} aria-label="Close menu"><X /></Button>
            <SidebarContent onNavigate={() => setOpen(false)} />
          </div>
        </div>
      )}

      <main className="lg:pl-64">
        <div className="mx-auto max-w-6xl px-4 py-8 sm:px-8 sm:py-10">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
