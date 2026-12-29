import type { Config, Context } from "@netlify/functions";
import { extractSession } from "../lib/auth";
import { buildClientState, jsonResponse, loadDb } from "../lib/store";

export default async (req: Request, context: Context) => {
  if (req.method !== "GET") {
    return jsonResponse({ error: "Method not allowed" }, 405);
  }
  const session = extractSession(req, context);
  const { db, engine } = await loadDb();
  return jsonResponse(buildClientState(db, session?.uid ?? null, engine));
};

export const config: Config = {
  path: "/api/bootstrap",
};
