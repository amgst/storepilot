import { Router } from "express";
import { z } from "zod";
import { env, features } from "../env.js";
import { rateLimit } from "../security.js";
import { requireUser } from "./auth.js";

const bodySchema = z.object({
  niche: z.string().trim().min(2).max(120),
  keywords: z.array(z.string().max(30)).max(12).default([]),
  tone: z.enum(["modern", "premium", "playful", "natural"]).default("modern"),
  audience: z.string().max(200).optional(),
});

export const aiRouter = Router();

aiRouter.post("/brand-names", requireUser, rateLimit(15, 60_000), async (req, res) => {
  if (!features.ai) return res.status(503).json({ error: "AI generation is not connected yet." });
  const parsed = bodySchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: "Describe your niche first." });
  const { niche, keywords, tone, audience } = parsed.data;

  const prompt = [
    `Suggest 8 brand names for a Shopify dropshipping store.`,
    `Niche: ${niche}.`,
    audience ? `Target audience: ${audience}.` : "",
    `Tone: ${tone}.`,
    keywords.length ? `Optional inspiration words: ${keywords.join(", ")}.` : "",
    `Rules: 1-3 words, under 20 characters, easy to spell, no existing well-known brand names or trademarks.`,
    `Reply with JSON only: {"names": ["...", "..."]}`,
  ]
    .filter(Boolean)
    .join("\n");

  try {
    const r = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-api-key": env.ANTHROPIC_API_KEY!,
        "anthropic-version": "2023-06-01",
      },
      body: JSON.stringify({ model: env.ANTHROPIC_MODEL, max_tokens: 400, messages: [{ role: "user", content: prompt }] }),
    });
    if (!r.ok) return res.status(502).json({ error: `AI provider returned ${r.status}.` });
    const data = (await r.json()) as { content?: { type: string; text?: string }[] };
    const text = data.content?.find((c) => c.type === "text")?.text ?? "";
    const match = text.match(/\{[\s\S]*\}/);
    const names = z
      .object({ names: z.array(z.string().trim().min(2).max(30)) })
      .parse(JSON.parse(match?.[0] ?? "{}")).names;
    res.json({ names: [...new Set(names)].slice(0, 12) });
  } catch {
    res.status(502).json({ error: "The AI provider returned an unexpected response. Try again." });
  }
});
