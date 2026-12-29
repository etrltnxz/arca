import type { Config, Context } from "@netlify/functions";
import type { Game } from "../../src/lib/types";
import { extractSession, generateLicenseKey } from "../lib/auth";
import { jsonResponse, loadDb, saveDb, toPublicUserSummary } from "../lib/store";

function slugify(input: string): string {
  return input
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export default async (req: Request, context: Context) => {
  const session = extractSession(req, context);
  if (!session) {
    return jsonResponse({ error: "Authentication required" }, 401);
  }
  if (session.role !== "admin") {
    return jsonResponse({ error: "Forbidden — Admin role required" }, 403);
  }

  const { db, engine } = await loadDb();
  const url = new URL(req.url);
  const resource = url.pathname.split("/").pop();

  // GET /api/admin/overview
  if (resource === "overview" && req.method === "GET") {
    const totalRevenueCents = db.orders.reduce((sum, o) => sum + o.totalCents, 0);
    const activeLicenses = db.users.reduce(
      (sum, u) => sum + u.library.filter((l) => !l.licenseRevoked).length,
      0
    );
    return jsonResponse({
      stats: {
        totalRevenueCents,
        totalOrders: db.orders.length,
        totalUsers: db.users.length,
        totalGames: db.games.length,
        activeLicenses,
        storageEngine: engine,
      },
      games: db.games,
      users: db.users.map(toPublicUserSummary),
      orders: db.orders,
      licenseAudit: db.licenseAudit,
    });
  }

  // CRUD /api/admin/games
  if (resource === "games") {
    if (req.method === "POST") {
      const body = (await req.json().catch(() => ({}))) as Partial<Game>;
      const title = (body.title ?? "").trim();
      const developer = (body.developer ?? "ARCA Studios").trim();
      const category = (body.category ?? body.genre ?? "Action RPG").trim();
      if (!title) {
        return jsonResponse({ error: "Game title is required" }, 400);
      }

      const baseSlug = slugify(title) || `game-${Date.now()}`;
      const id = db.games.some((g) => g.id === baseSlug)
        ? `${baseSlug}-${Date.now().toString(36).slice(-3)}`
        : baseSlug;

      const retailCents = Math.max(0, Math.round(Number(body.retailCents ?? 3999)));
      const discountPct = Math.min(100, Math.max(0, Math.round(Number(body.discountPct ?? 0))));
      const isWeeklyFree = Boolean(body.isWeeklyFree);
      const saleCents = isWeeklyFree
        ? 0
        : body.saleCents !== undefined
          ? Math.max(0, Math.round(Number(body.saleCents)))
          : Math.round(retailCents * (1 - discountPct / 100));
      const deluxeCents = Math.max(saleCents, Math.round(Number(body.deluxeCents ?? saleCents + 1500)));

      const coverImage = body.coverImage?.trim() || "/images/hero_solaris_drift.jpg";

      const newGame: Game = {
        id,
        slug: id,
        title,
        developer,
        genre: category,
        category,
        tags: Array.isArray(body.tags) && body.tags.length > 0 ? body.tags : [category, "Controller Ready"],
        tagline: body.tagline?.trim() || `${title} — curated title published on ARCA Client.`,
        description:
          body.description?.trim() ||
          `${title} by ${developer}. Optimized for desktop play with full ARCA Cloud Saves, achievements, and verified license telemetry.`,
        releaseDate: body.releaseDate?.trim() || "Dec 29, 2026",
        retailCents,
        saleCents,
        deluxeCents,
        discountPct: isWeeklyFree ? 100 : discountPct,
        offerEnds: discountPct > 0 || isWeeklyFree ? "Jan 10" : null,
        isWeeklyFree,
        badge: isWeeklyFree
          ? "Weekly Free Spotlight"
          : discountPct >= 40
            ? "Deep Discount"
            : "New Release",
        ratingPct: 95,
        reviewCount: 1,
        sizeGb: Number(body.sizeGb ?? 38.5),
        heroImage: body.heroImage?.trim() || coverImage,
        coverImage,
        screenshots: [coverImage],
        minSpecs: {
          cpu: "Ryzen 5 5600 / i5-12400",
          ram: "16 GB DDR4",
          gpu: "RTX 3060 / RX 6600 XT",
          storage: `${Number(body.sizeGb ?? 38.5)} GB SSD`,
        },
        recSpecs: {
          cpu: "Ryzen 7 7800X3D / i7-14700K",
          ram: "32 GB DDR5",
          gpu: "RTX 4070 / RX 7800 XT",
          storage: `${Number(body.sizeGb ?? 38.5)} GB NVMe SSD`,
        },
        patchVersion: "1.0.0",
        patchNotes: "Initial ARCA Client release build.",
      };

      db.games.unshift(newGame);
      db.activities.unshift({
        id: `act-${Date.now()}`,
        actor: session.handle,
        verb: "published",
        highlight: newGame.title,
        context: `in ${newGame.category}`,
        accent: "volt",
        timeAgo: "Just now",
      });
      db.activities = db.activities.slice(0, 10);

      await saveDb(db);
      return jsonResponse({ game: newGame, games: db.games }, 201);
    }

    if (req.method === "PATCH") {
      const body = (await req.json().catch(() => ({}))) as Partial<Game> & { id?: string };
      if (!body.id) {
        return jsonResponse({ error: "Game id is required" }, 400);
      }
      const game = db.games.find((g) => g.id === body.id);
      if (!game) {
        return jsonResponse({ error: "Game not found" }, 404);
      }

      if (body.title !== undefined) game.title = body.title.trim() || game.title;
      if (body.developer !== undefined) game.developer = body.developer.trim() || game.developer;
      if (body.category !== undefined) {
        game.category = body.category.trim() || game.category;
        game.genre = game.category;
      }
      if (body.retailCents !== undefined) game.retailCents = Math.max(0, Math.round(body.retailCents));
      if (body.discountPct !== undefined) {
        game.discountPct = Math.min(100, Math.max(0, Math.round(body.discountPct)));
      }
      if (body.isWeeklyFree !== undefined) {
        game.isWeeklyFree = Boolean(body.isWeeklyFree);
        if (game.isWeeklyFree) {
          game.discountPct = 100;
          game.saleCents = 0;
          game.badge = "Weekly Free Spotlight";
        } else {
          game.saleCents = Math.round(game.retailCents * (1 - game.discountPct / 100));
          game.badge = game.discountPct > 0 ? "Special Offer" : "Featured";
        }
      } else if (body.retailCents !== undefined || body.discountPct !== undefined) {
        game.saleCents = game.isWeeklyFree
          ? 0
          : Math.round(game.retailCents * (1 - game.discountPct / 100));
      }
      if (body.tagline !== undefined) game.tagline = body.tagline;

      await saveDb(db);
      return jsonResponse({ game, games: db.games });
    }

    if (req.method === "DELETE") {
      const body = (await req.json().catch(() => ({}))) as { id?: string };
      if (!body.id) {
        return jsonResponse({ error: "Game id is required" }, 400);
      }
      db.games = db.games.filter((g) => g.id !== body.id);
      for (const u of db.users) {
        u.cart = u.cart.filter((c) => c.gameId !== body.id);
        u.wishlist = u.wishlist.filter((w) => w !== body.id);
      }
      await saveDb(db);
      return jsonResponse({ games: db.games });
    }
  }

  // POST /api/admin/licenses — grant/revoke license or top up wallet
  if (resource === "licenses" && req.method === "POST") {
    const body = (await req.json().catch(() => ({}))) as {
      action?: "grant" | "revoke" | "restore" | "wallet_topup";
      userId?: string;
      gameId?: string;
      edition?: "Standard" | "Deluxe";
      amountCents?: number;
    };

    const user = db.users.find((u) => u.id === body.userId);
    if (!user) {
      return jsonResponse({ error: "User not found" }, 404);
    }

    if (body.action === "wallet_topup") {
      const add = Math.max(100, Math.round(Number(body.amountCents ?? 2500)));
      user.walletCents += add;
      await saveDb(db);
      return jsonResponse({ users: db.users.map(toPublicUserSummary) });
    }

    const game = db.games.find((g) => g.id === body.gameId);
    if (!game) {
      return jsonResponse({ error: "Game not found" }, 404);
    }

    const existing = user.library.find((l) => l.gameId === game.id);
    const now = new Date().toISOString();

    if (body.action === "grant") {
      if (existing) {
        existing.licenseRevoked = false;
        existing.ownedEdition = body.edition === "Deluxe" ? "Deluxe" : existing.ownedEdition;
      } else {
        const key = generateLicenseKey(user.id, game.id);
        user.library.unshift({
          gameId: game.id,
          installed: false,
          favorite: false,
          collection: "Admin Granted",
          playtimeHours: 0,
          lastPlayed: "Never",
          cloudSync: "Up to date",
          achievementsUnlocked: 0,
          achievementsTotal: 40,
          ownedEdition: body.edition === "Deluxe" ? "Deluxe" : "Standard",
          licenseKey: key,
          licenseRevoked: false,
          acquiredAt: now,
        });
      }
      db.licenseAudit.unshift({
        id: `aud-${Date.now()}`,
        userId: user.id,
        userHandle: user.handle,
        gameId: game.id,
        gameTitle: game.title,
        licenseKey: user.library.find((l) => l.gameId === game.id)?.licenseKey ?? null,
        outcome: "GRANTED_BY_ADMIN",
        timestamp: now,
      });
    } else if (body.action === "revoke" && existing) {
      existing.licenseRevoked = true;
      db.licenseAudit.unshift({
        id: `aud-${Date.now()}`,
        userId: user.id,
        userHandle: user.handle,
        gameId: game.id,
        gameTitle: game.title,
        licenseKey: existing.licenseKey,
        outcome: "REVOKED_BY_ADMIN",
        timestamp: now,
      });
    } else if (body.action === "restore" && existing) {
      existing.licenseRevoked = false;
      db.licenseAudit.unshift({
        id: `aud-${Date.now()}`,
        userId: user.id,
        userHandle: user.handle,
        gameId: game.id,
        gameTitle: game.title,
        licenseKey: existing.licenseKey,
        outcome: "GRANTED_BY_ADMIN",
        timestamp: now,
      });
    }

    db.licenseAudit = db.licenseAudit.slice(0, 30);
    await saveDb(db);
    return jsonResponse({
      users: db.users.map(toPublicUserSummary),
      licenseAudit: db.licenseAudit,
    });
  }

  return jsonResponse({ error: "Not found" }, 404);
};

export const config: Config = {
  path: ["/api/admin/overview", "/api/admin/games", "/api/admin/licenses"],
};
