import type { Config, Context } from "@netlify/functions";
import { jsonResponse, loadState } from "../lib/store";

export default async (req: Request, context: Context) => {
  if (req.method !== "GET") {
    return jsonResponse({ error: "Method not allowed" }, 405);
  }

  const { state } = await loadState();
  const slug = context.params?.slug;

  if (slug) {
    const game = state.games.find((g) => g.slug === slug || g.id === slug);
    if (!game) {
      return jsonResponse({ error: "Game not found" }, 404);
    }
    const reviews = state.reviews.filter((r) => r.gameId === game.id);
    const owned = state.library.find((l) => l.gameId === game.id) ?? null;
    const inCart = state.cart.find((c) => c.gameId === game.id) ?? null;
    const wishlisted = state.wishlist.includes(game.id);
    return jsonResponse({ game, reviews, owned, inCart, wishlisted });
  }

  const url = new URL(req.url);
  const q = (url.searchParams.get("q") ?? "").trim().toLowerCase();
  const genre = (url.searchParams.get("genre") ?? "").trim().toLowerCase();

  const filtered = state.games.filter((g) => {
    const matchesQ =
      !q ||
      g.title.toLowerCase().includes(q) ||
      g.developer.toLowerCase().includes(q) ||
      g.genre.toLowerCase().includes(q) ||
      g.tags.some((t) => t.toLowerCase().includes(q));
    const matchesGenre = !genre || genre === "all" || g.genre.toLowerCase() === genre;
    return matchesQ && matchesGenre;
  });

  return jsonResponse({ games: filtered });
};

export const config: Config = {
  path: ["/api/games", "/api/games/:slug"],
};
