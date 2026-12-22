// Everyone who can sit at the table: skin, hair, hat, clothes and arms.
import * as T from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { cv, tex } from "./textures.js";
import { lathe } from "./geo.js";

const SKIN = ["#f0c3a0", "#8d5a3b", "#d79d72", "#c98b62", "#f3cfb3", "#6b4129", "#e2ad84", "#a8704a", "#f0bf9b", "#ba7d54"];
export const CAST = [
  { name: "The Ace", hair: "#15110f", wear: "tux" },
  { name: "The Star", hair: "#2a1510", wear: "blazer" },
  { name: "The Cowboy", hair: "#7a4a20", wear: "western" },
  { name: "The Detective", hair: "#2b1c14", wear: "trench" },
  { name: "The Professor", hair: "#d9d6cf", wear: "tweed" },
  { name: "The Rocker", hair: "#120d0c", wear: "leather" },
  { name: "The Captain", hair: "#b9b2a6", wear: "navy" },
  { name: "The Duchess", hair: "#c9803a", wear: "gown" },
  { name: "The Punk", hair: "#ff3f8e", wear: "tee" },
  { name: "The Shark", hair: "#1c1311", wear: "vest" },
  // heroes: `skin` is whatever covers the head, `mask` hides nose and ears, `eyes` swaps the drawn face
  { name: "Full Metal Jack", hero: "jack", hair: "#2f6f78", skin: "#2f6f78", hand: "#c98a4b", sleeve: "#2a5f68", mask: 1, eyes: "visor", metal: 1 },
  { name: "Thunderclap", hero: "storm", hair: "#ffe14a", skin: "#4b4f8f", sleeve: "#2b2350" },
  { name: "The Boulder", hero: "rock", hair: "#7b746c", skin: "#8d857b", sleeve: "skin", big: 1.2, crownY: 0.15 },
  { name: "Lady Luck", hero: "luck", hair: "#5b2413", skin: "#c98b62", hand: "#f4ecd8", sleeve: "#f4ecd8", cape: "#0f7a55" },
  { name: "Wildcard", hero: "wild", hair: "#5a2a86", skin: "#f3ead9", hand: "#13a08f", sleeve: "#5a2a86" },
  { name: "Frostbite", hero: "frost", hair: "#d8f4ff", skin: "#9fd0ea", sleeve: "#eaf6fc", crownY: 0.15 },
  { name: "Ember", hero: "ember", hair: "#ff8a1f", skin: "#4a2f2b", sleeve: "#2a1a1a", crownY: 0.15 },
  { name: "Cosmo", hero: "cosmo", hair: "#3a2416", skin: "#a8704a", hand: "#f07f2e", sleeve: "#eceae4" },
  { name: "Bluff Bot", hero: "bot", hair: "#b9c2cc", skin: "#b9c2cc", hand: "#59636f", sleeve: "#8b95a1", mask: 1, eyes: "bot", metal: 1 },
  { name: "Night Fox", hero: "fox", hair: "#e07a2c", skin: "#e07a2c", hand: "#2b2036", sleeve: "#3a2b4a" },
  { name: "Queen Bee", hero: "bee", hair: "#2a1a10", skin: "#8d5a3b", hand: "#1d1712", sleeve: "#f2b72b" },
  { name: "The Kraken", hero: "kraken", hair: "#d8566f", skin: "#e2687f", sleeve: "#20324f", crownY: 0.15 },
];
export const HEROES = 10; // heroes start here in the list

// ---- clothes, painted once per outfit and seat colour; the front of the chest is the middle of the canvas
const cloth = (kind, hue) => tex(cv(1024, 512, (g, W, H) => {
  const c = (s, l) => `hsl(${hue} ${s}% ${l}%)`, X = W / 2;
  const main = { tux: c(45, 20), blazer: c(62, 38), western: c(50, 40), trench: "#b08b5a", tweed: "#6b5a45", leather: "#1b1a1d", navy: "#18264a", gown: c(58, 34), tee: "#24232a", vest: "#efe8da" }[kind];
  g.fillStyle = main; g.fillRect(0, 0, W, H);
  const poly = (color, pts) => { g.fillStyle = color; g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(X + x, y) : g.moveTo(X + x, y))); g.closePath(); g.fill(); };
  const both = (color, pts) => { poly(color, pts); poly(color, pts.map(([x, y]) => [-x, y])); };
  const dot = (x, y, r, color) => { g.fillStyle = color; g.beginPath(); g.arc(X + x, y, r, 0, 7); g.fill(); };
  const jacket = (shirt, lapel, deep = 330) => { poly(shirt, [[-95, 0], [95, 0], [0, deep]]); both(lapel, [[95, 0], [165, 60], [120, 105], [140, 125], [0, deep + 30], [0, deep - 20], [70, 60]]); g.strokeStyle = "rgba(0,0,0,.45)"; g.lineWidth = 4; g.beginPath(); g.moveTo(X, deep); g.lineTo(X, H); g.stroke(); };
  const tie = (color) => poly(color, [[-17, 30], [17, 30], [11, 58], [27, 230], [0, 268], [-27, 230], [-11, 58]]);
  const bow = (color) => { both(color, [[0, 62], [62, 32], [62, 98]]); dot(0, 64, 13, color); };
  if (kind === "tux") { jacket("#fbf8f0", "#0d0c0f"); bow("#0d0c0f"); dot(0, 140, 7, "#111"); dot(0, 195, 7, "#111"); poly("#d92338", [[150, 150], [200, 140], [186, 178]]); }
  if (kind === "blazer") { jacket("#1a1418", c(62, 27), 300); for (let i = -4; i <= 4; i++) dot(i * 15, 34 + (16 - i * i) * 2.6, 7, "#f5cf70"); }
  if (kind === "western") {
    g.strokeStyle = "rgba(0,0,0,.22)"; g.lineWidth = 9; for (let x = 0; x < W; x += 48) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, H); g.stroke(); } for (let y = 0; y < H; y += 48) { g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); }
    both("#6a3d20", [[70, 0], [330, 0], [330, H], [100, H], [120, 200]]); poly("#c62f2a", [[-120, 0], [120, 0], [0, 150]]); for (const [x, y] of [[-50, 30], [0, 30], [50, 30], [-24, 68], [24, 68], [0, 105]]) dot(x, y, 6, "#fff"); dot(150, 170, 26, "#f0c357");
  }
  if (kind === "trench") { jacket("#f1ece0", "#967245", 290); tie("#7d1c22"); for (const y of [320, 400]) both("#3b2a17", [[60, y], [84, y], [84, y + 24], [60, y + 24]]); poly("#7c5c36", [[-512, 440], [512, 440], [512, 490], [-512, 490]]); poly("#e0b25c", [[-34, 432], [34, 432], [34, 498], [-34, 498]]); }
  if (kind === "tweed") { for (let i = 0; i < 2600; i++) { g.fillStyle = i % 2 ? "rgba(255,235,200,.16)" : "rgba(0,0,0,.2)"; g.fillRect((i * 97) % W, (i * 53) % H, 9, 4); } jacket("#f6f0e2", "#54452f"); poly("#35593f", [[-70, 160], [70, 160], [0, 340]]); bow("#8a2431"); }
  if (kind === "leather") { jacket("#ded8cd", "#2c2a30", 400); g.strokeStyle = "#cfd3da"; g.lineWidth = 7; g.setLineDash([9, 6]); g.beginPath(); g.moveTo(X + 74, 90); g.lineTo(X + 4, 400); g.lineTo(X + 4, H); g.stroke(); g.setLineDash([]); both("#cfd3da", [[118, 95], [130, 95], [130, 107], [118, 107]]); poly(c(80, 50), [[0, 120], [26, 160], [-6, 172], [14, 230], [-32, 160], [-2, 152]]); }
  if (kind === "navy") { jacket("#fbf8f0", "#101a35", 250); tie("#0c1226"); for (const y of [290, 365, 440]) { dot(64, y, 13, "#f0c357"); dot(-64, y, 13, "#f0c357"); } for (const [x, k] of [["#d92338", 0], ["#f0c357", 1], ["#4a86e0", 2]]) poly(x, [[140 + k * 26, 130], [162 + k * 26, 130], [162 + k * 26, 152], [140 + k * 26, 152]]); }
  if (kind === "gown") { for (let i = 0; i < 700; i++) { g.fillStyle = `rgba(255,240,200,${0.12 + (i % 5) * 0.09})`; g.beginPath(); g.arc((i * 137) % W, (i * 71) % H, 3, 0, 7); g.fill(); } }
  if (kind === "tee") { both("#4a4852", [[140, 0], [330, 0], [330, H], [165, H]]); g.strokeStyle = c(85, 58); g.lineWidth = 16; g.beginPath(); g.arc(X, 215, 66, 0, 7); g.moveTo(X, 150); g.lineTo(X, 282); g.moveTo(X, 215); g.lineTo(X - 46, 262); g.moveTo(X, 215); g.lineTo(X + 46, 262); g.stroke(); }
  if (kind === "vest") { both(c(48, 26), [[70, 0], [330, 0], [330, H], [0, H], [0, 250]]); poly(c(48, 26), [[-6, 246], [6, 246], [6, H], [-6, H]]); bow("#b3202e"); for (const y of [300, 360, 420]) dot(0, y, 9, "#f0c357"); }
  const sh = g.createLinearGradient(0, 0, 0, H); sh.addColorStop(0, "rgba(255,255,255,.06)"); sh.addColorStop(1, "rgba(0,0,0,.38)"); g.fillStyle = sh; g.fillRect(0, 0, W, H);
}));

const suit = (id) => tex(cv(1024, 512, (g, W, H) => {
  const X = W / 2, fill = (c) => { g.fillStyle = c; g.fillRect(0, 0, W, H); };
  const poly = (c, pts) => { g.fillStyle = c; g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(X + x, y) : g.moveTo(X + x, y))); g.closePath(); g.fill(); };
  const both = (c, pts) => { poly(c, pts); poly(c, pts.map(([x, y]) => [-x, y])); };
  const dot = (x, y, r, c) => { g.fillStyle = c; g.beginPath(); g.arc(X + x, y, r, 0, 7); g.fill(); };
  const line = (c, w, ...sets) => { g.strokeStyle = c; g.lineWidth = w; g.lineJoin = g.lineCap = "round"; for (const pts of sets) for (const f of [1, -1]) { g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(X + f * x, y) : g.moveTo(X + f * x, y))); g.stroke(); } };
  const band = (c, y, h) => { g.fillStyle = c; g.fillRect(0, y, W, h); };
  const suitMark = (t, y, size, c) => { g.fillStyle = c; g.font = `${size}px serif`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(t + "\uFE0E", X, y); };
  const glow = (c, b, f) => { g.save(); g.shadowColor = c; g.shadowBlur = b; f(); f(); g.restore(); };
  if (id === "jack") { fill("#2f6f78"); both("#c98a4b", [[0, 40], [120, 30], [170, 120], [60, 300], [0, 330]]); both("#245860", [[0, 62], [104, 54], [146, 122], [50, 280], [0, 304]]); for (const y of [350, 400, 450]) line("#1b444b", 7, [[0, y + 16], [180, y - 8]]); }
  if (id === "storm") { fill("#2b2350"); for (let k = 0; k < 9; k++) dot(-250 + k * 62, 30 + (k % 2) * 16, 52, "#6d70b5"); glow("#ffe14a", 22, () => poly("#ffe14a", [[34, 96], [-52, 250], [-6, 250], [-38, 400], [62, 216], [12, 216]])); band("#6d70b5", 436, 30); }
  if (id === "rock") { fill("#8d857b"); for (let i = 0; i < 60; i++) { const x = (i * 173) % W - X, y = (i * 97) % H; poly(i % 2 ? "rgba(255,255,255,.09)" : "rgba(0,0,0,.13)", [[x, y], [x + 70, y + 18], [x + 52, y + 74], [x - 16, y + 58]]); } glow("#3df0d0", 18, () => line("#8dfbe6", 7, [[0, 110], [26, 170], [8, 226], [44, 300]], [[26, 170], [96, 190], [140, 150]], [[44, 300], [120, 330]])); band("#5a4632", 440, 72); }
  if (id === "luck") { fill("#f4ecd8"); both("#0f7a55", [[90, 0], [300, 0], [300, H], [130, H], [70, 220]]); line("#d9ab45", 9, [[90, 0], [70, 220], [130, H]]); for (const [x, y] of [[-24, 158], [24, 158], [-24, 206], [24, 206]]) dot(x, y, 27, "#16996b"); line("#16996b", 9, [[0, 196], [0, 262]]); band("#d9ab45", 410, 26); }
  if (id === "wild") { fill("#5a2a86"); g.fillStyle = "#13a08f"; g.fillRect(X, 0, X, H); for (let r = 0; r < 5; r++) for (let k = -5; k < 5; k++) if ((r + k) % 2) poly(k < 0 ? "#13a08f" : "#5a2a86", [[k * 64 + 32, r * 104], [k * 64 + 64, r * 104 + 52], [k * 64 + 32, r * 104 + 104], [k * 64, r * 104 + 52]]); for (const y of [120, 210, 300, 390]) dot(0, y, 15, "#f3c64e"); }
  if (id === "frost") { fill("#eaf6fc"); both("#5fb4dc", [[120, 0], [300, 0], [300, H], [170, H], [90, 250]]); g.strokeStyle = "#2f8fc2"; g.lineWidth = 9; g.lineCap = "round"; for (let k = 0; k < 6; k++) { g.save(); g.translate(X, 180); g.rotate((k * Math.PI) / 3); g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -66); g.moveTo(-18, -56); g.lineTo(0, -38); g.lineTo(18, -56); g.stroke(); g.restore(); } band("#2f8fc2", 430, 28); }
  if (id === "ember") { fill("#2a1a1a"); glow("#ff6a13", 26, () => { poly("#ff7a1c", [[0, 90], [48, 170], [40, 240], [0, 280], [-40, 240], [-52, 180], [-22, 196]]); line("#ff8f2e", 6, [[70, 260], [120, 200], [170, 230]], [[30, 330], [90, 370], [160, 340]], [[90, 370], [80, 450]]); }); poly("#ffd35c", [[2, 170], [22, 226], [0, 262], [-22, 226]]); }
  if (id === "cosmo") { fill("#eceae4"); both("#f07f2e", [[150, 0], [300, 0], [300, H], [190, H], [170, 200]]); poly("#39434f", [[-86, 130], [86, 130], [86, 250], [-86, 250]]); poly("#7be0c8", [[-66, 148], [10, 148], [10, 206], [-66, 206]]); dot(46, 164, 13, "#f05a4a"); dot(46, 206, 13, "#f3c64e"); line("#b9b5aa", 9, [[70, 40], [90, 130]]); band("#39434f", 420, 40); }
  if (id === "bot") { fill("#b9c2cc"); poly("#59636f", [[-130, 90], [130, 90], [130, 330], [-130, 330]]); [["\u2660", "#4fe0ff"], ["\u2665", "#ff6b81"], ["\u2663", "#7cf29a"], ["\u2666", "#ffc14d"]].forEach(([t, c], k) => { g.save(); g.translate(k % 2 ? 58 : -58, 0); glow(c, 16, () => suitMark(t, k < 2 ? 156 : 266, 88, c)); g.restore(); }); for (const x of [-170, 170]) for (const y of [90, 210, 330]) dot(x, y, 10, "#727d8a"); }
  if (id === "fox") { fill("#3a2b4a"); both("#2b2036", [[0, 60], [150, 0], [190, 20], [0, 330]]); line("#7c5fa0", 7, [[0, 330], [190, 20]]); for (let k = 0; k < 3; k++) line("#251b30", 5, [[0, 360 + k * 24], [190, 372 + k * 24]]); band("#e07a2c", 436, 34); }
  if (id === "bee") { fill("#f2b72b"); for (const y of [250, 330, 410]) band("#1d1712", y, 42); both("#1d1712", [[0, 0], [300, 0], [220, 80], [0, 140]]); for (const [x, y] of [[0, 160], [-44, 186], [44, 186]]) poly("#fff0b8", Array.from({ length: 6 }, (_, k) => [x + Math.cos(k * 1.047) * 22, y + Math.sin(k * 1.047) * 22])); }
  if (id === "kraken") { fill("#20324f"); both("#e9e1cd", [[0, 200], [150, 0], [260, 0], [230, 120], [0, 290]]); line("#c9a24a", 7, [[0, 290], [230, 120]]); for (const y of [320, 380, 440]) { dot(60, y, 14, "#c9a24a"); dot(-60, y, 14, "#c9a24a"); } }
  const sh = g.createLinearGradient(0, 0, 0, H); sh.addColorStop(0, "rgba(255,255,255,.06)"); sh.addColorStop(1, "rgba(0,0,0,.36)"); g.fillStyle = sh; g.fillRect(0, 0, W, H);
}));

const at = (g, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) => g.applyMatrix4(new T.Matrix4().compose(new T.Vector3(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz)), new T.Vector3(sx, sy, sz)));
const ball = (r, w = 20, h = 14) => new T.SphereGeometry(r, w, h);
// a skull cap: `reach` is how far down it comes, tilted back off the forehead
const cap = (r, reach, tilt) => at(new T.SphereGeometry(r, 32, 16, 0, Math.PI * 2, 0, reach), 0, 0, -0.004, -tilt);
const box = (w, h, d) => new T.BoxGeometry(w, h, d);
const tube = (pts, r, n = 14) => new T.TubeGeometry(new T.CatmullRomCurve3(pts.map((p) => new T.Vector3(...p))), n, r, 10);

const torso = (() => {
  const g = lathe([[0.0, -0.1], [0.135, -0.1], [0.138, -0.03], [0.15, 0.05], [0.166, 0.12], [0.168, 0.16], [0.148, 0.2], [0.1, 0.228], [0.058, 0.24], [0, 0.242]], 40), p = g.attributes.position, uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) uv.setXY(i, uv.getX(i) + 0.5, Math.max(0, Math.min(1, (p.getY(i) + 0.1) / 0.335)));
  return at(g, 0, 0, 0, 0, 0, 0, 1, 1, 0.76);
})();
export const SHOULDER = 0.165;
const side = (f) => [-1, 1].flatMap(f);
// Hands are clasped, never reaching at the viewer: in the lap for your own character, on the table edge for the rest.
const POSE = {
  lap: { path: [[0.148, 0, 0], [0.204, -0.085, 0.012], [0.2, -0.158, 0.05], [0.125, -0.172, 0.118], [0.058, -0.165, 0.148]], hand: [0.03, -0.162, 0.156] },
  table: { path: [[0.148, 0, 0], [0.212, -0.065, 0.03], [0.222, -0.112, 0.09], [0.158, -0.07, 0.19], [0.064, -0.045, 0.236]], hand: [0.032, -0.042, 0.244] },
};
const flip = (s, [x, y, z]) => [s * x, y, z];
const sleeves = (o) => side((s) => [tube(o.path.map((p) => flip(s, p)), 0.042, 20), at(ball(0.047), s * 0.146, 0, 0)]);
const hands = ({ hand: [x, y, z] }) => side((s) => [at(ball(0.034), s * x, y, z, 0, 0, 0, 1.15, 0.88, 0.8), at(ball(0.0135), s * 0.012, y + 0.03, z + 0.004, 0, 0, 0, 1.3, 0.9, 1),
  ...[0, 1, 2].map((k) => at(new T.CapsuleGeometry(0.0105, 0.026, 4, 8), s * 0.014, y + 0.017 - k * 0.018 - (s > 0 ? 0.008 : 0), z + 0.025, 0, 0, Math.PI / 2))]);
const cuffs = (o) => side((s) => { const [a, b] = o.path.slice(-2).map((p) => new T.Vector3(...flip(s, p))), d = b.clone().sub(a).normalize(), q = new T.Euler().setFromQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), d)); return [at(new T.CylinderGeometry(0.044, 0.044, 0.016, 18), b.x, b.y, b.z, q.x, q.y, q.z)]; });

// Everything hung on a head. `hat` comes off for a crown or a prison cap; the rest stays.
function headParts(i) {
  const c = CAST[i], h = [], o = { hair: h, hat: [], extra: [] };
  const put = (list, color, geo, rough = 0.7, metal = 0) => list.push({ color, geo, rough, metal });
  const hair = (geo) => put(h, c.hair, geo, 0.62);
  const tache = () => side((s) => [hair(at(new T.CapsuleGeometry(0.013, 0.036, 4, 8), s * 0.026, -0.045, 0.136, 0, 0, s * 1.15))]);
  const beard = (r = 0.143) => { hair(at(new T.SphereGeometry(r, 30, 12, Math.PI * 0.02, Math.PI * 0.96, 2.02, 1.1), 0, -0.006, 0.002)); };
  const gold = "#eab84f";
  if (i === 0) { hair(cap(0.146, 1.42, 0.5)); hair(at(ball(0.07), 0.045, 0.118, 0.06, 0.35, 0, -0.35, 1.35, 0.5, 0.9)); }
  if (i === 1) { hair(cap(0.15, 1.5, 0.52)); hair(at(ball(0.13), 0, -0.05, -0.075, 0, 0, 0, 1.18, 1.35, 0.62)); side((s) => [hair(tube([[s * 0.11, 0.09, 0.06], [s * 0.158, 0, 0.03], [s * 0.145, -0.1, 0.03], [s * 0.165, -0.19, 0.045]], 0.034, 18))]); side((s) => [put(o.extra, gold, at(ball(0.016), s * 0.146, -0.055, 0.07), 0.2, 0.9)]); }
  if (i === 2) {
    hair(cap(0.142, 1.55, 0.45)); tache();
    const brim = new T.CylinderGeometry(0.245, 0.245, 0.012, 44, 3), p = brim.attributes.position; for (let k = 0; k < p.count; k++) { const x = p.getX(k); p.setY(k, p.getY(k) + x * x * 1.35 - 0.018); } brim.computeVertexNormals();
    put(o.hat, "#8a5a2e", at(brim, 0, 0.105, 0, -0.1, 0, 0, 1, 1, 1.05)); put(o.hat, "#8a5a2e", at(lathe([[0.137, 0], [0.128, 0.07], [0.105, 0.115], [0.06, 0.112], [0, 0.092]], 28), 0, 0.095, -0.004, -0.1)); put(o.hat, "#3a1f0e", at(new T.CylinderGeometry(0.139, 0.142, 0.024, 28, 1, true), 0, 0.112, -0.004, -0.1));
  }
  if (i === 3) {
    hair(cap(0.142, 1.55, 0.42));
    put(o.hat, "#4b443d", at(new T.CylinderGeometry(0.212, 0.212, 0.012, 40), 0, 0.09, 0.012, 0.1)); put(o.hat, "#4b443d", at(lathe([[0.143, 0], [0.135, 0.075], [0.112, 0.108], [0.05, 0.1], [0, 0.085]], 28), 0, 0.09, 0, 0.02)); put(o.hat, "#17130f", at(new T.CylinderGeometry(0.142, 0.146, 0.03, 28, 1, true), 0, 0.106, 0, 0.02));
    for (let k = 0; k < 2; k++) hair(at(ball(0.012), (k - 0.5) * 0.03, -0.112, 0.1));
  }
  if (i === 4) { hair(at(ball(0.07), 0.12, 0.035, -0.03, 0, 0, 0, 0.62, 1, 1)); hair(at(ball(0.07), -0.12, 0.035, -0.03, 0, 0, 0, 0.62, 1, 1)); hair(at(ball(0.1), 0, 0.02, -0.075, 0, 0, 0, 1.1, 0.95, 0.7)); beard(); tache(); side((s) => [put(o.extra, gold, at(new T.TorusGeometry(0.041, 0.005, 8, 28), s * 0.049, 0.014, 0.142, 0, s * 0.3), 0.25, 0.9)]); put(o.extra, gold, at(new T.CapsuleGeometry(0.0045, 0.018, 3, 6), 0, 0.02, 0.152, 0, 0, Math.PI / 2), 0.25, 0.9); }
  if (i === 5) { hair(at(ball(0.185, 32, 22), 0, 0.075, -0.055, 0, 0, 0, 1.06, 0.98, 0.92)); for (let k = 0; k < 46; k++) { const t = k * 2.4, y = 1 - (k / 46) * 1.35, q = Math.sqrt(1 - y * y); if (Math.sin(t) * q > 0.55 && y < 0.45) continue; hair(at(ball(0.036, 8, 6), Math.cos(t) * q * 0.183, 0.075 + y * 0.17, -0.055 + Math.sin(t) * q * 0.16)); } put(o.extra, gold, at(ball(0.012), 0.142, -0.03, 0.02), 0.2, 0.9); }
  if (i === 6) {
    hair(cap(0.142, 1.55, 0.42)); beard(0.146); tache();
    put(o.hat, "#f7f3ea", at(lathe([[0.143, 0.02], [0.172, 0.07], [0.165, 0.09], [0.1, 0.105], [0, 0.108]], 30), 0, 0.075, 0, 0.1)); put(o.hat, "#131a30", at(new T.CylinderGeometry(0.146, 0.146, 0.034, 30), 0, 0.085, 0, 0.1)); put(o.hat, "#0b0c10", at(new T.CylinderGeometry(0.1, 0.112, 0.01, 28, 1, false, -Math.PI / 2, Math.PI), 0, 0.06, 0.09, 0.32), 0.15); put(o.hat, gold, at(ball(0.02), 0, 0.105, 0.146, 0, 0, 0, 1, 1.1, 0.5), 0.25, 0.9);
  }
  if (i === 7) { hair(cap(0.149, 1.46, 0.5)); hair(at(ball(0.076), 0, 0.17, -0.05, 0, 0, 0, 1.1, 0.95, 1.05)); hair(at(new T.TorusGeometry(0.052, 0.024, 10, 24), 0, 0.125, -0.045, Math.PI / 2 - 0.25)); side((s) => [hair(at(ball(0.03), s * 0.128, 0.03, 0.055, 0, 0, 0, 0.6, 1.6, 0.9))]); side((s) => [put(o.extra, "#fdf7ea", at(ball(0.015), s * 0.146, -0.05, 0.03), 0.15, 0.1)]); for (let k = 0; k < 15; k++) { const t = (k / 14 - 0.5) * 2.7; put(o.extra, "#fdf7ea", at(ball(0.013, 10, 8), Math.sin(t) * 0.088, -0.158 - Math.cos(t) * 0.012, Math.cos(t) * 0.085), 0.15, 0.1); } }
  if (i === 8) { put(h, "#3a2a26", cap(0.139, 1.5, 0.45), 0.9); for (let k = 0; k < 8; k++) { const t = 0.95 - k * 0.32; hair(at(new T.ConeGeometry(0.036, 0.125, 8), 0, Math.cos(t) * 0.18, Math.sin(t) * 0.18, t, 0, 0, 0.62, 1, 1.15)); } put(o.extra, "#cfd3da", at(new T.TorusGeometry(0.013, 0.0036, 6, 14), 0.143, -0.035, 0.012), 0.2, 0.9); for (let k = 0; k < 12; k++) { const t = (k / 12) * 6.283; put(o.extra, "#cfd3da", at(new T.ConeGeometry(0.008, 0.022, 6), Math.sin(t) * 0.07, -0.148, Math.cos(t) * 0.07, Math.PI / 2, t, 0), 0.2, 0.9); } }
  if (i === 9) { hair(cap(0.146, 1.5, 0.48)); hair(at(ball(0.05), 0, 0.03, -0.165)); hair(tube([[0, 0.03, -0.175], [0, -0.03, -0.225], [0, -0.12, -0.2]], 0.03)); put(o.hat, "#131313", at(new T.TorusGeometry(0.142, 0.013, 10, 36), 0, 0.066, 0, Math.PI / 2 + 0.12)); put(o.hat, "#1f9a5c", at(new T.CylinderGeometry(0.142, 0.205, 0.045, 30, 1, true, -1.15, 2.3), 0, 0.048, 0.016, 0.1), 0.12); }
  if (c.hero) heroParts(c, o, put, hair, tache);
  return o;
}

const patch = (r, w, t0, t1) => new T.SphereGeometry(r, 32, 14, Math.PI / 2 - w, w * 2, t0, t1 - t0);
function heroParts(c, o, put, hair, tache) {
  const gold = "#e3ab3c", steel = "#c3cad4", H = o.hair, E = o.extra, B = (o.body = []), hat = o.hat, cone = (r, h, n = 8) => new T.ConeGeometry(r, h, n);
  // a point on the head, for sticking things on: `a` round from the front, `up` from the ear line
  const on = (r, a, up) => [Math.sin(a) * Math.cos(up) * r, Math.sin(up) * r, Math.cos(a) * Math.cos(up) * r];
  // a tapering curl made of overlapping beads
  const curl = (list, color, f, r0, r1, n = 16) => { for (let k = 0; k <= n; k++) { const t = k / n; put(list, color, at(ball(r0 + (r1 - r0) * t, 10, 8), ...f(t)), 0.55); } };
  const shoulders = (color, rough, metal, g = ball(0.055)) => side((s) => [put(B, color, at(g.clone(), s * 0.158, 0.172, 0, 0, 0, 0, 1.1, 0.72, 1.05), rough, metal)]);
  if (c.hero === "jack") { // a knight: bucket helm, bronze crest and a feather
    put(H, "#c98a4b", at(new T.CylinderGeometry(0.114, 0.126, 0.022, 36, 1, true), 0, 0.072, 0), 0.28, 0.8); put(H, "#245860", patch(0.1376, 0.92, 1.32, 1.72), 0.3, 0.6);
    for (let k = -2; k <= 2; k++) put(H, "#173c42", at(new T.CapsuleGeometry(0.0045, 0.028, 3, 6), ...on(0.137, k * 0.17, -0.5), 0.5), 0.5);
    curl(hat, "#e8dcc0", (t) => [0, 0.13 + Math.sin(t * 2.6) * 0.1, 0.03 - t * 0.2], 0.018, 0.034); shoulders("#c98a4b", 0.28, 0.8);
    put(B, "glow#ffb347", at(new T.OctahedronGeometry(0.026), 0, 0.12, 0.127, 0, 0, 0, 0.8, 1.15, 0.4));
  }
  if (c.hero === "storm") { // hair of lightning over a thundercloud collar
    put(H, "#33305f", cap(0.1395, 1.45, 0.45), 0.8); for (let k = 0; k < 13; k++) { const a = k * 2.4, u = 0.55 + (k % 4) * 0.24, p = on(0.165, a, u); if (p[2] > 0.1) p[1] += 0.02; put(H, "glow#ffe14a", at(cone(0.024, 0.12, 4), p[0], p[1], p[2], Math.cos(a) * (1.45 - u), 0, -Math.sin(a) * (1.45 - u))); }
    for (let k = 0; k < 12; k++) { const a = (k / 12) * 6.283; put(B, "#777ac0", at(ball(0.045), Math.sin(a) * 0.115, 0.212 + (k % 2) * 0.012, Math.cos(a) * 0.09), 0.95); }
  }
  if (c.hero === "rock") { // stacked slabs with light leaking out
    for (let k = 0; k < 15; k++) { const a = k * 2.4, u = 0.42 + (k % 5) * 0.22; put(H, k % 2 ? "#7b746c" : "#9b9388", at(new T.DodecahedronGeometry(0.045 + (k % 3) * 0.008), ...on(0.128, a, u), k, k * 2, 0), 0.95); }
    put(H, "#7b746c", at(box(0.17, 0.036, 0.05), 0, 0.066, 0.112, 0.1), 0.95); put(H, "#9b9388", at(new T.DodecahedronGeometry(0.066), 0, -0.1, 0.052, 0, 0, 0, 1.45, 0.62, 1), 0.95);
    side((s) => [0, 1, 2].map((k) => put(B, k % 2 ? "#7b746c" : "#9b9388", at(new T.DodecahedronGeometry(0.056 - k * 0.008), s * (0.15 + k * 0.022), 0.188 - k * 0.035, 0.012, k, s, k), 0.95))); put(E, "glow#5cf5da", at(new T.OctahedronGeometry(0.018), 0, 0.105, 0.118, 0, 0, 0, 0.7, 1.4, 0.7));
  }
  if (c.hero === "luck") { // hooded, with a coin circlet and a clover brooch
    hair(cap(0.1425, 1.3, 0.35)); side((s) => [hair(tube([[s * 0.09, 0.09, 0.09], [s * 0.128, 0.0, 0.08], [s * 0.115, -0.1, 0.09]], 0.022, 14))]);
    put(hat, "#0f7a55", at(new T.SphereGeometry(0.168, 34, 22, Math.PI * 0.86, Math.PI * 1.28, 0, 2.5), 0, 0.004, -0.012), 0.75); put(hat, gold, at(new T.TorusGeometry(0.156, 0.008, 8, 40, Math.PI * 1.25), 0, 0.0, 0.055, -0.12, 0, -Math.PI * 0.125), 0.25, 0.9);
    for (let k = -2; k <= 2; k++) put(E, gold, at(new T.CylinderGeometry(0.0145, 0.0145, 0.005, 16), ...on(0.147, k * 0.24, 0.6), Math.PI / 2 - 0.5), 0.22, 0.9);
    for (const [x, y] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) put(B, "#19b57d", at(ball(0.0145), x * 0.0125, 0.198 + y * 0.0125, 0.108, 0, 0, 0, 1, 1, 0.5), 0.25);
  }
  if (c.hero === "wild") { // jester: three-pointed cap with bells, half-and-half mask
    put(H, "#13a08f", patch(0.1374, 0.98, 1.22, 1.72), 0.5); put(H, "#5a2a86", cap(0.1395, 1.5, 0.45), 0.6);
    for (const [s, col] of [[-1, "#5a2a86"], [1, "#13a08f"]]) { const f = (t) => [s * (0.05 + Math.sin(t * 2) * 0.16), 0.1 + Math.sin(t * 3) * 0.12 - t * 0.07, 0]; curl(hat, col, f, 0.06, 0.018, 18); put(hat, gold, at(ball(0.022), ...f(1.12)), 0.22, 0.9); }
    curl(hat, "#d9b23f", (t) => [0, 0.12 + Math.sin(t * 2.4) * 0.1, -0.02 - t * 0.17], 0.055, 0.016); for (let k = 0; k < 14; k++) { const a = (k / 14) * 6.283; put(hat, k % 2 ? "#13a08f" : "#5a2a86", at(ball(0.023), Math.sin(a) * 0.137, 0.072, Math.cos(a) * 0.137), 0.6); }
    for (let k = 0; k < 10; k++) { const a = (k / 10) * 6.283; put(B, k % 2 ? "#f3c64e" : "#13a08f", at(cone(0.034, 0.09, 4), Math.sin(a) * 0.115, 0.212, Math.cos(a) * 0.088, Math.PI / 2 + 0.35, a, 0, 1, 1, 0.4), 0.6); }
  }
  if (c.hero === "frost") { // swept ice crystals instead of hair
    put(H, "#bfe9fb", cap(0.142, 1.42, 0.5), 0.2, 0.1); for (let k = 0; k < 17; k++) { const a = Math.PI + (k - 8) * 0.31, u = 0.45 + (k % 3) * 0.32; put(H, k % 2 ? "#e6f9ff" : "#9fdcf5", at(new T.OctahedronGeometry(0.034), ...on(0.158, a, u), Math.cos(a) * (1.3 - u), 0, -Math.sin(a) * (1.3 - u), 0.7, 2.1, 0.7), 0.12, 0.15); }
    side((s) => [0, 1, 2].map((k) => put(B, k % 2 ? "#e6f9ff" : "#9fdcf5", at(new T.OctahedronGeometry(0.036), s * (0.13 + k * 0.026), 0.215 - k * 0.018, 0, 0, 0, -s * (0.3 + k * 0.35), 0.65, 1.7, 0.65), 0.12, 0.15)));
  }
  if (c.hero === "ember") { // a head of flame
    put(H, "#ff6a13", cap(0.1415, 1.38, 0.45), 0.5); for (let k = 0; k < 20; k++) { const a = k * 2.4, u = 0.55 + (k % 5) * 0.2, p = on(0.145, a, u); if (p[2] > 0.09 && u < 0.7) continue; put(H, ["glow#ff5a12", "glow#ff8f1f", "glow#ffc83d"][k % 3], at(cone(0.034, 0.12 + (k % 3) * 0.025, 9), p[0], p[1] + 0.035, p[2] - 0.012, Math.cos(a) * 0.35 - 0.2, 0, -Math.sin(a) * 0.4)); }
    side((s) => [put(E, "glow#ff8f1f", at(new T.CapsuleGeometry(0.0035, 0.03, 3, 6), ...on(0.137, s * 0.85, -0.35), 0.3, 0, s * 0.6))]); shoulders("#3a2422", 0.9, 0, new T.DodecahedronGeometry(0.055));
  }
  if (c.hero === "cosmo") { // space ranger with an open ring helmet
    hair(cap(0.146, 1.42, 0.5)); hair(at(ball(0.06), -0.03, 0.122, 0.055, 0.3, 0, 0.3, 1.5, 0.5, 0.9));
    put(hat, "#eceae4", at(new T.SphereGeometry(0.176, 34, 22, Math.PI * 0.95, Math.PI * 1.1, 0, 2.35), 0, 0.01, -0.012), 0.4); put(hat, "#f07f2e", at(new T.TorusGeometry(0.166, 0.013, 10, 44), 0, 0.005, 0.03, -0.12), 0.35);
    side((s) => [put(hat, "#39434f", at(new T.CylinderGeometry(0.034, 0.034, 0.03, 20), s * 0.18, 0.005, 0, 0, 0, Math.PI / 2), 0.4)]); put(hat, steel, at(new T.CylinderGeometry(0.004, 0.004, 0.1, 6), 0.18, 0.075, 0), 0.3, 0.9); put(hat, "glow#7be0c8", at(ball(0.014), 0.18, 0.13, 0));
    put(B, "#39434f", at(new T.TorusGeometry(0.093, 0.018, 10, 30), 0, 0.226, 0, Math.PI / 2, 0, 0, 1, 0.82, 1), 0.4); side((s) => [put(B, "#f07f2e", at(new T.CapsuleGeometry(0.036, 0.12, 6, 14), s * 0.07, 0.1, -0.155), 0.4)]);
  }
  if (c.hero === "bot") { // a dealer robot with a screen for a face
    put(H, "#141b24", patch(0.1376, 0.88, 1.0, 2.2), 0.12, 0.2); put(H, "#59636f", at(new T.CylinderGeometry(0.11, 0.119, 0.016, 36, 1, true), 0, 0.078, 0), 0.35, 0.7);
    side((s) => [put(H, "#59636f", at(new T.CylinderGeometry(0.034, 0.04, 0.03, 22), s * 0.142, 0, 0, 0, 0, Math.PI / 2), 0.35, 0.7), put(H, "glow#4fe0ff", at(ball(0.013), s * 0.158, 0, 0))]);
    side((s) => [put(hat, steel, tube([[s * 0.05, 0.12, 0], [s * 0.065, 0.17, 0], [s * 0.1, 0.205, 0]], 0.0055, 8), 0.3, 0.9), put(hat, s > 0 ? "glow#ff6b81" : "glow#7cf29a", at(ball(0.0165), s * 0.104, 0.212, 0))]); shoulders("#59636f", 0.35, 0.7);
  }
  if (c.hero === "fox") { // fox ears, white cheeks, long scarf
    side((s) => [put(H, "#e07a2c", at(cone(0.052, 0.12, 4), s * 0.082, 0.146, 0, 0, s * 0.5, -s * 0.36, 1, 1, 0.6), 0.75), put(H, "#2b2036", at(cone(0.03, 0.075, 4), s * 0.081, 0.142, 0.016, 0, s * 0.5, -s * 0.36, 1, 1, 0.5), 0.75), put(H, "#f8efe2", at(ball(0.056), s * 0.062, -0.06, 0.086, 0, 0, 0, 1.05, 0.8, 0.86), 0.8)]);
    put(H, "#f8efe2", at(ball(0.046), 0, -0.076, 0.1, 0, 0, 0, 1.1, 0.75, 0.82), 0.8); put(E, "#1b1218", at(ball(0.0165), 0, -0.016, 0.154, 0, 0, 0, 1.3, 0.85, 0.8), 0.25);
    put(B, "#c8343f", at(new T.TorusGeometry(0.088, 0.031, 12, 30), 0, 0.226, 0.004, Math.PI / 2 + 0.1, 0, 0, 1, 0.85, 1), 0.85); put(B, "#c8343f", at(box(0.055, 0.17, 0.016), 0.075, 0.125, 0.115, -0.12, 0, 0.12), 0.85);
    curl(B, "#e07a2c", (t) => [0.12 + Math.sin(t * 2.4) * 0.15, -0.08 + t * 0.25, -0.1 - t * 0.02], 0.038, 0.066, 12); put(B, "#f8efe2", at(ball(0.06), 0.225, 0.2, -0.12), 0.8);
  }
  if (c.hero === "bee") { // antennae, wings and a ruff
    hair(cap(0.149, 1.46, 0.5)); hair(at(ball(0.12), 0, -0.02, -0.075, 0, 0, 0, 1.18, 1.05, 0.7)); for (const y of [0.02, -0.05]) put(H, "#f2b72b", at(new T.TorusGeometry(0.118, 0.012, 8, 30, Math.PI), 0, y, -0.062, -Math.PI / 2, 0, 0, 1.12, 0.82, 1), 0.6);
    side((s) => [put(hat, "#1d1712", tube([[s * 0.04, 0.13, 0.05], [s * 0.06, 0.2, 0.07], [s * 0.1, 0.235, 0.12]], 0.0065, 10), 0.5), put(hat, "#f2b72b", at(ball(0.021), s * 0.102, 0.237, 0.125), 0.4)]);
    side((s) => [put(B, "#d9f1f5", at(ball(0.1), s * 0.215, 0.215, -0.14, 0, 0, -s * 0.7, 0.55, 1.35, 0.08), 0.12, 0.2), put(B, "#d9f1f5", at(ball(0.08), s * 0.225, 0.07, -0.14, 0, 0, -s * 1.5, 0.5, 1.2, 0.08), 0.12, 0.2)]);
    for (let k = 0; k < 14; k++) { const a = (k / 14) * 6.283; put(B, "#fff0b8", at(ball(0.033), Math.sin(a) * 0.1, 0.222, Math.cos(a) * 0.08), 0.95); }
  }
  if (c.hero === "kraken") { // tentacles for hair and beard
    for (let k = 0; k < 9; k++) { const a = Math.PI + (k - 4) * 0.5, q = k % 2 ? 1 : -1; curl(H, k % 2 ? "#d8566f" : "#c4465f", (t) => { const r = 0.105 + Math.sin(t * 1.9) * 0.085; return [Math.sin(a + t * 0.3 * q) * r, 0.12 - t * 0.24 + Math.max(0, t - 0.75) * 0.35, Math.cos(a + t * 0.3 * q) * r]; }, 0.045, 0.012); }
    put(H, "#d8566f", cap(0.146, 1.2, 0.35), 0.55); for (let k = -2; k <= 2; k++) curl(H, k % 2 ? "#d8566f" : "#c4465f", (t) => [k * (0.03 + t * 0.014), -0.105 - t * 0.085, 0.095 + Math.sin(t * 3) * 0.022], 0.02, 0.008, 9);
    for (let k = -2; k <= 2; k++) put(E, "#ffd0d6", at(ball(0.0095), ...on(0.146, k * 0.27, 0.72)), 0.5); side((s) => [put(B, "#c9a24a", at(new T.CylinderGeometry(0.056, 0.05, 0.02, 24), s * 0.155, 0.196, 0, 0, 0, -s * 0.3), 0.3, 0.85)]);
  }
}

const strip = (g) => { const n = g.index ? g.toNonIndexed() : g.clone(); for (const k of Object.keys(n.attributes)) if (!["position", "normal", "uv"].includes(k)) n.deleteAttribute(k); return n; };
const join = (list) => mergeGeometries(list.map(strip));
const mats = new Map(), geos = new Map(), cloths = new Map();
const mat = (color, rough = 0.6, metal = 0) => { const k = color + rough + metal; if (!mats.has(k)) mats.set(k, color.startsWith("glow") ? new T.MeshStandardMaterial({ color: color.slice(4), emissive: color.slice(4), emissiveIntensity: 0.9, roughness: 0.2 }) : new T.MeshStandardMaterial({ color, roughness: rough, metalness: metal, side: T.DoubleSide })); return mats.get(k); };
const once = (k, f) => { if (!geos.has(k)) geos.set(k, f()); return geos.get(k); };
const mesh = (geo, m) => { const x = new T.Mesh(geo, m); x.castShadow = true; return x; };
// one mesh per colour keeps ten detailed people cheap to draw
function bundle(key, list) {
  const g = new T.Group();
  for (const [k, items] of Object.entries(Object.groupBy(list, (p) => p.color + p.rough + p.metal))) g.add(mesh(once(key + k, () => join(items.map((p) => p.geo))), mat(items[0].color, items[0].rough, items[0].metal)));
  return g;
}

const capeGeo = () => new T.LatheGeometry([[0.262, -0.1], [0.248, 0], [0.222, 0.12], [0.172, 0.195], [0.09, 0.24]].map(([x, y]) => new T.Vector2(x, y)), 26, Math.PI / 2 + 0.05, Math.PI - 0.1);
export function buildPerson(look, hue, me) {
  const pose = me ? "lap" : "table", P = POSE[pose], N = CAST.length, i = ((look % N) + N) % N, c = CAST[i], parts = once("parts" + i, () => headParts(i));
  const skin = c.metal ? mat(c.skin, 0.3, 0.6) : mat(c.skin || SKIN[i], 0.58);
  const hand = c.hand ? mat(c.hand, c.metal ? 0.3 : 0.6, c.metal ? 0.6 : 0) : skin;
  const key = c.hero || c.wear + hue;
  if (!cloths.has(key)) { const t = c.hero ? suit(c.hero) : cloth(c.wear, hue); t.wrapS = T.RepeatWrapping; cloths.set(key, new T.MeshStandardMaterial({ map: t, roughness: c.metal ? 0.32 : c.wear === "leather" ? 0.35 : 0.66, metalness: c.metal ? 0.45 : 0 })); }
  const sleeve = c.hero ? c.sleeve : { tux: `hsl(${hue}, 45%, 17%)`, blazer: `hsl(${hue}, 62%, 32%)`, western: `hsl(${hue}, 50%, 35%)`, trench: "#a17d4e", tweed: "#63533f", leather: "#1b1a1d", navy: "#18264a", vest: "#efe8da" }[c.wear];
  const body = new T.Group(), arms = new T.Group(), head = new T.Group(), cape = new T.Group();
  const chest = mesh(torso, cloths.get(key));
  body.add(chest, mesh(once("neck", () => new T.CylinderGeometry(0.05, 0.058, 0.08, 18).translate(0, 0.25, 0)), skin));
  if (parts.body) body.add(bundle("body" + i, parts.body));
  if (c.cape) { cape.add(mesh(once("cape", capeGeo), mat(c.cape, 0.75))); body.add(cape); }
  const sl = mesh(once("sleeves" + pose, () => join(sleeves(P))), !sleeve || sleeve === "skin" ? skin : mat(sleeve, c.metal ? 0.3 : c.wear === "leather" ? 0.35 : 0.7, c.metal ? 0.6 : 0));
  arms.position.y = SHOULDER; arms.add(sl, mesh(once("hands" + pose, () => join(hands(P))), hand));
  if (["tux", "tweed", "trench", "navy", "blazer"].includes(c.wear)) arms.add(mesh(once("cuffs" + pose, () => join(cuffs(P))), mat("#fbf8f0", 0.7)));
  if (c.big) { body.scale.set(c.big, 1.03, c.big); arms.scale.set(c.big, 1, c.big); }
  head.add(mesh(once(c.mask ? "maskhead" : "head", () => join([ball(0.136, 36, 26), ...(c.mask ? [] : [at(ball(0.021), 0, -0.018, 0.14, 0, 0, 0, 0.9, 0.95, 0.9), ...side((s) => [at(ball(0.03), s * 0.135, -0.012, 0, 0, 0, 0, 0.5, 1, 0.8)])])])), skin));
  const hat = bundle("hat" + i, parts.hat);
  head.add(bundle("hair" + i, parts.hair), bundle("extra" + i, parts.extra), hat);
  return { body, arms, head, hat, cape, chest, sleeves: sl, eyes: c.eyes, crownY: i === 5 ? 0.23 : c.crownY || 0.13, crownS: i === 5 ? 1.3 : 1.12 };
}
