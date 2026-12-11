// Vercel entry point: vercel.json rewrites every /api/* request here, and the Express app
// sees the original path (e.g. /api/auth/login). Locally, `npm run dev` runs server/index.ts instead.
import { app } from "../server/index.js";

export default app;
