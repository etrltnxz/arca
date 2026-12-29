import type { Config, Context } from "@netlify/functions";
import type { Game } from "../../src/lib/types";
import { extractSession, generateLicenseKey, isSameOrigin } from "../lib/auth";
import { jsonResponse, loadDb, saveDb, toPublicUserSummary } from "../lib/store";

function slugify(input: string): string {
  return input
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function parseFiniteInt(val: unknown, fallback: number, min = 0, max = 1_000_000): number | null {
  if (val === undefined || val === null || val === "") return fallback;
  const n = Number(val);
  if (!Number.isFinite(n)) return null;
  return Math.min(max, Math.max(min, Math.round(n)));
}

function parseSafeImageUrl(val: unknown, fallback: string): string | null {
  if (val === undefined || val === null || val === "") return fallback;
  if (typeof val !== "string") return null;
  const trimmed = val.trim();
  if (trimmed.startsWith("/images/") || trimmed.startsWith("https://")) {
    return trimmed;
  }
  return null;
}

export default async (req: Request, context: Context) => {
  if (req.method !== "GET" && !isSameOrigin(req)) {
    return jsonResponse({ error: "Cross-origin mutation rejected." }, 403);
  }
  const session = extractSession(req, context);
  if (!session) {
    return jsonResponse({ error: "Authentication required" }, 401);
  }

  const { db, engine } = await loadDb();
  const caller = db.users.find((u) => u.id === session.uid);
  if (!caller || caller.role !== "admin") {
    return jsonResponse({ error: "Forbidden — Live Admin role required" }, 403);
  }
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

      const retailCents = parseFiniteInt(body.retailCents, 3999, 0, 500_000);
      const discountPct = parseFiniteInt(body.discountPct, 0, 0, 100);
      const sizeGbRaw = body.sizeGb === undefined ? 38.5 : Number(body.sizeGb);
      if (retailCents === null || discountPct === null || !Number.isFinite(sizeGbRaw) || sizeGbRaw <= 0) {
        return jsonResponse({ error: "Invalid numeric values for price, discount, or sizeGb." }, 400);
      }

      const coverImage = parseSafeImageUrl(body.coverImage, "/images/hero_solaris_drift.jpg");
      const heroImage = parseSafeImageUrl(body.heroImage, coverImage ?? "/images/hero_solaris_drift.jpg");
      if (!coverImage || !heroImage) {
        return jsonResponse({ error: "Image URL must start with /images/ or https://." }, 400);
      }

      const isWeeklyFree = Boolean(body.isWeeklyFree);
      const parsedSale =
        body.saleCents !== undefined ? parseFiniteInt(body.saleCents, retailCents, 0, 500_000) : null;
      if (body.saleCents !== undefined && parsedSale === null) {
        return jsonResponse({ error: "Invalid saleCents value." }, 400);
      }
      const saleCents = isWeeklyFree
        ? 0
        : parsedSale !== null
          ? parsedSale
          : Math.round(retailCents * (1 - discountPct / 100));
      const parsedDeluxe = parseFiniteInt(body.deluxeCents, saleCents + 1500, saleCents, 600_000);
      if (parsedDeluxe === null) {
        return jsonResponse({ error: "Invalid deluxeCents value." }, 400);
      }
      const deluxeCents = parsedDeluxe;
      const sizeGb = Number(sizeGbRaw.toFixed(1));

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
        sizeGb,
        heroImage,
        coverImage,
        screenshots: [coverImage],
        minSpecs: {
          cpu: "Ryzen 5 5600 / i5-12400",
          ram: "16 GB DDR4",
          gpu: "RTX 3060 / RX 6600 XT",
          storage: `${sizeGb} GB SSD`,
        },
        recSpecs: {
          cpu: "Ryzen 7 7800X3D / i7-14700K",
          ram: "32 GB DDR5",
          gpu: "RTX 4070 / RX 7800 XT",
          storage: `${sizeGb} GB NVMe SSD`,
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
      if (body.retailCents !== undefined) {
        const parsedRetail = parseFiniteInt(body.retailCents, game.retailCents, 0, 500_000);
        if (parsedRetail === null) return jsonResponse({ error: "Invalid retailCents." }, 400);
        game.retailCents = parsedRetail;
      }
      if (body.discountPct !== undefined) {
        const parsedDisc = parseFiniteInt(body.discountPct, game.discountPct, 0, 100);
        if (parsedDisc === null) return jsonResponse({ error: "Invalid discountPct." }, 400);
        game.discountPct = parsedDisc;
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
      const add = parseFiniteInt(body.amountCents, 2500, 100, 500_000);
      if (add === null) return jsonResponse({ error: "Invalid amountCents." }, 400);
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
