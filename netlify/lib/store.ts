import { getStore } from "@netlify/blobs";
import { getDatabase } from "@netlify/database";
import type { KineticState } from "../../src/lib/types";
import { INITIAL_STATE } from "./seed";

let memoryState: KineticState | null = null;
const STATE_KEY = "kinetic-primary-state-v1";

function cloneInitial(): KineticState {
  return JSON.parse(JSON.stringify(INITIAL_STATE)) as KineticState;
}

function hasNetlifyDb(): boolean {
  try {
    const netlifyGlobal = (globalThis as unknown as { Netlify?: { env?: { get?: (k: string) => string | undefined } } }).Netlify;
    const url = netlifyGlobal?.env?.get?.("NETLIFY_DB_URL") ?? process.env.NETLIFY_DB_URL;
    return Boolean(url && url.length > 0);
  } catch {
    return false;
  }
}

export async function loadState(): Promise<{ state: KineticState; engine: "postgres" | "blobs" | "memory" }> {
  // 1. Primary: Netlify Database (Postgres)
  if (hasNetlifyDb()) {
    try {
      const db = getDatabase();
      await db.sql`
        CREATE TABLE IF NOT EXISTS kinetic_state_snapshot (
          id TEXT PRIMARY KEY,
          payload JSONB NOT NULL,
          updated_at TIMESTAMP DEFAULT NOW()
        )
      `;
      const rows = await db.sql<{ payload: KineticState }>`
        SELECT payload FROM kinetic_state_snapshot WHERE id = ${STATE_KEY} LIMIT 1
      `;
      if (rows.length > 0 && rows[0]?.payload) {
        return { state: rows[0].payload, engine: "postgres" };
      }
      const initial = cloneInitial();
      await db.sql`
        INSERT INTO kinetic_state_snapshot (id, payload)
        VALUES (${STATE_KEY}, ${JSON.stringify(initial)}::jsonb)
        ON CONFLICT (id) DO NOTHING
      `;
      return { state: initial, engine: "postgres" };
    } catch {
      // Fall through cleanly to Blobs
    }
  }

  // 2. Durable fallback: Netlify Blobs
  try {
    const store = getStore("kinetic-launcher");
    const saved = await store.get(STATE_KEY, { type: "json" }) as KineticState | null;
    if (saved && saved.profile && Array.isArray(saved.games)) {
      return { state: saved, engine: "blobs" };
    }
    const initial = cloneInitial();
    await store.setJSON(STATE_KEY, initial);
    return { state: initial, engine: "blobs" };
  } catch {
    // 3. Local dev fallback
    if (!memoryState) {
      memoryState = cloneInitial();
    }
    return { state: memoryState, engine: "memory" };
  }
}

export async function saveState(state: KineticState): Promise<"postgres" | "blobs" | "memory"> {
  if (hasNetlifyDb()) {
    try {
      const db = getDatabase();
      await db.sql`
        CREATE TABLE IF NOT EXISTS kinetic_state_snapshot (
          id TEXT PRIMARY KEY,
          payload JSONB NOT NULL,
          updated_at TIMESTAMP DEFAULT NOW()
        )
      `;
      await db.sql`
        INSERT INTO kinetic_state_snapshot (id, payload, updated_at)
        VALUES (${STATE_KEY}, ${JSON.stringify(state)}::jsonb, NOW())
        ON CONFLICT (id) DO UPDATE SET payload = EXCLUDED.payload, updated_at = NOW()
      `;
      return "postgres";
    } catch {
      // Fall through to Blobs
    }
  }

  try {
    const store = getStore("kinetic-launcher");
    await store.setJSON(STATE_KEY, state);
    return "blobs";
  } catch {
    memoryState = state;
    return "memory";
  }
}

export function jsonResponse(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "no-store",
    },
  });
}
