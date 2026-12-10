import type { LucideIcon } from "lucide-react";
import { Dumbbell, PawPrint, Sparkles, Home, Baby, Laptop, Leaf, Shirt } from "lucide-react";

export type Niche = {
  id: string;
  name: string;
  icon: LucideIcon;
  blurb: string;
  keywords: string[];
  /** Planning notes only — not live market data. */
  notes: string;
};

export const NICHES: Niche[] = [
  { id: "fitness", name: "Home Fitness", icon: Dumbbell, blurb: "Compact gear for training at home", keywords: ["fit", "core", "flex", "pulse", "lift"], notes: "Visual, demo-friendly products. Watch shipping weight." },
  { id: "pets", name: "Pet Accessories", icon: PawPrint, blurb: "Comfort and play for dogs & cats", keywords: ["paw", "tail", "fur", "buddy", "pup"], notes: "Emotional buyers, strong repeat potential." },
  { id: "beauty", name: "Beauty Tools", icon: Sparkles, blurb: "Skincare devices and accessories", keywords: ["glow", "luxe", "aura", "dew", "bloom"], notes: "Check local rules for skin-contact products." },
  { id: "home", name: "Home & Decor", icon: Home, blurb: "Cozy upgrades and smart storage", keywords: ["nest", "haven", "loft", "hearth", "oak"], notes: "Broad audience; differentiate with a tight style." },
  { id: "baby", name: "Baby & Parenting", icon: Baby, blurb: "Helpful products for new parents", keywords: ["tiny", "nest", "bloom", "cub", "lull"], notes: "Safety certifications matter — verify suppliers." },
  { id: "tech", name: "Tech Accessories", icon: Laptop, blurb: "Desk setups, chargers and gadgets", keywords: ["volt", "byte", "dock", "nova", "grid"], notes: "Competitive; win on bundles and branding." },
  { id: "eco", name: "Eco Living", icon: Leaf, blurb: "Reusable and sustainable essentials", keywords: ["leaf", "terra", "verde", "root", "sage"], notes: "Buyers check claims — keep them accurate." },
  { id: "fashion", name: "Fashion Accessories", icon: Shirt, blurb: "Bags, jewelry and everyday extras", keywords: ["muse", "luxe", "vela", "silk", "kin"], notes: "Trend-driven; plan for frequent refreshes." },
];

export type Palette = { id: string; name: string; colors: [string, string, string, string] };

export const PALETTES: Palette[] = [
  { id: "midnight", name: "Midnight Pro", colors: ["#0f172a", "#3a5ef3", "#e2e8f0", "#ffffff"] },
  { id: "sage", name: "Soft Sage", colors: ["#1f2d24", "#7a9e7e", "#e9efe6", "#fbfaf6"] },
  { id: "blush", name: "Blush Studio", colors: ["#2b1d22", "#e2889b", "#f8e5ea", "#fffafb"] },
  { id: "citrus", name: "Citrus Pop", colors: ["#1b1b1b", "#ff7a1a", "#ffe6c7", "#fffdf8"] },
  { id: "ocean", name: "Ocean Mint", colors: ["#062a33", "#14c99a", "#d6f5ec", "#f7fffc"] },
  { id: "mono", name: "Monochrome", colors: ["#111111", "#555555", "#e6e6e6", "#ffffff"] },
];

export type VisualStyle = { id: string; name: string; description: string; font: string; radius: string };

export const STYLES: VisualStyle[] = [
  { id: "minimal", name: "Clean Minimal", description: "Lots of white space, thin type, product-first.", font: "ui-sans-serif, system-ui", radius: "6px" },
  { id: "bold", name: "Bold & Loud", description: "Big headlines, strong contrast, punchy CTAs.", font: "Impact, 'Arial Black', sans-serif", radius: "2px" },
  { id: "luxe", name: "Premium Luxe", description: "Elegant serif type, calm and refined.", font: "Georgia, 'Times New Roman', serif", radius: "0px" },
  { id: "playful", name: "Friendly Playful", description: "Rounded shapes, warm tone, approachable.", font: "'Trebuchet MS', ui-rounded, sans-serif", radius: "18px" },
];

export { EXAMPLE_PRODUCTS, type ExampleProduct } from "./products";
