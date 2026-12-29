import type { Config, Context } from "@netlify/functions";
import { extractSession, generateLicenseKey } from "../lib/auth";
import { jsonResponse, loadDb, saveDb, toProfile } from "../lib/store";

const PROMO_CODES: Record<string, number> = {
  ARCA10: 0.1,
  VOLT20: 0.2,
};

export default async (req: Request, context: Context) => {
  if (req.method !== "POST") {
    return jsonResponse({ error: "Method not allowed" }, 405);
  }

  const session = extractSession(req, context);
  if (!session) {
    return jsonResponse({ error: "Please sign in to complete checkout." }, 401);
  }

  const { db } = await loadDb();
  const user = db.users.find((u) => u.id === session.uid);
  if (!user) {
    return jsonResponse({ error: "Account not found." }, 401);
  }

  if (user.cart.length === 0) {
    return jsonResponse({ error: "Your cart is empty" }, 400);
  }

  const body = (await req.json().catch(() => ({}))) as {
    paymentMethod?: string;
    promoCode?: string;
    giftRecipient?: string | null;
  };

  const paymentMethod = body.paymentMethod || "ARCA Wallet";
  const normalizedPromo = (body.promoCode ?? "").trim().toUpperCase();
  const promoRate = PROMO_CODES[normalizedPromo] ?? 0;

  let retailSubtotal = 0;
  let saleSubtotal = 0;
  const lineItems: {
    gameId: string;
    title: string;
    edition: "Standard" | "Deluxe";
    priceCents: number;
  }[] = [];

  for (const item of user.cart) {
    const game = db.games.find((g) => g.id === item.gameId);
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

  if (paymentMethod === "ARCA Wallet" && user.walletCents < totalCents) {
    return jsonResponse(
      {
        error: `Insufficient ARCA Wallet balance ($${(user.walletCents / 100).toFixed(
          2
        )} available). Select Visa or PayPal to complete checkout.`,
      },
      400
    );
  }

  if (paymentMethod === "ARCA Wallet") {
    user.walletCents -= totalCents;
  }

  const giftRecipient = body.giftRecipient?.trim() || null;
  const now = new Date().toISOString();

  // Issue license keys to buyer (or matching recipient user account if gifted)
  const recipientUser = giftRecipient
    ? db.users.find((u) => u.handle.toLowerCase() === giftRecipient.toLowerCase()) ?? null
    : user;

  if (recipientUser) {
    for (const item of lineItems) {
      const existing = recipientUser.library.find((l) => l.gameId === item.gameId);
      if (!existing) {
        recipientUser.library.unshift({
          gameId: item.gameId,
          installed: false,
          favorite: false,
          collection: giftRecipient ? `Gift from ${user.handle}` : "Recent Purchases",
          playtimeHours: 0,
          lastPlayed: "Never",
          cloudSync: "Up to date",
          achievementsUnlocked: 0,
          achievementsTotal: 40,
          ownedEdition: item.edition,
          licenseKey: generateLicenseKey(recipientUser.id, item.gameId),
          licenseRevoked: false,
          acquiredAt: now,
        });
      } else {
        existing.ownedEdition = item.edition;
        existing.licenseRevoked = false;
      }
      recipientUser.wishlist = recipientUser.wishlist.filter((id) => id !== item.gameId);
    }
  }

  const order = {
    id: `ARC-${Math.floor(100000 + Math.random() * 900000)}`,
    userId: user.id,
    userHandle: user.handle,
    items: lineItems,
    promoCode: promoRate > 0 ? normalizedPromo : null,
    giftRecipient,
    paymentMethod,
    subtotalCents: retailSubtotal,
    discountCents: totalDiscount,
    totalCents,
    createdAt: now,
  };

  db.orders.unshift(order);
  user.cart = [];

  db.activities.unshift({
    id: `act-${Date.now()}`,
    actor: user.handle,
    verb: giftRecipient ? `gifted ${lineItems.map((i) => i.title).join(", ")} to` : "acquired",
    highlight: giftRecipient ? giftRecipient : lineItems.map((i) => i.title).join(", "),
    context: giftRecipient ? "" : "via ARCA Store",
    accent: "volt",
    timeAgo: "Just now",
  });
  db.activities = db.activities.slice(0, 10);

  await saveDb(db);
  return jsonResponse({
    order,
    profile: toProfile(user),
    library: user.library,
    cart: user.cart,
    wishlist: user.wishlist,
    activities: db.activities,
    orders: db.orders.filter((o) => o.userId === user.id),
  });
};

export const config: Config = {
  path: "/api/checkout",
};
