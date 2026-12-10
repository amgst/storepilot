import { ShoppingBag } from "lucide-react";
import { EXAMPLE_PRODUCTS, PALETTES, STYLES } from "@/data/catalog";
import type { StoreDraft } from "@/context/store-draft";
import { cn } from "@/lib/utils";

/** Live mock of the storefront look — a visual preview, not the published theme. */
export function StorefrontPreview({ draft, className }: { draft: StoreDraft; className?: string }) {
  const palette = PALETTES.find((p) => p.id === draft.paletteId) ?? PALETTES[0];
  const style = STYLES.find((s) => s.id === draft.styleId) ?? STYLES[0];
  const [ink, accent, soft, bg] = palette.colors;
  const nicheProducts = EXAMPLE_PRODUCTS.filter((p) => p.niche === draft.nicheId);
  const products = (
    draft.productIds.length
      ? EXAMPLE_PRODUCTS.filter((p) => draft.productIds.includes(p.id))
      : nicheProducts.length
        ? nicheProducts
        : EXAMPLE_PRODUCTS
  ).slice(0, 3);
  const name = draft.brandName.trim() || "Your Brand";

  return (
    <div className={cn("overflow-hidden rounded-2xl border shadow-lg transition-all duration-500", className)} style={{ background: bg, color: ink, fontFamily: style.font }}>
      <div className="flex items-center justify-between px-5 py-3.5" style={{ borderBottom: `1px solid ${soft}` }}>
        <span className="text-base font-bold tracking-tight">{name}</span>
        <div className="flex items-center gap-4 text-[11px] opacity-70"><span>Shop</span><span>About</span><ShoppingBag className="h-4 w-4" /></div>
      </div>
      <div className="px-5 py-7" style={{ background: soft }}>
        <p className="text-[10px] font-semibold uppercase tracking-[0.2em]" style={{ color: accent }}>New collection</p>
        <p className="mt-1.5 text-2xl font-bold leading-tight">Made for everyday joy.</p>
        <span className="mt-4 inline-block px-4 py-2 text-xs font-semibold text-white transition-all" style={{ background: accent, borderRadius: style.radius }}>Shop now</span>
      </div>
      <div className="grid grid-cols-3 gap-3 p-5">
        {products.map((p) => (
          <div key={p.id}>
            <div className="grid aspect-square place-items-center text-3xl" style={{ background: soft, borderRadius: style.radius }}>{p.emoji}</div>
            <p className="mt-2 line-clamp-1 text-[11px] font-semibold">{p.name}</p>
            <p className="text-[11px]" style={{ color: accent }}>${p.suggestedPrice}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
