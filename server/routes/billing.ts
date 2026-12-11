import { Router, raw } from "express";
import Stripe from "stripe";
import { db } from "../db.js";
import { env, features } from "../env.js";
import { requireUser } from "./auth.js";

const SETUP_AMOUNT_CENTS = 100; // $1.00 StorePilot setup fee — Shopify & third-party costs are separate.

const stripe = features.payments ? new Stripe(env.STRIPE_SECRET_KEY!) : null;

export async function hasPaid(userId: string) {
  const rows = await db.query("select 1 from payments where user_id = $1 and status = 'paid' limit 1", [userId]);
  return rows.length > 0;
}

async function markPaid(sessionId: string) {
  await db.query("update payments set status = 'paid', paid_at = coalesce(paid_at, now()) where id = $1", [sessionId]);
}

export const billingRouter = Router();

/** Stripe webhook needs the raw body for signature verification — mount BEFORE express.json(). */
export const stripeWebhook = Router().post("/", raw({ type: "application/json" }), async (req, res) => {
  if (!stripe) return res.status(503).send("Payments not configured");
  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(req.body, req.get("stripe-signature") ?? "", env.STRIPE_WEBHOOK_SECRET!);
  } catch {
    return res.status(400).send("Invalid signature");
  }
  if (event.type === "checkout.session.completed" || event.type === "checkout.session.async_payment_succeeded") {
    const s = event.data.object as Stripe.Checkout.Session;
    if (s.payment_status === "paid" && s.metadata?.purpose === "storepilot_setup") await markPaid(s.id);
  }
  res.json({ received: true });
});

billingRouter.use(requireUser);

billingRouter.get("/status", async (req, res) => {
  const userId = req.user!.id;
  // If a webhook is delayed, confirm recent pending sessions directly with Stripe.
  if (stripe && !(await hasPaid(userId))) {
    const pending = await db.query<{ id: string }>(
      "select id from payments where user_id = $1 and status = 'pending' and created_at > now() - interval '1 day' order by created_at desc limit 3",
      [userId],
    );
    for (const p of pending) {
      try {
        const s = await stripe.checkout.sessions.retrieve(p.id);
        if (s.payment_status === "paid") await markPaid(s.id);
      } catch {
        /* ignore — webhook remains the source of truth */
      }
    }
  }
  res.json({ paid: await hasPaid(userId), configured: features.payments });
});

billingRouter.post("/checkout", async (req, res) => {
  if (!stripe) return res.status(503).json({ error: "Payments are not connected yet." });
  const user = req.user!;
  if (await hasPaid(user.id)) return res.status(409).json({ error: "Your setup fee is already paid." });
  const session = await stripe.checkout.sessions.create({
    mode: "payment",
    customer_email: user.email,
    client_reference_id: user.id,
    metadata: { purpose: "storepilot_setup", user_id: user.id },
    line_items: [
      {
        quantity: 1,
        price_data: {
          currency: "usd",
          unit_amount: SETUP_AMOUNT_CENTS,
          product_data: {
            name: "StorePilot AI — store setup",
            description: "StorePilot AI setup only. Shopify subscription and third-party charges are separate.",
          },
        },
      },
    ],
    success_url: `${env.APP_URL}/#/app/wizard?step=4&checkout=success`,
    cancel_url: `${env.APP_URL}/#/app/wizard?step=4&checkout=cancelled`,
  });
  await db.query("insert into payments (id, user_id, status, amount_cents) values ($1, $2, 'pending', $3)", [session.id, user.id, SETUP_AMOUNT_CENTS]);
  res.json({ url: session.url });
});
