import type { Config, Context } from "@netlify/functions";
import { extractSession, isSameOrigin } from "../lib/auth";
import { jsonResponse, loadDb, saveDb } from "../lib/store";

export default async (req: Request, context: Context) => {
  if (req.method !== "GET" && !isSameOrigin(req)) {
    return jsonResponse({ error: "Cross-origin mutation rejected." }, 403);
  }
  const session = extractSession(req, context);
  if (!session) {
    return jsonResponse({ error: "Please sign in to manage your cart." }, 401);
  }

  const { db } = await loadDb();
  const user = db.users.find((u) => u.id === session.uid);
  if (!user) {
    return jsonResponse({ error: "Account not found." }, 401);
  }

  if (req.method === "GET") {
    return jsonResponse({ cart: user.cart });
  }

  if (req.method === "POST") {
    const body = (await req.json().catch(() => ({}))) as {
      gameId?: string;
      edition?: "Standard" | "Deluxe";
    };
    const gameId = body.gameId;
    const edition = body.edition === "Deluxe" ? "Deluxe" : "Standard";
    if (!gameId) {
      return jsonResponse({ error: "gameId is required" }, 400);
    }
    const game = db.games.find((g) => g.id === gameId);
    if (!game) {
      return jsonResponse({ error: "Game not found" }, 404);
    }

    const existing = user.cart.find((c) => c.gameId === gameId);
    if (existing) {
      existing.edition = edition;
    } else {
      user.cart.push({
        id: `cart-${gameId}-${Date.now()}`,
        gameId,
        edition,
      });
    }

    await saveDb(db);
    return jsonResponse({ cart: user.cart, message: `Added ${game.title} (${edition}) to cart` });
  }

  if (req.method === "DELETE") {
    const body = (await req.json().catch(() => ({}))) as {
      gameId?: string;
      moveToWishlist?: boolean;
    };
    if (!body.gameId) {
      return jsonResponse({ error: "gameId is required" }, 400);
    }
    user.cart = user.cart.filter((c) => c.gameId !== body.gameId);
    if (body.moveToWishlist && !user.wishlist.includes(body.gameId)) {
      user.wishlist.push(body.gameId);
    }
    await saveDb(db);
    return jsonResponse({ cart: user.cart, wishlist: user.wishlist });
  }

  return jsonResponse({ error: "Method not allowed" }, 405);
};

export const config: Config = {
  path: "/api/cart",
};
