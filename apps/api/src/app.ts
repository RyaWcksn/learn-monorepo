import type { CreateItemInput, HealthResponse, Item } from "@repo/shared";
import { sql } from "./db";

const selectItems = () =>
  sql<Item[]>`SELECT id, name, created_at AS "createdAt" FROM items ORDER BY id DESC`;

export function createServer(port: number | string = process.env.PORT ?? 3000) {
  return Bun.serve({
    port: Number(port),
    hostname: process.env.HOST ?? "0.0.0.0",
    routes: {
      "/health": () => Response.json({ status: "ok" } satisfies HealthResponse),

      "/ready": async () => {
        await sql`SELECT 1`;
        return Response.json({ status: "ok" } satisfies HealthResponse);
      },

      "/api/items": {
        GET: async () => Response.json(await selectItems()),
        POST: async (req) => {
          const body = (await req.json().catch(() => null)) as Partial<CreateItemInput> | null;
          const name = typeof body?.name === "string" ? body.name.trim() : "";
          if (!name) return Response.json({ error: "name is required" }, { status: 400 });

          const [item] = await sql<Item[]>`
            INSERT INTO items (name) VALUES (${name})
            RETURNING id, name, created_at AS "createdAt"
          `;
          return Response.json(item, { status: 201 });
        },
      },

      "/api/items/:id": {
        DELETE: async (req) => {
          const id = Number(req.params.id);
          if (!Number.isInteger(id)) return Response.json({ error: "invalid id" }, { status: 400 });
          const rows = await sql`DELETE FROM items WHERE id = ${id} RETURNING id`;
          if (rows.length === 0) return Response.json({ error: "not found" }, { status: 404 });
          return new Response(null, { status: 204 });
        },
      },
    },
    fetch: () => Response.json({ error: "not found" }, { status: 404 }),
    error(err) {
      console.error(err);
      return Response.json({ error: "internal server error" }, { status: 500 });
    },
  });
}
