import { createHmac } from "node:crypto";
import type { Config, Context } from "@netlify/functions";
import type { LicenseVerificationResult } from "../../src/lib/types";
import { extractSession, isSameOrigin, signLicense, verifyLicenseKey } from "../lib/auth";
import { jsonResponse, loadDb, saveDb } from "../lib/store";

export default async (req: Request, context: Context) => {
  if (req.method !== "POST") {
    return jsonResponse({ error: "Method not allowed" }, 405);
  }
  if (!isSameOrigin(req)) {
    return jsonResponse({ error: "Cross-origin mutation rejected." }, 403);
  }

  const { db } = await loadDb();
  const body = (await req.json().catch(() => ({}))) as { gameId?: string };
  if (!body.gameId) {
    return jsonResponse({ error: "gameId is required" }, 400);
  }

  const game = db.games.find((g) => g.id === body.gameId || g.slug === body.gameId);
  if (!game) {
    return jsonResponse({ error: "Game not found" }, 404);
  }

  const verifiedAt = new Date().toISOString();
  const session = extractSession(req, context);
  if (!session) {
    const res: LicenseVerificationResult = {
      verified: false,
      reason: "UNAUTHENTICATED",
      gameId: game.id,
      gameTitle: game.title,
      verifiedAt,
    };
    return jsonResponse(res, 401);
  }

  const user = db.users.find((u) => u.id === session.uid);
  if (!user) {
    return jsonResponse({ error: "Session user not found" }, 401);
  }

  const entry = user.library.find((l) => l.gameId === game.id);
  if (!entry) {
    db.licenseAudit.unshift({
      id: `aud-${Date.now()}`,
      userId: user.id,
      userHandle: user.handle,
      gameId: game.id,
      gameTitle: game.title,
      licenseKey: null,
      outcome: "DENIED_UNOWNED",
      timestamp: verifiedAt,
    });
    db.licenseAudit = db.licenseAudit.slice(0, 30);
    await saveDb(db);

    const res: LicenseVerificationResult = {
      verified: false,
      reason: "NO_LICENSE",
      gameId: game.id,
      gameTitle: game.title,
      ownerHandle: user.handle,
      verifiedAt,
    };
    return jsonResponse(res, 403);
  }

  if (entry.licenseRevoked) {
    db.licenseAudit.unshift({
      id: `aud-${Date.now()}`,
      userId: user.id,
      userHandle: user.handle,
      gameId: game.id,
      gameTitle: game.title,
      licenseKey: entry.licenseKey,
      outcome: "DENIED_REVOKED",
      timestamp: verifiedAt,
    });
    db.licenseAudit = db.licenseAudit.slice(0, 30);
    await saveDb(db);

    const res: LicenseVerificationResult = {
      verified: false,
      reason: "LICENSE_REVOKED",
      gameId: game.id,
      gameTitle: game.title,
      ownerHandle: user.handle,
      licenseKey: entry.licenseKey,
      verifiedAt,
    };
    return jsonResponse(res, 403);
  }

  if (!verifyLicenseKey(user.id, game.id, entry.licenseKey)) {
    db.licenseAudit.unshift({
      id: `aud-${Date.now()}`,
      userId: user.id,
      userHandle: user.handle,
      gameId: game.id,
      gameTitle: game.title,
      licenseKey: entry.licenseKey,
      outcome: "DENIED_REVOKED",
      timestamp: verifiedAt,
    });
    db.licenseAudit = db.licenseAudit.slice(0, 30);
    await saveDb(db);

    const res: LicenseVerificationResult = {
      verified: false,
      reason: "SIGNATURE_MISMATCH",
      gameId: game.id,
      gameTitle: game.title,
      ownerHandle: user.handle,
      licenseKey: entry.licenseKey,
      verifiedAt,
    };
    return jsonResponse(res, 403);
  }

  const signature = signLicense(user.id, game.id, entry.ownedEdition, entry.licenseKey);
  const offlineToken = createHmac("sha256", signature)
    .update(`${verifiedAt}:${user.id}`)
    .digest("hex")
    .slice(0, 20)
    .toUpperCase();

  db.licenseAudit.unshift({
    id: `aud-${Date.now()}`,
    userId: user.id,
    userHandle: user.handle,
    gameId: game.id,
    gameTitle: game.title,
    licenseKey: entry.licenseKey,
    outcome: "VERIFIED",
    timestamp: verifiedAt,
  });
  db.licenseAudit = db.licenseAudit.slice(0, 30);
  await saveDb(db);

  const result: LicenseVerificationResult = {
    verified: true,
    gameId: game.id,
    gameTitle: game.title,
    ownerHandle: user.handle,
    edition: entry.ownedEdition,
    licenseKey: entry.licenseKey,
    signature,
    offlineToken: `OFF-${offlineToken}`,
    verifiedAt,
  };

  return jsonResponse(result, 200);
};

export const config: Config = {
  path: "/api/licenses/verify",
};
