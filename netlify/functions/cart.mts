import type { Config } from "@netlify/functions";
import { jsonResponse, loadState, saveState } from "../lib/store";

export default async (req: Request) => {
  const { state } = await loadState();

  if (req.method === "GET") {
    return jsonResponse({ cart: state.cart });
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
    const game = state.games.find((g) => g.id === gameId);
    if (!game) {
      return jsonResponse({ error: "Game not found" }, 404);
    }

    const existing = state.cart.find((c) => c.gameId === gameId);
    if (existing) {
      existing.edition = edition;
    } else {
      state.cart.push({
        id: `cart-${gameId}-${Date.now()}`,
        gameId,
        edition,
      });
    }

    await saveState(state);
    return jsonResponse({ cart: state.cart, message: `Added ${game.title} (${edition}) to cart` });
  }

  if (req.method === "DELETE") {
    const body = (await req.json().catch(() => ({}))) as {
      gameId?: string;
      moveToWishlist?: boolean;
    };
    if (!body.gameId) {
      return jsonResponse({ error: "gameId is required" }, 400);
    }
    state.cart = state.cart.filter((c) => c.gameId !== body.gameId);
    if (body.moveToWishlist && !state.wishlist.includes(body.gameId)) {
      state.wishlist.push(body.gameId);
    }
    await saveState(state);
    return jsonResponse({ cart: state.cart, wishlist: state.wishlist });
  }

  return jsonResponse({ error: "Method not allowed" }, 405);
};

export const config: Config = {
  path: "/api/cart",
};
