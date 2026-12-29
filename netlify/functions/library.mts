import type { Config, Context } from "@netlify/functions";
import { extractSession, generateLicenseKey, isSameOrigin, verifyLicenseKey } from "../lib/auth";
import { jsonResponse, loadDb, saveDb, toProfile } from "../lib/store";

export default async (req: Request, context: Context) => {
  if (req.method !== "GET" && !isSameOrigin(req)) {
    return jsonResponse({ error: "Cross-origin mutation rejected." }, 403);
  }
  const session = extractSession(req, context);
  if (!session) {
    return jsonResponse({ error: "Please sign in to access your game library." }, 401);
  }

  const { db } = await loadDb();
  const user = db.users.find((u) => u.id === session.uid);
  if (!user) {
    return jsonResponse({ error: "Account not found." }, 401);
  }

  if (req.method === "GET") {
    return jsonResponse({ library: user.library });
  }

  if (req.method !== "POST") {
    return jsonResponse({ error: "Method not allowed" }, 405);
  }

  const body = (await req.json().catch(() => ({}))) as {
    action?: "claim" | "install" | "uninstall" | "launch" | "favorite";
    gameId?: string;
  };

  if (!body.gameId || !body.action) {
    return jsonResponse({ error: "action and gameId are required" }, 400);
  }

  const game = db.games.find((g) => g.id === body.gameId);
  if (!game) {
    return jsonResponse({ error: "Game not found" }, 404);
  }

  let entry = user.library.find((l) => l.gameId === game.id);

  if (body.action === "claim") {
    if (!game.isWeeklyFree && game.saleCents > 0) {
      return jsonResponse({ error: "This title is not currently free to claim." }, 403);
    }
    if (!entry) {
      const licenseKey = generateLicenseKey(user.id, game.id);
      entry = {
        gameId: game.id,
        installed: false,
        favorite: false,
        collection: "Claimed",
        playtimeHours: 0,
        lastPlayed: "Never",
        cloudSync: "Up to date",
        achievementsUnlocked: 0,
        achievementsTotal: 30,
        ownedEdition: "Standard",
        licenseKey,
        licenseRevoked: false,
        acquiredAt: new Date().toISOString(),
      };
      user.library.unshift(entry);
      db.activities.unshift({
        id: `act-${Date.now()}`,
        actor: user.handle,
        verb: "claimed",
        highlight: game.title,
        context: "from Weekly Free",
        accent: "volt",
        timeAgo: "Just now",
      });
      db.activities = db.activities.slice(0, 10);
    }
  } else if (body.action === "install") {
    if (!entry || entry.licenseRevoked) {
      return jsonResponse({ error: "Valid game license required to install." }, 403);
    }
    if (!entry.installed) {
      entry.installed = true;
      user.storageFreeGb = Math.max(0, Number((user.storageFreeGb - game.sizeGb).toFixed(1)));
      db.downloads.unshift({
        id: `dl-${game.id}-${Date.now()}`,
        gameId: game.id,
        title: `Installing: ${game.title} — v${game.patchVersion}`,
        subtitle: "Verified License • NVMe Pre-Allocation",
        downloadedGb: game.sizeGb,
        totalGb: game.sizeGb,
        speedMbps: 112.4,
        status: "completed",
      });
      db.downloads = db.downloads.slice(0, 4);
    }
  } else if (body.action === "uninstall") {
    if (entry && entry.installed) {
      entry.installed = false;
      user.storageFreeGb = Math.min(
        user.storageTotalGb,
        Number((user.storageFreeGb + game.sizeGb).toFixed(1))
      );
    }
  } else if (body.action === "favorite") {
    if (!entry) {
      return jsonResponse({ error: "Game not in library" }, 400);
    }
    entry.favorite = !entry.favorite;
  } else if (body.action === "launch") {
    if (!entry) {
      return jsonResponse({ error: "Launch blocked: no valid license found for this account." }, 403);
    }
    if (entry.licenseRevoked || !verifyLicenseKey(user.id, game.id, entry.licenseKey)) {
      return jsonResponse({ error: "Launch blocked: game license is revoked or invalid." }, 403);
    }
    entry.installed = true;
    entry.lastPlayed = "Just now";
    entry.playtimeHours = Number((entry.playtimeHours + 0.5).toFixed(1));
    db.licenseAudit.unshift({
      id: `aud-${Date.now()}`,
      userId: user.id,
      userHandle: user.handle,
      gameId: game.id,
      gameTitle: game.title,
      licenseKey: entry.licenseKey,
      outcome: "VERIFIED",
      timestamp: new Date().toISOString(),
    });
    db.licenseAudit = db.licenseAudit.slice(0, 30);
    db.activities.unshift({
      id: `act-${Date.now()}`,
      actor: user.handle,
      verb: "launched",
      highlight: game.title,
      context: `• ${entry.playtimeHours}h total`,
      accent: "cyan",
      timeAgo: "Just now",
    });
    db.activities = db.activities.slice(0, 10);
  }

  await saveDb(db);
  return jsonResponse({
    library: user.library,
    profile: toProfile(user),
    downloads: db.downloads,
    activities: db.activities,
  });
};

export const config: Config = {
  path: "/api/library",
};
