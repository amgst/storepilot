import "dotenv/config";
import { z } from "zod";

const blank = (v: unknown) => (typeof v === "string" && v.trim() === "" ? undefined : v);
const opt = z.preprocess(blank, z.string().optional());

const schema = z.object({
  NODE_ENV: z.enum(["development", "production", "test"]).default("development"),
  PORT: z.coerce.number().default(8787),
  /** Public URL of the app (where the browser loads it). Used for redirects and CSRF origin checks. */
  APP_URL: z.preprocess(
    blank,
    z.string().url().default("http://localhost:5173").transform((u) => u.trim().replace(/\/+$/, "")),
  ),
  /** Postgres connection string (e.g. Supabase). Empty → embedded PGlite database in PGLITE_DIR. */
  DATABASE_URL: opt,
  PGLITE_DIR: z.preprocess(blank, z.string().default("./.data/pglite")),
  /** 32-byte key, base64 or hex, used to encrypt Shopify tokens at rest. */
  ENCRYPTION_KEY: opt,

  SHOPIFY_API_KEY: opt,
  SHOPIFY_API_SECRET: opt,
  SHOPIFY_SCOPES: z.preprocess(blank, z.string().default("write_products")),
  SHOPIFY_API_VERSION: z.preprocess(blank, z.string().default("2026-10")),

  /** Your Shopify Partner referral (affiliate) link. "Create your Shopify store" buttons point here so signups earn you commission. */
  SHOPIFY_REFERRAL_URL: z.preprocess(blank, z.string().url().default("https://www.shopify.com/free-trial")),

  /** Comma-separated emails of StorePilot accounts that can see and manage "Build my store for me" requests. */
  ADMIN_EMAILS: z.preprocess(blank, z.string().default("")),
  /** Optional: Resend API key, to email ADMIN_EMAILS when a new store request comes in. */
  RESEND_API_KEY: opt,
  NOTIFY_FROM: z.preprocess(blank, z.string().default("StorePilot <onboarding@resend.dev>")),

  ANTHROPIC_API_KEY: opt,
  ANTHROPIC_MODEL: z.preprocess(blank, z.string().default("claude-sonnet-5-5")),
});

const parsed = schema.safeParse(process.env);
if (!parsed.success) {
  console.error("Invalid environment:", parsed.error.flatten().fieldErrors);
  process.exit(1);
}
export const env = parsed.data;

export const features = {
  shopify: Boolean(env.SHOPIFY_API_KEY && env.SHOPIFY_API_SECRET && env.ENCRYPTION_KEY),
  ai: Boolean(env.ANTHROPIC_API_KEY),
};

export const adminEmails = new Set(env.ADMIN_EMAILS.split(",").map((e) => e.trim().toLowerCase()).filter(Boolean));

export const isProd = env.NODE_ENV === "production";
export const appOrigin = new URL(env.APP_URL).origin;
