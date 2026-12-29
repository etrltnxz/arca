import type { Config, Context } from "@netlify/functions";
import { extractSession } from "../lib/auth";
import { jsonResponse, loadDb } from "../lib/store";

export default async (req: Request, context: Context) => {
  if (req.method !== "GET") {
    return jsonResponse({ error: "Method not allowed" }, 405);
  }

  const { db } = await loadDb();
  const session = extractSession(req, context);
  const user = session ? db.users.find((u) => u.id === session.uid) ?? null : null;
  const slug = context.params?.slug;

  if (slug) {
    const game = db.games.find((g) => g.slug === slug || g.id === slug);
    if (!game) {
      return jsonResponse({ error: "Game not found" }, 404);
    }
    const reviews = db.reviews.filter((r) => r.gameId === game.id);
    const owned = user?.library.find((l) => l.gameId === game.id) ?? null;
    const inCart = user?.cart.find((c) => c.gameId === game.id) ?? null;
    const wishlisted = user ? user.wishlist.includes(game.id) : false;
    return jsonResponse({ game, reviews, owned, inCart, wishlisted });
  }

  const url = new URL(req.url);
  const q = (url.searchParams.get("q") ?? "").trim().toLowerCase();
  const category = (url.searchParams.get("category") ?? url.searchParams.get("genre") ?? "")
    .trim()
    .toLowerCase();
  const price = (url.searchParams.get("price") ?? "all").trim().toLowerCase();
  const tag = (url.searchParams.get("tag") ?? "").trim().toLowerCase();
  const ownedOnly = url.searchParams.get("owned") === "true";

  const ownedIds = new Set(
    (user?.library ?? []).filter((l) => !l.licenseRevoked).map((l) => l.gameId)
  );

  const filtered = db.games.filter((g) => {
    const matchesQ =
      !q ||
      g.title.toLowerCase().includes(q) ||
      g.developer.toLowerCase().includes(q) ||
      g.category.toLowerCase().includes(q) ||
      g.tags.some((t) => t.toLowerCase().includes(q));
    const matchesCat =
      !category ||
      category === "all" ||
      g.category.toLowerCase() === category ||
      g.genre.toLowerCase() === category;
    const matchesTag = !tag || g.tags.some((t) => t.toLowerCase() === tag);
    const matchesPrice =
      price === "all" ||
      (price === "free" && g.saleCents === 0) ||
      (price === "under20" && g.saleCents > 0 && g.saleCents <= 2000) ||
      (price === "sale" && g.discountPct > 0);
    const matchesOwned = !ownedOnly || ownedIds.has(g.id);
    return matchesQ && matchesCat && matchesTag && matchesPrice && matchesOwned;
  });

  return jsonResponse({ games: filtered });
};

export const config: Config = {
  path: ["/api/games", "/api/games/:slug"],
};
