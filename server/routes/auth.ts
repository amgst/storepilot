import crypto from "node:crypto";
import { Router, type NextFunction, type Request, type Response } from "express";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { db } from "../db.js";
import { adminEmails, isProd } from "../env.js";
import { randomToken, rateLimit, sha256 } from "../security.js";

export type AuthedUser = { id: string; email: string; name: string; created_at: string };
declare module "express-serve-static-core" {
  interface Request {
    user?: AuthedUser;
  }
}

const COOKIE = "sp_session";
const DUMMY_HASH = bcrypt.hashSync(randomToken(), 12);
const SESSION_DAYS = 30;

async function createSession(res: Response, userId: string) {
  const token = randomToken();
  const expires = new Date(Date.now() + SESSION_DAYS * 864e5);
  await db.query("insert into sessions (token_hash, user_id, expires_at) values ($1, $2, $3)", [sha256(token), userId, expires]);
  res.cookie(COOKIE, token, { httpOnly: true, secure: isProd, sameSite: "lax", expires, path: "/" });
}

/** Attaches req.user when a valid session cookie is present. */
export async function loadUser(req: Request, _res: Response, next: NextFunction) {
  const token = req.cookies?.[COOKIE];
  if (typeof token === "string" && token) {
    const rows = await db.query<AuthedUser>(
      `select u.id, u.email, u.name, u.created_at from sessions s join users u on u.id = s.user_id
       where s.token_hash = $1 and s.expires_at > now()`,
      [sha256(token)],
    );
    if (rows[0]) req.user = rows[0];
  }
  next();
}

export function requireUser(req: Request, res: Response, next: NextFunction) {
  if (!req.user) return res.status(401).json({ error: "Please log in." });
  next();
}

export const isAdmin = (u: AuthedUser) => adminEmails.has(u.email.toLowerCase());

export function requireAdmin(req: Request, res: Response, next: NextFunction) {
  if (!req.user) return res.status(401).json({ error: "Please log in." });
  if (!isAdmin(req.user)) return res.status(403).json({ error: "Admins only." });
  next();
}

const publicUser = (u: AuthedUser) => ({ id: u.id, email: u.email, name: u.name, createdAt: u.created_at, isAdmin: isAdmin(u) });

const registerSchema = z.object({
  name: z.string().trim().min(2, "Enter your name.").max(80),
  email: z.string().trim().toLowerCase().email("Enter a valid email address.").max(200),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters.")
    .max(200)
    .refine((p) => /[a-z]/.test(p) && /[A-Z]/.test(p) && /\d/.test(p), "Password needs upper and lower case letters and a number."),
});
const loginSchema = z.object({ email: z.string().trim().toLowerCase().email(), password: z.string().min(1).max(200) });

export const authRouter = Router();
const limiter = rateLimit(20, 15 * 60 * 1000);

authRouter.post("/register", limiter, async (req, res) => {
  const parsed = registerSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.issues[0]?.message ?? "Invalid details." });
  const { name, email, password } = parsed.data;
  const exists = await db.query("select 1 from users where email = $1", [email]);
  if (exists.length) return res.status(409).json({ error: "An account with this email already exists." });
  const id = crypto.randomUUID();
  await db.query("insert into users (id, email, name, password_hash) values ($1, $2, $3, $4)", [id, email, name, await bcrypt.hash(password, 12)]);
  await createSession(res, id);
  const [user] = await db.query<AuthedUser>("select id, email, name, created_at from users where id = $1", [id]);
  res.status(201).json({ user: publicUser(user) });
});

authRouter.post("/login", limiter, async (req, res) => {
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: "Email or password is incorrect." });
  const [row] = await db.query<AuthedUser & { password_hash: string }>("select * from users where email = $1", [parsed.data.email]);
  // Compare against a dummy hash when the user doesn't exist, so timing doesn't reveal accounts.
  const ok = await bcrypt.compare(parsed.data.password, row?.password_hash ?? DUMMY_HASH);
  if (!row || !ok) return res.status(401).json({ error: "Email or password is incorrect." });
  await createSession(res, row.id);
  res.json({ user: publicUser(row) });
});

authRouter.post("/logout", async (req, res) => {
  const token = req.cookies?.[COOKIE];
  if (typeof token === "string") await db.query("delete from sessions where token_hash = $1", [sha256(token)]);
  res.clearCookie(COOKIE, { path: "/" });
  res.json({ ok: true });
});

authRouter.get("/me", (req, res) => {
  res.json({ user: req.user ? publicUser(req.user) : null });
});
