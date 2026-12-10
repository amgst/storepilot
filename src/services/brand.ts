import { api } from "@/lib/api";

export type BrandRequest = { niche: string; keywords: string[]; tone: string; audience?: string };

/** Server-side AI generation (POST /api/ai/brand-names). Fails with 503 when AI isn't configured. */
export async function generateBrandNamesWithAI(req: BrandRequest): Promise<string[]> {
  const { names } = await api<{ names: string[] }>("/ai/brand-names", { body: req });
  return names;
}

const SUFFIXES = ["ly", "ify", "co", "hub", "nest", "lab", "joy", "wave", "folk", "mint", "go", "haus"];
const PREFIXES = ["the", "my", "true", "happy", "pure", "urban", "daily", "bright"];
const TONE_WORDS: Record<string, string[]> = {
  modern: ["nova", "flux", "arc"],
  premium: ["luxe", "noble", "atelier"],
  playful: ["bop", "zippy", "doodle"],
  natural: ["sprout", "fern", "willow"],
};

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/**
 * Offline, rule-based name ideas — NOT AI. The UI labels these as template suggestions.
 * Deterministic for a given seed so "Shuffle" gives a fresh set.
 */
export function templateBrandNames(keywords: string[], tone: string, seed: number, extra = ""): string[] {
  const roots = [...keywords, ...(TONE_WORDS[tone] ?? []), ...extra.toLowerCase().split(/[^a-z]+/).filter((w) => w.length > 2)];
  let s = seed * 9301 + 49297;
  const rand = () => {
    s = (s * 9301 + 49297) % 233280;
    return s / 233280;
  };
  const pick = <T,>(arr: T[]) => arr[Math.floor(rand() * arr.length)];
  const out = new Set<string>();
  let guard = 0;
  while (out.size < 8 && guard++ < 200) {
    const r = pick(roots);
    const mode = Math.floor(rand() * 4);
    let name: string;
    if (mode === 0) name = cap(r) + pick(SUFFIXES);
    else if (mode === 1) name = cap(pick(PREFIXES)) + cap(r);
    else if (mode === 2) name = cap(r) + cap(pick(roots));
    else name = cap(r) + " & " + cap(pick(roots));
    if (!/(\w+)\1/i.test(name.replace(/ & /, ""))) out.add(name);
  }
  return [...out];
}
