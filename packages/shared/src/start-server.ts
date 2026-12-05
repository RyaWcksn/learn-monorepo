import { join, normalize } from "node:path";

type FetchHandler = { fetch: (req: Request) => Response | Promise<Response> };

/**
 * Production HTTP server for a TanStack Start app built with Vite.
 * Serves the static client bundle and falls back to the SSR handler.
 */
export function serveStart(handler: FetchHandler, clientDir: string, defaultPort = 3000) {
  const root = normalize(clientDir);

  const server = Bun.serve({
    port: Number(process.env.PORT ?? defaultPort),
    hostname: process.env.HOST ?? "0.0.0.0",
    async fetch(req) {
      const { pathname } = new URL(req.url);
      if (pathname === "/healthz") return new Response("ok");
      if (pathname !== "/") {
        const filePath = normalize(join(root, decodeURIComponent(pathname)));
        if (filePath.startsWith(root)) {
          const file = Bun.file(filePath);
          if (await file.exists()) {
            const immutable = pathname.startsWith("/assets/");
            return new Response(file, {
              headers: {
                "Cache-Control": immutable
                  ? "public, max-age=31536000, immutable"
                  : "public, max-age=3600",
              },
            });
          }
        }
      }
      return handler.fetch(req);
    },
  });

  console.log(`Listening on ${server.url}`);
  return server;
}
