import { randomBytes } from "node:crypto";
import type { Config, Context } from "@netlify/functions";
import {
  buildClearSessionCookieHeader,
  buildSetSessionCookieHeader,
  extractSession,
  hashPassword,
  isSameOrigin,
  signSessionToken,
  verifyPassword,
} from "../lib/auth";
import { buildClientState, jsonResponse, loadDb, saveDb } from "../lib/store";

export default async (req: Request, context: Context) => {
  if (req.method !== "GET" && !isSameOrigin(req)) {
    return jsonResponse({ error: "Cross-origin mutation rejected." }, 403);
  }
  const url = new URL(req.url);
  const action = url.pathname.split("/").pop();
  const { db, engine } = await loadDb();

  if (action === "me" && req.method === "GET") {
    const session = extractSession(req, context);
    return jsonResponse(buildClientState(db, session?.uid ?? null, engine));
  }

  if (action === "logout" && req.method === "POST") {
    return jsonResponse(
      { ok: true, state: buildClientState(db, null, engine) },
      200,
      { "set-cookie": buildClearSessionCookieHeader(req) }
    );
  }

  if (action === "login" && req.method === "POST") {
    const body = (await req.json().catch(() => ({}))) as {
      email?: string;
      password?: string;
    };
    const email = (body.email ?? "").trim().toLowerCase();
    const password = body.password ?? "";
    if (!email || !password) {
      return jsonResponse({ error: "Email and password are required." }, 400);
    }

    const user = db.users.find(
      (u) => u.email.toLowerCase() === email || u.handle.toLowerCase() === email
    );
    if (!user || !verifyPassword(password, user.passwordHash)) {
      return jsonResponse({ error: "Invalid email/handle or password." }, 401);
    }

    const token = signSessionToken({
      uid: user.id,
      role: user.role,
      handle: user.handle,
    });

    return jsonResponse(
      {
        ok: true,
        state: buildClientState(db, user.id, engine),
      },
      200,
      { "set-cookie": buildSetSessionCookieHeader(token, req) }
    );
  }

  if (action === "register" && req.method === "POST") {
    const body = (await req.json().catch(() => ({}))) as {
      email?: string;
      handle?: string;
      password?: string;
    };
    const email = (body.email ?? "").trim().toLowerCase();
    const handle = (body.handle ?? "").trim();
    const password = body.password ?? "";

    if (!email || !email.includes("@")) {
      return jsonResponse({ error: "Enter a valid email address." }, 400);
    }
    if (handle.length < 3 || handle.length > 24) {
      return jsonResponse({ error: "Handle must be between 3 and 24 characters." }, 400);
    }
    if (password.length < 6) {
      return jsonResponse({ error: "Password must be at least 6 characters." }, 400);
    }

    if (db.users.some((u) => u.email.toLowerCase() === email)) {
      return jsonResponse({ error: "An account with that email already exists." }, 409);
    }
    if (db.users.some((u) => u.handle.toLowerCase() === handle.toLowerCase())) {
      return jsonResponse({ error: "That player handle is already taken." }, 409);
    }

    const salt = randomBytes(8).toString("hex");
    const newUser = {
      id: `usr-${Date.now().toString(36)}`,
      email,
      handle,
      role: "user" as const,
      passwordHash: hashPassword(password, salt),
      level: 1,
      status: "Online",
      avatarUrl: "/images/avatar_player.jpg",
      walletCents: 10000, // $100 welcome store credit
      storageFreeGb: 500.0,
      storageTotalGb: 1000.0,
      library: [],
      cart: [],
      wishlist: [],
      createdAt: new Date().toISOString(),
    };

    db.users.push(newUser);
    db.activities.unshift({
      id: `act-${Date.now()}`,
      actor: newUser.handle,
      verb: "joined",
      highlight: "ARCA Network",
      context: "• Welcome credit activated",
      accent: "cyan",
      timeAgo: "Just now",
    });
    db.activities = db.activities.slice(0, 10);

    await saveDb(db);

    const token = signSessionToken({
      uid: newUser.id,
      role: newUser.role,
      handle: newUser.handle,
    });

    return jsonResponse(
      {
        ok: true,
        state: buildClientState(db, newUser.id, engine),
      },
      201,
      { "set-cookie": buildSetSessionCookieHeader(token, req) }
    );
  }

  return jsonResponse({ error: "Not found" }, 404);
};

export const config: Config = {
  path: ["/api/auth/login", "/api/auth/register", "/api/auth/logout", "/api/auth/me"],
};
