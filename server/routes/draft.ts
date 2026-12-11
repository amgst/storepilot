import { Router } from "express";
import { z } from "zod";
import { db } from "../db.js";
import { requireUser } from "./auth.js";

/** Shape mirrors StoreDraft in the web app; unknown keys are dropped. */
export const draftSchema = z.object({
  step: z.number().int().min(0).max(4).default(0),
  nicheId: z.string().max(40).nullable().default(null),
  customNiche: z.string().max(120).default(""),
  audience: z.string().max(200).default(""),
  tone: z.string().max(20).default("modern"),
  brandName: z.string().max(40).default(""),
  paletteId: z.string().max(40).nullable().default(null),
  styleId: z.string().max(40).nullable().default(null),
  productIds: z.array(z.string().max(20)).max(50).default([]),
  shopDomain: z.string().max(120).default(""),
});
export type Draft = z.infer<typeof draftSchema>;

export async function getDraft(userId: string): Promise<Draft> {
  const [row] = await db.query<{ data: unknown }>("select data from drafts where user_id = $1", [userId]);
  return draftSchema.parse(row?.data ?? {});
}

export const draftRouter = Router();
draftRouter.use(requireUser);

draftRouter.get("/", async (req, res) => {
  res.json({ draft: await getDraft(req.user!.id) });
});

draftRouter.put("/", async (req, res) => {
  const parsed = draftSchema.safeParse(req.body?.draft);
  if (!parsed.success) return res.status(400).json({ error: "Invalid draft." });
  await db.query(
    `insert into drafts (user_id, data, updated_at) values ($1, $2, now())
     on conflict (user_id) do update set data = excluded.data, updated_at = now()`,
    [req.user!.id, JSON.stringify(parsed.data)],
  );
  res.json({ draft: parsed.data });
});
