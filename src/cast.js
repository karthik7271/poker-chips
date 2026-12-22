// Marvel heroes as chunky Roblox-style block figures, each with their own suit, habit and temper.
import * as T from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { cv, tex } from "./textures.js";

// rest: default expression. habit: idle fidget (see figure.js). eyes: custom mask/face style (see textures.js).
export const CAST = [
  { id: "ironman", name: "Iron Man", bio: "Genius, billionaire, min-raiser.", skin: "#b81d24", top: "#b81d24", sleeve: "#b81d24", hand: "#b81d24", eyes: "iron", rough: 0.3, metal: 0.58, rest: "smug", habit: "ponder", crownY: 0.156 },
  { id: "spidey", name: "Spider-Man", bio: "Spider-sense tingling on the river.", skin: "#d62229", top: "#1b479e", sleeve: "#d62229", hand: "#d62229", eyes: "spidey", rest: "calm", habit: "twitch", crownY: 0.155 },
  { id: "cap", name: "Captain America", bio: "Can call this all day.", skin: "#f0c3a0", top: "#1d458f", sleeve: "#1d458f", hand: "#b52026", rest: "calm", habit: "rock", crownY: 0.165 },
  { id: "thor", name: "Thor", bio: "Brings the thunder. And the blinds.", skin: "#ecc09a", top: "#222938", sleeve: "#ecc09a", hand: "#ecc09a", rest: "happy", habit: "swoon", crownY: 0.16 },
  { id: "hulk", name: "Hulk", bio: "HULK NOT FOLD. HULK SMASH POT.", skin: "#5aa83b", top: "#5aa83b", sleeve: "#5aa83b", hand: "#5aa83b", eyes: "hulk", bulk: 1.15, rest: "calm", habit: "circle", crownY: 0.175 },
  { id: "wolverine", name: "Wolverine", bio: "Best there is at what he does, bub.", skin: "#f0b81d", top: "#f0b81d", sleeve: "#e5b088", hand: "#1b4a9c", eyes: "wolvie", rest: "smug", habit: "shifty", crownY: 0.158 },
  { id: "panther", name: "Black Panther", bio: "Wakanda forever. Chips too.", skin: "#1a1b23", top: "#1a1b23", sleeve: "#1a1b23", hand: "#1a1b23", eyes: "panther", rough: 0.36, metal: 0.42, rest: "calm", habit: "ponder", crownY: 0.162 },
  { id: "deadpool", name: "Deadpool", bio: "Knows he's in a browser game.", skin: "#bd1c24", top: "#bd1c24", sleeve: "#bd1c24", hand: "#1b1c22", eyes: "pool", rest: "smug", habit: "groove", crownY: 0.155 },
  { id: "strange", name: "Doctor Strange", bio: "Saw 14,000,605 rivers. Won one.", skin: "#eab996", top: "#1b3a6b", sleeve: "#1b3a6b", hand: "#eab996", rest: "calm", habit: "sway", crownY: 0.168 },
  { id: "loki", name: "Loki", bio: "Burdened with glorious bluffs.", skin: "#f2d3b8", top: "#144f32", sleeve: "#181c20", hand: "#f2d3b8", rest: "smug", habit: "shifty", crownY: 0.16 },
  { id: "thanos", name: "Thanos", bio: "Takes half the pot. Inevitably.", skin: "#8d58a6", top: "#222b52", sleeve: "#8d58a6", hand: "#8d58a6", bulk: 1.12, rest: "smug", habit: "sigh", crownY: 0.158 },
  { id: "groot", name: "Groot", bio: "I am Groot. (That's a raise.)", skin: "#7a5230", top: "#7a5230", sleeve: "#7a5230", hand: "#7a5230", eyes: "groot", rest: "happy", habit: "sway", crownY: 0.16 },
];

// ---- what's printed on the front of each hero's torso
const shirt = (id) => tex(cv(256, 288, (g, W, H) => {
  const X = W / 2;
  const poly = (c, p) => { g.fillStyle = c; g.beginPath(); p.forEach(([x, y], i) => (i ? g.lineTo(X + x, y) : g.moveTo(X + x, y))); g.closePath(); g.fill(); };
  const both = (c, p) => { poly(c, p); poly(c, p.map(([x, y]) => [-x, y])); };
  const dot = (x, y, r, c) => { g.fillStyle = c; g.beginPath(); g.arc(X + x, y, r, 0, 7); g.fill(); };
  const box = (x, y, w, h, c, r = 6) => { g.fillStyle = c; g.beginPath(); g.roundRect(X + x, y, w, h, r); g.fill(); };
  const stroke = (c, w, p) => { g.strokeStyle = c; g.lineWidth = w; g.lineCap = g.lineJoin = "round"; g.beginPath(); p.forEach(([x, y], i) => (i ? g.lineTo(X + x, y) : g.moveTo(X + x, y))); g.stroke(); };
  const star = (cx, cy, r0, r1, c) => {
    g.fillStyle = c; g.beginPath();
    for (let k = 0; k < 10; k++) {
      const a = -Math.PI / 2 + (k * Math.PI) / 5, r = k % 2 ? r1 : r0;
      k ? g.lineTo(X + cx + Math.cos(a) * r, cy + Math.sin(a) * r) : g.moveTo(X + cx + Math.cos(a) * r, cy + Math.sin(a) * r);
    }
    g.closePath(); g.fill();
  };

  if (id === "ironman") {
    both("#ebb53b", [[42, 18], [116, 36], [104, 128], [52, 110]]);
    both("#ebb53b", [[34, 162], [96, 150], [86, 232], [30, 244]]);
    for (const y of [154, 188, 222]) stroke("#6e0d12", 5, [[-88, y], [0, y + 12], [88, y]]);
    stroke("#ebb53b", 6, [[-110, 82], [-46, 92], [0, 128], [46, 92], [110, 82]]);
    dot(0, 92, 38, "#cfd8e3"); dot(0, 92, 30, "#4ce8ff"); dot(0, 92, 19, "#ebfeff");
    poly("#ebb53b", [[-36, 256], [36, 256], [24, 286], [-24, 286]]);
  }
  if (id === "spidey") {
    poly("#d62229", [[-128, 0], [128, 0], [128, 76], [72, 150], [58, 252], [128, 252], [128, 288], [-128, 288], [-128, 252], [-58, 252], [-72, 150], [-128, 76]]);
    // web grid across red chest panel
    g.save(); g.strokeStyle = "rgba(18,8,12,.38)"; g.lineWidth = 2.5;
    for (let k = -5; k <= 5; k++) { g.beginPath(); g.moveTo(X, 96); g.lineTo(X + k * 34, k ? 0 : 288); g.stroke(); g.beginPath(); g.moveTo(X, 96); g.lineTo(X + k * 28, 288); g.stroke(); }
    for (const r of [34, 68, 102, 138, 174]) { g.beginPath(); g.arc(X, 96, r, 0, 7); g.stroke(); }
    g.restore();
    // black spider emblem
    dot(0, 88, 11, "#101217"); poly("#101217", [[-15, 104], [15, 104], [10, 136], [0, 148], [-10, 136]]);
    for (const [y0, dx, dy, ey] of [[84, 34, -22, -40], [92, 42, -6, -16], [102, 42, 12, 34], [112, 30, 26, 54]]) {
      for (const s of [-1, 1]) stroke("#101217", 4.5, [[s * 8, y0], [s * dx, y0 + dy], [s * (dx - 6), y0 + ey]]);
    }
  }
  if (id === "cap") {
    // red and white lower stripes
    box(-102, 166, 204, 122, "#f4f6fa", 4);
    for (const x of [-102, -34, 34]) box(x, 166, 36, 122, "#c41e28", 0);
    poly("#1d458f", [[-128, 146], [0, 180], [128, 146], [128, 168], [0, 198], [-128, 168]]);
    // tactical harness straps + crisp white chest star
    both("#3b2618", [[44, 0], [68, 0], [92, 124], [68, 130]]);
    both("#cfd6e0", [[56, 54], [78, 54], [80, 70], [58, 70]]);
    star(0, 86, 44, 18, "#f7f9fc");
    box(-128, 252, 256, 36, "#472c1a", 0); box(-24, 248, 48, 40, "#cfd6e0", 5);
  }
  if (id === "thor") {
    both("#181d28", [[18, 0], [114, 0], [96, 252], [14, 252]]);
    stroke("#cfa03c", 4, [[0, 12], [0, 256]]);
    // six Asgardian silver discs + lightning arcs
    for (const [y, r, x] of [[58, 27, 60], [134, 24, 56], [204, 20, 50]]) {
      for (const s of [-1, 1]) { dot(s * x, y, r, "#aeb8c7"); dot(s * x, y, r * 0.72, "#e3eaf4"); dot(s * x, y, r * 0.25, "#ebb53b"); }
    }
    stroke("#7df2ff", 3, [[-60, 58], [-18, 96], [12, 92], [56, 134], [8, 170], [-50, 204]]);
    box(-128, 248, 256, 40, "#3b2818", 0); box(-22, 246, 44, 42, "#ebb53b", 6);
  }
  if (id === "hulk") {
    // gamma muscle shading & torn purple pants waistband
    both("#438729", [[10, 28], [102, 28], [106, 98], [16, 106]]);
    both("#72c450", [[16, 32], [94, 32], [96, 86], [20, 92]]);
    for (const y of [122, 162, 200]) {
      both("#438729", [[8, y], [56, y + 4], [52, y + 32], [8, y + 30]]);
      both("#6ec04c", [[11, y + 3], [50, y + 6], [47, y + 25], [11, y + 24]]);
    }
    poly("#6d3491", [[-128, 232], [-88, 248], [-52, 228], [-14, 250], [24, 230], [66, 250], [102, 228], [128, 244], [128, 288], [-128, 288]]);
  }
  if (id === "wolverine") {
    both("#1b4a9c", [[94, 0], [128, 0], [128, 250], [88, 250]]);
    // black tiger stripes
    for (const [y, w, d] of [[52, 92, 22], [118, 86, 20], [182, 78, 18]]) {
      both("#14161e", [[w, y], [106, y - 12], [106, y + 14], [w - 52, y + d]]);
    }
    box(-128, 242, 256, 46, "#c91e26", 0);
    dot(0, 262, 25, "#ebb53b"); dot(0, 262, 19, "#c91e26");
    stroke("#14161e", 5, [[-11, 251], [11, 273]]); stroke("#14161e", 5, [[11, 251], [-11, 273]]);
  }
  if (id === "panther") {
    // vibranium weave & glowing purple kinetic energy lines
    stroke("#303342", 3, [[-110, 44], [0, 114], [110, 44]]);
    stroke("#a855f7", 5, [[-96, 70], [-46, 116], [0, 92], [46, 116], [96, 70]]);
    stroke("#c084fc", 4, [[-76, 142], [-28, 176], [0, 156], [28, 176], [76, 142]]);
    stroke("#9333ea", 3.5, [[-56, 208], [0, 240], [56, 208]]);
  }
  if (id === "deadpool") {
    both("#191a20", [[66, 0], [128, 0], [128, 252], [50, 252], [80, 128]]);
    stroke("#191a20", 16, [[-74, 6], [68, 236]]);
    dot(-10, 110, 13, "#cfd6e0");
    box(-128, 238, 256, 46, "#4d301b", 0);
    for (const x of [-96, -56, 44, 84]) box(x, 234, 28, 44, "#664024", 5);
    dot(0, 260, 24, "#14151a"); dot(0, 260, 18, "#d62229");
    box(-3, 241, 6, 38, "#14151a", 0); dot(-8, 260, 4, "#fff"); dot(8, 260, 4, "#fff");
  }
  if (id === "strange") {
    poly("#13284c", [[-128, 0], [36, 0], [-64, 240], [-128, 240]]);
    stroke("#2b5aa0", 7, [[54, 0], [-58, 240]]);
    stroke("#ebb53b", 4, [[-56, 0], [0, 74], [56, 0]]);
    box(-128, 214, 256, 46, "#4f2f1b", 0);
    stroke("#ebb53b", 4, [[-128, 224], [128, 224]]);
    poly("#9c232b", [[-34, 214], [24, 214], [8, 288], [-44, 288]]);
  }
  if (id === "loki") {
    poly("#12151a", [[-92, 0], [92, 0], [56, 250], [-56, 250]]);
    both("#196b43", [[20, 0], [96, 0], [66, 288], [10, 288]]);
    stroke("#ebb53b", 6, [[-76, 12], [0, 134], [76, 12]]);
    stroke("#ebb53b", 5, [[-54, 134], [0, 210], [54, 134]]);
    dot(0, 134, 15, "#ebb53b"); dot(0, 134, 9, "#34d399");
    box(-128, 244, 256, 40, "#241e18", 0); box(-22, 242, 44, 42, "#ebb53b", 5);
  }
  if (id === "thanos") {
    poly("#ebb53b", [[-116, 0], [116, 0], [88, 76], [0, 114], [-88, 76]]);
    poly("#222b52", [[-64, 10], [64, 10], [44, 68], [0, 92], [-44, 68]]);
    both("#ebb53b", [[48, 92], [96, 78], [84, 242], [44, 242]]);
    for (const y of [130, 174, 214]) stroke("#ebb53b", 6, [[-42, y], [0, y + 14], [42, y]]);
    box(-128, 242, 256, 46, "#ebb53b", 0); poly("#222b52", [[-34, 248], [34, 248], [22, 288], [-22, 288]]);
  }
  if (id === "groot") {
    for (let k = -5; k <= 5; k++) stroke(k % 2 ? "#54361d" : "#966840", 7, [[k * 22, 0], [k * 22 + (k % 2 ? 8 : -8), 144], [k * 22, 288]]);
    stroke("#4d3018", 6, [[-34, 110], [-10, 92], [18, 112], [-4, 132], [-34, 110]]);
    for (const [x, y, r] of [[-78, 52, 22], [74, 88, 18], [-64, 206, 20], [82, 224, 24]]) dot(x, y, r, "#4ca838");
    for (const [x, y] of [[-42, 74], [38, 146], [-24, 186], [52, 62]]) dot(x, y, 4.5, "#ffe47a");
  }
}));

const at = (g, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) =>
  g.applyMatrix4(new T.Matrix4().compose(new T.Vector3(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz)), new T.Vector3(sx, sy, sz)));
const block = (w, h, d, r = 0.012) => new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2.1, h / 2.1, d / 2.1));
const rod = (r0, r1, h, n = 16) => new T.CylinderGeometry(r0, r1, h, n);
const ring = (r, t) => new T.TorusGeometry(r, t, 8, 24);
const both = (f) => [-1, 1].forEach(f);

export const SHOULDER = 0.165;
const HW = 0.286, HH = 0.242, HD = 0.236, FRONT = HD / 2;
const POSE = {
  lap: [[0.172, -0.005, 0], [0.212, -0.142, 0.03], [0.052, -0.172, 0.148]],
  table: [[0.172, -0.005, 0], [0.224, -0.112, 0.075], [0.056, -0.04, 0.236]],
};
const limb = (a, b, w) => {
  const A = new T.Vector3(...a), B = new T.Vector3(...b), d = B.clone().sub(A);
  const q = new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), d.clone().normalize());
  const g = block(w, d.length() + w * 0.75, w, 0.018);
  return g.applyMatrix4(new T.Matrix4().compose(A.add(B).multiplyScalar(0.5), q, new T.Vector3(1, 1, 1)));
};
const flip = (s, p, bulk = 1) => [p[0] * s * bulk, p[1], p[2]];
const mix3 = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const cuff = (pts, s, i0, i1, t0, t1, w, bulk = 1) => limb(mix3(flip(s, pts[i0], bulk), flip(s, pts[i1], bulk), t0), mix3(flip(s, pts[i0], bulk), flip(s, pts[i1], bulk), t1), w);
const sleeves = ([a, b, c], bulk = 1, w = 0.082) => [-1, 1].flatMap((s) => [limb(flip(s, a, bulk), flip(s, b, bulk), w), limb(flip(s, b, bulk), flip(s, c, bulk), w * 0.9)]);
const mitts = ([, , [x, y, z]], bulk = 1, k = 1) => [-1, 1].flatMap((s) => [
  at(block(0.078 * k, 0.07 * k, 0.074 * k, 0.02), s * (x * bulk - 0.012), y, z + 0.012, 0, s * 0.3),
  at(block(0.03 * k, 0.036 * k, 0.034 * k, 0.01), s * 0.03 * bulk, y + 0.045 * k, z + 0.004),
]);

function dress(id, pts, bulk = 1) {
  const head = [], hat = [], body = [], back = [], arms = [];
  const put = (list, color, geo, rough = 0.6, metal = 0) => list.push({ color, geo, rough, metal });
  const gold = "#ebb53b", silver = "#dde4ee", F = FRONT;
  const [, , [wx, wy, wz]] = pts;
  const handPos = (s) => [s * (wx * bulk - 0.012), wy, wz + 0.012];

  if (id === "ironman") {
    // sculpted gold faceplate with crimson forehead notch + ear pods
    put(head, gold, at(block(0.224, 0.198, 0.024, 0.02), 0, -0.01, F - 0.0102), 0.25, 0.78);
    put(head, "#b81d24", at(block(0.086, 0.044, 0.026, 0.008), 0, 0.082, F - 0.0106), 0.28, 0.6);
    both((s) => {
      put(head, gold, at(block(0.032, 0.095, 0.088, 0.01), s * 0.132, -0.052, 0.045), 0.25, 0.78);
      put(head, "#96141a", at(rod(0.036, 0.036, 0.02, 18), s * 0.148, 0.005, -0.005, 0, 0, Math.PI / 2), 0.28, 0.65);
      put(body, gold, at(block(0.082, 0.046, 0.19, 0.016), s * 0.162, 0.214, 0, 0, 0, -s * 0.18), 0.25, 0.78);
      put(arms, gold, cuff(pts, s, 0, 1, 0.22, 0.74, 0.089, bulk), 0.25, 0.78);
      const [hx, hy, hz] = handPos(s);
      put(arms, "glow#7af4ff", at(rod(0.016, 0.016, 0.012, 14), hx + s * 0.01, hy, hz + 0.034, Math.PI / 2, 0, -s * 0.25));
    });
    put(body, silver, at(rod(0.038, 0.042, 0.014, 20), 0, 0.134, 0.103, Math.PI / 2), 0.25, 0.85);
    put(body, "glow#7af4ff", at(rod(0.027, 0.027, 0.018, 20), 0, 0.134, 0.104, Math.PI / 2));
  }

  if (id === "spidey") {
    both((s) => {
      put(arms, silver, cuff(pts, s, 1, 2, 0.76, 0.94, 0.083, bulk), 0.25, 0.85);
    });
  }

  if (id === "cap") {
    // royal blue cowl, sculpted white "A", temple wings & chin strap
    put(head, "#1d458f", at(block(0.304, 0.092, 0.254, 0.032), 0, 0.091, -0.004), 0.62);
    put(head, "#1d458f", at(block(0.298, 0.225, 0.082, 0.028), 0, 0.01, -0.09), 0.62);
    put(head, "#1d458f", at(block(0.024, 0.038, 0.016, 0.006), 0, 0.03, F + 0.002), 0.62);
    both((s) => {
      put(head, "#1d458f", at(block(0.036, 0.175, 0.175, 0.016), s * 0.14, 0.034, -0.024), 0.62);
      put(head, "#4a2c18", at(block(0.018, 0.095, 0.024, 0.006), s * 0.139, -0.066, 0.062), 0.85);
      put(head, "#f8fafc", at(block(0.011, 0.048, 0.008, 0.002), s * 0.011, 0.084, F + 0.008, 0, 0, s * 0.24), 0.4);
      put(head, "#f4f7fb", at(block(0.01, 0.028, 0.058, 0.004), s * 0.155, 0.086, 0.045, 0.32, 0, 0), 0.35);
      put(head, "#f4f7fb", at(block(0.01, 0.02, 0.044, 0.004), s * 0.156, 0.068, 0.038, 0.25, 0, 0), 0.35);
      put(arms, "#f5f7fb", cuff(pts, s, 0, 1, 0.45, 0.72, 0.086, bulk), 0.7);
      put(arms, "#b52026", cuff(pts, s, 1, 2, 0.54, 0.96, 0.084, bulk), 0.65);
    });
    put(head, "#f8fafc", at(block(0.026, 0.009, 0.008, 0.002), 0, 0.077, F + 0.008), 0.4);
    put(head, "#4a2c18", at(block(0.264, 0.02, 0.03, 0.007), 0, -0.114, F - 0.008), 0.85);
    // vibranium shield strapped on back (tilted slightly so its edge peeks over his shoulder)
    put(back, "#c81e28", at(rod(0.184, 0.184, 0.014, 32), 0.032, 0.105, -0.116, Math.PI / 2), 0.25, 0.72);
    put(back, silver, at(rod(0.144, 0.144, 0.016, 32), 0.032, 0.105, -0.117, Math.PI / 2), 0.22, 0.86);
    put(back, "#c81e28", at(rod(0.104, 0.104, 0.018, 28), 0.032, 0.105, -0.118, Math.PI / 2), 0.25, 0.72);
    put(back, "#1d458f", at(rod(0.064, 0.064, 0.02, 24), 0.032, 0.105, -0.119, Math.PI / 2), 0.28, 0.65);
    put(back, "#f8fafc", at(rod(0.028, 0.028, 0.022, 5), 0.032, 0.105, -0.12, Math.PI / 2, Math.PI), 0.35);
  }

  if (id === "thor") {
    // golden-blonde hair + beard
    put(head, "#e6b648", at(block(0.294, 0.05, 0.244, 0.02), 0, 0.104, -0.004), 0.82);
    put(head, "#e6b648", at(block(0.302, 0.265, 0.076, 0.028), 0, -0.012, -0.105), 0.82);
    put(head, "#d9a538", at(block(0.214, 0.036, 0.034, 0.014), 0, -0.106, F - 0.003), 0.85);
    both((s) => {
      put(head, "#e6b648", at(block(0.046, 0.245, 0.148, 0.02), s * 0.144, -0.016, -0.036), 0.82);
      put(head, "#d9a538", at(block(0.052, 0.02, 0.018, 0.007), s * 0.026, -0.035, F + 0.006, 0, 0, -s * 0.18), 0.85);
      put(head, "#d9a538", at(block(0.036, 0.076, 0.032, 0.012), s * 0.096, -0.076, F - 0.004), 0.85);
    });
    // winged silver Asgardian helm
    put(hat, silver, at(block(0.308, 0.058, 0.256, 0.024), 0, 0.118, 0), 0.24, 0.86);
    put(hat, gold, at(block(0.312, 0.018, 0.26, 0.006), 0, 0.094, 0.002), 0.26, 0.84);
    both((s) => {
      for (let k = 0; k < 3; k++) {
        put(hat, k === 0 ? gold : silver, at(block(0.016, 0.098 - k * 0.012, 0.044, 0.007), s * (0.16 + k * 0.012), 0.162 + k * 0.028, 0.02 - k * 0.026, -0.42, 0, -s * (0.24 + k * 0.1)), 0.22, 0.88);
      }
      put(body, silver, at(rod(0.034, 0.034, 0.014, 18), s * 0.108, 0.192, 0.104, Math.PI / 2), 0.24, 0.86);
      put(body, "#b81c28", at(block(0.094, 0.042, 0.216, 0.016), s * 0.146, 0.222, -0.01), 0.78);
      put(arms, silver, cuff(pts, s, 1, 2, 0.6, 0.9, 0.083, bulk), 0.25, 0.85);
    });
    put(back, "#b81c28", at(block(0.33, 0.36, 0.028, 0.014), 0, 0.05, -0.114, 0.06), 0.82);
    // Mjolnir held in left hand
    const [mx, my, mz] = handPos(1);
    put(arms, "#5c381e", at(rod(0.013, 0.013, 0.15, 12), mx + 0.02, my + 0.038, mz + 0.012, 0.35, 0, -0.22), 0.85);
    put(arms, "#aeb8c6", at(block(0.082, 0.082, 0.128, 0.015), mx + 0.038, my + 0.108, mz + 0.036, 0.35, 0.3, -0.22), 0.28, 0.84);
    put(arms, gold, at(rod(0.018, 0.02, 0.016, 14), mx + 0.038, my + 0.15, mz + 0.05, 0.35, 0, -0.22), 0.25, 0.86);
  }

  if (id === "hulk") {
    // spiky messy black hair + heavy angry green brow + ripped purple waist
    put(head, "#181d18", at(block(0.304, 0.064, 0.254, 0.022), 0, 0.108, -0.004), 0.92);
    put(head, "#181d18", at(block(0.296, 0.12, 0.055, 0.02), 0, 0.06, -0.104), 0.92);
    for (let k = 0; k < 9; k++) {
      const x = ((k % 3) - 1) * 0.082, z = (Math.floor(k / 3) - 1) * 0.068;
      put(head, "#181d18", at(new T.ConeGeometry(0.038, 0.082, 4), x, 0.158, z, z * 2.2, k * 0.7, -x * 2.4), 0.92);
    }
    both((s) => put(head, "#49912d", at(block(0.112, 0.028, 0.026, 0.01), s * 0.056, 0.048, F + 0.007, 0, 0, -s * 0.2), 0.75));
    put(body, "#6d3491", at(block(0.358, 0.068, 0.238, 0.018), 0, -0.072, 0), 0.85);
  }

  if (id === "wolverine") {
    // tan skin lower jaw + dramatic swept-back black cowl fins + 6 adamantium claws
    put(head, "#e5b088", at(block(0.186, 0.096, 0.026, 0.012), 0, -0.068, F - 0.0115), 0.75);
    put(head, "#14161e", at(new T.ConeGeometry(0.022, 0.05, 4), 0, 0.008, F + 0.004, Math.PI, Math.PI / 4, 0, 0.9, 1, 0.35), 0.75);
    both((s) => {
      for (let k = 0; k < 3; k++) {
        put(head, "#14161e", at(block(0.022, 0.108 + k * 0.022, 0.072, 0.007), s * (0.142 + k * 0.028), 0.058 + k * 0.036, 0.068 - k * 0.016, -0.22, s * 0.22, -s * (0.48 + k * 0.1)), 0.75);
      }
      put(body, "#1b4a9c", at(block(0.096, 0.056, 0.206, 0.02), s * 0.174, 0.212, 0, 0, 0, -s * 0.28), 0.65);
      put(arms, "#1b4a9c", cuff(pts, s, 1, 2, 0.48, 0.94, 0.084, bulk), 0.65);
      const [hx, hy, hz] = handPos(s);
      for (const d of [-0.021, 0, 0.021]) {
        put(arms, "#eef4fb", at(block(0.0075, 0.012, 0.104, 0.003), hx + d + s * 0.006, hy + 0.016, hz + 0.072, 0.06, s * 0.18, 0), 0.12, 0.96);
      }
    });
  }

  if (id === "panther") {
    // pointed vibranium panther ears + silver tooth necklace
    both((s) => {
      put(head, "#1a1b23", at(new T.ConeGeometry(0.035, 0.078, 4), s * 0.114, 0.15, 0.008, 0.12, s * 0.35, -s * 0.2), 0.34, 0.48);
      put(head, silver, at(new T.ConeGeometry(0.017, 0.046, 4), s * 0.112, 0.146, 0.022, 0.12, s * 0.35, -s * 0.2), 0.22, 0.88);
      put(arms, silver, cuff(pts, s, 1, 2, 0.8, 0.93, 0.082, bulk), 0.22, 0.88);
    });
    for (let k = -4; k <= 4; k++) {
      const a = k * 0.32;
      put(body, silver, at(new T.ConeGeometry(0.0095, 0.034, 4), Math.sin(a) * 0.132, 0.205, Math.cos(a) * 0.108, Math.PI - 0.35, a, 0), 0.2, 0.92);
    }
  }

  if (id === "deadpool") {
    // back mask pinch nub, utility belt & twin crossed katanas
    put(head, "#a3151d", at(new T.ConeGeometry(0.022, 0.056, 6), 0, 0.065, -0.136, -1.25, 0, 0), 0.8);
    put(body, "#4d301b", at(block(0.324, 0.044, 0.218, 0.01), 0, -0.068, 0), 0.85);
    both((s) => {
      put(body, "#191a20", at(block(0.068, 0.04, 0.214, 0.012), s * 0.136, 0.216, 0), 0.78);
      put(arms, "#191a20", cuff(pts, s, 1, 2, 0.72, 0.95, 0.082, bulk), 0.75);
      // katana scabbard + hilt peeking up clearly behind each shoulder
      put(back, "#16171d", at(rod(0.015, 0.014, 0.44, 10), 0, 0.115, -0.118 + s * 0.008, 0, 0, -s * 0.56), 0.45);
      put(back, gold, at(rod(0.03, 0.03, 0.01, 14), s * 0.128, 0.312, -0.118 + s * 0.008, 0, 0, -s * 0.56), 0.25, 0.88);
      put(back, "#24262e", at(rod(0.013, 0.013, 0.13, 10), s * 0.164, 0.368, -0.118 + s * 0.008, 0, 0, -s * 0.56), 0.7);
      put(back, silver, at(rod(0.016, 0.016, 0.014, 10), s * 0.198, 0.422, -0.118 + s * 0.008, 0, 0, -s * 0.56), 0.25, 0.88);
    });
  }

  if (id === "strange") {
    // dark hair + white temple streaks + goatee + Eye of Agamotto + high Cloak of Levitation collar
    put(head, "#1e191e", at(block(0.304, 0.064, 0.254, 0.024), 0, 0.108, -0.004), 0.85);
    put(head, "#1e191e", at(block(0.298, 0.23, 0.068, 0.024), 0, 0.01, -0.108), 0.85);
    put(head, "#1e191e", at(block(0.09, 0.016, 0.014, 0.005), 0, -0.036, F + 0.005), 0.85);
    put(head, "#1e191e", at(block(0.086, 0.018, 0.016, 0.006), 0, -0.092, F + 0.005), 0.85);
    both((s) => {
      put(head, "#1e191e", at(block(0.042, 0.11, 0.17, 0.016), s * 0.145, 0.055, -0.03), 0.85);
      put(head, "#e6ebf4", at(block(0.046, 0.056, 0.152, 0.012), s * 0.147, -0.006, -0.022), 0.7);
      put(head, "#1e191e", at(block(0.014, 0.056, 0.014, 0.004), s * 0.04, -0.062, F + 0.005), 0.85);
      put(body, "#b81d28", at(block(0.088, 0.044, 0.214, 0.014), s * 0.144, 0.22, -0.01), 0.78);
      put(back, "#b81d28", at(block(0.034, 0.19, 0.13, 0.012), s * 0.184, 0.305, -0.072, -0.14, s * 0.24, -s * 0.24), 0.78);
      put(back, gold, at(block(0.012, 0.194, 0.016, 0.004), s * 0.196, 0.308, -0.012, -0.14, s * 0.24, -s * 0.24), 0.3, 0.85);
    });
    put(back, "#b81d28", at(block(0.35, 0.18, 0.03, 0.012), 0, 0.305, -0.122, -0.12), 0.78);
    put(back, "#b81d28", at(block(0.34, 0.36, 0.028, 0.014), 0, 0.055, -0.114, 0.06), 0.78);
    put(body, gold, at(rod(0.034, 0.034, 0.012, 20), 0, 0.148, 0.105, Math.PI / 2, 0, 0, 1.25, 1, 0.85), 0.25, 0.88);
    put(body, "glow#4aff88", at(new T.SphereGeometry(0.015, 14, 10), 0, 0.148, 0.111));
    const [sx, sy, sz] = handPos(1);
    put(arms, "glow#ff9b26", at(ring(0.054, 0.0055), sx + 0.012, sy + 0.01, sz + 0.036, 0.2, 0.25, 0));
  }

  if (id === "loki") {
    // slick jet-black hair + gleaming curved golden Horned Helmet
    put(head, "#14151b", at(block(0.294, 0.048, 0.244, 0.018), 0, 0.104, -0.006), 0.85);
    put(head, "#14151b", at(block(0.302, 0.245, 0.072, 0.024), 0, -0.01, -0.106), 0.85);
    both((s) => {
      put(head, "#14151b", at(block(0.05, 0.1, 0.135, 0.02), s * 0.148, -0.072, -0.048, 0, 0, -s * 0.22), 0.85);
      put(hat, gold, at(block(0.024, 0.082, 0.044, 0.008), s * 0.146, 0.048, 0.082), 0.22, 0.88);
      // multi-segment curved golden horn
      for (let k = 0; k < 6; k++) {
        const t = k / 5, r0 = 0.026 * (1 - t * 0.68), r1 = 0.026 * (1 - (t + 0.2) * 0.68);
        const hx = s * (0.078 + Math.sin(t * 2.1) * 0.048), hy = 0.118 + t * 0.205, hz = F - 0.005 + Math.sin(t * 2.6) * 0.055;
        put(hat, gold, at(rod(Math.max(0.005, r1), r0, 0.054, 14), hx, hy, hz, 0.48 - t * 0.82, 0, -s * (0.28 - t * 0.35)), 0.2, 0.9);
      }
      put(body, gold, at(block(0.084, 0.044, 0.208, 0.015), s * 0.158, 0.214, 0, 0, 0, -s * 0.18), 0.24, 0.86);
      put(arms, gold, cuff(pts, s, 1, 2, 0.56, 0.9, 0.082, bulk), 0.24, 0.86);
    });
    put(hat, gold, at(block(0.31, 0.046, 0.256, 0.018), 0, 0.095, 0.002), 0.22, 0.88);
    put(hat, gold, at(new T.ConeGeometry(0.032, 0.064, 4), 0, 0.066, F + 0.006, Math.PI, Math.PI / 4, 0, 1, 1, 0.35), 0.22, 0.88);
    put(back, "#114a2d", at(block(0.33, 0.35, 0.028, 0.014), 0, 0.05, -0.114, 0.06), 0.82);
  }

  if (id === "thanos") {
    // Titan chin grooves + golden warlord helm + golden Infinity Gauntlet with 6 glowing stones
    for (let k = -2; k <= 2; k++) put(head, "#6c3c84", at(block(0.012, 0.034, 0.012, 0.004), k * 0.024, -0.098, F + 0.004), 0.75);
    both((s) => put(head, "#72408c", at(block(0.094, 0.02, 0.018, 0.007), s * 0.054, 0.046, F + 0.005, 0, 0, -s * 0.12), 0.75));
    put(hat, "#222b52", at(block(0.304, 0.058, 0.252, 0.024), 0, 0.114, -0.002), 0.5, 0.35);
    put(hat, gold, at(block(0.312, 0.034, 0.258, 0.012), 0, 0.094, 0.002), 0.23, 0.86);
    put(hat, gold, at(block(0.052, 0.084, 0.262, 0.012), 0, 0.122, 0), 0.23, 0.86);
    both((s) => {
      put(hat, gold, at(block(0.026, 0.106, 0.058, 0.009), s * 0.148, 0.034, 0.074), 0.23, 0.86);
      put(body, gold, at(block(0.108, 0.058, 0.224, 0.018), s * 0.184, 0.218, 0, 0, 0, -s * 0.22), 0.24, 0.86);
    });
    put(body, gold, at(block(0.24, 0.045, 0.224, 0.014), 0, 0.23, -0.01), 0.24, 0.86);
    put(arms, gold, cuff(pts, -1, 1, 2, 0.62, 0.9, 0.086, bulk), 0.24, 0.86);
    // left arm: Infinity Gauntlet
    put(arms, gold, cuff(pts, 1, 1, 2, 0.34, 0.98, 0.096, bulk), 0.22, 0.88);
    const [gx, gy, gz] = handPos(1);
    put(arms, gold, at(block(0.09, 0.082, 0.086, 0.022), gx, gy, gz, 0, 0.3), 0.22, 0.88);
    put(arms, gold, at(block(0.036, 0.042, 0.04, 0.012), 0.03 * bulk, gy + 0.048, gz - 0.006), 0.22, 0.88);
    const stones = [
      ["glow#af52de", -0.024, 0.028, 0.04],
      ["glow#0a84ff", -0.008, 0.032, 0.043],
      ["glow#ff2d55", 0.008, 0.032, 0.043],
      ["glow#ff9f0a", 0.024, 0.028, 0.04],
      ["glow#30d158", -0.036, 0.044, -0.002],
      ["glow#ffd60a", 0.002, 0.006, 0.045],
    ];
    for (const [c, dx, dy, dz] of stones) {
      put(arms, c, at(new T.SphereGeometry(c.endsWith("0a") && dy < 0.01 ? 0.0125 : 0.009, 10, 8), gx + dx, gy + dy, gz + dz));
    }
  }

  if (id === "groot") {
    // bark strips around head + wooden crown of roots, green leaves & glowing spore
    both((s) => {
      put(head, "#613e22", at(block(0.028, 0.244, 0.082, 0.01), s * 0.146, 0.004, 0.04), 0.92);
      put(head, "#8c6039", at(block(0.026, 0.23, 0.09, 0.01), s * 0.145, -0.004, -0.05), 0.92);
      put(body, "#613e22", at(block(0.078, 0.045, 0.21, 0.014), s * 0.144, 0.214, 0, 0, 0, -s * 0.2), 0.92);
      put(body, "#4ca838", at(new T.DodecahedronGeometry(0.026), s * 0.132, 0.236, 0.06), 0.85);
      const [lx, ly, lz] = mix3(flip(s, pts[1], bulk), flip(s, pts[2], bulk), 0.52);
      put(arms, "#52bf3e", at(block(0.036, 0.012, 0.022, 0.005), lx + s * 0.042, ly + 0.022, lz, 0.2, 0, -s * 0.45), 0.78);
    });
    put(head, "#5c3a1e", at(block(0.296, 0.242, 0.04, 0.014), 0, 0, -0.112), 0.92);
    for (let k = 0; k < 10; k++) {
      const a = (k / 10) * Math.PI * 2, rx = Math.sin(a) * 0.108, rz = Math.cos(a) * 0.086;
      const h = 0.075 + ((k * 37) % 5) * 0.017;
      put(hat, k % 2 ? "#7a5230" : "#5e3c20", at(block(0.046, h, 0.042, 0.012), rx, 0.12 + h / 2, rz, rz * 0.4, a * 0.3, -rx * 0.5), 0.92);
    }
    for (const [x, y, z, r] of [[-0.11, 0.225, 0.05, 0.5], [0.115, 0.24, 0.03, -0.5], [0.03, 0.248, -0.075, 0.2], [-0.05, 0.215, -0.08, -0.3]]) {
      put(hat, "#52bf3e", at(block(0.046, 0.014, 0.028, 0.006), x, y, z, 0.25, r, r), 0.78);
    }
    put(hat, "glow#ffe47a", at(new T.SphereGeometry(0.015, 12, 10), 0.055, 0.225, 0.065));
  }

  return { head, hat, body, back, arms };
}

const strip = (g) => {
  const n = g.index ? g.toNonIndexed() : g.clone();
  for (const k of Object.keys(n.attributes)) if (!["position", "normal", "uv"].includes(k)) n.deleteAttribute(k);
  return n;
};
const join = (list) => mergeGeometries(list.map(strip));
const mats = new Map(), made = new Map();
const mat = (color, rough = 0.6, metal = 0) => {
  const k = `${color}:${rough}:${metal}`;
  if (!mats.has(k)) {
    mats.set(k, color.startsWith("glow")
      ? new T.MeshStandardMaterial({ color: color.slice(4), emissive: color.slice(4), emissiveIntensity: 0.95, roughness: 0.2 })
      : new T.MeshStandardMaterial({ color, roughness: rough, metalness: metal }));
  }
  return mats.get(k);
};
const once = (k, f) => { if (!made.has(k)) made.set(k, f()); return made.get(k); };
const mesh = (geo, m) => { const x = new T.Mesh(geo, m); x.castShadow = true; return x; };
// one mesh per material keeps a full table cheap to draw
function bundle(key, list) {
  const g = new T.Group(), by = {};
  for (const p of list) (by[`${p.color}:${p.rough}:${p.metal}`] ||= []).push(p);
  for (const [k, items] of Object.entries(by)) g.add(mesh(once(key + k, () => join(items.map((p) => p.geo))), mat(items[0].color, items[0].rough, items[0].metal)));
  return g;
}
export const FACE = () => once("face", () => new T.PlaneGeometry(0.236, 0.236).translate(0, -0.012, FRONT + 0.0025));

export function buildPerson(look, me) {
  const i = ((look % CAST.length) + CAST.length) % CAST.length, c = CAST[i], pose = me ? "lap" : "table";
  const bulk = c.bulk || 1, rough = c.rough ?? 0.65, metal = c.metal ?? 0;
  const parts = once(`parts:${i}:${pose}`, () => dress(c.id, POSE[pose], bulk));
  const body = new T.Group(), arms = new T.Group(), head = new T.Group();
  const chest = mesh(once("torso" + bulk, () => block(0.31 * bulk, 0.335, 0.206 * bulk, 0.03).translate(0, 0.0675, 0)), mat(c.top, rough, metal));
  const print = mesh(
    once("print" + bulk, () => new T.PlaneGeometry(0.256 * bulk, 0.288).translate(0, 0.068, 0.103 * bulk + 0.0015)),
    once("shirt" + i, () => new T.MeshStandardMaterial({ map: shirt(c.id), transparent: true, roughness: rough, metalness: metal * 0.5, polygonOffset: true, polygonOffsetFactor: -1 }))
  );
  print.castShadow = false;
  const back = parts.back.length ? bundle(`back:${i}`, parts.back) : null;
  body.add(chest, print, mesh(once("neck", () => block(0.11, 0.06, 0.1, 0.02).translate(0, 0.248, 0)), mat(c.skin, rough, metal)), bundle(`body:${i}`, parts.body));
  if (back) body.add(back);
  const sl = mesh(once(`arms:${pose}:${bulk}`, () => join(sleeves(POSE[pose], bulk, 0.082 * (bulk > 1 ? 1.08 : 1)))), mat(c.sleeve || c.top, rough, metal));
  arms.position.y = SHOULDER;
  arms.add(sl, mesh(once(`mitts:${pose}:${bulk}`, () => join(mitts(POSE[pose], bulk, bulk > 1 ? 1.1 : 1))), mat(c.hand, rough, metal)));
  if (parts.arms.length) arms.add(bundle(`armx:${i}:${pose}`, parts.arms));
  const hat = bundle(`hat:${i}`, parts.hat);
  head.add(mesh(once("head", () => block(HW, HH, HD, 0.042)), mat(c.skin, rough, metal)), bundle(`head:${i}`, parts.head), hat);
  return {
    body, arms, head, hat, back, print, chest, sleeves: sl,
    eyes: c.eyes, rest: c.rest, habit: c.habit, crownY: c.crownY || 0.158, crownS: 1.28,
  };
}
