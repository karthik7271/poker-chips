// The live 3D table. The app hands it the state of the room; it works out what moved and plays it.
import * as T from "three";
import { pilesFor } from "../public/scene.js";
import { chipSideTex, chipTopTex, cardTex, puckTex, glowTex } from "./textures.js";
import { outline, lathe, roundRect } from "./geo.js";
import { buildRoom, buildTable, envMap, gold } from "./room.js";
import { Figure } from "./figure.js";
import { CAST } from "./cast.js";

const DENOMS = [1, 5, 25, 100, 500, 1000, 5000], CR = 0.078, CH = 0.023, MAXC = 260, MAXCARD = 60;
const ease = (t) => 1 - Math.pow(1 - t, 3), io = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const lerp = (a, b, k) => a + (b - a) * k, V = (x, y, z) => new T.Vector3(x, y, z);
const DEALT = { preflop: 0, flop: 3, turn: 4, river: 5, showdown: 5, done: 0 };

export function createWorld({ calm = false } = {}) {
  const canvas = document.createElement("canvas"); canvas.id = "world"; canvas.setAttribute("aria-hidden", "true");
  const renderer = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
  renderer.toneMapping = T.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.12;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFShadowMap;
  document.body.prepend(canvas);

  const scene = new T.Scene(); scene.background = new T.Color("#0b0506"); scene.fog = new T.Fog("#12070a", 7, 15);
  scene.environment = envMap(renderer); scene.environmentIntensity = 0.42;
  scene.add(buildRoom(), new T.HemisphereLight("#ffd9b0", "#3a1420", 0.36));
  const lamp = new T.SpotLight("#ffe2b8", 52, 11, 0.62, 0.65, 1.9); lamp.position.set(0.5, 4.6, 0.9); lamp.castShadow = true;
  lamp.shadow.mapSize.set(1024, 1024); lamp.shadow.bias = -0.0006; lamp.shadow.normalBias = 0.012; lamp.shadow.radius = 4; lamp.shadow.camera.near = 2; lamp.shadow.camera.far = 8;
  const rim = new T.PointLight("#ffa04a", 9, 7, 1.8); rim.position.set(0, 1.5, -3.3);
  const moon = new T.PointLight("#6f8cff", 5, 7, 1.8); moon.position.set(-3.4, 1.6, 0.6);
  const front = new T.DirectionalLight("#ffe6cc", 0.55); front.position.set(0, 2.5, 5);
  scene.add(lamp, lamp.target, rim, moon, front);

  // ---------- tweens ----------
  const tweens = new Set(); let now = performance.now(), awakeUntil = 0;
  const wake = (ms = 25000) => { awakeUntil = Math.max(awakeUntil, performance.now() + ms); };
  const tween = (dur, delay, fn, done) => {
    if (calm) { fn(1); done?.(); return; }
    const t = { t0: performance.now() + delay, dur, fn, done }; tweens.add(t); if (delay >= 0) fn(0); wake(); return t;
  };

  // ---------- chips and cards (instanced) ----------
  const chipGeo = new T.CylinderGeometry(CR, CR, CH, 28); const M = new T.Matrix4(), Q = new T.Quaternion(), E = new T.Euler(), P = V(), SC = V();
  const chipMesh = Object.fromEntries(DENOMS.map((d) => {
    const top = new T.MeshStandardMaterial({ map: chipTopTex(d), roughness: 0.55 }), side = new T.MeshStandardMaterial({ map: chipSideTex(d), roughness: 0.6 });
    const m = new T.InstancedMesh(chipGeo, [side, top, top], MAXC); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; m.count = 0; scene.add(m); return [d, m];
  }));
  const CW = 0.158, CD = 0.222;
  const cardGeo = new T.ExtrudeGeometry(roundRect(CW, CD, 0.014), { depth: 0.004, bevelEnabled: false });
  { const p = cardGeo.attributes.position, uv = cardGeo.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / CW + 0.5, p.getY(i) / CD + 0.5); cardGeo.rotateX(-Math.PI / 2); }
  const cards = new T.InstancedMesh(cardGeo, [new T.MeshStandardMaterial({ map: cardTex(), roughness: 0.4 }), new T.MeshStandardMaterial({ color: "#f4eedd" })], MAXCARD);
  cards.castShadow = cards.receiveShadow = true; cards.frustumCulled = false; cards.count = 0; scene.add(cards);
  const deck = new T.Mesh(new T.BoxGeometry(CW, 0.07, CD), new T.MeshStandardMaterial({ color: "#efe8d5", roughness: 0.8 })); deck.castShadow = true; scene.add(deck);
  const puck = new T.Mesh(new T.CylinderGeometry(0.082, 0.082, 0.03, 36), [gold, new T.MeshStandardMaterial({ map: puckTex(), roughness: 0.35 }), gold]); puck.castShadow = true; puck.rotation.y = Math.PI / 2; scene.add(puck);
  const turnRing = new T.Mesh(new T.PlaneGeometry(1.15, 1.15).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ map: glowTex("255,205,110"), transparent: true, opacity: 0.75, blending: T.AdditiveBlending, depthWrite: false })); turnRing.visible = false; scene.add(turnRing);

  const groups = new Map(), flying = new Set(), still = new Map(); // chips at rest, things in the air, cards at rest
  let dirty = true;
  const pileSpot = (i, n) => { const row = Math.ceil(n / 2) > 2 || n > 3 ? Math.ceil(n / 2) : n; const r = Math.floor(i / row), c = i % row, inRow = Math.min(row, n - r * row); return [(c - (inRow - 1) / 2) * CR * 2.1, r * -CR * 1.95]; };
  function setPile(key, amount, at, { piles = 3, per = 8, drop = false } = {}) {
    if (!(amount > 0) || !at) { if (groups.delete(key)) dirty = true; return; }
    const old = groups.get(key), spec = pilesFor(amount, S.bb, piles, per), list = [];
    spec.forEach((s, i) => { const [x, z] = pileSpot(i, spec.length); for (let j = 0; j < s.k; j++) { const h = ((i * 31 + j * 17) % 7) / 7 - 0.5; list.push({ d: s.d, x: at.x + x + h * 0.006, y: CH / 2 + j * CH, z: at.z + z + (((j * 13) % 5) / 5 - 0.4) * 0.006, r: h * 6, born: 0 }); } });
    if (drop && old && list.length > old.list.length) for (let i = old.list.length; i < list.length; i++) list[i].born = performance.now() + (i - old.list.length) * 26;
    groups.set(key, { list, at, amount }); dirty = true; if (drop) wake();
  }
  const setCards = (key, list) => { if (list?.length) still.set(key, list); else still.delete(key); dirty = true; };

  function writeInstances() {
    const n = Object.fromEntries(DENOMS.map((d) => [d, 0])); let falling = false, c = 0;
    const chip = (d, x, y, z, rx, ry, rz, s = 1) => { if (n[d] >= MAXC) return; M.compose(P.set(x, y, z), Q.setFromEuler(E.set(rx, ry, rz)), SC.setScalar(s)); chipMesh[d].setMatrixAt(n[d]++, M); };
    const card = (o) => { if (c >= MAXCARD) return; M.compose(P.set(o.x, o.y, o.z), Q.setFromEuler(E.set(o.rx || 0, o.ry || 0, o.rz || 0, "YXZ")), SC.setScalar(o.s || 1)); cards.setMatrixAt(c++, M); };
    for (const g of groups.values()) for (const k of g.list) {
      let y = k.y;
      if (k.born) { const t = (now - k.born) / 230; if (t < 0) { falling = true; continue; } if (t < 1) { y += (1 - t * t) * 0.42; falling = true; } else k.born = 0; }
      chip(k.d, k.x, y, k.z, 0, k.r, 0);
    }
    for (const f of flying) if (f.on) f.kind === "card" ? card(f) : chip(f.d, f.x, f.y, f.z, f.rx, f.ry, f.rz, f.s);
    for (const l of still.values()) l.forEach(card);
    for (const d of DENOMS) { chipMesh[d].count = n[d]; chipMesh[d].instanceMatrix.needsUpdate = true; }
    cards.count = c; cards.instanceMatrix.needsUpdate = true;
    dirty = falling || flying.size > 0;
  }

  function throwChip(d, a, b, { delay = 0, dur = 560, lift = 0.5, done, spin = 1 } = {}) {
    const f = { kind: "chip", d, on: false, s: 1 }; flying.add(f);
    const r = Math.random() * 6;
    tween(dur, delay, (t) => { f.on = t > 0; const e = io(t) * 0.35 + ease(t) * 0.65; f.x = lerp(a.x, b.x, e); f.z = lerp(a.z, b.z, e); f.y = lerp(a.y, b.y, e) + Math.sin(Math.PI * e) * lift; f.rx = e * Math.PI * 2 * spin; f.rz = Math.sin(e * Math.PI) * 0.7; f.ry = r; }, () => { flying.delete(f); dirty = true; done?.(); });
  }
  function moveChips(amount, a, b, { delay = 0, max = 10, done, hit } = {}) {
    if (!a || !b || !amount) return done?.();
    const list = pilesFor(amount, S.bb, 2, 5).flatMap((p) => Array(p.k).fill(p.d)).slice(0, max);
    list.forEach((d, i) => throwChip(d, V(a.x, 0.1, a.z), V(b.x + (Math.random() - 0.5) * 0.12, 0.05 + i * 0.012, b.z + (Math.random() - 0.5) * 0.1), { delay: delay + i * 45, done: () => { if (!i) hit?.(); if (i === list.length - 1) done?.(); } }));
  }
  function throwCard(a, b, { delay = 0, dur = 460, lift = 0.28, spin = 1, yaw = 0, fade, done } = {}) {
    const f = { kind: "card", on: false }; flying.add(f);
    tween(dur, delay, (t) => { f.on = t > 0; const e = ease(t); f.x = lerp(a.x, b.x, e); f.z = lerp(a.z, b.z, e); f.y = lerp(a.y, b.y, e) + Math.sin(Math.PI * e) * lift; f.ry = yaw + (1 - e) * Math.PI * 2 * spin; f.rx = Math.sin(Math.PI * e) * 0.7; f.rz = fade ? e * Math.PI * 2 : 0; f.s = fade ? 1 - Math.max(0, e - 0.75) * 3 : 1; }, () => { flying.delete(f); dirty = true; done?.(); });
  }

  // ---------- table and seats ----------
  const S = { bb: 10, table: null, wide: null, seats: new Map(), model: null, n: 0 }, tables = {};
  function useTable(wide) {
    if (S.wide === wide) return;
    if (S.table) S.table.group.removeFromParent();
    const [a, b] = wide ? [1.95, 0.98] : [0.9, 1.5];
    S.table = tables[wide] ||= { ...buildTable(a, b, wide), a, b };
    S.wide = wide; scene.add(S.table.group);
    lamp.angle = wide ? 0.72 : 0.62;
  }
  const ptAt = (t, out, y = 0) => { const p = S.table.outline.at(t); return V(p.x + p.nx * out, y, p.z + p.nz * out); };
  const side = (t, out, along) => { const p = S.table.outline.at(t); return V(p.x + p.nx * out - p.nz * along, 0, p.z + p.nz * out + p.nx * along); };
  const spots = {
    pot: () => V(0, 0, S.wide ? 0.06 : 0.24), deck: () => (S.wide ? V(0.74, 0.036, -0.36) : V(0, 0.036, -0.5)),
    board: (i) => V((i - 2) * (CW + 0.022), 0.003, S.wide ? -0.27 : -0.16),
    bet: (t) => ptAt(t, S.wide ? -0.37 : -0.4), stack: (t) => side(t, -0.13, -0.15), hole: (t) => side(t, -0.13, 0.1),
  };
  function placeSeat(s) {
    const o = S.table.outline.at(s.t), f = s.fig, near = o.nz > 0.8;
    const p = ptAt(s.t, near ? 0.6 : lerp(0.56, S.wide ? 0.56 : 0.45, Math.abs(o.nx)), -0.02); f.root.position.copy(p);
    const depth = (S.table.b - p.z) / (2 * S.table.b);
    f.root.scale.setScalar(s.me ? 0.92 : lerp(1, S.wide ? 1.14 : 1.34, Math.max(0, Math.min(1, depth))) * (S.n > 7 && !S.wide ? 0.8 : 1));
    // everyone looks at the pot, turned a little toward you; you look up at yourself
    f.root.rotation.y = s.me ? 0 : Math.atan2(-p.x, 1.5 - p.z * 0.5);
    if (s.me) { f.root.rotation.x = -0.72; f.root.position.y += 0.05; f.root.position.z += 0.05; } // your own character leans back to face you
    f.chair.visible = f.role !== "king" && !s.me;
  }
  const holeCards = (t) => { const p = spots.hole(t), o = S.table.outline.at(t), yaw = Math.atan2(o.nx, o.nz); return [-1, 1].map((k) => ({ x: p.x + k * 0.034 * o.nz, y: 0.003 + (k + 1) * 0.003, z: p.z - k * 0.034 * o.nx, ry: yaw - k * 0.16, s: 0.86 })); };

  // ---------- state ----------
  function update(m, { animate = true } = {}) {
    const prev = S.model?.code === m.code ? S.model : null;
    animate = animate && !!prev && !calm && !document.hidden;
    S.model = m; S.bb = m.bb;
    wake();
    for (const [id, s] of S.seats) if (!m.seats.some((x) => x.id === id)) {
      S.seats.delete(id); ["stack:", "bet:"].forEach((k) => setPile(k + id, 0)); setCards("hole:" + id);
      const y = s.fig.root.position.y; animate ? tween(700, 0, (e) => { s.fig.root.position.y = y + e * e * 3; s.fig.root.rotation.y += 0.25; }, () => s.fig.dispose()) : s.fig.dispose();
    }
    const n = (S.n = Math.max(2, m.seats.length));
    m.seats.forEach((x, i) => {
      let s = S.seats.get(x.id);
      if (s && s.fig.look !== x.look) { s.fig.dispose(); S.seats.delete(x.id); s = null; }
      if (!s) { s = { fig: new Figure(x.hue, x.me, x.look) }; S.seats.set(x.id, s); scene.add(s.fig.root); s.fresh = true; }
      const from = !s.fresh && animate && s.t !== i / n ? s.fig.root.position.clone() : null;
      s.t = i / n; s.me = x.me; s.d = x; placeSeat(s);
      if (from) { const to = s.fig.root.position.clone(), r = s.fig.root; tween(900, i * 40, (e) => { const k = io(e); r.position.lerpVectors(from, to, k); r.position.y += Math.sin(Math.PI * k) * 0.45; camMoved = true; }); } // hop to the new chair
      s.fig.setRole(x.role, animate && !s.fresh ? tween : null);
            if (s.fresh && animate) { const y = s.fig.root.position.y; tween(600, 0, (e) => { s.fig.root.position.y = y - (1 - ease(e)) * 1.1; }); }
      s.fresh = false;
      s.fig.setMood(x.out || x.folded ? "asleep" : x.won ? "happy" : x.allin ? "cool" : x.turn ? "turn" : x.role === "king" ? "smug" : x.role === "jail" ? "sad" : "calm");
    });
    const seat = (id) => S.seats.get(id);

    // where everything should end up
    const rest = {
      pot: () => setPile("pot", m.pot, spots.pot(), { piles: 5, per: 8 }),
      stack: (x) => setPile("stack:" + x.id, x.stack, spots.stack(seat(x.id).t), { piles: 3, per: 7 }),
      bet: (x) => setPile("bet:" + x.id, x.preview ? 0 : x.bet, spots.bet(seat(x.id).t), { piles: 3, per: 6 }),
      hole: (x) => setCards("hole:" + x.id, x.inHand && !x.folded ? holeCards(seat(x.id).t) : null),
      board: (k) => setCards("board:" + k, k < m.dealt ? [{ ...spots.board(k) }] : null),
    };
    const hold = new Set(), later = (key, fn) => { hold.add(key); return () => { if (S.model === m || S.model.code === m.code) fn(); }; };
    const sound = m.sound || (() => {});
    deck.position.copy(spots.deck()); deck.visible = m.deck; setCards("deck", m.deck ? [{ x: deck.position.x, y: 0.072, z: deck.position.z }] : null);

    if (animate && m.no && m.no !== prev.no && m.street === "preflop") {
      const order = m.seats.filter((x) => x.inHand), d = order.findIndex((x) => x.id === m.dealerId), from = V(deck.position.x, 0.08, deck.position.z);
      for (let r = 0; r < 2; r++) order.forEach((_, i) => {
        const x = order[(d + 1 + i) % order.length], h = holeCards(seat(x.id).t)[r]; if (r === 0) setCards("hole:" + x.id);
        throwCard(from, V(h.x, h.y, h.z), { delay: 250 + (r * order.length + i) * 80, yaw: h.ry, done: r ? later("hole:" + x.id, () => { const now_ = S.model.seats.find((q) => q.id === x.id); now_ && setCards("hole:" + x.id, now_.inHand && !now_.folded ? holeCards(seat(x.id).t) : null); }) : null });
        if (!r) hold.add("hole:" + x.id);
      });
    }
    if (animate && m.no === prev.no && m.no) {
      const moved = m.street !== prev.street;
      for (const x of m.seats) {
        const p = prev.seats.find((q) => q.id === x.id); if (!p) continue;
        if (x.folded && !p.folded) holeCards(seat(x.id).t).forEach((h, i) => throwCard(V(h.x, h.y, h.z), V(spots.deck().x + 0.3, 0.02, spots.deck().z), { delay: i * 70, spin: 2, lift: 0.4, dur: 600, fade: true }));
        const put = x.total - p.total;
        if (put > 0) moved ? moveChips(put, spots.stack(seat(x.id).t), spots.pot(), { hit: () => sound("chip") }) : moveChips(put, spots.stack(seat(x.id).t), spots.bet(seat(x.id).t), { hit: () => sound("chip"), done: later("bet:" + x.id, () => { const q = S.model.seats.find((z) => z.id === x.id); q && seat(x.id) && setPile("bet:" + x.id, q.preview ? 0 : q.bet, spots.bet(seat(x.id).t), { piles: 3, per: 6 }); }) });
        if (x.allin && !p.allin) { shake(0.05, 420); sound("slam"); }
      }
      if (moved && prev.street !== "done") {
        let any = false;
        for (const p of prev.seats) if (p.bet > 0 && seat(p.id)) { setPile("bet:" + p.id, 0); any = true; moveChips(p.bet, spots.bet(seat(p.id).t), spots.pot(), { delay: 180 }); }
        if (any && m.pot) { later("pot", () => {}); tween(1, 820, () => {}, () => setPile("pot", S.model.pot, spots.pot(), { piles: 5, per: 8 })); }
        const from = V(deck.position.x, 0.08, deck.position.z);
        for (let k = DEALT[prev.street]; k < m.dealt; k++) throwCard(from, spots.board(k), { delay: 760 + (k - DEALT[prev.street]) * 170, lift: 0.42, done: later("board:" + k, () => k < S.model.dealt && setCards("board:" + k, [{ ...spots.board(k) }])) });
        if (m.street === "done") for (const x of m.seats.filter((q) => q.won)) {
          moveChips(x.won, spots.pot(), spots.stack(seat(x.id).t), { delay: 420, max: 10, done: later("stack:" + x.id, () => { const q = S.model.seats.find((z) => z.id === x.id); q && setPile("stack:" + x.id, q.stack, spots.stack(seat(x.id).t), { piles: 3, per: 7, drop: true }); }) });
          tween(1, 1000, () => {}, () => { celebrate(seat(x.id)); sound("win"); });
        }
      }
    }
    m.seats.forEach((x) => { for (const k of ["stack", "bet", "hole"]) if (!hold.has(k + ":" + x.id)) rest[k](x); });
    if (!hold.has("pot")) rest.pot();
    for (let k = 0; k < 5; k++) if (!hold.has("board:" + k)) rest.board(k);

    // dealer button, turn light
    const dl = m.dealerId && seat(m.dealerId); puck.visible = !!dl;
    if (dl) { const to = side(dl.t, -0.36, 0.27); to.y = 0.016; const a = puck.position.clone(); animate && prev.dealerId !== m.dealerId && prev.dealerId ? tween(800, 0, (e) => { const k = io(e); puck.position.lerpVectors(a, to, k); puck.position.y += Math.sin(Math.PI * k) * 0.35; puck.rotation.z = k * Math.PI * 4; }) : puck.position.copy(to); }
    const tn = m.seats.find((x) => x.turn); S.turn = tn ? seat(tn.id) : null; turnRing.visible = !!tn;
    if (tn) { const p = side(seat(tn.id).t, -0.13, 0.0); turnRing.position.set(p.x, 0.006, p.z); }
    preview(m.preview);
    dirty = true; refit();
  }

  function preview(amount, drop) { const me = [...S.seats.values()].find((s) => s.me); if (me) setPile("preview", amount || 0, spots.bet(me.t), { piles: 4, per: 9, drop }); }
  function celebrate(s) {
    if (!s) return;
    const p = s.fig.root.position; tween(1500, 0, (e) => { s.fig.person.position.y = Math.abs(Math.sin(e * Math.PI * 4)) * 0.2 * (1 - e); s.fig.cheer = Math.sin(Math.min(1, e * 1.15) * Math.PI); s.busy = e < 1; });
    for (let i = 0; i < 26; i++) { const a = Math.random() * 6.28, r = 0.3 + Math.random() * 0.5; throwChip(i % 3 ? 1000 : [5, 25, 500][i % 9 ? 1 : 0], V(p.x, 0.5, p.z), V(p.x + Math.cos(a) * r, -0.9, p.z + Math.sin(a) * r), { delay: Math.random() * 260, dur: 1000 + Math.random() * 500, lift: 0.9 + Math.random() * 0.5, spin: 3 }); }
  }
  let quake = 0; const shake = (amp, ms) => tween(ms, 0, (e) => { quake = amp * (1 - e) * Math.sin(e * 40); }, () => (quake = 0));

  // ---------- camera: frames the table inside whatever space the page leaves ----------
  const camera = new T.PerspectiveCamera(40, 1, 0.1, 40);
  let view = null, from = null, goal = null, viewT = 1, rect = null, mode = "table", SW = 1, SH = 1; const listeners = new Set();
  const basis = (pitch, yaw, D, ty) => ({ pos: V(Math.sin(yaw) * Math.cos(pitch) * D, Math.sin(pitch) * D + ty, Math.cos(yaw) * Math.cos(pitch) * D), at: V(0, ty, 0) });
  const box = (pitch, D) => {
    const { pos, at } = basis(pitch, 0, D, 0), m = new T.Matrix4().lookAt(pos, at, V(0, 1, 0)).setPosition(pos).invert(); let x0 = 9, x1 = -9, y0 = 9, y1 = -9;
    const add = (p) => { p.applyMatrix4(m); const x = p.x / -p.z, y = p.y / -p.z; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); };
    for (let i = 0; i < 24; i++) add(ptAt(i / 24, 0.4)); 
    for (let i = 0; i < 12; i++) { const o = S.table.outline.at(i / 12); add(ptAt(i / 12, lerp(0.6, S.wide ? 0.86 : 0.7, Math.abs(o.nx)), o.nz < -0.4 ? 0.8 : 0)); }
    add(ptAt(0, 0.7, -0.1));
    return { x0, x1, y0, y1, w: x1 - x0, h: y1 - y0 };
  };
  function refit(snap) {
    if (!rect || rect.w < 40 || rect.h < 40) return;
    if (mode === "home") { goal = { pitch: 0.37, D: 5.4, f: Math.max(rect.w * 0.9, rect.h * 1.12), px: rect.x + rect.w / 2, py: rect.y + rect.h * 0.6, ty: 0.1 }; }
    else {
      const w = rect.w - 8, h = rect.h - 58, D = S.wide ? 5.4 : 5; const packed = !S.wide && S.n > 7; let lo = packed ? 0.62 : 0.44, hi = packed ? 1.08 : 0.88;
      for (let i = 0; i < 12; i++) { const p = (lo + hi) / 2, b = box(p, D); if (b.h / b.w < h / w) lo = p; else hi = p; }
      const pitch = (lo + hi) / 2, b = box(pitch, D), f = Math.min(w / b.w, h / b.h);
      goal = { pitch, D, f, px: rect.x + rect.w / 2 - ((b.x0 + b.x1) / 2) * f, py: rect.y + 4 + h / 2 + ((b.y0 + b.y1) / 2) * f, ty: 0 };
    }
    if (snap || !view || calm) { view = { ...goal }; viewT = 1; } else if (!from || Object.keys(goal).some((k) => Math.abs(goal[k] - (from.goal?.[k] ?? NaN)) > 0.002)) { from = { ...view, goal: { ...goal } }; viewT = 0; viewT0 = performance.now(); }
    camMoved = true; wake();
  }
  let viewT0 = 0, camMoved = true;
  function applyCamera(t) {
    if (viewT < 1) { viewT = Math.min(1, (now - viewT0) / 480); const e = io(viewT); view = Object.fromEntries(Object.keys(goal).map((k) => [k, lerp(from[k], goal[k], e)])); camMoved = true; }
    const drift = mode === "home" && !calm ? Math.sin(t / 5200) * 0.34 : 0; if (mode === "home") camMoved = true;
    const { pos, at } = basis(view.pitch, drift, view.D, view.ty); pos.x += quake; pos.y += quake * 0.6;
    camera.position.copy(pos); camera.lookAt(at); camera.updateMatrixWorld();
    const n = 0.3, k = n / view.f;
    camera.projectionMatrix.makePerspective(-view.px * k, (SW - view.px) * k, view.py * k, -(SH - view.py) * k, n, 40, camera.coordinateSystem);
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
  }
  const project = (p) => { const v = p.clone().project(camera); return { x: ((v.x + 1) / 2) * SW, y: ((1 - v.y) / 2) * SH }; };
  function anchor(key) {
    const [k, id] = key.split(":"), s = id && S.seats.get(id);
    if (k === "seat" && s) return project(s.fig.root.position.clone().setY(s.me ? -0.1 : 0).add(V(0, 0, s.me ? 0.1 : 0)));
    if (k === "head" && s) { const f = s.fig.root; return project(V(0, 0.6, 0).applyEuler(f.rotation).multiplyScalar(f.scale.x).add(f.position)); }
    if (k === "bet" && s) return project(spots.bet(s.t).add(V(0, 0, 0.13)));
    if (k === "pot") return project(spots.pot().add(V(0, 0, S.wide ? 0.13 : 0.15)));
    if (k === "mid") return project(V(0, 0, 0));
    return null;
  }

  // ---------- portraits for the character picker ----------
  const shots = new Map(); let studio;
  // draws a handful at a time so the picker opens at once; the live view is put back before anything is shown
  function portraits(looks, hue) {
    const id = (l) => l, todo = looks.filter((l) => !shots.has(id(l)));
    if (todo.length) {
      if (!studio) {
        studio = new T.Scene(); studio.background = new T.Color("#2a1712"); studio.environment = scene.environment; studio.environmentIntensity = 0.55;
        const a = new T.DirectionalLight("#ffe6c8", 2.4), b = new T.DirectionalLight("#ff9a4d", 1.6); a.position.set(1.2, 1.6, 2.4); b.position.set(-2, 1, -1.4); studio.add(a, b, new T.HemisphereLight("#ffe0c0", "#40202a", 0.8));
      }
      const cam = new T.PerspectiveCamera(24, 1.05, 0.1, 10), ratio = renderer.getPixelRatio();
      cam.position.set(0, 0.42, 2.3); cam.lookAt(0, 0.315, 0);
      renderer.setPixelRatio(1); renderer.setSize(336, 320, false);
      for (const l of todo) { const f = new Figure(hue, true, l); f.neck.rotation.x = -0.04; f.root.rotation.y = -0.28; studio.add(f.root); renderer.render(studio, cam); shots.set(id(l), canvas.toDataURL("image/jpeg", 0.88)); f.dispose(); }
      renderer.setPixelRatio(ratio); renderer.setSize(SW, SH, false);
      if (view) { applyCamera(now); renderer.render(scene, camera); }
    }
    return looks.map((l) => shots.get(id(l)));
  }

  // ---------- loop ----------
  function resize() {
    SW = innerWidth; SH = innerHeight; renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); renderer.setSize(SW, SH, false); camMoved = true; wake(3000);
  }
  let last = 0, frames = 0, slow = 0;
  function frame(t) {
    requestAnimationFrame(frame);
    now = performance.now();
    if (document.hidden || !view) return;
    const busy = tweens.size || dirty || viewT < 1;
    if (!busy && now > awakeUntil && !camMoved) return;
    if (!busy && now - last < 30) return; // idle motion runs at half rate to spare the battery
    // if the phone is struggling, trade sharpness for smoothness
    if (busy && last) { const dt = now - last; if (dt > 34 && dt < 200) slow++; if (++frames > 90) { if (slow > 45 && renderer.getPixelRatio() > 1.1) renderer.setPixelRatio(Math.max(1, renderer.getPixelRatio() - 0.4)); frames = slow = 0; } }
    last = now;
    for (const w of [...tweens]) { const k = (now - w.t0) / w.dur; if (k < 0) continue; if (k >= 1) { tweens.delete(w); w.fn(1); w.done?.(); } else w.fn(k); }
    for (const s of S.seats.values()) if (!calm) { const y = s.fig.person.position.y; s.fig.tick(now, s === S.turn, s.d.out || s.d.folded); if (s.busy) s.fig.person.position.y = y; }
    if (turnRing.visible) turnRing.scale.setScalar(1 + Math.sin(now / 260) * 0.05);
    if (dirty) writeInstances();
    applyCamera(now);
    renderer.render(scene, camera);
    if (camMoved) { camMoved = mode === "home"; listeners.forEach((f) => f()); }
  }
  addEventListener("resize", resize); addEventListener("pointerdown", () => wake(), { passive: true });
  canvas.addEventListener("webglcontextlost", (e) => { e.preventDefault(); });
  canvas.addEventListener("webglcontextrestored", () => { dirty = camMoved = true; wake(); });
  resize(); requestAnimationFrame(frame);

  return {
    canvas, update, anchor, wake, portraits, cast: CAST.map(({ id, name, bio }) => ({ id, name, bio })),
    setRect(r, opts = {}) { mode = opts.home ? "home" : "table"; const was = S.wide; useTable(opts.home ? true : r.w > r.h * 1.05); if (was !== null && was !== S.wide && S.model) { rect = r; tweens.clear(); flying.clear(); update(S.model, { animate: false }); }
      const same = rect && ["x", "y", "w", "h"].every((k) => Math.abs(rect[k] - r[k]) < 1); rect = r; if (!same || opts.snap) { S.seats.forEach(placeSeat); refit(opts.snap); } if (!view) refit(true); applyCamera(now); },
    preview: (n) => preview(n, true), onMove: (f) => listeners.add(f),
    get info() { return { calls: renderer.info.render.calls, tris: renderer.info.render.triangles, dpr: renderer.getPixelRatio() }; },
  };
}
