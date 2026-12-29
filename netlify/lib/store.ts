import { getStore } from "@netlify/blobs";
import { getDatabase } from "@netlify/database";
import type {
  KineticClientState,
  KineticDbState,
  PublicUserSummary,
  StoredUserRecord,
  UserProfile,
} from "../../src/lib/types";
import { createInitialDbState } from "./seed";

let memoryState: KineticDbState | null = null;
const STATE_KEY = "arca-primary-state-v3";

function hasNetlifyDb(): boolean {
  try {
    const netlifyGlobal = (
      globalThis as unknown as { Netlify?: { env?: { get?: (k: string) => string | undefined } } }
    ).Netlify;
    const url = netlifyGlobal?.env?.get?.("NETLIFY_DB_URL") ?? process.env.NETLIFY_DB_URL;
    return Boolean(url && url.length > 0);
  } catch {
    return false;
  }
}

export async function loadDb(): Promise<{
  db: KineticDbState;
  engine: "postgres" | "blobs" | "memory";
}> {
  if (hasNetlifyDb()) {
    try {
      const dbClient = getDatabase();
      await dbClient.sql`
        CREATE TABLE IF NOT EXISTS kinetic_state_snapshot (
          id TEXT PRIMARY KEY,
          payload JSONB NOT NULL,
          updated_at TIMESTAMP DEFAULT NOW()
        )
      `;
      const rows = await dbClient.sql<{ payload: KineticDbState }>`
        SELECT payload FROM kinetic_state_snapshot WHERE id = ${STATE_KEY} LIMIT 1
      `;
      if (rows.length > 0 && rows[0]?.payload?.users) {
        return { db: rows[0].payload, engine: "postgres" };
      }
      const initial = createInitialDbState();
      await dbClient.sql`
        INSERT INTO kinetic_state_snapshot (id, payload)
        VALUES (${STATE_KEY}, ${JSON.stringify(initial)}::jsonb)
        ON CONFLICT (id) DO NOTHING
      `;
      return { db: initial, engine: "postgres" };
    } catch {
      // Fall through cleanly to Blobs
    }
  }

  try {
    const store = getStore("arca-launcher");
    const saved = (await store.get(STATE_KEY, { type: "json" })) as KineticDbState | null;
    if (saved && Array.isArray(saved.users) && Array.isArray(saved.games)) {
      return { db: saved, engine: "blobs" };
    }
    const initial = createInitialDbState();
    await store.setJSON(STATE_KEY, initial);
    return { db: initial, engine: "blobs" };
  } catch {
    if (!memoryState) {
      memoryState = createInitialDbState();
    }
    return { db: memoryState, engine: "memory" };
  }
}

export async function saveDb(db: KineticDbState): Promise<"postgres" | "blobs" | "memory"> {
  if (hasNetlifyDb()) {
    try {
      const dbClient = getDatabase();
      await dbClient.sql`
        CREATE TABLE IF NOT EXISTS kinetic_state_snapshot (
          id TEXT PRIMARY KEY,
          payload JSONB NOT NULL,
          updated_at TIMESTAMP DEFAULT NOW()
        )
      `;
      await dbClient.sql`
        INSERT INTO kinetic_state_snapshot (id, payload, updated_at)
        VALUES (${STATE_KEY}, ${JSON.stringify(db)}::jsonb, NOW())
        ON CONFLICT (id) DO UPDATE SET payload = EXCLUDED.payload, updated_at = NOW()
      `;
      return "postgres";
    } catch {
      // Fall through to Blobs
    }
  }

  try {
    const store = getStore("arca-launcher");
    await store.setJSON(STATE_KEY, db);
    return "blobs";
  } catch {
    memoryState = db;
    return "memory";
  }
}

export function toProfile(user: StoredUserRecord): UserProfile {
  return {
    id: user.id,
    email: user.email,
    handle: user.handle,
    role: user.role,
    level: user.level,
    status: user.status,
    avatarUrl: user.avatarUrl,
    walletCents: user.walletCents,
    storageFreeGb: user.storageFreeGb,
    storageTotalGb: user.storageTotalGb,
  };
}

export function toPublicUserSummary(user: StoredUserRecord): PublicUserSummary {
  return {
    ...toProfile(user),
    library: user.library,
    ownedCount: user.library.filter((l) => !l.licenseRevoked).length,
    createdAt: user.createdAt,
  };
}

export function buildClientState(
  db: KineticDbState,
  userId: string | null,
  engine?: string
): KineticClientState {
  const user = userId ? db.users.find((u) => u.id === userId) ?? null : null;
  return {
    authenticated: Boolean(user),
    profile: user ? toProfile(user) : null,
    games: db.games,
    library: user ? user.library : [],
    cart: user ? user.cart : [],
    wishlist: user ? user.wishlist : [],
    friends: db.friends,
    downloads: db.downloads,
    reviews: db.reviews,
    activities: db.activities,
    orders: user ? db.orders.filter((o) => o.userId === user.id) : [],
    news: db.news,
    storageEngine: engine,
  };
}

export function jsonResponse(
  data: unknown,
  status = 200,
  extraHeaders?: Record<string, string>
): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "no-store",
      ...extraHeaders,
    },
  });
}
