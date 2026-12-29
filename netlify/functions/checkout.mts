import type { Config, Context } from "@netlify/functions";
import { extractSession, generateLicenseKey, isSameOrigin } from "../lib/auth";
import { jsonResponse, mutateDb, toProfile } from "../lib/store";

export const PROMO_CODES: Record<string, number> = {
  ARCA10: 0.1,
  VOLT20: 0.2,
};

export const ALLOWED_PAYMENT_METHODS = ["ARCA Wallet", "Visa •••• 4242", "PayPal"] as const;

export function calculateOrderTotals(
  items: { retailCents: number; priceCents: number }[],
  promoCode?: string
): {
  promoCode: string | null;
  subtotalCents: number;
  discountCents: number;
  totalCents: number;
} {
  const normalizedPromo = (promoCode ?? "").trim().toUpperCase();
  const promoRate = PROMO_CODES[normalizedPromo] ?? 0;
  const retailSubtotal = items.reduce((s, i) => s + i.retailCents, 0);
  const saleSubtotal = items.reduce((s, i) => s + i.priceCents, 0);
  const promoDiscount = Math.round(saleSubtotal * promoRate);
  const totalCents = Math.max(0, saleSubtotal - promoDiscount);
  return {
    promoCode: promoRate > 0 ? normalizedPromo : null,
    subtotalCents: retailSubtotal,
    discountCents: Math.max(0, retailSubtotal - totalCents),
    totalCents,
  };
}

export default async (req: Request, context: Context) => {
  if (req.method !== "POST") {
    return jsonResponse({ error: "Method not allowed" }, 405);
  }
  if (!isSameOrigin(req)) {
    return jsonResponse({ error: "Cross-origin mutation rejected." }, 403);
  }

  const session = extractSession(req, context);
  if (!session) {
    return jsonResponse({ error: "Please sign in to complete checkout." }, 401);
  }

  const body = (await req.json().catch(() => ({}))) as {
    paymentMethod?: string;
    promoCode?: string;
    giftRecipient?: string | null;
    sandboxConfirm?: boolean;
  };

  const paymentMethod = body.paymentMethod ?? "ARCA Wallet";
  if (!ALLOWED_PAYMENT_METHODS.includes(paymentMethod as (typeof ALLOWED_PAYMENT_METHODS)[number])) {
    return jsonResponse({ error: "Unsupported payment method." }, 400);
  }

  // shortcut: Visa/PayPal are simulated sandbox checkouts; replace with Stripe/PayPal webhook verification before accepting real money
  if (paymentMethod !== "ARCA Wallet" && body.sandboxConfirm !== true) {
    return jsonResponse(
      { error: "External payment methods require explicit sandbox confirmation." },
      400
    );
  }

  return mutateDb(async (db) => {
    const user = db.users.find((u) => u.id === session.uid);
    if (!user) {
      return { result: jsonResponse({ error: "Account not found." }, 401), persist: false };
    }

    if (user.cart.length === 0) {
      return { result: jsonResponse({ error: "Your cart is empty." }, 400), persist: false };
    }

    const lineItems: {
      gameId: string;
      title: string;
      edition: "Standard" | "Deluxe";
      retailCents: number;
      priceCents: number;
    }[] = [];

    for (const item of user.cart) {
      const game = db.games.find((g) => g.id === item.gameId);
      if (!game) continue;
      const retail = item.edition === "Deluxe" ? game.retailCents + 1500 : game.retailCents;
      const price = item.edition === "Deluxe" ? game.deluxeCents : game.saleCents;
      lineItems.push({
        gameId: game.id,
        title: game.title,
        edition: item.edition,
        retailCents: retail,
        priceCents: price,
      });
    }

    if (lineItems.length === 0) {
      user.cart = [];
      return {
        result: jsonResponse(
          { error: "All games in your cart are no longer available in the catalog." },
          400
        ),
        persist: true,
      };
    }

    const totals = calculateOrderTotals(lineItems, body.promoCode);

    if (paymentMethod === "ARCA Wallet" && user.walletCents < totals.totalCents) {
      return {
        result: jsonResponse(
          {
            error: `Insufficient ARCA Wallet balance ($${(user.walletCents / 100).toFixed(
              2
            )} available). Select Visa or PayPal to complete checkout.`,
          },
          400
        ),
        persist: false,
      };
    }

    if (paymentMethod === "ARCA Wallet") {
      user.walletCents -= totals.totalCents;
    }

    const giftRecipient = body.giftRecipient?.trim() || null;
    const now = new Date().toISOString();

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
      items: lineItems.map(({ gameId, title, edition, priceCents }) => ({
        gameId,
        title,
        edition,
        priceCents,
      })),
      promoCode: totals.promoCode,
      giftRecipient,
      paymentMethod,
      subtotalCents: totals.subtotalCents,
      discountCents: totals.discountCents,
      totalCents: totals.totalCents,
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

    return {
      result: jsonResponse({
        order,
        profile: toProfile(user),
        library: user.library,
        cart: user.cart,
        wishlist: user.wishlist,
        activities: db.activities,
        orders: db.orders.filter((o) => o.userId === user.id),
      }),
      persist: true,
    };
  });
};

export const config: Config = {
  path: "/api/checkout",
};
