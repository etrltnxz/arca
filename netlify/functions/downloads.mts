import type { Config } from "@netlify/functions";
import { jsonResponse, loadDb, saveDb } from "../lib/store";

export default async (req: Request) => {
  const { db } = await loadDb();

  if (req.method === "GET") {
    return jsonResponse({ downloads: db.downloads });
  }

  if (req.method !== "PATCH") {
    return jsonResponse({ error: "Method not allowed" }, 405);
  }

  const body = (await req.json().catch(() => ({}))) as {
    id?: string;
    action?: "toggle" | "step";
  };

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
