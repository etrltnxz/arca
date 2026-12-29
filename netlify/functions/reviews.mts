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
    return jsonResponse({ error: "Please sign in to publish a review." }, 401);
  }

  const { db } = await loadDb();
  const user = db.users.find((u) => u.id === session.uid);
  if (!user) {
    return jsonResponse({ error: "Account not found." }, 401);
  }

  const body = (await req.json().catch(() => ({}))) as {
    gameId?: string;
    recommended?: boolean;
    body?: string;
  };

  if (!body.gameId || !body.body?.trim()) {
    return jsonResponse({ error: "gameId and review text are required" }, 400);
  }

  const game = db.games.find((g) => g.id === body.gameId);
  if (!game) {
    return jsonResponse({ error: "Game not found" }, 404);
  }

  const lib = user.library.find((l) => l.gameId === game.id);
  const review = {
    id: `rev-${Date.now()}`,
    gameId: game.id,
    author: user.handle,
    hoursPlayed: lib?.playtimeHours ?? 1.2,
    recommended: body.recommended !== false,
    body: body.body.trim().slice(0, 600),
    createdAt: "Just now",
  };

  db.reviews.unshift(review);
  game.reviewCount += 1;

  db.activities.unshift({
    id: `act-${Date.now()}`,
    actor: user.handle,
    verb: "reviewed",
    highlight: game.title,
    context: review.recommended ? "• Recommended" : "• Not Recommended",
    accent: "cyan",
    timeAgo: "Just now",
  });
  db.activities = db.activities.slice(0, 10);

  await saveDb(db);
  return jsonResponse(
    { review, reviews: db.reviews, games: db.games, activities: db.activities },
    201
  );
};

export const config: Config = {
  path: "/api/reviews",
};
