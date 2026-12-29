import type { Config } from "@netlify/functions";
import { jsonResponse, loadState, saveState } from "../lib/store";

export default async (req: Request) => {
  if (req.method !== "POST") {
    return jsonResponse({ error: "Method not allowed" }, 405);
  }

  const { state } = await loadState();
  const body = (await req.json().catch(() => ({}))) as {
    gameId?: string;
    recommended?: boolean;
    body?: string;
  };

  if (!body.gameId || !body.body?.trim()) {
    return jsonResponse({ error: "gameId and review text are required" }, 400);
  }

  const game = state.games.find((g) => g.id === body.gameId);
  if (!game) {
    return jsonResponse({ error: "Game not found" }, 404);
  }

  const lib = state.library.find((l) => l.gameId === game.id);
  const review = {
    id: `rev-${Date.now()}`,
    gameId: game.id,
    author: state.profile.handle,
    hoursPlayed: lib?.playtimeHours ?? 1.2,
    recommended: body.recommended !== false,
    body: body.body.trim().slice(0, 600),
    createdAt: "Just now",
  };

  state.reviews.unshift(review);
  game.reviewCount += 1;

  state.activities.unshift({
    id: `act-${Date.now()}`,
    actor: state.profile.handle,
    verb: "reviewed",
    highlight: game.title,
    context: review.recommended ? "• Recommended" : "• Not Recommended",
    accent: "cyan",
    timeAgo: "Just now",
  });
  state.activities = state.activities.slice(0, 8);

  await saveState(state);
  return jsonResponse({ review, reviews: state.reviews, games: state.games, activities: state.activities }, 201);
};

export const config: Config = {
  path: "/api/reviews",
};
