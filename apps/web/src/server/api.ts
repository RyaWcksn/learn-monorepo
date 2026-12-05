import type { Item } from "@repo/shared";
import { createServerFn } from "@tanstack/react-start";

const API_URL = process.env.API_URL ?? "http://localhost:3000";

export const getItems = createServerFn({ method: "GET" }).handler(async () => {
  const res = await fetch(`${API_URL}/api/items`);
  if (!res.ok) throw new Error(`API error ${res.status}`);
  return (await res.json()) as Item[];
});
