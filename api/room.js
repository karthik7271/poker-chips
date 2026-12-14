import { getRoom, saveRoom, createIfAbsent, withLock } from "../lib/store.js";
import { newRoom, addPlayer, handle } from "../lib/game.js";

const ALPHA = "ABCDEFGHJKLMNPQRSTUVWXYZ";
const genCode = () => Array.from({ length: 4 }, () => ALPHA[Math.floor(Math.random() * ALPHA.length)]).join("");
const cleanCode = (c) => String(c || "").toUpperCase().replace(/[^A-Z]/g, "").slice(0, 4);
const cleanId = (id) => String(id || "").replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 40);

function validSnapshot(r, code) {
  if (!r || typeof r !== "object" || r.code !== code) return null;
  if (!Number.isInteger(r.version) || !Array.isArray(r.players) || !r.settings || !Array.isArray(r.log)) return null;
  if (JSON.stringify(r).length > 200000) return null;
  return r;
}

function send(res, status, body) {
  res.statusCode = status;
  res.setHeader("Content-Type", "application/json");
  res.setHeader("Cache-Control", "no-store");
  res.end(JSON.stringify(body));
}

export default async function handler(req, res) {
  try {
    if (req.method === "GET") {
      const url = new URL(req.url, "http://x");
      const code = cleanCode(url.searchParams.get("code"));
      const since = Number(url.searchParams.get("v") || 0);
      const room = await getRoom(code);
      if (!room) return send(res, 404, { error: "Table not found", missing: true });
      if (since && room.version < since) return send(res, 200, { behind: true, version: room.version });
      if (since && room.version === since) return send(res, 200, { unchanged: true, version: room.version });
      return send(res, 200, { room });
    }
    if (req.method !== "POST") return send(res, 405, { error: "Method not allowed" });

    const body = typeof req.body === "object" && req.body ? req.body : JSON.parse(req.body || "{}");
    const pid = cleanId(body.playerId);
    if (!pid) return send(res, 400, { error: "Missing player id" });

    if (body.type === "create") {
      for (let i = 0; i < 10; i++) {
        const room = newRoom(genCode(), { id: pid, name: body.name }, body.settings || {});
        if (await createIfAbsent(room)) return send(res, 200, { room });
      }
      return send(res, 500, { error: "Could not create table" });
    }

    const code = cleanCode(body.code);
    const room = await withLock(code, async () => {
      // A phone's copy of the table can restore/refresh the server copy.
      let room = await getRoom(code);
      const snap = validSnapshot(body.snapshot, code);
      if (snap && (!room || snap.version > room.version)) room = snap;
      if (body.type === "sync") {
        if (!room) throw Object.assign(new Error("Table not found"), { userFacing: true, status: 404 });
        if (room === snap) await saveRoom(room);
        return room;
      }
      if (!room) throw Object.assign(new Error("Table not found — check the code"), { userFacing: true, status: 404 });
      if (body.type === "join") {
        addPlayer(room, { id: pid, name: body.name });
        room.version += 1;
      } else {
        handle(room, pid, body);
      }
      await saveRoom(room);
      return room;
    });
    return send(res, 200, { room });
  } catch (e) {
    if (e.userFacing) return send(res, e.status || 400, { error: e.message });
    console.error(e);
    return send(res, 500, { error: "Server error" });
  }
}
