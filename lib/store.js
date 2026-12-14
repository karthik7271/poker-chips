// Room storage.
// 1. Upstash Redis over REST when configured (durable, best).
// 2. Otherwise Vercel Runtime Cache (shared by all function instances in the region)
//    layered over per-instance memory. Clients also hold the latest room and re-sync
//    it if the server ever loses it (see api/room.js "sync").
import { getCache } from "@vercel/functions";

const URL_ = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
const TOKEN = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;
const TTL = 60 * 60 * 24; // 24h
export const usingRedis = !!(URL_ && TOKEN);

const mem = globalThis.__pokerMem || (globalThis.__pokerMem = new Map());
let cache = null;
try { cache = getCache({ namespace: "poker" }); } catch { cache = null; }

async function redis(cmd) {
  const r = await fetch(URL_, {
    method: "POST",
    headers: { Authorization: `Bearer ${TOKEN}`, "Content-Type": "application/json" },
    body: JSON.stringify(cmd),
  });
  const j = await r.json();
  if (j.error) throw new Error(j.error);
  return j.result;
}

const key = (code) => `room:${code}`;
const parse = (v) => { try { return v ? (typeof v === "string" ? JSON.parse(v) : v) : null; } catch { return null; } };
const newer = (a, b) => (!a ? b : !b ? a : (b.version > a.version ? b : a));

export async function getRoom(code) {
  if (usingRedis) return parse(await redis(["GET", `poker:${key(code)}`]));
  const local = parse(mem.get(key(code)));
  let shared = null;
  if (cache) { try { shared = parse(await cache.get(key(code))); } catch {} }
  const best = newer(local, shared);
  if (best && best !== local) mem.set(key(code), JSON.stringify(best));
  return best;
}

export async function saveRoom(room) {
  const v = JSON.stringify(room);
  if (usingRedis) return void (await redis(["SET", `poker:${key(room.code)}`, v, "EX", String(TTL)]));
  mem.set(key(room.code), v);
  if (cache) { try { await cache.set(key(room.code), v, { ttl: TTL, name: "poker-room" }); } catch (e) { console.error("cache.set", e); } }
}

export async function createIfAbsent(room) {
  if (usingRedis) return (await redis(["SET", `poker:${key(room.code)}`, JSON.stringify(room), "NX", "EX", String(TTL)])) === "OK";
  if (await getRoom(room.code)) return false;
  await saveRoom(room);
  return true;
}

// Serialize writes to a room.
const chains = globalThis.__pokerChains || (globalThis.__pokerChains = new Map());
export async function withLock(code, fn) {
  if (!usingRedis) {
    // per-instance queue (affinity routing keeps a room on one instance)
    const prev = chains.get(code) || Promise.resolve();
    const run = prev.catch(() => {}).then(fn);
    chains.set(code, run.catch(() => {}));
    return run;
  }
  const lk = `poker:lock:${code}`;
  const tok = Math.random().toString(36).slice(2);
  for (let i = 0; i < 40; i++) {
    if ((await redis(["SET", lk, tok, "NX", "PX", "4000"])) === "OK") {
      try { return await fn(); }
      finally { if ((await redis(["GET", lk])) === tok) await redis(["DEL", lk]); }
    }
    await new Promise((r) => setTimeout(r, 50 + Math.random() * 50));
  }
  throw Object.assign(new Error("Table is busy, try again"), { userFacing: true });
}
