import http from "node:http";
import { readFile } from "node:fs/promises";
import { extname, join } from "node:path";
import handler from "./api/room.js";

const types = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".png": "image/png", ".webmanifest": "application/manifest+json" };
http.createServer(async (req, res) => {
  if (req.url.startsWith("/api/room")) {
    let data = "";
    for await (const c of req) data += c;
    req.body = data ? JSON.parse(data) : {};
    return handler(req, res);
  }
  let p = new URL(req.url, "http://x").pathname;
  if (p === "/game.js") { res.setHeader("Content-Type", "text/javascript"); return res.end(await readFile("lib/game.js")); }
  if (p === "/" || !extname(p)) p = "/index.html";
  try {
    const buf = await readFile(join("public", p));
    res.setHeader("Content-Type", types[extname(p)] || "application/octet-stream");
    res.end(buf);
  } catch { res.statusCode = 404; res.end("not found"); }
}).listen(process.env.PORT || 3000, () => console.log("http://localhost:" + (process.env.PORT || 3000)));
