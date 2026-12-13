import crypto from "node:crypto";
import { Router } from "express";
import { z } from "zod";
import { db } from "../db.js";
import { env } from "../env.js";
import { notifyAdmins } from "../notify.js";
import { rateLimit } from "../security.js";
import { requireAdmin, requireUser } from "./auth.js";
import { getDraft } from "./draft.js";
import { EXAMPLE_PRODUCTS } from "../../src/data/products.js";

/**
 * "Build my store for me": a user asks us to set up their Shopify store.
 * An admin creates a development store in the Shopify Partner Dashboard, builds it,
 * and transfers ownership to the user. When the user picks a paid plan, Shopify pays
 * the Partner a referral commission.
 */
export const STATUSES = ["new", "building", "transfer_sent", "done", "cancelled"] as const;
const OPEN = ["new", "building", "transfer_sent"];
const SHOP_RE = /^[a-z0-9][a-z0-9-]*\.myshopify\.com$/;

type Row = {
  id: string;
  user_id: string;
  status: string;
  contact: string;
  note: string;
  draft: unknown;
  shop: string | null;
  message: string;
  created_at: string;
  updated_at: string;
};

const toPublic = (r: Row) => ({
  id: r.id,
  status: r.status,
  contact: r.contact,
  note: r.note,
  draft: r.draft,
  shop: r.shop,
  message: r.message,
  createdAt: r.created_at,
  updatedAt: r.updated_at,
});

async function latestRequest(userId: string) {
  const [row] = await db.query<Row>("select * from store_requests where user_id = $1 order by created_at desc limit 1", [userId]);
  return row ?? null;
}

/* ---------- Users ---------- */
export const storeRequestRouter = Router();
storeRequestRouter.use(requireUser);

storeRequestRouter.get("/", async (req, res) => {
  const row = await latestRequest(req.user!.id);
  res.json({ request: row ? toPublic(row) : null });
});

const createSchema = z.object({
  contact: z.string().trim().max(120).default(""),
  note: z.string().trim().max(1000).default(""),
});

storeRequestRouter.post("/", rateLimit(10, 60 * 60 * 1000), async (req, res) => {
  const parsed = createSchema.safeParse(req.body ?? {});
  if (!parsed.success) return res.status(400).json({ error: "Please check your details." });
  const user = req.user!;
  const draft = await getDraft(user.id);
  if (!draft.nicheId && !draft.customNiche.trim()) {
    return res.status(400).json({ error: "Choose a niche in the store wizard first, so we know what to build." });
  }

  const id = crypto.randomUUID();
  try {
    await db.query("insert into store_requests (id, user_id, contact, note, draft) values ($1, $2, $3, $4, $5)", [
      id, user.id, parsed.data.contact, parsed.data.note, JSON.stringify(draft),
    ]);
  } catch (err) {
    // The partial unique index allows only one open request per user.
    if (String((err as { code?: string }).code) === "23505" || /store_requests_one_open/.test(String(err))) {
      return res.status(409).json({ error: "You already have a store request in progress." });
    }
    throw err;
  }

  const products = EXAMPLE_PRODUCTS.filter((p) => draft.productIds.includes(p.id)).map((p) => `- ${p.name} ($${p.suggestedPrice})`);
  await notifyAdmins(
    `New store request: ${draft.brandName || user.name}`,
    [
      `${user.name} <${user.email}> asked StorePilot to build their Shopify store.`,
      "",
      `Brand name: ${draft.brandName || "(not chosen)"}`,
      `Niche: ${draft.customNiche || draft.nicheId}`,
      `Audience: ${draft.audience || "(not given)"}`,
      `Contact: ${parsed.data.contact || "(email only)"}`,
      `Note: ${parsed.data.note || "(none)"}`,
      "",
      "Products:",
      ...(products.length ? products : ["(none picked)"]),
      "",
      `Manage it: ${env.APP_URL}/#/app/admin`,
    ].join("\n"),
  );

  const [row] = await db.query<Row>("select * from store_requests where id = $1", [id]);
  res.status(201).json({ request: toPublic(row) });
});

storeRequestRouter.post("/cancel", async (req, res) => {
  const rows = await db.query<Row>(
    "update store_requests set status = 'cancelled', updated_at = now() where user_id = $1 and status = 'new' returning *",
    [req.user!.id],
  );
  if (!rows[0]) return res.status(409).json({ error: "This request can't be cancelled any more. Contact us instead." });
  res.json({ request: toPublic(rows[0]) });
});

/* ---------- Admins ---------- */
export const adminRouter = Router();
adminRouter.use(requireAdmin);

adminRouter.get("/store-requests", async (_req, res) => {
  const rows = await db.query<Row & { user_name: string; user_email: string }>(
    `select r.*, u.name as user_name, u.email as user_email
       from store_requests r join users u on u.id = r.user_id
      order by (r.status = any($1)) desc, r.created_at desc
      limit 500`,
    [OPEN],
  );
  res.json({ requests: rows.map((r) => ({ ...toPublic(r), user: { name: r.user_name, email: r.user_email } })) });
});

const updateSchema = z.object({
  status: z.enum(STATUSES).optional(),
  shop: z
    .string()
    .trim()
    .toLowerCase()
    .transform((s) => (s && !s.endsWith(".myshopify.com") ? `${s}.myshopify.com` : s))
    .refine((s) => s === "" || SHOP_RE.test(s), "Enter a store address like my-store.myshopify.com.")
    .optional(),
  message: z.string().trim().max(1000).optional(),
});

adminRouter.patch("/store-requests/:id", async (req, res) => {
  const parsed = updateSchema.safeParse(req.body ?? {});
  if (!parsed.success) return res.status(400).json({ error: parsed.error.issues[0]?.message ?? "Invalid update." });
  const { status, shop, message } = parsed.data;
  try {
    const rows = await db.query<Row>(
      `update store_requests set
         status = coalesce($2, status),
         shop = case when $3::text is null then shop else nullif($3, '') end,
         message = coalesce($4, message),
         updated_at = now()
       where id = $1 returning *`,
      [req.params.id, status ?? null, shop ?? null, message ?? null],
    );
    if (!rows[0]) return res.status(404).json({ error: "Request not found." });
    res.json({ request: toPublic(rows[0]) });
  } catch (err) {
    if (String((err as { code?: string }).code) === "23505" || /store_requests_one_open/.test(String(err))) {
      return res.status(409).json({ error: "This user already has another open request." });
    }
    throw err;
  }
});
