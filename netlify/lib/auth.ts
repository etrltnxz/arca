import { createHmac, scryptSync, timingSafeEqual } from "node:crypto";
import type { Context } from "@netlify/functions";
import type { UserRole } from "../../src/lib/types";

export const SESSION_COOKIE_NAME = "arca_session";

function getEnvVar(key: string): string | undefined {
  try {
    const netlifyGlobal = (
      globalThis as unknown as { Netlify?: { env?: { get?: (k: string) => string | undefined } } }
    ).Netlify;
    return netlifyGlobal?.env?.get?.(key) ?? process.env[key];
  } catch {
    return process.env[key];
  }
}

export function isProductionEnv(): boolean {
  const ctx = getEnvVar("CONTEXT");
  return (
    ctx === "production" ||
    ctx === "deploy-preview" ||
    ctx === "branch-deploy" ||
    getEnvVar("NODE_ENV") === "production"
  );
}

export function getAuthSecret(): string {
  const fromEnv = getEnvVar("ARCA_AUTH_SECRET");
  if (fromEnv && fromEnv.length >= 16) return fromEnv;
  if (isProductionEnv()) {
    throw new Error("ARCA_AUTH_SECRET environment variable (min 16 chars) is required in production.");
  }
  // shortcut: local-dev-only fallback secret; production throws above if ARCA_AUTH_SECRET is unset
  return "arca-local-dev-only-signing-secret-do-not-use-in-prod";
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
    exp: Date.now() + 1000 * 60 * 60 * 24 * 7,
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
  const authHeader = req.headers.get("authorization");
  if (authHeader?.startsWith("Bearer ")) {
    const fromHeader = verifySessionToken(authHeader.slice(7).trim());
    if (fromHeader) return fromHeader;
  }

  const fromCtx = context?.cookies?.get?.(SESSION_COOKIE_NAME);
  if (fromCtx) {
    const verified = verifySessionToken(fromCtx);
    if (verified) return verified;
  }

  const rawCookie = req.headers.get("cookie") ?? "";
  for (const part of rawCookie.split(";")) {
    const [k, ...rest] = part.trim().split("=");
    if (k === SESSION_COOKIE_NAME) {
      return verifySessionToken(decodeURIComponent(rest.join("=")));
    }
  }

  return null;
}

export function isSecureRequest(req: Request): boolean {
  const proto = req.headers.get("x-forwarded-proto");
  if (proto) return proto.split(",")[0].trim() === "https";
  return req.url.startsWith("https://") || isProductionEnv();
}

export function buildSetSessionCookieHeader(token: string, req?: Request): string {
  const secure = req ? isSecureRequest(req) : isProductionEnv();
  return `${SESSION_COOKIE_NAME}=${encodeURIComponent(token)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=604800${
    secure ? "; Secure" : ""
  }`;
}

export function buildClearSessionCookieHeader(req?: Request): string {
  const secure = req ? isSecureRequest(req) : isProductionEnv();
  return `${SESSION_COOKIE_NAME}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0${
    secure ? "; Secure" : ""
  }`;
}

export function isSameOrigin(req: Request): boolean {
  const origin = req.headers.get("origin");
  if (!origin) return true; // non-browser or same-origin navigation without Origin
  try {
    const reqUrl = new URL(req.url);
    const originUrl = new URL(origin);
    const host = req.headers.get("x-forwarded-host") ?? req.headers.get("host") ?? reqUrl.host;
    return originUrl.host === host;
  } catch {
    return false;
  }
}

export function generateLicenseKey(userId: string, gameId: string): string {
  const digest = createHmac("sha256", getAuthSecret())
    .update(`key:${userId}:${gameId}`)
    .digest("hex")
    .toUpperCase();
  const prefix = gameId.replace(/[^a-z0-9]/gi, "").slice(0, 4).toUpperCase().padEnd(4, "X");
  return `ARC-${prefix}-${digest.slice(0, 4)}-${digest.slice(4, 8)}`;
}

export function verifyLicenseKey(userId: string, gameId: string, candidateKey: string): boolean {
  const expected = generateLicenseKey(userId, gameId);
  const a = Buffer.from(candidateKey);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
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
