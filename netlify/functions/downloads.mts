import type { Config, Context } from "@netlify/functions";
import { extractSession, isSameOrigin } from "../lib/auth";
import { jsonResponse, loadDb, saveDb } from "../lib/store";

export default async (req: Request, context: Context) => {
  const { db } = await loadDb();

  if (req.method === "GET") {
    return jsonResponse({ downloads: db.downloads });
  }

  if (req.method !== "PATCH") {
    return jsonResponse({ error: "Method not allowed" }, 405);
  }
  if (!isSameOrigin(req)) {
    return jsonResponse({ error: "Cross-origin mutation rejected." }, 403);
  }

  const session = extractSession(req, context);
  if (!session) {
    return jsonResponse({ error: "Sign in required to control downloads." }, 401);
  }

  const body = (await req.json().catch(() => ({}))) as {
    id?: string;
    action?: "toggle" | "step";
  };

  if (body.action !== "toggle" && body.action !== "step") {
    return jsonResponse({ error: "Invalid action. Expected 'toggle' or 'step'." }, 400);
  }

  const target = db.downloads.find((d) => d.id === body.id) ?? db.downloads[0];
  if (!target) {
    return jsonResponse({ error: "No active download found" }, 404);
  }

  if (body.action === "toggle") {
    if (target.status === "downloading") {
      target.status = "paused";
      target.speedMbps = 0;
    } else if (target.status === "paused") {
      target.status = "downloading";
      target.speedMbps = 84.2;
    }
  } else if (body.action === "step" && target.status === "downloading") {
    target.downloadedGb = Math.min(target.totalGb, Number((target.downloadedGb + 2.4).toFixed(1)));
    if (target.downloadedGb >= target.totalGb) {
      target.status = "completed";
      target.speedMbps = 0;
    }
  }

  await saveDb(db);
  return jsonResponse({ downloads: db.downloads });
};

export const config: Config = {
  path: "/api/downloads",
};
