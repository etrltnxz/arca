import { createHmac, scryptSync, timingSafeEqual } from "node:crypto";
import type { Context } from "@netlify/functions";
import type { UserRole } from "../../src/lib/types";

export const SESSION_COOKIE_NAME = "arca_session";

function getAuthSecret(): string {
  try {
    const netlifyGlobal = (
      globalThis as unknown as { Netlify?: { env?: { get?: (k: string) => string | undefined } } }
    ).Netlify;
    const fromEnv =
      netlifyGlobal?.env?.get?.("KINETIC_AUTH_SECRET") ?? process.env.KINETIC_AUTH_SECRET;
    if (fromEnv && fromEnv.length >= 16) return fromEnv;
  } catch {
    // ignore
  }
  return "kinetic-volt-obsidian-signing-key-v2-2026";
}

export function hashPassword(password: string, salt: string): string {
  const derived = scryptSync(password, salt, 32).toString("hex");
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const [salt, hex] = storedHash.split(":");
  if (!salt || !hex) return false;
  const candidate = scryptSync(password, salt, 32);
  const expected = Buffer.from(hex, "hex");
  if (candidate.length !== expected.length) return false;
  return timingSafeEqual(candidate, expected);
}

export interface SessionPayload {
  uid: string;
  role: UserRole;
  handle: string;
  exp: number;
}

export function signSessionToken(payload: Omit<SessionPayload, "exp">): string {
  const full: SessionPayload = {
    ...payload,
    exp: Date.now() + 1000 * 60 * 60 * 24 * 7, // 7 days
  };
  const body = Buffer.from(JSON.stringify(full)).toString("base64url");
  const sig = createHmac("sha256", getAuthSecret()).update(body).digest("base64url");
  return `${body}.${sig}`;
}

export function verifySessionToken(token: string | undefined | null): SessionPayload | null {
  if (!token) return null;
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [body, sig] = parts;
  const expected = createHmac("sha256", getAuthSecret()).update(body).digest("base64url");
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  try {
    const parsed = JSON.parse(Buffer.from(body, "base64url").toString("utf8")) as SessionPayload;
    if (!parsed.uid || !parsed.exp || parsed.exp < Date.now()) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function extractSession(req: Request, context?: Context): SessionPayload | null {
  // 1. Authorization header
  const authHeader = req.headers.get("authorization");
  if (authHeader?.startsWith("Bearer ")) {
    const fromHeader = verifySessionToken(authHeader.slice(7).trim());
    if (fromHeader) return fromHeader;
  }

  // 2. Netlify Context cookies
  const fromCtx = context?.cookies?.get?.(SESSION_COOKIE_NAME);
  if (fromCtx) {
    const verified = verifySessionToken(fromCtx);
    if (verified) return verified;
  }

  // 3. Raw Cookie header fallback
  const rawCookie = req.headers.get("cookie") ?? "";
  for (const part of rawCookie.split(";")) {
    const [k, ...rest] = part.trim().split("=");
    if (k === SESSION_COOKIE_NAME) {
      return verifySessionToken(decodeURIComponent(rest.join("=")));
    }
  }

  return null;
}

export function buildSetSessionCookieHeader(token: string): string {
  return `${SESSION_COOKIE_NAME}=${encodeURIComponent(token)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=604800`;
}

export function buildClearSessionCookieHeader(): string {
  return `${SESSION_COOKIE_NAME}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0`;
}

export function generateLicenseKey(userId: string, gameId: string): string {
  const digest = createHmac("sha256", getAuthSecret())
    .update(`key:${userId}:${gameId}`)
    .digest("hex")
    .toUpperCase();
  const prefix = gameId.replace(/[^a-z0-9]/gi, "").slice(0, 4).toUpperCase().padEnd(4, "X");
  return `ARC-${prefix}-${digest.slice(0, 4)}-${digest.slice(4, 8)}`;
}

export function signLicense(
  userId: string,
  gameId: string,
  edition: string,
  licenseKey: string
): string {
  return createHmac("sha256", getAuthSecret())
    .update(`sig:${userId}:${gameId}:${edition}:${licenseKey}`)
    .digest("hex")
    .slice(0, 32)
    .toUpperCase();
}
