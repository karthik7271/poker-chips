// Everything painted onto the 3D world: felt, carpet, wood, city, faces, chips.
import * as T from "three";
import { CHIP, topFace, grain } from "../public/scene.js";

export const cv = (w, h, draw) => { const c = document.createElement("canvas"); c.width = w; c.height = h; draw(c.getContext("2d"), w, h); return c; };
export const tex = (c, { repeat, srgb = true, aniso = 8 } = {}) => {
  const t = new T.CanvasTexture(c);
  if (srgb) t.colorSpace = T.SRGBColorSpace;
  t.anisotropy = aniso;
  if (repeat) { t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(...repeat); }
  return t;
};
let seed = 7;
export const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const TAU = Math.PI * 2;

export const chipTopTex = (d) => tex(cv(256, 256, (g) => { topFace(g, d, ...CHIP[d], 128, 128, 127, 127); grain(g, 256, 256, 0.1); }));
export const chipSideTex = (d) => tex(cv(512, 32, (g) => {
  const [base, mark] = CHIP[d];
  g.fillStyle = base; g.fillRect(0, 0, 512, 32);
  g.fillStyle = mark;
  for (let k = 0; k < 6; k++) for (const o of [-14, 0, 14]) g.fillRect((k * 512) / 6 + 42 + o - 4, 0, 9, 32);
  const sh = g.createLinearGradient(0, 0, 0, 32);
  sh.addColorStop(0, "rgba(255,255,255,.25)"); sh.addColorStop(0.25, "rgba(0,0,0,0)"); sh.addColorStop(1, "rgba(0,0,0,.55)");
  g.fillStyle = sh; g.fillRect(0, 0, 512, 32);
}));

export const feltTex = (a, b, wide) => {
  const S = wide ? 2048 / (2 * a) : 2048 / (2 * b), W = Math.round(2 * a * S), H = Math.round(2 * b * S);
  return tex(cv(W, H, (g) => {
    const cx = W / 2, cy = H / 2;
    const bg = g.createRadialGradient(cx, cy, 0, cx, cy, Math.max(W, H) * 0.56);
    bg.addColorStop(0, "#16815a"); bg.addColorStop(0.55, "#0d5f42"); bg.addColorStop(1, "#063525");
    g.fillStyle = bg; g.fillRect(0, 0, W, H);
    // woven cloth
    for (let i = 0; i < 90000; i++) { g.fillStyle = rnd() > 0.5 ? "rgba(255,255,255,.035)" : "rgba(0,0,0,.07)"; g.fillRect(rnd() * W, rnd() * H, rnd() > 0.5 ? 4 : 1.5, 1.5); }
    const cap = (i) => { const r = Math.min(W, H) / 2 - i; g.beginPath(); g.roundRect(i, i, W - 2 * i, H - 2 * i, r); };
    // betting line with deco fans at each end
    g.strokeStyle = "rgba(236,204,130,.62)"; g.lineWidth = 5; cap(S * 0.3); g.stroke();
    g.strokeStyle = "rgba(236,204,130,.28)"; g.lineWidth = 2; cap(S * 0.325); g.stroke();
    const fan = (x, y, rot, s) => {
      g.save(); g.translate(x, y); g.rotate(rot); g.strokeStyle = "rgba(236,204,130,.34)"; g.lineWidth = 2.5;
      for (let k = -4; k <= 4; k++) { g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.sin(k * 0.19) * s, -Math.cos(k * 0.19) * s); g.stroke(); }
      for (const r of [0.55, 0.78, 1]) { g.beginPath(); g.arc(0, 0, s * r, -Math.PI / 2 - 0.77, -Math.PI / 2 + 0.77); g.stroke(); }
      g.restore();
    };
    if (wide) { fan(S * 0.62, cy, Math.PI / 2, S * 0.36); fan(W - S * 0.62, cy, -Math.PI / 2, S * 0.36); }
    else { fan(cx, S * 0.92, Math.PI, S * 0.4); fan(cx, H - S * 0.92, 0, S * 0.4); }
  }));
};

export const carpetTex = () => tex(cv(512, 512, (g) => {
  // art-deco scallops, like an old hotel card room
  g.fillStyle = "#16070b"; g.fillRect(0, 0, 512, 512);
  const R = 64;
  for (let row = -1; row <= 17; row++) for (let col = -1; col <= 4; col++) {
    const x = col * 128 + (row % 2 ? 64 : 0), y = row * 32 + 32;
    g.save(); g.beginPath(); g.arc(x, y, R, 0, TAU); g.clip();
    g.fillStyle = "#1d090e"; g.fillRect(x - R, y - R, R * 2, R * 2);
    [[R - 2, "#6d4a26", 2.5], [R * 0.76, "#34101a", 9], [R * 0.52, "#4a301c", 2], [R * 0.32, "#0d2327", 10]].forEach(([r, c, w]) => { g.beginPath(); g.arc(x, y, r, 0, TAU); g.strokeStyle = c; g.lineWidth = w; g.stroke(); });
    g.restore();
  }
  for (let i = 0; i < 16000; i++) { g.fillStyle = rnd() > 0.5 ? "rgba(255,220,180,.05)" : "rgba(0,0,0,.16)"; g.fillRect(rnd() * 512, rnd() * 512, 2, 2); }
}), { repeat: [9, 9] });

export const woodTex = (dark = false, repeat = [1, 1]) => tex(cv(512, 256, (g) => {
  g.fillStyle = dark ? "#2c150c" : "#6b2f17"; g.fillRect(0, 0, 512, 256);
  for (let i = 0; i < 150; i++) {
    const y = rnd() * 256, a = rnd() * 9;
    g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(170, y + a, 340, y - a, 512, y);
    g.strokeStyle = rnd() > 0.45 ? `rgba(20,6,2,${0.12 + rnd() * 0.3})` : `rgba(255,176,110,${0.04 + rnd() * 0.12})`; g.lineWidth = 0.6 + rnd() * 2.4; g.stroke();
  }
}), { repeat });

export const cityTex = () => tex(cv(256, 512, (g) => {
  const sky = g.createLinearGradient(0, 0, 0, 512);
  sky.addColorStop(0, "#060a1c"); sky.addColorStop(0.6, "#1b2250"); sky.addColorStop(1, "#5a3560");
  g.fillStyle = sky; g.fillRect(0, 0, 256, 512);
  for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(255,255,255,${rnd() * 0.7})`; g.fillRect(rnd() * 256, rnd() * 220, 1.4, 1.4); }
  g.fillStyle = "#f7e9c4"; g.beginPath(); g.arc(196, 92, 20, 0, TAU); g.fill();
  for (const [shade, base] of [["#141a38", 250], ["#0b0f22", 330]]) for (let x = -10; x < 256; ) {
    const w = 26 + rnd() * 34, top = base + rnd() * 110;
    g.fillStyle = shade; g.fillRect(x, top, w, 512 - top);
    for (let wy = top + 8; wy < 505; wy += 11) for (let wx = x + 5; wx < x + w - 6; wx += 9) if (rnd() > 0.52) { g.fillStyle = ["#ffd98a", "#ffb35c", "#bfe3ff"][Math.floor(rnd() * 3)]; g.globalAlpha = 0.35 + rnd() * 0.65; g.fillRect(wx, wy, 4, 6); g.globalAlpha = 1; }
    x += w + 2;
  }
}));

export const cardTex = () => tex(cv(256, 360, (g) => {
  g.fillStyle = "#f8f3e6"; g.fillRect(0, 0, 256, 360);
  const bg = g.createLinearGradient(0, 0, 256, 360); bg.addColorStop(0, "#b01f30"); bg.addColorStop(1, "#6d0d1a");
  g.fillStyle = bg; g.beginPath(); g.roundRect(16, 16, 224, 328, 12); g.fill();
  g.save(); g.clip(); g.strokeStyle = "rgba(240,205,120,.55)"; g.lineWidth = 2;
  for (let i = -360; i < 620; i += 26) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i + 360, 360); g.moveTo(i + 360, 0); g.lineTo(i, 360); g.stroke(); }
  g.restore();
  g.strokeStyle = "#f0cd78"; g.lineWidth = 4; g.beginPath(); g.roundRect(26, 26, 204, 308, 8); g.stroke();
  g.fillStyle = "#7d1220"; g.beginPath(); g.arc(128, 180, 50, 0, TAU); g.fill(); g.stroke();
  g.fillStyle = "#f0cd78"; g.font = "64px serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("♠", 128, 184);
}));

export const stripeTex = () => tex(cv(64, 256, (g) => { for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? "#17181c" : "#ece8dd"; g.fillRect(0, i * 32, 64, 32); } }));

export const glowTex = (rgb) => tex(cv(128, 128, (g) => { const r = g.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, `rgba(${rgb},.9)`); r.addColorStop(0.35, `rgba(${rgb},.28)`); r.addColorStop(1, `rgba(${rgb},0)`); g.fillStyle = r; g.fillRect(0, 0, 128, 128); }));

export const puckTex = () => tex(cv(256, 256, (g) => {
  g.fillStyle = "#f6f0df"; g.fillRect(0, 0, 256, 256);
  g.strokeStyle = "#c69a45"; g.lineWidth = 12; g.beginPath(); g.arc(128, 128, 108, 0, TAU); g.stroke();
  g.fillStyle = "#1b1512"; g.font = '700 132px "Barlow Condensed", sans-serif'; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("D", 128, 136);
}));

// Painted faces, one per mood. Drawn on transparent so the lacquer shows through.
export const MOODS = ["calm", "turn", "happy", "sad", "asleep", "cool", "blink", "smug"];
// Faces for heads without skin: a slit visor for the knight, a pixel screen for the robot.
const maskFace = (g, mood, style) => {
  const open = { calm: 1, turn: 1.3, happy: 1, sad: 0.8, asleep: 0.16, blink: 0.16, cool: 0.5, smug: 0.6 }[mood], bot = style === "bot", c = bot ? "#6fe9ff" : "#ffc56b";
  g.shadowColor = c; g.shadowBlur = 16; g.strokeStyle = g.fillStyle = c; g.lineWidth = 11; g.lineCap = "round";
  for (const s of [-1, 1]) {
    g.save(); g.translate(128 + s * 46, 112);
    if (mood === "happy") { g.beginPath(); g.arc(0, 10, 22, Math.PI * 1.12, Math.PI * 1.88); g.stroke(); g.stroke(); }
    else { const w = bot ? 20 : 27, h = (bot ? 26 : 10) * open; g.rotate(mood === "sad" ? s * 0.3 : 0); for (let k = 0; k < 2; k++) { g.beginPath(); g.roundRect(-w, -h, w * 2, h * 2, bot ? 9 : 5); g.fill(); } }
    g.restore();
  }
  if (bot) { const y = { happy: 20, smug: 12, cool: 8, sad: -16, turn: 0 }[mood] ?? 5; g.lineWidth = 8; g.beginPath(); g.moveTo(98, 184 - y / 2); g.quadraticCurveTo(128, 184 + y, 158, 184 - y / 2); g.stroke(); }
};
export const faceTex = (mood, style) => tex(cv(256, 256, (g) => {
  if (style) return maskFace(g, mood, style);
  const ink = "#1a100c";
  g.lineCap = "round"; g.lineJoin = "round";
  const eye = (x, open = 1, look = 0) => {
    g.fillStyle = "#fffaf0"; g.beginPath(); g.ellipse(x, 112, 27, 33 * open, 0, 0, TAU); g.fill();
    g.fillStyle = ink; g.beginPath(); g.ellipse(x + look, 116, 14, 18 * open, 0, 0, TAU); g.fill();
    g.fillStyle = "#fff"; g.beginPath(); g.arc(x + look + 5, 109, 5, 0, TAU); g.fill();
  };
  const line = (w, pts) => { g.strokeStyle = ink; g.lineWidth = w; g.beginPath(); g.moveTo(pts[0], pts[1]); g.quadraticCurveTo(pts[2], pts[3], pts[4], pts[5]); g.stroke(); };
  const brows = (inner, outer) => { line(9, [58, outer, 78, (inner + outer) / 2 - 5, 104, inner]); line(9, [198, outer, 178, (inner + outer) / 2 - 5, 152, inner]); };
  if (mood === "asleep" || mood === "blink") { line(8, [58, 114, 82, 132, 106, 114]); line(8, [150, 114, 174, 132, 198, 114]); }
  else if (mood === "cool") {
    g.fillStyle = ink; g.beginPath(); g.roundRect(44, 86, 76, 48, [8, 8, 26, 26]); g.roundRect(136, 86, 76, 48, [8, 8, 26, 26]); g.fill();
    line(8, [30, 92, 128, 84, 226, 92]); g.fillStyle = "rgba(255,255,255,.35)"; g.fillRect(56, 94, 22, 7); g.fillRect(148, 94, 22, 7);
  } else if (mood === "smug") { eye(84, 0.62, 6); eye(172, 0.62, 6); brows(64, 66); }
  else { eye(84, mood === "turn" ? 1.14 : 1); eye(172, mood === "turn" ? 1.14 : 1); }
  if (mood === "calm") { brows(62, 70); line(8, [104, 178, 128, 186, 152, 178]); }
  if (mood === "blink") line(8, [104, 178, 128, 186, 152, 178]);
  if (mood === "turn") { brows(54, 60); g.fillStyle = ink; g.beginPath(); g.ellipse(128, 184, 13, 11, 0, 0, TAU); g.fill(); }
  if (mood === "happy") { brows(58, 64); g.fillStyle = "#5e1420"; g.beginPath(); g.moveTo(88, 166); g.quadraticCurveTo(128, 232, 168, 166); g.closePath(); g.fill(); g.fillStyle = "#fffaf0"; g.fillRect(100, 167, 56, 10); }
  if (mood === "sad") { brows(56, 78); line(9, [98, 196, 128, 166, 158, 196]); g.fillStyle = "#8fd3ff"; g.beginPath(); g.ellipse(202, 158, 8, 13, 0, 0, TAU); g.fill(); }
  if (mood === "asleep") { g.fillStyle = ink; g.beginPath(); g.ellipse(128, 184, 9, 11, 0, 0, TAU); g.fill(); }
  if (mood === "cool" || mood === "smug") line(9, [98, 180, 134, 200, 164, 170]);
}));
