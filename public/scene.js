// The 3D casino scene: table render, perspective maths, chip sprites and the motion layer.
const rad = Math.PI / 180;
const reduced = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

// ---------- chip sprites (drawn once, reused everywhere) ----------
export const CHIP = { 1: ["#e9e3d2", "#2f63b5"], 5: ["#c4352b", "#f6f1e4"], 25: ["#1c8a49", "#f6f1e4"], 100: ["#24262d", "#f6f1e4"], 500: ["#6b3fa3", "#f6f1e4"], 1000: ["#d5a11f", "#3a2a05"], 5000: ["#d9702c", "#f6f1e4"] };
const canvas = (w, h) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return c; };

// speckle so the clay doesn't look like flat plastic
export function grain(g, w, h, strength) {
  g.save(); g.globalCompositeOperation = "source-atop";
  for (let i = 0; i < (w * h) / 22; i++) {
    g.fillStyle = Math.random() > 0.5 ? `rgba(255,255,255,${Math.random() * strength})` : `rgba(0,0,0,${Math.random() * strength * 1.4})`;
    g.fillRect(Math.random() * w, Math.random() * h, 1.6, 1.6);
  }
  g.restore();
}

function chipSide(d, [base, mark], phase) {
  // side-on clay chip: bevelled cylinder, inlaid edge spots, printed top face
  const c = canvas(128, 80), g = c.getContext("2d"), cx = 64, rx = 61, ry = 26, th = 20, top = ry + 3;
  const body = () => { g.beginPath(); g.ellipse(cx, top + th, rx, ry, 0, 0, Math.PI); g.lineTo(cx - rx, top); g.ellipse(cx, top, rx, ry, 0, Math.PI, 0, true); g.closePath(); };
  body(); g.fillStyle = base; g.fill();
  g.save(); g.clip();
  for (let k = 0; k < 6; k++) {
    const a = k * 60 + phase;
    for (const [off, wide] of [[-7, 4], [0, 4], [7, 4]]) {
      const t = (((a + off) % 360) + 360) % 360;
      if (t > 4 && t < 176) {
        const x = cx + Math.cos(t * rad) * rx, w = Math.max(1, Math.sin(t * rad) * wide * 1.5);
        g.fillStyle = mark; g.fillRect(x - w / 2, 0, w, 80);
      }
    }
  }
  const sh = g.createLinearGradient(0, 0, 128, 0);
  sh.addColorStop(0, "rgba(0,0,0,.66)"); sh.addColorStop(0.2, "rgba(0,0,0,.12)"); sh.addColorStop(0.36, "rgba(255,255,255,.26)"); sh.addColorStop(0.55, "rgba(0,0,0,0)"); sh.addColorStop(1, "rgba(0,0,0,.62)");
  g.fillStyle = sh; g.fillRect(0, 0, 128, 80);
  g.restore();
  // moulded groove and the seam where the next chip rests
  g.lineWidth = 2; g.strokeStyle = "rgba(0,0,0,.28)"; g.beginPath(); g.ellipse(cx, top + th / 2, rx, ry, 0, 0.04, Math.PI - 0.04); g.stroke();
  g.lineWidth = 2.5; g.strokeStyle = "rgba(0,0,0,.6)"; g.beginPath(); g.ellipse(cx, top + th - 1, rx, ry, 0, 0, Math.PI); g.stroke();
  topFace(g, d, base, mark, cx, top, rx, ry, phase);
  g.lineWidth = 1.6; g.strokeStyle = "rgba(255,255,255,.55)"; g.beginPath(); g.ellipse(cx, top, rx - 0.8, ry - 0.6, 0, 0.1, Math.PI - 0.1); g.stroke();
  grain(g, 128, 80, 0.16);
  return c.toDataURL();
}

export function topFace(g, d, base, mark, cx, cy, rx, ry, phase = 0) {
  g.save(); g.translate(cx, cy); g.scale(1, ry / rx);
  const ring = (r, style, width) => { g.beginPath(); g.arc(0, 0, r, 0, Math.PI * 2); g.lineWidth = width; g.strokeStyle = style; g.stroke(); };
  g.beginPath(); g.arc(0, 0, rx, 0, Math.PI * 2); g.fillStyle = base; g.fill();
  // edge inserts, each split by two stripes
  for (let k = 0; k < 6; k++) {
    const a = (k * 60 + phase) * rad;
    for (const [off, w] of [[-7, 2.4], [0, 2.4], [7, 2.4]]) {
      g.beginPath(); g.arc(0, 0, rx, a + (off - w) * rad, a + (off + w) * rad); g.arc(0, 0, rx * 0.76, a + (off + w) * rad, a + (off - w) * rad, true); g.fillStyle = mark; g.fill();
    }
  }
  // card suits pressed into the clay between the inserts
  g.fillStyle = mark; g.globalAlpha = 0.85; g.font = `${rx * 0.17}px serif`; g.textAlign = "center"; g.textBaseline = "middle";
  for (let k = 0; k < 6; k++) {
    g.save(); g.rotate((k * 60 + 30 + phase) * rad); g.translate(0, -rx * 0.82); g.fillText("\u2660\u2665\u2663\u2666"[k % 4], 0, 0); g.restore();
  }
  g.globalAlpha = 1;
  ring(rx * 0.66, "rgba(0,0,0,.35)", rx * 0.05);
  ring(rx * 0.6, "#e9c873", rx * 0.045);
  const inlay = g.createRadialGradient(-rx * 0.15, -rx * 0.2, 2, 0, 0, rx * 0.56);
  inlay.addColorStop(0, "#fffdf6"); inlay.addColorStop(1, "#ded5bd");
  g.beginPath(); g.arc(0, 0, rx * 0.56, 0, Math.PI * 2); g.fillStyle = inlay; g.fill();
  ring(rx * 0.47, base, rx * 0.025);
  g.fillStyle = d === 1 ? "#24427a" : d === 100 ? "#17181d" : base; g.font = `700 ${rx * (d >= 1000 ? 0.46 : d >= 100 ? 0.52 : 0.62)}px "Barlow Condensed", sans-serif`;
  g.fillText(d >= 1000 ? d / 1000 + "K" : String(d), 0, rx * 0.035);
  const l = g.createLinearGradient(-rx, -rx, rx, rx);
  l.addColorStop(0, "rgba(255,255,255,.3)"); l.addColorStop(0.45, "rgba(255,255,255,0)"); l.addColorStop(1, "rgba(0,0,0,.3)");
  g.beginPath(); g.arc(0, 0, rx, 0, Math.PI * 2); g.fillStyle = l; g.fill();
  g.restore();
}

function chipTop(d, [base, mark]) {
  const c = canvas(128, 128), g = c.getContext("2d");
  topFace(g, d, base, mark, 64, 64, 63, 63);
  grain(g, 128, 128, 0.14);
  return c.toDataURL();
}

export function installChipSprites() {
  const css = Object.entries(CHIP).map(([d, col]) =>
    [0, 1, 2].map((v) => `.d${d}.v${v}{--side:url(${chipSide(+d, col, 8 + v * 19)})}`).join("") + `.d${d}{--side:url(${chipSide(+d, col, 8)});--top:url(${chipTop(+d, col)})}`
  ).reverse().join("");
  let s = document.getElementById("chip-sprites");
  if (!s) { s = document.createElement("style"); s.id = "chip-sprites"; document.head.appendChild(s); }
  s.textContent = css;
}

const DENOMS = [5000, 1000, 500, 100, 25, 5, 1];
export function breakdown(amount, max) {
  const out = [];
  let rest = amount;
  for (const d of DENOMS) while (rest >= d && out.length < max) { out.push(d); rest -= d; }
  return out;
}

// How many chips to show: keeps climbing as the bet grows, without towering off the table.
export function pilesFor(amount, bb = 10, maxPiles = 4, perPile = 8) {
  if (!(amount > 0)) return [];
  const units = amount / Math.max(1, bb);
  const total = Math.max(1, Math.min(maxPiles * perPile, Math.round(3.4 * Math.log2(1 + units) + units * 0.08)));
  const colors = DENOMS.filter((d) => d <= amount).slice(0, 4);
  if (!colors.length) colors.push(1);
  const piles = [];
  for (let left = total, i = 0; left > 0; i++, left -= perPile) piles.push({ d: colors[i % colors.length], k: Math.min(left, perPile) });
  return piles;
}

// ---------- the table ----------
// A capsule lying on a plane that is tilted away from the camera.
export function layoutFor(W, H) {
  const landscape = W > H * 1.05;
  const theta = (landscape ? 34 : 27) * rad;
  const small = H < 430;
  const pad = landscape ? { t: small ? 36 : 56, b: small ? 34 : 46, x: 34 } : { t: 50, b: 40, x: 5 };
  const depth = 20;
  const L = { W, H, theta, landscape, depth, a: W / 2 - pad.x, b: H / 2, cx: W / 2, cy: 0, D: 1 };
  L.project = (u, v) => {
    const x = u * L.a, y = v * L.b;
    const s = L.D / (L.D - y * Math.sin(theta));
    return { x: L.cx + x * s, y: L.cy + y * Math.cos(theta) * s, s };
  };
  const wantW = W - pad.x * 2, wantH = H - pad.t - pad.b - depth;
  let box;
  for (let i = 0; i < 8; i++) {
    L.D = Math.max(L.a, L.b) * 3.6;
    L.cy = 0;
    const pts = capsule(L, 0);
    const xs = pts.map((p) => p.x), ys = pts.map((p) => p.y);
    box = { w: Math.max(...xs) - Math.min(...xs), h: Math.max(...ys) - Math.min(...ys), top: Math.min(...ys) };
    L.a *= wantW / box.w;
    L.b *= wantH / box.h;
    L.b = landscape ? Math.min(L.b, L.a * 0.8) : Math.min(L.b, L.a * 2.1);
  }
  L.D = Math.max(L.a, L.b) * 3.6;
  L.cy = 0;
  const ys = capsule(L, 0).map((p) => p.y);
  L.cy = pad.t + (wantH - (Math.max(...ys) - Math.min(...ys))) / 2 - Math.min(...ys);
  return L;
}

// outline of the table, inset by `i` pixels on the plane, as projected screen points
function capsule(L, i) {
  const a = L.a - i, b = L.b - i, r = Math.min(a, b), pts = [];
  const corners = [[a - r, b - r, 0], [-(a - r), b - r, 90], [-(a - r), -(b - r), 180], [a - r, -(b - r), 270]];
  for (const [ox, oy, start] of corners) {
    for (let k = 0; k <= 24; k++) {
      const t = (start + (k * 90) / 24) * rad;
      pts.push(L.project((ox + Math.cos(t) * r) / L.a, (oy + Math.sin(t) * r) / L.b));
    }
  }
  return pts;
}

const trace = (g, pts, dy = 0) => { g.beginPath(); pts.forEach((p, i) => (i ? g.lineTo(p.x, p.y + dy) : g.moveTo(p.x, p.y + dy))); g.closePath(); };

let noise;
function feltNoise() {
  if (noise) return noise;
  noise = canvas(96, 96);
  const g = noise.getContext("2d"), img = g.createImageData(96, 96);
  for (let i = 0; i < img.data.length; i += 4) {
    const v = Math.random() > 0.5 ? 255 : 0;
    img.data.set([v, v, v, Math.random() * 22], i);
  }
  g.putImageData(img, 0, 0);
  return noise;
}

const cache = new Map(); // one drawing per table size, so switching panels is instant
export function tableCanvas(L) {
  const dpr = Math.min(devicePixelRatio || 1, 2);
  const key = `${L.W}x${L.H}@${dpr}-${document.fonts?.status}`;
  if (cache.has(key)) return cache.get(key);
  const el = canvas(Math.round(L.W * dpr), Math.round(L.H * dpr));
  el.className = "table-art";
  el.setAttribute("aria-hidden", "true");
  el.style.width = L.W + "px"; el.style.height = L.H + "px";
  const g = el.getContext("2d");
  g.scale(dpr, dpr);
  const rail = Math.max(16, Math.min(L.a, L.b) * 0.14);
  const top = L.project(0, -1).y, bottom = L.project(0, 1).y;
  const outer = capsule(L, 0);

  // shadow on the floor
  g.save(); g.shadowColor = "rgba(0,0,0,.75)"; g.shadowBlur = 42 * dpr; g.shadowOffsetY = 24 * dpr;
  trace(g, outer, L.depth); g.fillStyle = "#0b0705"; g.fill(); g.restore();

  // table side: extruded wood with a brass foot band
  for (let d = L.depth; d > 0; d--) {
    trace(g, outer, d);
    g.fillStyle = d === 6 || d === 7 ? "#8d6a2c" : `hsl(20 45% ${5 + (L.depth - d) * 0.45}%)`;
    g.fill();
  }

  // padded leather armrest
  const leather = g.createLinearGradient(0, top, 0, bottom);
  leather.addColorStop(0, "#2b1a14"); leather.addColorStop(0.5, "#1a0f0c"); leather.addColorStop(1, "#3a2219");
  trace(g, outer); g.fillStyle = leather; g.fill();
  for (let k = 0; k < 10; k++) {
    // rounded roll: highlight builds toward the middle of the pad
    trace(g, capsule(L, rail * (0.08 + k * 0.035)));
    g.strokeStyle = `rgba(255,214,180,${0.012 + 0.014 * Math.sin((k / 9) * Math.PI)})`; g.lineWidth = rail * 0.16; g.stroke();
  }
  g.setLineDash([4, 4]); trace(g, capsule(L, rail * 0.8)); g.strokeStyle = "rgba(222,180,130,.35)"; g.lineWidth = 1; g.stroke(); g.setLineDash([]);

  // leather grain
  g.save(); trace(g, outer); g.clip(); g.globalAlpha = 0.6; g.fillStyle = g.createPattern(feltNoise(), "repeat"); g.fillRect(0, 0, L.W, L.H); g.restore();
  // lacquered mahogany race track
  const wood = rail * 0.4;
  const ringPath = (i1, i2) => { const o = capsule(L, i1), n = capsule(L, i2).reverse(); g.beginPath(); o.forEach((p, i) => (i ? g.lineTo(p.x, p.y) : g.moveTo(p.x, p.y))); g.closePath(); n.forEach((p, i) => (i ? g.lineTo(p.x, p.y) : g.moveTo(p.x, p.y))); g.closePath(); };
  const mahogany = g.createLinearGradient(0, top, L.W, bottom);
  ["#5a2410", "#8a4120", "#4a1c0c", "#9a5228", "#52200e"].forEach((c, i) => mahogany.addColorStop(i / 4, c));
  ringPath(rail - wood, rail); g.fillStyle = mahogany; g.fill("evenodd");
  g.save(); ringPath(rail - wood, rail); g.clip("evenodd");
  for (let k = 0; k < 70; k++) {
    const y = Math.random() * L.H;
    g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(L.W * 0.3, y + Math.random() * 14 - 7, L.W * 0.6, y + Math.random() * 14 - 7, L.W, y + Math.random() * 10 - 5);
    g.strokeStyle = Math.random() > 0.5 ? "rgba(30,8,2,.4)" : "rgba(255,190,130,.14)"; g.lineWidth = 0.6 + Math.random(); g.stroke();
  }
  g.restore();
  trace(g, capsule(L, rail - wood)); g.strokeStyle = "rgba(0,0,0,.55)"; g.lineWidth = 1.5; g.stroke();
  // wet-look reflection along the far rail
  g.save(); g.beginPath(); g.rect(0, 0, L.W, L.project(0, -0.55).y); g.clip();
  trace(g, capsule(L, rail * 0.3)); g.strokeStyle = "rgba(255,244,225,.22)"; g.lineWidth = 2.5; g.shadowColor = "rgba(255,230,190,.8)"; g.shadowBlur = 8 * dpr; g.stroke(); g.restore();

  // brass ring
  const brass = g.createLinearGradient(0, top, L.W, bottom);
  ["#7a5a1e", "#f6dc93", "#a87c2c", "#fbe7ad", "#8a6522", "#e8c46c", "#6f511b"].forEach((c, i) => brass.addColorStop(i / 6, c));
  trace(g, capsule(L, rail + 2)); g.strokeStyle = brass; g.lineWidth = 5; g.stroke();

  // felt
  const inset = rail + 4;
  const felt = capsule(L, inset);
  const mid = L.project(0, -0.08);
  const fg = g.createRadialGradient(mid.x, mid.y, 10, mid.x, mid.y, Math.max(L.a, L.b * 0.9) * 1.15);
  fg.addColorStop(0, "#26956a"); fg.addColorStop(0.45, "#17714c"); fg.addColorStop(1, "#08301f");
  trace(g, felt); g.fillStyle = fg; g.fill();
  g.save(); trace(g, felt); g.clip();
  g.fillStyle = g.createPattern(feltNoise(), "repeat"); g.fillRect(0, 0, L.W, L.H);
  // the rail casts a shadow onto the cloth
  g.shadowColor = "rgba(0,0,0,.8)"; g.shadowBlur = 20 * dpr; g.shadowOffsetY = 5 * dpr;
  g.beginPath(); g.rect(-60, -60, L.W + 120, L.H + 120); felt.forEach((p, i) => (i ? g.lineTo(p.x, p.y) : g.moveTo(p.x, p.y))); g.closePath();
  g.fillStyle = "#000"; g.fill("evenodd");
  g.restore();

  // printed betting line and house mark
  trace(g, capsule(L, inset + Math.min(L.a, L.b) * 0.17)); g.strokeStyle = "rgba(236,204,120,.38)"; g.lineWidth = 1.5; g.stroke();
  trace(g, capsule(L, inset + Math.min(L.a, L.b) * 0.17 + 5)); g.strokeStyle = "rgba(236,204,120,.16)"; g.lineWidth = 1; g.stroke();
  const mark = L.project(0, L.landscape ? 0.52 : 0.33);
  g.save(); g.translate(mark.x, mark.y); g.scale(mark.s, Math.cos(L.theta) * mark.s);
  g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = "rgba(236,204,120,.2)";
  g.font = `600 ${Math.min(22, L.a * 0.105)}px "Barlow Condensed", sans-serif`;
  g.fillText("C H I P   T A B L E", 0, 0);
  g.font = `500 ${Math.min(11, L.a * 0.055)}px Barlow, sans-serif`;
  g.fillText("Real cards, house chips", 0, Math.min(17, L.a * 0.09));
  g.restore();

  // overhead lamp
  const lamp = g.createRadialGradient(mid.x, mid.y - 30, 0, mid.x, mid.y, Math.max(L.a, L.b) * 0.95);
  lamp.addColorStop(0, "rgba(255,238,190,.17)"); lamp.addColorStop(1, "rgba(255,238,190,0)");
  trace(g, outer); g.fillStyle = lamp; g.fill();

  if (cache.size >= 5) cache.delete(cache.keys().next().value);
  cache.set(key, el);
  return el;
}

// ---------- the room ----------
let roomSize = null;
export function paintRoom() {
  const W = innerWidth, H = innerHeight;
  // small height changes are just the phone's address bar: keep the picture
  if (roomSize && roomSize.W === W && Math.abs(roomSize.H - H) < 160) return;
  roomSize = { W, H };
  const c = canvas(W, H), g = c.getContext("2d");
  const horizon = H * 0.2;
  // panelled back wall
  const wall = g.createLinearGradient(0, 0, 0, horizon);
  wall.addColorStop(0, "#160b08"); wall.addColorStop(1, "#2a150e");
  g.fillStyle = wall; g.fillRect(0, 0, W, horizon);
  const panel = Math.max(70, W / 6);
  for (let x = -panel / 2; x < W; x += panel) {
    g.fillStyle = "rgba(0,0,0,.35)"; g.fillRect(x, 0, 3, horizon);
    g.strokeStyle = "rgba(215,165,90,.13)"; g.lineWidth = 1.5; g.strokeRect(x + 12, 14, panel - 24, horizon - 30);
  }
  // wall lamps
  for (const x of [W * 0.12, W * 0.88]) {
    const glow = g.createRadialGradient(x, horizon * 0.5, 0, x, horizon * 0.5, Math.max(80, W * 0.16));
    glow.addColorStop(0, "rgba(255,196,110,.55)"); glow.addColorStop(0.25, "rgba(255,160,70,.16)"); glow.addColorStop(1, "rgba(255,160,70,0)");
    g.fillStyle = glow; g.fillRect(0, 0, W, horizon * 1.6);
    g.fillStyle = "#ffe2ac"; g.beginPath(); g.ellipse(x, horizon * 0.5, 4, 8, 0, 0, Math.PI * 2); g.fill();
  }
  // patterned casino carpet, receding from the wall
  const floor = g.createLinearGradient(0, horizon, 0, H);
  floor.addColorStop(0, "#2a0a10"); floor.addColorStop(1, "#430f19");
  g.fillStyle = floor; g.fillRect(0, horizon, W, H - horizon);
  g.save(); g.beginPath(); g.rect(0, horizon, W, H - horizon); g.clip();
  for (let row = 0, y = horizon; y < H + 60; row++) {
    const h = 14 + row * 4.2, w = h * 2.3;
    for (let x = W / 2 - Math.ceil(W / w) * w - (row % 2 ? w / 2 : 0); x < W + w; x += w) {
      g.beginPath(); g.moveTo(x, y); g.lineTo(x + w / 2, y + h / 2); g.lineTo(x, y + h); g.lineTo(x - w / 2, y + h / 2); g.closePath();
      g.strokeStyle = "rgba(226,170,86,.2)"; g.lineWidth = 1.2; g.stroke();
      g.beginPath(); g.ellipse(x, y + h / 2, h * 0.3, h * 0.15, 0, 0, Math.PI * 2); g.fillStyle = "rgba(20,60,66,.55)"; g.fill();
      g.beginPath(); g.ellipse(x, y + h / 2, h * 0.09, h * 0.05, 0, 0, Math.PI * 2); g.fillStyle = "rgba(236,190,110,.45)"; g.fill();
    }
    y += h;
  }
  g.restore();
  g.fillStyle = "#b98a3e"; g.fillRect(0, horizon - 2, W, 2);
  // distant lights, out of focus
  for (let i = 0; i < 46; i++) {
    const x = Math.random() * W, y = Math.random() * horizon * 1.15, r = 2 + Math.random() * 9;
    const hue = [38, 46, 12, 165][i % 4];
    const dot = g.createRadialGradient(x, y, 0, x, y, r);
    dot.addColorStop(0, `hsla(${hue},90%,66%,.34)`); dot.addColorStop(0.7, `hsla(${hue},90%,60%,.16)`); dot.addColorStop(1, `hsla(${hue},90%,60%,0)`);
    g.fillStyle = dot; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
  }
  // light pool over the table, dark corners
  const pool = g.createRadialGradient(W / 2, H * 0.42, 40, W / 2, H * 0.42, Math.max(W, H) * 0.7);
  pool.addColorStop(0, "rgba(255,214,150,.1)"); pool.addColorStop(0.45, "rgba(0,0,0,.12)"); pool.addColorStop(1, "rgba(0,0,0,.78)");
  g.fillStyle = pool; g.fillRect(0, 0, W, H);
  c.toBlob((blob) => {
    const old = document.body.dataset.room;
    const url = URL.createObjectURL(blob);
    document.body.dataset.room = url;
    document.documentElement.style.setProperty("--room-art", `url(${url})`);
    if (old) setTimeout(() => URL.revokeObjectURL(old), 1000);
  });
}

// ---------- motion layer (lives outside the app so re-renders can't cut it off) ----------
let layer;
const fx = () => {
  if (!layer || !layer.isConnected) { layer = document.createElement("div"); layer.id = "fx"; layer.setAttribute("aria-hidden", "true"); document.body.appendChild(layer); }
  return layer;
};
export const center = (el) => { if (!el) return null; const r = el.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; };

function spawn(cls, html = "") {
  const el = document.createElement("div");
  el.className = cls; el.innerHTML = html;
  fx().appendChild(el);
  return el;
}
function run(el, frames, opts, done) {
  const anim = el.animate(frames, { fill: "both", easing: "linear", ...opts });
  let finished = false;
  const end = () => { if (finished) return; finished = true; el.remove(); done?.(); };
  anim.onfinish = end;
  setTimeout(end, (opts.delay || 0) + opts.duration + 400); // hidden tabs never fire onfinish
}
// parabola from a to b, `lift` px high
const arc = (a, b, lift, n, at) => Array.from({ length: n + 1 }, (_, i) => {
  const t = i / n, e = 1 - Math.pow(1 - t, 2.2);
  return at(a.x + (b.x - a.x) * e, a.y + (b.y - a.y) * e - Math.sin(Math.PI * e) * lift, e, t);
});

export function flyChips(from, to, amount, { delay = 0, onLand, onHit, max = 9 } = {}) {
  if (!from || !to || reduced() || !amount) return onLand?.();
  const chips = breakdown(amount, max);
  chips.forEach((d, i) => {
    const el = spawn(`fchip d${d}`);
    const jx = (Math.random() - 0.5) * 22, jy = (Math.random() - 0.5) * 12, spin = 360 * (1 + (i % 2));
    const end = { x: to.x + jx, y: to.y + jy };
    run(el, arc(from, end, 46 + Math.random() * 40, 14, (x, y, e) => ({
      transform: `translate(${x}px,${y}px) translate(-50%,-50%) perspective(300px) rotateX(${58 * e + spin * e}deg) rotateZ(${e * 90}deg) scale(${1 + Math.sin(Math.PI * e) * 0.35})`,
      opacity: e < 0.04 ? 0 : 1,
    })), { duration: 520, delay: delay + i * 55 }, () => { if (i === 0) onHit?.(); if (i === chips.length - 1) onLand?.(); });
  });
}

export function flyCard(from, to, { delay = 0, onLand, duration = 480, toss = false, scale = 1 } = {}) {
  if (!from || !to || reduced()) return onLand?.();
  const el = spawn("fcard cardback");
  const turn = toss ? 540 : -360;
  run(el, arc(from, to, toss ? 70 : 34, 14, (x, y, e) => ({
    transform: `translate(${x}px,${y}px) translate(-50%,-50%) perspective(400px) rotateY(${e * 360}deg) rotateX(${Math.sin(Math.PI * e) * 55}deg) rotateZ(${turn * e}deg) scale(${(0.7 + 0.3 * e) * scale})`,
    opacity: toss ? 1 - Math.max(0, e - 0.6) * 2.5 : 1,
  })), { duration, delay }, onLand);
}

export function burst(at, { delay = 0 } = {}) {
  if (!at || reduced()) return;
  const ring = spawn("fring");
  run(ring, [{ transform: `translate(${at.x}px,${at.y}px) translate(-50%,-50%) scale(.3)`, opacity: 1 }, { transform: `translate(${at.x}px,${at.y}px) translate(-50%,-50%) scale(2.6)`, opacity: 0 }], { duration: 700, delay, easing: "ease-out" });
  for (let i = 0; i < 26; i++) {
    const coin = i % 3 === 0;
    const el = spawn(coin ? `fchip d${[5, 25, 100, 1000][i % 4]}` : "fspark");
    const vx = (Math.random() - 0.5) * 220, up = 80 + Math.random() * 150, spin = (Math.random() - 0.5) * 1100;
    const frames = Array.from({ length: 13 }, (_, k) => {
      const t = k / 12;
      return { transform: `translate(${at.x + vx * t}px,${at.y - up * t * 4 * (1 - t) + 70 * t * t}px) translate(-50%,-50%) perspective(300px) rotateX(${spin * t}deg) rotateY(${spin * t * 0.6}deg)`, opacity: t > 0.75 ? (1 - t) * 4 : 1 };
    });
    run(el, frames, { duration: 950 + Math.random() * 450, delay: delay + Math.random() * 180 });
  }
}

export function ripple(at, kind = "tap") {
  if (!at || reduced()) return;
  for (const delay of [0, 130]) {
    const el = spawn(`fring ${kind}`);
    const t = `translate(${at.x}px,${at.y}px) translate(-50%,-50%)`;
    run(el, [{ transform: `${t} scale(.4)`, opacity: 0.9 }, { transform: `${t} scale(${kind === "allin" ? 3 : 1.5})`, opacity: 0 }], { duration: 520, delay, easing: "ease-out" });
  }
}

export function shake(el) {
  if (!el || reduced()) return;
  el.animate([0, -7, 6, -4, 3, 0].map((x) => ({ transform: `translateX(${x}px)` })), { duration: 380 });
}

export const clearFx = () => { layer?.replaceChildren(); };
