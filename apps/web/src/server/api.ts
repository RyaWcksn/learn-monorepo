import type { Item } from "@repo/shared";
import { createServerFn } from "@tanstack/react-start";

const API_URL = process.env.API_URL ?? "http://localhost:3000";

export type ApiStatus = { ok: boolean; latencyMs: number | null };

export type Overview = {
  items: Item[];
  api: ApiStatus;
  generatedAt: string;
};

async function checkApi(): Promise<ApiStatus> {
  const started = performance.now();
  try {
    const res = await fetch(`${API_URL}/ready`, { signal: AbortSignal.timeout(3000) });
    return { ok: res.ok, latencyMs: Math.round(performance.now() - started) };
  } catch {
    return { ok: false, latencyMs: null };
  }
}

async function fetchItems(): Promise<Item[]> {
  try {
    const res = await fetch(`${API_URL}/api/items`, { signal: AbortSignal.timeout(5000) });
    return res.ok ? ((await res.json()) as Item[]) : [];
  } catch {
    return [];
  }
}

/** Everything the home page needs, in one round trip. Never throws: the page renders even if the API is down. */
export const getOverview = createServerFn({ method: "GET" }).handler(
  async (): Promise<Overview> => {
    const [api, items] = await Promise.all([checkApi(), fetchItems()]);
    return { items, api, generatedAt: new Date().toISOString() };
  },
);
