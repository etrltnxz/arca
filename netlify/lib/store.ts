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

let memoryState: { db: KineticDbState; version: number } | null = null;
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

async function ensureSnapshotTable(dbClient: ReturnType<typeof getDatabase>): Promise<void> {
  await dbClient.sql`
    CREATE TABLE IF NOT EXISTS arca_state_snapshot (
      id TEXT PRIMARY KEY,
      payload JSONB NOT NULL,
      version INTEGER NOT NULL DEFAULT 1,
      updated_at TIMESTAMP DEFAULT NOW()
    )
  `;
}

export async function loadDb(): Promise<{
  db: KineticDbState;
  version: number;
  engine: "postgres" | "blobs" | "memory";
}> {
  if (hasNetlifyDb()) {
    try {
      const dbClient = getDatabase();
      let rows: { payload: KineticDbState; version: number }[];
      try {
        rows = await dbClient.sql<{ payload: KineticDbState; version: number }>`
          SELECT payload, version FROM arca_state_snapshot WHERE id = ${STATE_KEY} LIMIT 1
        `;
      } catch {
        // Migration not applied yet (e.g. fresh local DB); bootstrap once and retry
        await ensureSnapshotTable(dbClient);
        rows = await dbClient.sql<{ payload: KineticDbState; version: number }>`
          SELECT payload, version FROM arca_state_snapshot WHERE id = ${STATE_KEY} LIMIT 1
        `;
      }
      if (rows.length > 0 && rows[0]?.payload?.users) {
        return { db: rows[0].payload, version: Number(rows[0].version ?? 1), engine: "postgres" };
      }
      const initial = createInitialDbState();
      await dbClient.sql`
        INSERT INTO arca_state_snapshot (id, payload, version)
        VALUES (${STATE_KEY}, ${JSON.stringify(initial)}::jsonb, 1)
        ON CONFLICT (id) DO NOTHING
      `;
      return { db: initial, version: 1, engine: "postgres" };
    } catch {
      // Fall through cleanly to Blobs
    }
  }

  try {
    const store = getStore("arca-launcher");
    const saved = (await store.get(STATE_KEY, { type: "json" })) as
      | (KineticDbState & { _version?: number })
      | null;
    if (saved && Array.isArray(saved.users) && Array.isArray(saved.games)) {
      const version = Number(saved._version ?? 1);
      return { db: saved, version, engine: "blobs" };
    }
    const initial = createInitialDbState();
    await store.setJSON(STATE_KEY, { ...initial, _version: 1 });
    return { db: initial, version: 1, engine: "blobs" };
  } catch {
    if (!memoryState) {
      memoryState = { db: createInitialDbState(), version: 1 };
    }
    return { db: memoryState.db, version: memoryState.version, engine: "memory" };
  }
}

export class OptimisticLockError extends Error {
  constructor() {
    super("Concurrent write conflict — retry required");
    this.name = "OptimisticLockError";
  }
}

export async function saveDb(
  db: KineticDbState,
  expectedVersion?: number
): Promise<"postgres" | "blobs" | "memory"> {
  if (hasNetlifyDb()) {
    try {
      const dbClient = getDatabase();
      if (expectedVersion !== undefined) {
        const updated = await dbClient.sql<{ version: number }>`
          UPDATE arca_state_snapshot
          SET payload = ${JSON.stringify(db)}::jsonb, version = version + 1, updated_at = NOW()
          WHERE id = ${STATE_KEY} AND version = ${expectedVersion}
          RETURNING version
        `;
        if (updated.length === 0) {
          throw new OptimisticLockError();
        }
        return "postgres";
      }
      await dbClient.sql`
        INSERT INTO arca_state_snapshot (id, payload, version, updated_at)
        VALUES (${STATE_KEY}, ${JSON.stringify(db)}::jsonb, 1, NOW())
        ON CONFLICT (id) DO UPDATE
        SET payload = EXCLUDED.payload, version = arca_state_snapshot.version + 1, updated_at = NOW()
      `;
      return "postgres";
    } catch (err) {
      if (err instanceof OptimisticLockError) throw err;
      // Fall through to Blobs
    }
  }

  try {
    const store = getStore("arca-launcher");
    const nextVersion = (expectedVersion ?? 0) + 1;
    await store.setJSON(STATE_KEY, { ...db, _version: nextVersion });
    return "blobs";
  } catch {
    const nextVersion = (memoryState?.version ?? 0) + 1;
    memoryState = { db, version: nextVersion };
    return "memory";
  }
}

/**
 * Runs a read-modify-write mutation with optimistic concurrency retry (up to 3 attempts).
 */
export async function mutateDb<T>(
  fn: (db: KineticDbState, engine: "postgres" | "blobs" | "memory") => Promise<{ result: T; persist: boolean }>
): Promise<T> {
  for (let attempt = 0; attempt < 3; attempt++) {
    const { db, version, engine } = await loadDb();
    const { result, persist } = await fn(db, engine);
    if (!persist) return result;
    try {
      await saveDb(db, version);
      return result;
    } catch (err) {
      if (err instanceof OptimisticLockError && attempt < 2) {
        continue;
      }
      throw err;
    }
  }
  throw new OptimisticLockError();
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
