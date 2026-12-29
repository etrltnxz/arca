import type { Config } from "@netlify/functions";
import { jsonResponse, loadState } from "../lib/store";

export default async (req: Request) => {
  if (req.method !== "GET") {
    return jsonResponse({ error: "Method not allowed" }, 405);
  }
  const { state, engine } = await loadState();
  return jsonResponse({ ...state, storageEngine: engine });
};

export const config: Config = {
  path: "/api/bootstrap",
};
