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
  { id: "doom", name: "Doctor Doom", bio: "DOOM does not bluff. DOOM decrees.", skin: "#b4becb", top: "#145735", sleeve: "#9faab8", hand: "#9faab8", eyes: "doom", rough: 0.25, metal: 0.85, cloth: 1, rest: "smug", habit: "ponder", crownY: 0.172 },
  { id: "sentry", name: "Sentry", bio: "Power of a million exploding pots.", skin: "#f0c3a0", top: "#f2be22", sleeve: "#f2be22", hand: "#193a82", eyes: "sentry", rest: "calm", habit: "sway", crownY: 0.165 },
  { id: "venom", name: "Venom", bio: "WE are all in.", skin: "#121319", top: "#121319", sleeve: "#121319", hand: "#121319", eyes: "venom", rough: 0.18, metal: 0.22, bulk: 1.13, rest: "happy", habit: "twitch", crownY: 0.158 },
  { id: "wanda", name: "Scarlet Witch", bio: "No more bad rivers.", skin: "#f2c5a6", top: "#a31626", sleeve: "#5e101a", hand: "#5e101a", eyes: "wanda", rest: "smug", habit: "sway", crownY: 0.175 },
  { id: "magneto", name: "Magneto", bio: "Wishes your chips were iron.", skin: "#f0c6a8", top: "#b81d29", sleeve: "#b81d29", hand: "#6b2888", eyes: "magneto", rest: "smug", habit: "ponder", crownY: 0.168 },
  { id: "ghostrider", name: "Ghost Rider", bio: "Penance Stare sees every bluff.", skin: "#efe5cf", top: "#17181e", sleeve: "#17181e", hand: "#111216", eyes: "skull", rough: 0.44, rest: "cool", habit: "rock", crownY: 0.16 },
  { id: "moonknight", name: "Moon Knight", bio: "Three alters, three bet sizes.", skin: "#1e2028", top: "#e8e5dc", sleeve: "#e8e5dc", hand: "#cfcabe", eyes: "moon", rest: "calm", habit: "shifty", crownY: 0.172 },
  { id: "daredevil", name: "Daredevil", bio: "Hears your heartbeat on a bluff.", skin: "#a31621", top: "#a31621", sleeve: "#a31621", hand: "#6e0e16", eyes: "dd", rest: "smug", habit: "ponder", crownY: 0.165 },
  { id: "cyclops", name: "Cyclops", bio: "Eyes on the pot. Literally.", skin: "#ecc09a", top: "#1b4699", sleeve: "#1b4699", hand: "#f2be22", eyes: "cyclops", rest: "calm", habit: "ponder", crownY: 0.175 },
  { id: "galactus", name: "Galactus", bio: "Devours worlds. And short stacks.", skin: "#d8c4d8", top: "#7c2570", sleeve: "#29388a", hand: "#7c2570", eyes: "galactus", bulk: 1.14, rest: "calm", habit: "sigh", crownY: 0.172 },
  { id: "surfer", name: "Silver Surfer", bio: "Heralds the river card.", skin: "#dfe7f2", top: "#dfe7f2", sleeve: "#dfe7f2", hand: "#dfe7f2", eyes: "surfer", rough: 0.12, metal: 0.96, rest: "calm", habit: "sway", crownY: 0.155 },
  { id: "rocket", name: "Rocket", bio: "Needs your chips. And that guy's arm.", skin: "#6e5646", top: "#d95d24", sleeve: "#6e5646", hand: "#362a23", eyes: "rocket", rest: "smug", habit: "shifty", crownY: 0.165 },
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
  if (id === "doom") {
    // Latverian green tunic pleats, steel armor peek & brown leather belt with golden Doom buckle
    both("#0e3f26", [[38, 0], [72, 0], [54, 232], [24, 232]]);
    poly("#8f9ba9", [[-24, 0], [24, 0], [14, 72], [-14, 72]]);
    box(-128, 214, 256, 44, "#4e301b", 0);
    for (const x of [-92, 56]) box(x, 210, 34, 48, "#633e24", 5);
    dot(0, 236, 26, "#ebb53b"); dot(0, 236, 17, "#b8841e");
  }
  if (id === "sentry") {
    // Golden Guardian musculature lines + dark navy belt & huge iconic "S" medallion visible above hands
    both("#d9a416", [[18, 24], [96, 24], [88, 86], [16, 92]]);
    stroke("#d9a416", 4, [[0, 26], [0, 140]]);
    box(-128, 162, 256, 126, "#142c66", 0);
    box(-128, 150, 256, 28, "#14161d", 0);
    dot(0, 156, 46, "#14161d"); dot(0, 156, 39, "#ebb53b"); dot(0, 156, 32, "#14161d");
    g.fillStyle = "#ffe066"; g.font = '700 56px "Barlow Condensed", sans-serif'; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("S", X, 159);
  }
  if (id === "venom") {
    // giant white Symbiote Spider wrapping across the black torso
    poly("#f5f9ff", [[0, 52], [18, 76], [12, 114], [24, 152], [0, 196], [-24, 152], [-12, 114], [-18, 76]]);
    dot(0, 56, 14, "#f5f9ff");
    for (const [y0, m1, y1, ex, ey] of [[72, 64, 34, 124, 12], [92, 74, 72, 126, 68], [116, 74, 122, 126, 144], [138, 62, 174, 118, 232]]) {
      for (const s of [-1, 1]) stroke("#f5f9ff", 11, [[s * 12, y0], [s * m1, y1], [s * ex, ey]]);
    }
  }
  if (id === "wanda") {
    // Scarlet Witch corset armor & Sokovian crimson geometric seams
    poly("#5e101a", [[-128, 0], [128, 0], [82, 74], [0, 108], [-82, 74]]);
    both("#78111e", [[42, 74], [112, 54], [98, 256], [34, 256]]);
    stroke("#ff3b5c", 4, [[-76, 68], [0, 114], [76, 68]]);
    stroke("#d91e36", 4, [[0, 114], [0, 260]]);
    for (const y of [142, 182, 222]) stroke("#78111e", 4, [[-48, y], [0, y + 14], [48, y]]);
  }
  if (id === "magneto") {
    // Master of Magnetism: royal purple collar plate, metallic ribs & purple belt
    poly("#6b2888", [[-118, 0], [118, 0], [92, 68], [-92, 68]]);
    both("#7d2e9e", [[56, 68], [94, 68], [76, 242], [48, 242]]);
    for (const y of [108, 152, 196]) stroke("#8a111c", 5, [[-48, y], [0, y + 10], [48, y]]);
    box(-128, 240, 256, 48, "#6b2888", 0); box(-24, 236, 48, 46, "#8e3ab2", 6);
  }
  if (id === "ghostrider") {
    // black biker leather jacket lapels, silver studs & heavy diagonal steel chain
    poly("#2a2d38", [[-84, 0], [0, 164], [-108, 92]]);
    poly("#2a2d38", [[84, 0], [0, 164], [108, 92]]);
    for (const [x, y] of [[-74, 48], [-86, 86], [74, 48], [86, 86]]) dot(x, y, 6, "#dfe6f0");
    stroke("#111217", 24, [[-118, 22], [118, 236]]);
    for (let k = -5; k <= 5; k++) {
      g.save(); g.translate(X + k * 21, 129 + k * 19); g.rotate(0.74);
      g.strokeStyle = "#cfd8e4"; g.lineWidth = 5.5; g.beginPath(); g.roundRect(-12, -7, 24, 14, 6); g.stroke();
      g.restore();
    }
    box(-128, 246, 256, 42, "#23252e", 0); dot(0, 264, 18, "#ff6a00");
  }
  if (id === "moonknight") {
    // layered mummy armor panels & golden/ivory Crescent Moon chest crest
    both("#cfcabe", [[52, 0], [128, 0], [128, 250], [64, 250]]);
    for (const y of [146, 182, 218]) stroke("#b8b2a4", 4.5, [[-64, y], [0, y + 12], [64, y]]);
    dot(0, 88, 44, "#ebb53b"); dot(16, 82, 34, "#e8e5dc");
    box(-128, 242, 256, 46, "#c79932", 0); poly("#f5f3ec", [[-18, 242], [18, 242], [0, 286]]);
  }
  if (id === "daredevil") {
    // crimson tactical ribs + bold interlocking "DD" chest emblem
    both("#780e17", [[68, 0], [128, 0], [128, 252], [56, 252]]);
    g.font = '700 88px "Barlow Condensed", sans-serif'; g.textAlign = "center"; g.textBaseline = "middle";
    g.strokeStyle = "#4f060c"; g.lineWidth = 8;
    g.strokeText("D", X - 13, 98); g.strokeText("D", X + 15, 112);
    g.fillStyle = "#ff4254";
    g.fillText("D", X - 13, 98); g.fillText("D", X + 15, 112);
    box(-128, 242, 256, 46, "#5c0a12", 0); box(-22, 240, 44, 44, "#8a111c", 6);
  }
  if (id === "cyclops") {
    // 90s Jim Lee X-Men yellow diagonal harness + red/gold X badge
    poly("#f2be22", [[-96, 0], [-56, 0], [54, 240], [16, 240]]);
    box(-128, 234, 256, 54, "#f2be22", 0);
    for (const x of [-104, -58, 46, 86]) box(x, 230, 30, 46, "#d9a312", 5);
    for (const [cx, cy, r] of [[-34, 78, 24], [0, 258, 22]]) {
      dot(cx, cy, r, "#14161e"); dot(cx, cy, r - 4, "#d62229");
      stroke("#14161e", 4.5, [[cx - 10, cy - 10], [cx + 10, cy + 10]]);
      stroke("#14161e", 4.5, [[cx + 10, cy - 10], [cx - 10, cy + 10]]);
    }
  }
  if (id === "galactus") {
    // Jack Kirby cosmic geometry + glowing Power Cosmic chest core
    both("#29388a", [[54, 0], [128, 0], [128, 252], [44, 252]]);
    stroke("#d8a4f8", 5, [[-56, 24], [-56, 242]]); stroke("#d8a4f8", 5, [[56, 24], [56, 242]]);
    stroke("#7af4ff", 4, [[-88, 102], [88, 102]]); stroke("#7af4ff", 4, [[0, 32], [0, 232]]);
    dot(0, 102, 30, "#29388a"); dot(0, 102, 21, "#7af4ff"); dot(0, 102, 11, "#ffffff");
    for (const [x, y] of [[-82, 56], [82, 56], [-78, 168], [78, 168]]) dot(x, y, 7, "#12131c");
    box(-128, 240, 256, 48, "#29388a", 0); box(-28, 236, 56, 48, "#9b358d", 6);
  }
  if (id === "surfer") {
    // subtle liquid-chrome cosmic chest reflections
    both("#b6c4d8", [[14, 28], [96, 28], [88, 96], [16, 104]]);
    for (const y of [124, 162, 198]) both("#bcc9dc", [[10, y], [48, y + 4], [44, y + 26], [10, y + 24]]);
    stroke("#ffffff", 4, [[-74, 42], [-22, 42]]);
  }
  if (id === "rocket") {
    // Ravager orange & navy tactical vest, chest harness & buckle
    both("#1d2638", [[64, 0], [128, 0], [128, 288], [54, 288]]);
    poly("#1d2638", [[-38, 0], [38, 0], [0, 88]]);
    both("#4a3322", [[34, 0], [56, 0], [48, 238], [26, 238]]);
    stroke("#4a3322", 14, [[-64, 118], [64, 118]]);
    box(-20, 104, 40, 28, "#aeb8c6", 5);
    box(-128, 238, 256, 50, "#3b281a", 0); box(-22, 236, 44, 44, "#aeb8c6", 5);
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

  if (id === "doom") {
    // sculpted Latverian green hood wrapping Doom's riveted steel mask + gold cape clasps & chain
    put(head, "#145735", at(block(0.33, 0.082, 0.28, 0.03), 0, 0.104, 0.006), 0.78);
    put(head, "#145735", at(block(0.326, 0.265, 0.078, 0.026), 0, -0.004, -0.106), 0.78);
    put(hat, "#145735", at(new T.ConeGeometry(0.115, 0.08, 4), 0, 0.168, -0.005, 0.16, Math.PI / 4, 0, 1.35, 1, 1.18), 0.78);
    both((s) => {
      put(head, "#145735", at(block(0.046, 0.26, 0.246, 0.02), s * 0.153, -0.006, -0.004, 0, 0, -s * 0.05), 0.78);
      put(body, "#145735", at(block(0.102, 0.048, 0.222, 0.016), s * 0.154, 0.222, -0.006), 0.78);
      put(body, gold, at(rod(0.034, 0.034, 0.016, 20), s * 0.088, 0.188, 0.106, Math.PI / 2), 0.24, 0.88);
      put(arms, "#8f9ba9", cuff(pts, s, 1, 2, 0.56, 0.94, 0.086, bulk), 0.24, 0.88);
      const [hx, hy, hz] = handPos(s);
      put(arms, "glow#4aff88", at(new T.SphereGeometry(0.016, 12, 10), hx + s * 0.012, hy + 0.012, hz + 0.036));
    });
    put(body, gold, at(new T.TorusGeometry(0.088, 0.0075, 8, 22, Math.PI), 0, 0.188, 0.108, 0, 0, Math.PI), 0.24, 0.88);
    put(back, "#114b2d", at(block(0.34, 0.36, 0.03, 0.014), 0, 0.05, -0.114, 0.06), 0.8);
  }

  if (id === "sentry") {
    // flowing golden hair, blue cape, 3D golden "S" buckle & solar energy rings
    put(head, "#f2c53d", at(block(0.304, 0.062, 0.254, 0.024), 0, 0.11, -0.004), 0.75);
    put(head, "#f2c53d", at(block(0.31, 0.28, 0.078, 0.028), 0, -0.018, -0.106), 0.75);
    both((s) => {
      put(head, "#f2c53d", at(block(0.048, 0.26, 0.155, 0.022), s * 0.146, -0.016, -0.028), 0.75);
      put(body, "#193a82", at(block(0.092, 0.044, 0.214, 0.016), s * 0.148, 0.22, -0.008), 0.72);
      put(arms, "#193a82", cuff(pts, s, 1, 2, 0.62, 0.96, 0.084, bulk), 0.7);
      const [hx, hy, hz] = handPos(s);
      put(arms, "glow#ffe159", at(ring(0.046, 0.0055), hx + s * 0.01, hy + 0.008, hz + 0.032, 0.3, s * 0.25, 0));
    });
    put(back, "#193a82", at(block(0.34, 0.36, 0.028, 0.014), 0, 0.05, -0.114, 0.06), 0.75);
  }

  if (id === "venom") {
    // white symbiote hand-back patches
    both((s) => {
      const [hx, hy, hz] = handPos(s);
      put(arms, "#f5f9ff", at(block(0.046, 0.012, 0.044, 0.004), hx, hy + 0.038, hz + 0.004, 0, s * 0.3), 0.35);
    });
  }

  if (id === "wanda") {
    // flowing auburn hair + iconic M-shaped Scarlet Witch Tiara + glowing Chaos Magic orbs
    put(head, "#6b281b", at(block(0.304, 0.058, 0.252, 0.022), 0, 0.108, -0.006), 0.82);
    put(head, "#6b281b", at(block(0.312, 0.285, 0.08, 0.028), 0, -0.02, -0.106), 0.82);
    both((s) => {
      put(head, "#6b281b", at(block(0.05, 0.27, 0.16, 0.022), s * 0.148, -0.02, -0.028), 0.82);
      put(head, "#d6182c", at(new T.ConeGeometry(0.026, 0.125, 4), s * 0.048, 0.118, F + 0.008, 0.08, Math.PI / 4, -s * 0.14, 1, 1, 0.32), 0.28, 0.55);
      put(head, "#d6182c", at(block(0.017, 0.082, 0.018, 0.006), s * 0.1, 0.072, F + 0.007, 0, 0, s * 0.16), 0.28, 0.55);
      const [hx, hy, hz] = handPos(s);
      put(arms, "glow#ff2452", at(new T.SphereGeometry(0.02, 12, 10), hx + s * 0.014, hy + 0.022, hz + 0.036));
      put(arms, "glow#ff5c7c", at(ring(0.038, 0.0045), hx + s * 0.014, hy + 0.022, hz + 0.036, 0.4, s * 0.35, 0));
    });
    put(head, "#d6182c", at(block(0.116, 0.022, 0.018, 0.006), 0, 0.082, F + 0.007), 0.28, 0.55);
    put(back, "#8f1222", at(block(0.33, 0.35, 0.028, 0.014), 0, 0.05, -0.114, 0.06), 0.8);
  }

  if (id === "magneto") {
    // crimson & purple Magneto helmet + purple cape + levitating chrome spheres
    put(head, "#dfe5ef", at(block(0.28, 0.1, 0.05, 0.018), 0, -0.068, -0.104), 0.8);
    put(head, "#b81d29", at(block(0.31, 0.076, 0.258, 0.026), 0, 0.096, -0.002), 0.28, 0.65);
    put(head, "#b81d29", at(block(0.304, 0.23, 0.076, 0.024), 0, 0.005, -0.096), 0.28, 0.65);
    put(hat, "#782c99", at(block(0.048, 0.088, 0.264, 0.012), 0, 0.118, 0.002), 0.3, 0.55);
    both((s) => {
      put(head, "#b81d29", at(block(0.044, 0.23, 0.195, 0.018), s * 0.142, 0.004, -0.006), 0.28, 0.65);
      put(head, "#782c99", at(block(0.02, 0.165, 0.024, 0.006), s * 0.116, -0.018, F + 0.004, 0, 0, -s * 0.08), 0.3, 0.55);
      put(head, "#782c99", at(block(0.072, 0.022, 0.024, 0.006), s * 0.068, 0.062, F + 0.006, 0, 0, -s * 0.22), 0.3, 0.55);
      put(body, "#6b2888", at(block(0.096, 0.048, 0.218, 0.016), s * 0.152, 0.22, -0.006), 0.65);
      put(body, silver, at(rod(0.028, 0.028, 0.014, 18), s * 0.096, 0.192, 0.104, Math.PI / 2), 0.22, 0.88);
      put(arms, "#6b2888", cuff(pts, s, 1, 2, 0.58, 0.96, 0.084, bulk), 0.65);
    });
    put(back, "#6b2888", at(block(0.34, 0.36, 0.028, 0.014), 0, 0.05, -0.114, 0.06), 0.75);
    const [mx, my, mz] = handPos(1);
    for (const [dx, dy, dz] of [[0.02, 0.068, 0.03], [-0.026, 0.082, 0.045], [0.044, 0.092, 0.01]]) {
      put(arms, "#e4ebf5", at(new T.SphereGeometry(0.016, 14, 12), mx + dx, my + dy, mz + dz), 0.1, 0.98);
    }
  }

  if (id === "ghostrider") {
    // blazing 3D Hellfire crown on skull + spiked biker shoulders & wrist flames
    for (let k = 0; k < 14; k++) {
      const a = (k / 14) * Math.PI * 2, r = k % 3 === 0 ? 0.035 : 0.098;
      const fx = Math.sin(a) * r, fz = Math.cos(a) * r * 0.82, fh = 0.11 + ((k * 29) % 5) * 0.028;
      const c = k % 3 === 0 ? "glow#ffe14d" : k % 2 ? "glow#ff8800" : "glow#ff4500";
      put(hat, c, at(new T.ConeGeometry(0.042, fh, 5), fx, 0.125 + fh * 0.38, fz, -fz * 1.4, a, fx * 1.5));
    }
    both((s) => {
      put(head, "glow#ff6a00", at(new T.ConeGeometry(0.028, 0.095, 5), s * 0.148, 0.085, -0.01, 0, 0, -s * 0.45));
      put(body, "#232630", at(block(0.088, 0.044, 0.21, 0.014), s * 0.156, 0.216, 0), 0.45);
      for (const z of [-0.045, 0.045]) put(body, silver, at(new T.ConeGeometry(0.014, 0.042, 6), s * 0.168, 0.252, z, 0, 0, -s * 0.2), 0.2, 0.9);
      const [hx, hy, hz] = handPos(s);
      put(arms, "glow#ff7b00", at(new T.ConeGeometry(0.022, 0.068, 5), hx + s * 0.02, hy + 0.035, hz, 0.2, 0, -s * 0.25));
    });
  }

  if (id === "moonknight") {
    // sculpted ivory hood casting shadow over glowing white eyes + crescent moon dart
    put(head, "#ece9e0", at(block(0.328, 0.082, 0.278, 0.03), 0, 0.104, 0.008), 0.82);
    put(head, "#ece9e0", at(block(0.324, 0.265, 0.078, 0.026), 0, -0.004, -0.106), 0.82);
    put(head, "#ece9e0", at(new T.ConeGeometry(0.034, 0.068, 4), 0, 0.07, F + 0.014, Math.PI, Math.PI / 4, 0, 1.1, 1, 0.4), 0.82);
    put(hat, "#ece9e0", at(new T.ConeGeometry(0.112, 0.078, 4), 0, 0.166, -0.004, 0.16, Math.PI / 4, 0, 1.34, 1, 1.18), 0.82);
    both((s) => {
      put(head, "#ece9e0", at(block(0.046, 0.26, 0.246, 0.02), s * 0.152, -0.006, -0.004, 0, 0, -s * 0.05), 0.82);
      put(body, "#ece9e0", at(block(0.1, 0.046, 0.22, 0.016), s * 0.152, 0.222, -0.006), 0.82);
      put(arms, gold, cuff(pts, s, 1, 2, 0.64, 0.92, 0.083, bulk), 0.28, 0.84);
    });
    put(back, "#e4e0d6", at(block(0.34, 0.36, 0.028, 0.014), 0, 0.05, -0.114, 0.06), 0.85);
    const [kx, ky, kz] = handPos(1);
    put(arms, gold, at(new T.TorusGeometry(0.038, 0.007, 8, 20, Math.PI * 1.35), kx + 0.012, ky + 0.036, kz + 0.036, 0.15, 0.2, 0.6), 0.22, 0.9);
  }

  if (id === "daredevil") {
    // tan stubbled lower jaw + twin sculpted devil horns + billy club
    put(head, "#e5b088", at(block(0.186, 0.094, 0.026, 0.012), 0, -0.068, F - 0.0115), 0.75);
    both((s) => {
      put(head, "#7a0c15", at(new T.ConeGeometry(0.018, 0.058, 6), s * 0.058, 0.086, F + 0.016, 0.68, 0, -s * 0.15), 0.45);
      put(arms, "#6e0e16", cuff(pts, s, 1, 2, 0.56, 0.94, 0.083, bulk), 0.65);
    });
    const [dx, dy, dz] = handPos(1);
    put(arms, "#c91e28", at(rod(0.013, 0.013, 0.17, 12), dx + 0.026, dy + 0.028, dz + 0.024, 0.82, 0, -0.35), 0.35, 0.4);
    put(arms, silver, at(rod(0.014, 0.014, 0.03, 12), dx + 0.026, dy + 0.028, dz + 0.024, 0.82, 0, -0.35), 0.22, 0.88);
  }

  if (id === "cyclops") {
    // open-top blue X-Men cowl, sweeping chestnut hair & golden ruby-quartz optic visor
    put(head, "#1b4699", at(block(0.304, 0.064, 0.252, 0.022), 0, 0.074, -0.004), 0.62);
    put(head, "#1b4699", at(block(0.298, 0.19, 0.076, 0.022), 0, 0.01, -0.094), 0.62);
    put(head, "#5c321b", at(block(0.284, 0.056, 0.236, 0.022), 0, 0.112, -0.004), 0.85);
    for (let k = -2; k <= 2; k++) {
      put(hat, "#5c321b", at(block(0.068, 0.068, 0.15, 0.022), k * 0.048, 0.146 + (2 - Math.abs(k)) * 0.008, 0.01, -0.22, k * 0.12, -k * 0.16), 0.85);
    }
    // golden ruby-quartz visor + glowing crimson optic slit
    put(head, gold, at(block(0.254, 0.056, 0.034, 0.014), 0, 0.016, F + 0.004), 0.22, 0.86);
    put(head, "glow#ff1a35", at(block(0.214, 0.019, 0.038, 0.006), 0, 0.016, F + 0.005));
    both((s) => {
      put(head, "#1b4699", at(block(0.038, 0.17, 0.175, 0.016), s * 0.14, 0.022, -0.02), 0.62);
      put(head, gold, at(rod(0.028, 0.028, 0.022, 16), s * 0.15, 0.016, 0.03, 0, 0, Math.PI / 2), 0.22, 0.86);
      put(body, "#f2be22", at(block(0.072, 0.044, 0.214, 0.014), s * 0.132, 0.216, 0), 0.7);
      put(arms, "#f2be22", cuff(pts, s, 1, 2, 0.56, 0.96, 0.084, bulk), 0.7);
    });
  }

  if (id === "galactus") {
    // towering cosmic magenta & blue Galactus tuning-fork antlered helmet
    put(head, "#7c2570", at(block(0.312, 0.082, 0.26, 0.024), 0, 0.098, 0), 0.35, 0.5);
    put(head, "#29388a", at(block(0.306, 0.24, 0.082, 0.024), 0, 0.004, -0.096), 0.4, 0.45);
    put(hat, "#29388a", at(block(0.072, 0.15, 0.18, 0.016), 0, 0.185, -0.006), 0.4, 0.45);
    put(hat, "#7c2570", at(block(0.042, 0.21, 0.05, 0.01), 0, 0.215, 0.06), 0.35, 0.5);
    both((s) => {
      put(head, "#7c2570", at(block(0.046, 0.24, 0.195, 0.016), s * 0.144, 0.002, -0.006), 0.35, 0.5);
      // iconic angled Galactus side horns/wings
      put(head, "#7c2570", at(block(0.026, 0.23, 0.052, 0.008), s * 0.215, 0.185, 0.01, 0, 0, -s * 0.55), 0.35, 0.5);
      put(head, "#7c2570", at(block(0.022, 0.12, 0.044, 0.007), s * 0.268, 0.255, 0.01, 0, 0, -s * 0.12), 0.35, 0.5);
      put(body, "#7c2570", at(block(0.114, 0.062, 0.228, 0.018), s * 0.188, 0.22, 0), 0.35, 0.5);
      put(arms, "#7c2570", cuff(pts, s, 1, 2, 0.56, 0.96, 0.088, bulk), 0.35, 0.5);
    });
  }

  if (id === "surfer") {
    // mirror-chrome Cosmic Surfboard on back + Power Cosmic energy spheres
    put(back, "#e4ecf7", at(block(0.155, 0.48, 0.02, 0.01), 0.045, 0.135, -0.116, 0, 0, -0.34), 0.1, 0.98);
    put(back, "#e4ecf7", at(new T.ConeGeometry(0.078, 0.13, 4), 0.138, 0.388, -0.116, 0, Math.PI / 4, -0.34, 1, 1, 0.24), 0.1, 0.98);
    both((s) => {
      const [hx, hy, hz] = handPos(s);
      put(arms, "glow#9ef0ff", at(new T.SphereGeometry(0.018, 12, 10), hx + s * 0.012, hy + 0.02, hz + 0.036));
    });
  }

  if (id === "rocket") {
    // pointed raccoon ears, white fur cheek tufts, 3D snout + heavy blaster on back
    put(head, "#efe9e1", at(block(0.112, 0.072, 0.056, 0.022), 0, -0.052, F + 0.018), 0.88);
    put(head, "#161313", at(block(0.042, 0.03, 0.026, 0.012), 0, -0.034, F + 0.048), 0.35);
    put(head, "#241b17", at(block(0.068, 0.01, 0.012, 0.004), 0, -0.072, F + 0.044), 0.8);
    both((s) => {
      put(head, "#5c4638", at(new T.ConeGeometry(0.042, 0.088, 4), s * 0.118, 0.152, -0.005, -0.08, s * 0.35, -s * 0.28), 0.88);
      put(head, "#e8dfd5", at(new T.ConeGeometry(0.022, 0.052, 4), s * 0.116, 0.146, 0.012, -0.08, s * 0.35, -s * 0.28), 0.88);
      put(head, "#efe9e1", at(new T.ConeGeometry(0.044, 0.095, 4), s * 0.168, -0.048, 0.045, 0, 0, -s * 1.32, 1, 1, 0.55), 0.9);
      put(arms, "#d95d24", cuff(pts, s, 0, 1, 0.1, 0.45, 0.086, bulk), 0.72);
    });
    put(back, "#495260", at(block(0.11, 0.34, 0.055, 0.014), -0.03, 0.12, -0.124, 0, 0, 0.42), 0.38, 0.72);
    put(back, "#ff6a00", at(rod(0.024, 0.028, 0.07, 14), -0.105, 0.275, -0.124, 0, 0, 0.42), 0.35, 0.6);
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
  const tr = c.cloth ? 0.78 : rough, tm = c.cloth ? 0 : metal;
  const parts = once(`parts:${i}:${pose}`, () => dress(c.id, POSE[pose], bulk));
  const body = new T.Group(), arms = new T.Group(), head = new T.Group();
  const chest = mesh(once("torso" + bulk, () => block(0.31 * bulk, 0.335, 0.206 * bulk, 0.03).translate(0, 0.0675, 0)), mat(c.top, tr, tm));
  const print = mesh(
    once("print" + bulk, () => new T.PlaneGeometry(0.256 * bulk, 0.288).translate(0, 0.068, 0.103 * bulk + 0.0015)),
    once("shirt" + i, () => new T.MeshStandardMaterial({ map: shirt(c.id), transparent: true, roughness: tr, metalness: tm * 0.5, polygonOffset: true, polygonOffsetFactor: -1 }))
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
