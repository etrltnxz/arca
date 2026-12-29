import type { Config } from "@netlify/functions";
import { jsonResponse, loadState, saveState } from "../lib/store";

export default async (req: Request) => {
  const { state } = await loadState();

  if (req.method === "GET") {
    return jsonResponse({ library: state.library });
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

  const game = state.games.find((g) => g.id === body.gameId);
  if (!game) {
    return jsonResponse({ error: "Game not found" }, 404);
  }

  let entry = state.library.find((l) => l.gameId === game.id);

  if (body.action === "claim") {
    if (!entry) {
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
      };
      state.library.unshift(entry);
      state.activities.unshift({
        id: `act-${Date.now()}`,
        actor: state.profile.handle,
        verb: "claimed",
        highlight: game.title,
        context: "from Weekly Free",
        accent: "volt",
        timeAgo: "Just now",
      });
      state.activities = state.activities.slice(0, 8);
    }
  } else if (body.action === "install") {
    if (!entry) {
      return jsonResponse({ error: "Game not in library" }, 400);
    }
    if (!entry.installed) {
      entry.installed = true;
      state.profile.storageFreeGb = Math.max(0, Number((state.profile.storageFreeGb - game.sizeGb).toFixed(1)));
      // Add a completed or fast download entry
      state.downloads.unshift({
        id: `dl-${game.id}-${Date.now()}`,
        gameId: game.id,
        title: `Installing: ${game.title} — v${game.patchVersion}`,
        subtitle: "Verified NVMe Pre-Allocation",
        downloadedGb: game.sizeGb,
        totalGb: game.sizeGb,
        speedMbps: 112.4,
        status: "completed",
      });
      state.downloads = state.downloads.slice(0, 4);
    }
  } else if (body.action === "uninstall") {
    if (entry && entry.installed) {
      entry.installed = false;
      state.profile.storageFreeGb = Math.min(
        state.profile.storageTotalGb,
        Number((state.profile.storageFreeGb + game.sizeGb).toFixed(1))
      );
    }
  } else if (body.action === "favorite") {
    if (!entry) {
      return jsonResponse({ error: "Game not in library" }, 400);
    }
    entry.favorite = !entry.favorite;
  } else if (body.action === "launch") {
    if (!entry) {
      return jsonResponse({ error: "Game not in library" }, 400);
    }
    entry.installed = true;
    entry.lastPlayed = "Just now";
    entry.playtimeHours = Number((entry.playtimeHours + 0.5).toFixed(1));
    state.activities.unshift({
      id: `act-${Date.now()}`,
      actor: state.profile.handle,
      verb: "launched",
      highlight: game.title,
      context: `• ${entry.playtimeHours}h total`,
      accent: "cyan",
      timeAgo: "Just now",
    });
    state.activities = state.activities.slice(0, 8);
  }

  await saveState(state);
  return jsonResponse({
    library: state.library,
    profile: state.profile,
    downloads: state.downloads,
    activities: state.activities,
  });
};

export const config: Config = {
  path: "/api/library",
};
