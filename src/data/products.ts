/** Shared by the web app and the server (used when publishing to Shopify). */
export type ExampleProduct = {
  id: string;
  niche: string;
  name: string;
  /** Planning placeholders, not supplier quotes. */
  estCost: number;
  suggestedPrice: number;
  emoji: string;
};

/**
 * Example products to help users plan a catalog. These are NOT sourced from a supplier;
 * real products, costs and stock come from a supplier integration once connected.
 */
export const EXAMPLE_PRODUCTS: ExampleProduct[] = [
  { id: "fit-1", niche: "fitness", name: "Resistance band set (5 levels)", estCost: 6, suggestedPrice: 24, emoji: "🏋️" },
  { id: "fit-2", niche: "fitness", name: "Adjustable ab roller", estCost: 8, suggestedPrice: 29, emoji: "🛞" },
  { id: "fit-3", niche: "fitness", name: "Smart jump rope with counter", estCost: 7, suggestedPrice: 27, emoji: "🪢" },
  { id: "fit-4", niche: "fitness", name: "Foldable yoga mat", estCost: 10, suggestedPrice: 35, emoji: "🧘" },
  { id: "fit-5", niche: "fitness", name: "Massage gun mini", estCost: 22, suggestedPrice: 69, emoji: "💪" },
  { id: "pet-1", niche: "pets", name: "Calming donut pet bed", estCost: 12, suggestedPrice: 42, emoji: "🛏️" },
  { id: "pet-2", niche: "pets", name: "Self-cleaning slicker brush", estCost: 4, suggestedPrice: 19, emoji: "🪮" },
  { id: "pet-3", niche: "pets", name: "Portable water bottle for dogs", estCost: 5, suggestedPrice: 22, emoji: "💧" },
  { id: "pet-4", niche: "pets", name: "Interactive treat puzzle", estCost: 7, suggestedPrice: 26, emoji: "🧩" },
  { id: "pet-5", niche: "pets", name: "No-pull harness", estCost: 8, suggestedPrice: 32, emoji: "🦮" },
  { id: "bea-1", niche: "beauty", name: "Ice roller for face", estCost: 4, suggestedPrice: 21, emoji: "🧊" },
  { id: "bea-2", niche: "beauty", name: "LED makeup mirror", estCost: 14, suggestedPrice: 45, emoji: "🪞" },
  { id: "bea-3", niche: "beauty", name: "Heatless curling ribbon", estCost: 3, suggestedPrice: 18, emoji: "🎀" },
  { id: "bea-4", niche: "beauty", name: "Gua sha stone set", estCost: 5, suggestedPrice: 24, emoji: "💎" },
  { id: "hom-1", niche: "home", name: "Sunset projection lamp", estCost: 9, suggestedPrice: 34, emoji: "🌅" },
  { id: "hom-2", niche: "home", name: "Stackable drawer organizers", estCost: 6, suggestedPrice: 25, emoji: "🗄️" },
  { id: "hom-3", niche: "home", name: "Ceramic diffuser", estCost: 11, suggestedPrice: 39, emoji: "🏺" },
  { id: "hom-4", niche: "home", name: "Motion-sensor closet lights", estCost: 7, suggestedPrice: 28, emoji: "💡" },
  { id: "bab-1", niche: "baby", name: "Silicone bib set", estCost: 4, suggestedPrice: 19, emoji: "🍼" },
  { id: "bab-2", niche: "baby", name: "White-noise sleep soother", estCost: 10, suggestedPrice: 36, emoji: "🌙" },
  { id: "bab-3", niche: "baby", name: "Stroller organizer bag", estCost: 7, suggestedPrice: 27, emoji: "👜" },
  { id: "tec-1", niche: "tech", name: "3-in-1 wireless charging stand", estCost: 13, suggestedPrice: 45, emoji: "🔋" },
  { id: "tec-2", niche: "tech", name: "Aluminium laptop stand", estCost: 11, suggestedPrice: 39, emoji: "💻" },
  { id: "tec-3", niche: "tech", name: "Cable management kit", estCost: 4, suggestedPrice: 18, emoji: "🔌" },
  { id: "tec-4", niche: "tech", name: "RGB desk light bar", estCost: 12, suggestedPrice: 42, emoji: "🌈" },
  { id: "eco-1", niche: "eco", name: "Beeswax food wraps", estCost: 4, suggestedPrice: 19, emoji: "🐝" },
  { id: "eco-2", niche: "eco", name: "Bamboo toothbrush pack", estCost: 3, suggestedPrice: 14, emoji: "🪥" },
  { id: "eco-3", niche: "eco", name: "Collapsible silicone cups", estCost: 5, suggestedPrice: 22, emoji: "🥤" },
  { id: "fas-1", niche: "fashion", name: "Minimalist crossbody bag", estCost: 10, suggestedPrice: 38, emoji: "👝" },
  { id: "fas-2", niche: "fashion", name: "Layered necklace set", estCost: 4, suggestedPrice: 22, emoji: "📿" },
  { id: "fas-3", niche: "fashion", name: "Polarized sunglasses", estCost: 6, suggestedPrice: 29, emoji: "🕶️" },
];
