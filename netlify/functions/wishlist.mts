import type { Config } from "@netlify/functions";
import { jsonResponse, loadState, saveState } from "../lib/store";

export default async (req: Request) => {
  if (req.method !== "POST") {
    return jsonResponse({ error: "Method not allowed" }, 405);
  }
  const { state } = await loadState();
  const body = (await req.json().catch(() => ({}))) as { gameId?: string };
  if (!body.gameId) {
    return jsonResponse({ error: "gameId is required" }, 400);
  }
  const game = state.games.find((g) => g.id === body.gameId);
  if (!game) {
    return jsonResponse({ error: "Game not found" }, 404);
  }

  const idx = state.wishlist.indexOf(body.gameId);
  let wishlisted: boolean;
  if (idx >= 0) {
    state.wishlist.splice(idx, 1);
    wishlisted = false;
  } else {
    state.wishlist.push(body.gameId);
    wishlisted = true;
    state.activities.unshift({
      id: `act-${Date.now()}`,
      actor: state.profile.handle,
      verb: "wishlisted",
      highlight: game.title,
      context: "",
      accent: "volt",
      timeAgo: "Just now",
    });
    state.activities = state.activities.slice(0, 8);
  }

  await saveState(state);
  return jsonResponse({ wishlist: state.wishlist, wishlisted, activities: state.activities });
};

export const config: Config = {
  path: "/api/wishlist",
};
