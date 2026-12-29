import type { Config, Context } from "@netlify/functions";
import { extractSession, isSameOrigin } from "../lib/auth";
import { jsonResponse, loadDb, saveDb } from "../lib/store";

export default async (req: Request, context: Context) => {
  if (req.method !== "POST") {
    return jsonResponse({ error: "Method not allowed" }, 405);
  }
  if (!isSameOrigin(req)) {
    return jsonResponse({ error: "Cross-origin mutation rejected." }, 403);
  }
  const session = extractSession(req, context);
  if (!session) {
    return jsonResponse({ error: "Please sign in to save games to your wishlist." }, 401);
  }

  const { db } = await loadDb();
  const user = db.users.find((u) => u.id === session.uid);
  if (!user) {
    return jsonResponse({ error: "Account not found." }, 401);
  }

  const body = (await req.json().catch(() => ({}))) as { gameId?: string };
  if (!body.gameId) {
    return jsonResponse({ error: "gameId is required" }, 400);
  }
  const game = db.games.find((g) => g.id === body.gameId);
  if (!game) {
    return jsonResponse({ error: "Game not found" }, 404);
  }

  const idx = user.wishlist.indexOf(body.gameId);
  let wishlisted: boolean;
  if (idx >= 0) {
    user.wishlist.splice(idx, 1);
    wishlisted = false;
  } else {
    user.wishlist.push(body.gameId);
    wishlisted = true;
    db.activities.unshift({
      id: `act-${Date.now()}`,
      actor: user.handle,
      verb: "wishlisted",
      highlight: game.title,
      context: "",
      accent: "volt",
      timeAgo: "Just now",
    });
    db.activities = db.activities.slice(0, 10);
  }

  await saveDb(db);
  return jsonResponse({ wishlist: user.wishlist, wishlisted, activities: db.activities });
};

export const config: Config = {
  path: "/api/wishlist",
};
