import fs from "node:fs";
import path from "node:path";
import express, { type NextFunction, type Request, type Response } from "express";
import cookieParser from "cookie-parser";
import { env, features, isProd } from "./env.js";
import "./db.js";
import { sameOrigin } from "./security.js";
import { authRouter, loadUser } from "./routes/auth.js";
import { draftRouter } from "./routes/draft.js";
import { shopifyRouter, shopifyWebhooks } from "./routes/shopify.js";
import { aiRouter } from "./routes/ai.js";
import { adminRouter, storeRequestRouter } from "./routes/store-requests.js";

export const app = express();
app.set("trust proxy", 1);
app.disable("x-powered-by");
app.use((_req, res, next) => {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
  next();
});

// Shopify webhooks need raw bodies for signature checks, so they come before the JSON parser.
app.use("/api/shopify/webhooks", shopifyWebhooks);

app.use(express.json({ limit: "100kb" }));
app.use(cookieParser());
app.use("/api", sameOrigin, loadUser);

app.get("/api/health", (_req, res) => res.json({ ok: true }));
/** What's actually wired up — the UI shows "Not connected" for anything false. */
app.get("/api/config", (_req, res) => res.json({ ai: features.ai, shopify: features.shopify, shopifySignupUrl: env.SHOPIFY_REFERRAL_URL }));

app.use("/api/auth", authRouter);
app.use("/api/draft", draftRouter);
app.use("/api/shopify", shopifyRouter);
app.use("/api/ai", aiRouter);
app.use("/api/store-request", storeRequestRouter);
app.use("/api/admin", adminRouter);
app.use("/api", (_req, res) => res.status(404).json({ error: "Not found" }));

// In production, serve the built web app from the same origin (cookies stay first-party).
const dist = path.resolve(import.meta.dirname, "../dist");
if (fs.existsSync(dist)) {
  app.use(express.static(dist, { index: false, maxAge: isProd ? "1h" : 0 }));
  app.get(/^\/(?!api\/).*/, (_req, res) => res.sendFile(path.join(dist, "index.html")));
}

app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
  console.error(err);
  res.status(500).json({ error: "Something went wrong. Please try again." });
});

// On Vercel the app is exported from api/index.ts and Vercel handles requests, so don't listen.
if (process.env.NODE_ENV !== "test" && !process.env.VERCEL) {
  app.listen(env.PORT, () => {
    console.log(`StorePilot API on http://localhost:${env.PORT}`);
    console.log(`Integrations → AI: ${features.ai}, Shopify: ${features.shopify}`);
  });
}
