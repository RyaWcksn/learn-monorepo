import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import type { Item } from "@repo/shared";
import { createServer } from "./app";
import { migrate, sql } from "./db";

const hasDb = Boolean(process.env.DATABASE_URL);
const server = createServer(0);
const url = (path: string) => new URL(path, server.url);

afterAll(async () => {
  server.stop(true);
  if (hasDb) await sql.close();
});

test("GET /health", async () => {
  const res = await fetch(url("/health"));
  expect(res.status).toBe(200);
  expect(await res.json()).toEqual({ status: "ok" });
});

test("unknown route returns 404", async () => {
  const res = await fetch(url("/nope"));
  expect(res.status).toBe(404);
});

describe.skipIf(!hasDb)("items (requires DATABASE_URL)", () => {
  beforeAll(migrate);

  test("create, list, delete", async () => {
    const created = await fetch(url("/api/items"), {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ name: "test item" }),
    });
    expect(created.status).toBe(201);
    const item = (await created.json()) as Item;
    expect(item.name).toBe("test item");

    const list = (await (await fetch(url("/api/items"))).json()) as Item[];
    expect(list.some((i) => i.id === item.id)).toBe(true);

    const del = await fetch(url(`/api/items/${item.id}`), { method: "DELETE" });
    expect(del.status).toBe(204);
  });

  test("rejects empty name", async () => {
    const res = await fetch(url("/api/items"), { method: "POST", body: "{}" });
    expect(res.status).toBe(400);
  });
});
