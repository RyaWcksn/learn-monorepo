import type { CreateItemInput, Item } from "@repo/shared";
import { createServerFn } from "@tanstack/react-start";

const API_URL = process.env.API_URL ?? "http://localhost:3000";

async function api<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API_URL}${path}`, {
    ...init,
    headers: { "content-type": "application/json", ...init?.headers },
  });
  if (!res.ok) throw new Error(`API error ${res.status}: ${await res.text()}`);
  return (res.status === 204 ? undefined : await res.json()) as T;
}

export const getItems = createServerFn({ method: "GET" }).handler(() => api<Item[]>("/api/items"));

export const createItem = createServerFn({ method: "POST" })
  .validator((data: CreateItemInput) => {
    const name = data?.name?.trim();
    if (!name) throw new Error("name is required");
    return { name };
  })
  .handler(({ data }) => api<Item>("/api/items", { method: "POST", body: JSON.stringify(data) }));

export const deleteItem = createServerFn({ method: "POST" })
  .validator((id: number) => id)
  .handler(({ data: id }) => api<void>(`/api/items/${id}`, { method: "DELETE" }));
