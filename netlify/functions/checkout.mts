import type { Config } from "@netlify/functions";
import { jsonResponse, loadState, saveState } from "../lib/store";

const PROMO_CODES: Record<string, number> = {
  KINETIC10: 0.1,
  VOLT20: 0.2,
};

export default async (req: Request) => {
  if (req.method !== "POST") {
    return jsonResponse({ error: "Method not allowed" }, 405);
  }

  const { state } = await loadState();
  if (state.cart.length === 0) {
    return jsonResponse({ error: "Your cart is empty" }, 400);
  }

  const body = (await req.json().catch(() => ({}))) as {
    paymentMethod?: string;
    promoCode?: string;
    giftRecipient?: string | null;
  };

  const paymentMethod = body.paymentMethod || "KINETIC Wallet";
  const normalizedPromo = (body.promoCode ?? "").trim().toUpperCase();
  const promoRate = PROMO_CODES[normalizedPromo] ?? 0;

  let retailSubtotal = 0;
  let saleSubtotal = 0;
  const lineItems: { gameId: string; title: string; edition: "Standard" | "Deluxe"; priceCents: number }[] = [];

  for (const item of state.cart) {
    const game = state.games.find((g) => g.id === item.gameId);
    if (!game) continue;
    const retail = item.edition === "Deluxe" ? game.retailCents + 1500 : game.retailCents;
    const price = item.edition === "Deluxe" ? game.deluxeCents : game.saleCents;
    retailSubtotal += retail;
    saleSubtotal += price;
    lineItems.push({
      gameId: game.id,
      title: game.title,
      edition: item.edition,
      priceCents: price,
    });
  }

  const promoDiscount = Math.round(saleSubtotal * promoRate);
  const totalCents = Math.max(0, saleSubtotal - promoDiscount);
  const totalDiscount = retailSubtotal - totalCents;

  if (paymentMethod === "KINETIC Wallet" && state.profile.walletCents < totalCents) {
    return jsonResponse(
      {
        error: `Insufficient KINETIC Wallet balance ($${(state.profile.walletCents / 100).toFixed(2)} available). Select Visa or PayPal to complete checkout.`,
      },
      400
    );
  }

  if (paymentMethod === "KINETIC Wallet") {
    state.profile.walletCents -= totalCents;
  }

  const giftRecipient = body.giftRecipient?.trim() || null;

  // Add purchased games to user library (unless gifted)
  if (!giftRecipient) {
    for (const item of lineItems) {
      const existing = state.library.find((l) => l.gameId === item.gameId);
      if (!existing) {
        state.library.unshift({
          gameId: item.gameId,
          installed: false,
          favorite: false,
          collection: "Recent Purchases",
          playtimeHours: 0,
          lastPlayed: "Never",
          cloudSync: "Up to date",
          achievementsUnlocked: 0,
          achievementsTotal: 40,
          ownedEdition: item.edition,
        });
      } else {
        existing.ownedEdition = item.edition;
      }
      state.wishlist = state.wishlist.filter((id) => id !== item.gameId);
    }
  }

  const order = {
    id: `KIN-${Math.floor(100000 + Math.random() * 900000)}`,
    items: lineItems,
    promoCode: promoRate > 0 ? normalizedPromo : null,
    giftRecipient,
    paymentMethod,
    subtotalCents: retailSubtotal,
    discountCents: totalDiscount,
    totalCents,
    createdAt: new Date().toISOString(),
  };

  state.orders.unshift(order);
  state.cart = [];

  state.activities.unshift({
    id: `act-${Date.now()}`,
    actor: state.profile.handle,
    verb: giftRecipient ? `gifted ${lineItems.map((i) => i.title).join(", ")} to` : "acquired",
    highlight: giftRecipient ? giftRecipient : lineItems.map((i) => i.title).join(", "),
    context: giftRecipient ? "" : "via KINETIC Store",
    accent: "volt",
    timeAgo: "Just now",
  });
  state.activities = state.activities.slice(0, 8);

  await saveState(state);
  return jsonResponse({
    order,
    profile: state.profile,
    library: state.library,
    cart: state.cart,
    wishlist: state.wishlist,
    activities: state.activities,
    orders: state.orders,
  });
};

export const config: Config = {
  path: "/api/checkout",
};
