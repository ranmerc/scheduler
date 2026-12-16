// Zero-dependency static server for the production export (out/).
// Honors public/_headers so COOP/COEP cross-origin isolation is present,
// exactly as in deployment. Used only by Playwright's webServer.
import { createServer } from "node:http";
import { readFile, stat } from "node:fs/promises";
import { extname, join, normalize } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(fileURLToPath(new URL(".", import.meta.url)), "..", "out");
const port = Number(process.env.PORT ?? 3100);

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".webmanifest": "application/manifest+json; charset=utf-8",
  ".wasm": "application/wasm",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".ico": "image/x-icon",
  ".txt": "text/plain; charset=utf-8",
  ".woff2": "font/woff2",
  ".woff": "font/woff",
};

function candidates(pathname) {
  const clean = normalize(pathname).replace(/^(\.\.[\/\\])+/, "");
  if (clean === "/" || clean === ".") return ["index.html", "index.htm"];
  if (extname(clean)) return [clean];
  return [`${clean}.html`, join(clean, "index.html")];
}

const server = createServer(async (req, res) => {
  const url = new URL(req.url ?? "/", "http://localhost");
  let pathname;
  try {
    pathname = decodeURIComponent(url.pathname);
  } catch {
    res.writeHead(400, { "Content-Type": "text/plain; charset=utf-8" });
    res.end("Bad request");
    return;
  }
  // Match Cloudflare Workers Static Assets: /route.html redirects to /route.
  if (pathname.endsWith(".html")) {
    const location = pathname === "/index.html" ? "/" : pathname.slice(0, -5) + url.search;
    res.writeHead(307, {
      Location: location,
      "Cross-Origin-Opener-Policy": "same-origin",
      "Cross-Origin-Embedder-Policy": "require-corp",
    });
    res.end();
    return;
  }
  for (const rel of candidates(pathname)) {
    try {
      const filePath = join(root, rel);
      const info = await stat(filePath);
      if (!info.isFile()) continue;
      const body = await readFile(filePath);
      res.writeHead(200, {
        "Content-Type": MIME[extname(rel)] ?? "application/octet-stream",
        "Cross-Origin-Opener-Policy": "same-origin",
        "Cross-Origin-Embedder-Policy": "require-corp",
        "Cross-Origin-Resource-Policy": "same-origin",
        "Cache-Control": "no-cache",
      });
      res.end(body);
      return;
    } catch {
      // try next candidate
    }
  }
  res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
  res.end("Not found");
});

server.listen(port, "127.0.0.1", () => {
  console.log(`static export serving on http://127.0.0.1:${port} from ${root}`);
});
