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
export const MOODS = ["calm", "turn", "happy", "sad", "asleep", "cool", "blink", "smug", "drowsy"];

function heroFace(g, mood, style) {
  const X = 128, shut = mood === "asleep" || mood === "blink";
  const open = { calm: 1, turn: 1.24, happy: 1.05, sad: 0.9, asleep: 0.12, blink: 0.12, cool: 0.56, smug: 0.68, drowsy: 0.45 }[mood] ?? 1;
  g.lineCap = "round"; g.lineJoin = "round";

  if (style === "iron") {
    // faceplate panel seams & mouth slit
    g.strokeStyle = "rgba(52,24,8,.62)"; g.lineWidth = 5;
    for (const s of [-1, 1]) {
      g.beginPath(); g.moveTo(X + s * 88, 72); g.lineTo(X + s * 74, 156); g.lineTo(X + s * 42, 186); g.stroke();
    }
    g.strokeStyle = "#2b160c"; g.lineWidth = 7;
    const my = mood === "happy" ? -4 : mood === "sad" ? 5 : 0;
    g.beginPath(); g.moveTo(X - 44, 186 + my); g.lineTo(X - 24, 178); g.lineTo(X + 24, 178); g.lineTo(X + 44, 186 + my); g.stroke();
    // glowing HUD visor slits
    g.save();
    g.shadowColor = "#00e5ff"; g.shadowBlur = shut ? 6 : 20;
    for (const s of [-1, 1]) {
      const k = mood === "smug" && s < 0 ? 0.62 : 1, h = Math.max(2.5, 10.5 * open * k);
      g.save(); g.translate(X + s * 46, 108); g.rotate(s * (mood === "sad" ? 0.18 : -0.1));
      g.fillStyle = shut ? "rgba(110,235,255,.55)" : "#e4fdff";
      g.strokeStyle = "#39dfff"; g.lineWidth = 3;
      g.beginPath();
      g.moveTo(-27, -h * 0.75); g.lineTo(27, -h); g.lineTo(24, h * 0.85); g.lineTo(-24, h * 0.65); g.closePath();
      g.fill(); if (!shut) g.stroke();
      g.restore();
    }
    g.restore();
    return;
  }

  if (style === "spidey") {
    // web lines radiating across the red mask
    g.save();
    g.strokeStyle = "rgba(24,5,8,.36)"; g.lineWidth = 2.6;
    const cy = 118;
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * TAU;
      g.beginPath(); g.moveTo(X, cy); g.lineTo(X + Math.cos(a) * 175, cy + Math.sin(a) * 175); g.stroke();
    }
    for (const r of [38, 72, 108, 144]) {
      g.beginPath();
      for (let i = 0; i < 12; i++) {
        const a0 = (i / 12) * TAU, a1 = ((i + 1) / 12) * TAU, am = (a0 + a1) / 2;
        const x0 = X + Math.cos(a0) * r, y0 = cy + Math.sin(a0) * r;
        const x1 = X + Math.cos(a1) * r, y1 = cy + Math.sin(a1) * r;
        if (!i) g.moveTo(x0, y0);
        g.quadraticCurveTo(X + Math.cos(am) * r * 0.88, cy + Math.sin(am) * r * 0.88, x1, y1);
      }
      g.stroke();
    }
    g.restore();
    // mechanical black-and-white expressive Spider-Man lenses
    for (const s of [-1, 1]) {
      const k = mood === "smug" ? (s > 0 ? 1.08 : 0.62) : open;
      g.save(); g.translate(X + s * 48, 112); g.scale(s * 1.16, 1.16);
      if (mood === "sad") g.rotate(0.2);
      g.fillStyle = "#101217";
      g.beginPath();
      g.moveTo(-31, 11);
      g.quadraticCurveTo(-18, -33 * Math.max(0.5, k), 35, -35 * Math.max(0.5, k));
      g.quadraticCurveTo(37, 27 * Math.max(0.45, k), -4, 25 * Math.max(0.42, k));
      g.quadraticCurveTo(-24, 22 * Math.max(0.42, k), -31, 11);
      g.closePath(); g.fill();
      if (!shut) {
        const inset = mood === "cool" || (mood === "smug" && s < 0) ? 0.56 : mood === "turn" ? 0.8 : 0.72;
        g.save(); g.scale(inset, inset);
        g.fillStyle = "#f7fbff";
        g.beginPath();
        g.moveTo(-29, 10);
        g.quadraticCurveTo(-16, -31, 33, -33);
        if (mood === "happy") { g.quadraticCurveTo(30, 14, 0, 10); g.quadraticCurveTo(-18, 8, -29, 10); }
        else { g.quadraticCurveTo(34, 25, -4, 23); g.quadraticCurveTo(-22, 20, -29, 10); }
        g.closePath(); g.fill();
        g.restore();
      } else {
        g.strokeStyle = "#eef6ff"; g.lineWidth = 3.5;
        g.beginPath(); g.moveTo(-20, 4); g.quadraticCurveTo(4, -6, 24, -8); g.stroke();
      }
      g.restore();
    }
    return;
  }

  if (style === "hulk") {
    const ink = "#161e12";
    for (const s of [-1, 1]) {
      const x = X + s * 44;
      if (shut) {
        g.strokeStyle = ink; g.lineWidth = 8.5;
        g.beginPath(); g.moveTo(x - 24, 114); g.quadraticCurveTo(x, 128, x + 24, 114); g.stroke();
      } else {
        g.fillStyle = "#f4ffe8"; g.beginPath(); g.ellipse(x, 114, 25, 24 * Math.min(1.15, open), 0, 0, TAU); g.fill();
        g.fillStyle = "#2b7a1b"; g.beginPath(); g.arc(x + s * -2, 116, 13, 0, TAU); g.fill();
        g.fillStyle = ink; g.beginPath(); g.arc(x + s * -2, 116, 7.5, 0, TAU); g.fill();
        g.fillStyle = "#fff"; g.beginPath(); g.arc(x + 3, 110, 4, 0, TAU); g.fill();
      }
      // heavy angry V-brows
      g.strokeStyle = ink; g.lineWidth = 11;
      g.beginPath(); g.moveTo(X + s * 14, mood === "sad" ? 84 : 94); g.lineTo(X + s * 76, mood === "sad" ? 96 : 74); g.stroke();
    }
    // clenched gamma grimace
    g.strokeStyle = ink; g.lineWidth = 7;
    if (mood === "sad") {
      g.beginPath(); g.moveTo(92, 198); g.quadraticCurveTo(X, 172, 164, 198); g.stroke();
    } else {
      g.fillStyle = "#fffef5";
      g.beginPath(); g.roundRect(84, 168, 88, mood === "happy" || mood === "turn" ? 30 : 23, 8); g.fill(); g.stroke();
      g.lineWidth = 3.2;
      g.beginPath(); g.moveTo(88, 180); g.lineTo(168, 180);
      for (const tx of [104, 120, 136, 152]) { g.moveTo(tx, 169); g.lineTo(tx, 191); }
      g.stroke();
    }
    return;
  }

  if (style === "pool") {
    g.strokeStyle = "rgba(35,4,8,.28)"; g.lineWidth = 2.5;
    g.beginPath(); g.moveTo(X, 8); g.lineTo(X, 248); g.stroke();
    for (const s of [-1, 1]) {
      const hi = mood === "smug" && s > 0, lo = mood === "smug" && s < 0;
      g.save(); g.translate(X + s * 46, 114 + (hi ? -5 : lo ? 3 : 0)); g.rotate(-s * 0.13);
      g.fillStyle = "#14151a";
      g.beginPath(); g.ellipse(0, 0, 31, hi ? 49 : lo ? 39 : 45, 0, 0, TAU); g.fill();
      g.fillStyle = "#ffffff"; g.strokeStyle = "#ffffff";
      if (shut) {
        g.lineWidth = 5; g.beginPath(); g.moveTo(-14, 2); g.lineTo(14, -2); g.stroke();
      } else if (mood === "happy") {
        g.lineWidth = 6.5; g.beginPath(); g.arc(0, 6, 14, Math.PI * 1.12, Math.PI * 1.88); g.stroke();
      } else {
        const rx = mood === "turn" ? 15 : lo ? 14 : 11.5;
        const ry = mood === "turn" ? 17 : hi ? 16 : lo ? 5.5 : 13 * open;
        g.beginPath(); g.ellipse(0, 2, rx, Math.max(3.5, ry), 0, 0, TAU); g.fill();
      }
      g.restore();
    }
    if (mood === "sad") { g.fillStyle = "#8fd3ff"; g.beginPath(); g.ellipse(202, 162, 7, 12, 0, 0, TAU); g.fill(); }
    return;
  }

  if (style === "panther") {
    // silver vibranium habit trim
    g.strokeStyle = "rgba(210,220,238,.36)"; g.lineWidth = 3;
    for (const s of [-1, 1]) {
      g.beginPath(); g.moveTo(X + s * 14, 34); g.lineTo(X + s * 56, 68); g.lineTo(X + s * 92, 60); g.stroke();
      g.beginPath(); g.moveTo(X + s * 22, 148); g.lineTo(X + s * 54, 198); g.lineTo(X + s * 28, 228); g.stroke();
    }
    g.beginPath(); g.moveTo(X - 10, 74); g.lineTo(X, 138); g.lineTo(X + 10, 74); g.stroke();
    g.save();
    g.shadowColor = "#a855f7"; g.shadowBlur = 12;
    for (const s of [-1, 1]) {
      const k = mood === "smug" && s < 0 ? 0.6 : open;
      g.save(); g.translate(X + s * 45, 110); g.scale(s, 1);
      g.fillStyle = shut ? "rgba(220,210,255,.45)" : "#f5f7ff";
      const h = Math.max(2.5, 11 * k);
      g.beginPath();
      g.moveTo(-25, 6); g.lineTo(-4, -h); g.lineTo(27, -h * 1.15); g.lineTo(14, h * 0.85); g.closePath();
      g.fill();
      g.restore();
    }
    g.restore();
    return;
  }

  if (style === "wolvie") {
    // black mask eye frames sweeping toward cowl fins
    for (const s of [-1, 1]) {
      const k = mood === "smug" && s < 0 ? 0.62 : open;
      g.save(); g.translate(X + s * 46, 102); g.scale(s, 1);
      g.fillStyle = "#14161e";
      g.beginPath(); g.moveTo(-34, 14); g.lineTo(-10, -24); g.lineTo(48, -36); g.lineTo(36, 20); g.closePath(); g.fill();
      g.fillStyle = "#f7fbff";
      const h = Math.max(2.2, 11.5 * k);
      g.beginPath(); g.moveTo(-24, 9); g.lineTo(-6, -h); g.lineTo(26, -h * 1.25); g.lineTo(18, h * 0.78); g.closePath(); g.fill();
      g.restore();
    }
    // stubble + mouth on lower tan jaw
    g.fillStyle = "rgba(62,38,22,.2)";
    g.beginPath(); g.roundRect(54, 152, 148, 78, 22); g.fill();
    g.strokeStyle = "#1a100c"; g.fillStyle = "#1a100c"; g.lineWidth = 8;
    if (mood === "happy" || mood === "turn") {
      g.fillStyle = "#ffffff"; g.beginPath(); g.roundRect(92, 170, 72, 24, 8); g.fill(); g.stroke();
      g.lineWidth = 3; g.beginPath(); g.moveTo(96, 182); g.lineTo(160, 182); g.stroke();
    } else if (mood === "smug" || mood === "cool") {
      g.beginPath(); g.moveTo(96, 184); g.quadraticCurveTo(132, 194, 164, 170); g.stroke();
    } else if (mood === "sad") {
      g.beginPath(); g.moveTo(98, 194); g.quadraticCurveTo(128, 174, 158, 194); g.stroke();
    } else {
      g.beginPath(); g.moveTo(98, 184); g.quadraticCurveTo(128, 178, 158, 182); g.stroke();
    }
    return;
  }

  if (style === "groot") {
    // subtle carved bark lines
    g.strokeStyle = "rgba(54,32,14,.32)"; g.lineWidth = 3.5;
    for (const x of [36, 68, 126, 188, 222]) {
      g.beginPath(); g.moveTo(x, 14); g.quadraticCurveTo(x + (x % 2 ? 7 : -7), 128, x, 242); g.stroke();
    }
    for (const x of [82, 174]) {
      if (shut) {
        g.strokeStyle = "#231409"; g.lineWidth = 8;
        g.beginPath(); g.moveTo(x - 22, 112); g.quadraticCurveTo(x, 126, x + 22, 112); g.stroke();
      } else {
        const r = mood === "turn" ? 25 : 22, ry = r * Math.min(1.12, Math.max(0.5, open));
        g.fillStyle = "#180f09"; g.beginPath(); g.ellipse(x, 112, r, ry, 0, 0, TAU); g.fill();
        g.strokeStyle = "#3d2614"; g.lineWidth = 3; g.stroke();
        g.fillStyle = "#fffaf0"; g.beginPath(); g.arc(x + 7, 104, 6.5, 0, TAU); g.fill();
        g.beginPath(); g.arc(x - 7, 118, 3, 0, TAU); g.fill();
      }
    }
    g.strokeStyle = "#261509"; g.fillStyle = "#261509"; g.lineWidth = 7.5;
    if (mood === "happy") {
      g.beginPath(); g.moveTo(92, 172); g.quadraticCurveTo(X, 214, 164, 172); g.stroke();
    } else if (mood === "turn") {
      g.beginPath(); g.ellipse(X, 184, 11, 13, 0, 0, TAU); g.fill();
    } else if (mood === "sad") {
      g.beginPath(); g.moveTo(100, 194); g.quadraticCurveTo(X, 172, 156, 194); g.stroke();
    } else {
      g.beginPath(); g.moveTo(100, 176); g.quadraticCurveTo(X, 194, 156, 176); g.stroke();
    }
    return;
  }

  if (style === "doom") {
    // riveted Latverian iron mask plates, menacing eye slits & vertical mouth grille
    g.strokeStyle = "rgba(38,44,54,.65)"; g.lineWidth = 4.5;
    for (const s of [-1, 1]) {
      g.beginPath(); g.moveTo(X + s * 18, 56); g.lineTo(X + s * 88, 76); g.lineTo(X + s * 78, 176); g.lineTo(X + s * 46, 212); g.stroke();
      for (const [rx, ry] of [[82, 88], [76, 132], [70, 172], [38, 62]]) {
        g.fillStyle = "#485260"; g.beginPath(); g.arc(X + s * rx, ry, 4.2, 0, TAU); g.fill();
      }
      // recessed dark iron eye sockets with cold piercing Doom eyes
      g.save(); g.translate(X + s * 44, 108); g.rotate(-s * 0.12);
      g.fillStyle = "#14181f"; g.beginPath(); g.roundRect(-27, -14, 54, 28, 7); g.fill();
      if (!shut) {
        const h = Math.max(3, 8.5 * open * (mood === "smug" && s < 0 ? 0.65 : 1));
        g.fillStyle = "#fff6dc"; g.beginPath(); g.ellipse(0, 1, 15, h, 0, 0, TAU); g.fill();
        g.fillStyle = "#4a3319"; g.beginPath(); g.arc(s * -1, 1, 5.5, 0, TAU); g.fill();
        g.fillStyle = "#fff"; g.beginPath(); g.arc(2, -1, 2.2, 0, TAU); g.fill();
      }
      g.restore();
    }
    // nose ridge & mouth grille
    g.strokeStyle = "rgba(44,50,60,.6)"; g.lineWidth = 4;
    g.beginPath(); g.moveTo(X - 9, 108); g.lineTo(X - 14, 152); g.lineTo(X + 14, 152); g.lineTo(X + 9, 108); g.stroke();
    g.fillStyle = "#181d24"; g.beginPath(); g.roundRect(84, 168, 88, 36, 7); g.fill();
    g.strokeStyle = "#9da8b8"; g.lineWidth = 5;
    for (const gx of [98, 113, 128, 143, 158]) { g.beginPath(); g.moveTo(gx, 172); g.lineTo(gx, 200); g.stroke(); }
    return;
  }

  if (style === "sentry") {
    // Golden Guardian: radiant golden-glowing eyes & heroic expression
    const ink = "#23170b";
    g.save();
    g.shadowColor = "#ffd84d"; g.shadowBlur = shut ? 4 : 18;
    for (const s of [-1, 1]) {
      const x = X + s * 44;
      if (shut) {
        g.strokeStyle = "#c9961a"; g.lineWidth = 7;
        g.beginPath(); g.moveTo(x - 22, 114); g.quadraticCurveTo(x, 126, x + 22, 114); g.stroke();
      } else {
        const k = mood === "smug" && s < 0 ? 0.68 : open;
        g.fillStyle = "#fffdf0"; g.beginPath(); g.ellipse(x, 112, 24, 23 * Math.min(1.15, k), 0, 0, TAU); g.fill();
        g.fillStyle = "#ffcf33"; g.beginPath(); g.arc(x, 113, 13, 0, TAU); g.fill();
        g.fillStyle = "#fffbe6"; g.beginPath(); g.arc(x, 113, 6.5, 0, TAU); g.fill();
      }
    }
    g.restore();
    g.strokeStyle = "#8c6210"; g.lineWidth = 9;
    for (const s of [-1, 1]) {
      g.beginPath(); g.moveTo(X + s * 18, mood === "sad" ? 82 : 76); g.lineTo(X + s * 72, mood === "sad" ? 92 : 70); g.stroke();
    }
    g.strokeStyle = ink; g.lineWidth = 8;
    if (mood === "happy") { g.beginPath(); g.moveTo(96, 174); g.quadraticCurveTo(X, 204, 160, 174); g.stroke(); }
    else if (mood === "sad") { g.beginPath(); g.moveTo(98, 194); g.quadraticCurveTo(X, 172, 158, 194); g.stroke(); }
    else { g.beginPath(); g.moveTo(100, 180); g.quadraticCurveTo(X + 8, 190, 158, 174); g.stroke(); }
    return;
  }

  if (style === "venom") {
    // huge jagged white symbiote eyes + fanged jaws & curling red tongue
    for (const s of [-1, 1]) {
      const k = shut ? 0.18 : Math.max(0.55, open);
      g.save(); g.translate(X + s * 48, 92); g.scale(s, 1);
      g.fillStyle = "#f5f9ff";
      g.beginPath();
      g.moveTo(-34, 24);
      g.quadraticCurveTo(-18, -14 * k, 10, -24 * k);
      g.lineTo(16, -36 * k); g.lineTo(24, -26 * k); g.lineTo(42, -46 * k);
      g.quadraticCurveTo(44, 14 * k, 6, 24 * k);
      g.quadraticCurveTo(-16, 28 * k, -34, 24);
      g.closePath(); g.fill();
      g.restore();
    }
    // fanged symbiote grin
    const mh = mood === "happy" || mood === "turn" ? 42 : 30;
    g.fillStyle = "#45091a";
    g.beginPath();
    g.moveTo(46, 154); g.quadraticCurveTo(X, 172 - mh * 0.2, 210, 154);
    g.quadraticCurveTo(X, 176 + mh * 1.45, 46, 154);
    g.closePath(); g.fill();
    // razor white fangs
    g.fillStyle = "#f7fafc";
    for (let i = -4; i <= 4; i++) {
      const fx = X + i * 16, ty = 158 + (16 - i * i) * 0.35, by = 174 + mh * 0.72 - i * i * 0.6;
      g.beginPath(); g.moveTo(fx - 6, ty); g.lineTo(fx + 6, ty); g.lineTo(fx, ty + 16); g.closePath(); g.fill();
      if (Math.abs(i) < 4) { g.beginPath(); g.moveTo(fx - 5, by + 11); g.lineTo(fx + 5, by + 11); g.lineTo(fx, by - 3); g.closePath(); g.fill(); }
    }
    // curling symbiote tongue
    if (mood !== "sad") {
      g.strokeStyle = "#eb3b6a"; g.lineWidth = 14;
      g.beginPath(); g.moveTo(X - 4, 182); g.quadraticCurveTo(X + 18, 224, X + 42, 232); g.stroke();
      g.strokeStyle = "#ff7aa0"; g.lineWidth = 4;
      g.beginPath(); g.moveTo(X - 2, 184); g.quadraticCurveTo(X + 18, 221, X + 38, 229); g.stroke();
    }
    return;
  }

  if (style === "wanda") {
    const ink = "#1e0c12";
    g.save();
    g.shadowColor = "#ff1e4d"; g.shadowBlur = shut ? 4 : 16;
    for (const s of [-1, 1]) {
      const x = X + s * 44;
      // smoky crimson eyeshadow
      g.fillStyle = "rgba(120,12,34,.45)"; g.beginPath(); g.ellipse(x, 110, 30, 24, -s * 0.12, 0, TAU); g.fill();
      if (shut) {
        g.strokeStyle = ink; g.lineWidth = 7.5;
        g.beginPath(); g.moveTo(x - 24, 114); g.quadraticCurveTo(x, 126, x + 24, 114); g.stroke();
      } else {
        const k = mood === "smug" && s < 0 ? 0.72 : open;
        g.fillStyle = "#fff8fa"; g.beginPath(); g.ellipse(x, 112, 24, 24 * Math.min(1.12, k), 0, 0, TAU); g.fill();
        g.fillStyle = "#ff1f4b"; g.beginPath(); g.arc(x + (mood === "smug" ? 3 : 0), 113, 13, 0, TAU); g.fill();
        g.fillStyle = "#4d0414"; g.beginPath(); g.arc(x + (mood === "smug" ? 3 : 0), 113, 6, 0, TAU); g.fill();
        g.fillStyle = "#fff"; g.beginPath(); g.arc(x + 5, 107, 4, 0, TAU); g.fill();
      }
    }
    g.restore();
    // arched brows & scarlet lips
    g.strokeStyle = "#4a1712"; g.lineWidth = 7.5;
    for (const s of [-1, 1]) { g.beginPath(); g.moveTo(X + s * 20, 78); g.quadraticCurveTo(X + s * 48, 64, X + s * 74, 76); g.stroke(); }
    g.strokeStyle = "#b8142c"; g.lineWidth = 8.5;
    if (mood === "happy") { g.beginPath(); g.moveTo(96, 174); g.quadraticCurveTo(X, 204, 160, 174); g.stroke(); }
    else if (mood === "sad") { g.beginPath(); g.moveTo(100, 192); g.quadraticCurveTo(X, 172, 156, 192); g.stroke(); }
    else { g.beginPath(); g.moveTo(100, 178); g.quadraticCurveTo(X + 10, 192, 158, 172); g.stroke(); }
    return;
  }

  if (style === "skull") {
    // Ghost Rider blazing bone skull: hollow dark sockets with hellfire embers, nasal cavity & teeth
    g.fillStyle = "rgba(70,45,20,.22)";
    for (const s of [-1, 1]) { g.beginPath(); g.ellipse(X + s * 86, 168, 24, 34, s * 0.3, 0, TAU); g.fill(); }
    for (const s of [-1, 1]) {
      const x = X + s * 45;
      g.fillStyle = "#160d08";
      g.beginPath(); g.ellipse(x, 108, 30, 27, -s * 0.18, 0, TAU); g.fill();
      if (!shut) {
        g.save(); g.shadowColor = "#ff6a00"; g.shadowBlur = 16;
        g.fillStyle = "#ff8800"; g.beginPath(); g.arc(x, 110, 10 * Math.min(1.2, open), 0, TAU); g.fill();
        g.fillStyle = "#fff3a8"; g.beginPath(); g.arc(x, 110, 5, 0, TAU); g.fill();
        g.restore();
      }
    }
    // skeletal nose cavity
    g.fillStyle = "#160d08";
    g.beginPath(); g.moveTo(X, 128); g.lineTo(X - 14, 156); g.lineTo(X - 3, 152); g.lineTo(X, 158); g.lineTo(X + 3, 152); g.lineTo(X + 14, 156); g.closePath(); g.fill();
    // skull teeth grin
    g.fillStyle = "#160d08"; g.beginPath(); g.roundRect(72, 172, 112, 34, 10); g.fill();
    g.fillStyle = "#f7f0de";
    for (let k = 0; k < 6; k++) {
      g.beginPath(); g.roundRect(77 + k * 17, 175, 14, 13, 3); g.fill();
      g.beginPath(); g.roundRect(77 + k * 17, 190, 14, 13, 3); g.fill();
    }
    return;
  }

  if (style === "moon") {
    // shadowed hood top, white mummy bandage wraps below & glowing white crescent eyes
    g.fillStyle = "#dedad0";
    g.beginPath(); g.moveTo(0, 146); g.quadraticCurveTo(X, 130, 256, 146); g.lineTo(256, 256); g.lineTo(0, 256); g.closePath(); g.fill();
    g.strokeStyle = "rgba(110,104,94,.45)"; g.lineWidth = 3.5;
    for (const [y0, y1] of [[156, 174], [182, 166], [202, 218], [228, 212]]) { g.beginPath(); g.moveTo(14, y0); g.lineTo(242, y1); g.stroke(); }
    g.save();
    g.shadowColor = "#d8f0ff"; g.shadowBlur = 18;
    for (const s of [-1, 1]) {
      const k = mood === "smug" && s < 0 ? 0.6 : open;
      g.save(); g.translate(X + s * 45, 104); g.scale(s, 1);
      g.fillStyle = shut ? "rgba(235,245,255,.45)" : "#ffffff";
      const h = Math.max(2.5, 13 * k);
      g.beginPath(); g.moveTo(-26, 8); g.quadraticCurveTo(-4, -h * 1.15, 28, -h * 1.2); g.quadraticCurveTo(16, h * 0.9, -26, 8); g.closePath(); g.fill();
      g.restore();
    }
    g.restore();
    return;
  }

  if (style === "dd") {
    // Daredevil crimson mask lenses + stubbled lower jaw
    g.strokeStyle = "rgba(45,4,8,.45)"; g.lineWidth = 3.5;
    for (const s of [-1, 1]) {
      const k = mood === "smug" && s < 0 ? 0.68 : open;
      g.save(); g.translate(X + s * 45, 104); g.scale(s, 1);
      g.fillStyle = "#4d070e";
      g.beginPath(); g.moveTo(-26, 8); g.lineTo(-6, -15 * k); g.lineTo(28, -18 * k); g.lineTo(18, 12 * k); g.closePath(); g.fill();
      if (!shut) {
        g.fillStyle = "#ff3b4e";
        g.beginPath(); g.moveTo(-21, 6); g.lineTo(-5, -10 * k); g.lineTo(22, -13 * k); g.lineTo(14, 8 * k); g.closePath(); g.fill();
        g.fillStyle = "rgba(255,220,225,.55)"; g.fillRect(-6, -8 * k, 14, 4);
      }
      g.restore();
    }
    g.fillStyle = "rgba(70,42,24,.18)"; g.beginPath(); g.roundRect(54, 152, 148, 78, 22); g.fill();
    g.strokeStyle = "#1a100c"; g.lineWidth = 8;
    if (mood === "happy") { g.beginPath(); g.moveTo(96, 174); g.quadraticCurveTo(X, 204, 160, 174); g.stroke(); }
    else if (mood === "sad") { g.beginPath(); g.moveTo(98, 194); g.quadraticCurveTo(X, 174, 158, 194); g.stroke(); }
    else { g.beginPath(); g.moveTo(98, 182); g.quadraticCurveTo(X + 10, 194, 160, 172); g.stroke(); }
    return;
  }

  if (style === "cyclops") {
    // 3D ruby-quartz visor sits over the eyes; draw expressive mouth on uncovered lower jaw
    const ink = "#1a100c";
    g.strokeStyle = ink; g.fillStyle = ink; g.lineWidth = 8;
    if (mood === "happy") {
      g.fillStyle = "#ffffff"; g.beginPath(); g.roundRect(92, 170, 72, 24, 8); g.fill(); g.stroke();
    } else if (mood === "turn") {
      g.beginPath(); g.ellipse(X, 184, 12, 10, 0, 0, TAU); g.fill();
    } else if (mood === "sad") {
      g.beginPath(); g.moveTo(98, 196); g.quadraticCurveTo(X, 172, 158, 196); g.stroke();
    } else if (mood === "smug" || mood === "cool") {
      g.beginPath(); g.moveTo(98, 182); g.quadraticCurveTo(X + 10, 194, 160, 172); g.stroke();
    } else {
      g.beginPath(); g.moveTo(100, 180); g.quadraticCurveTo(X, 188, 156, 180); g.stroke();
    }
    return;
  }

  if (style === "galactus") {
    // cosmic square eye apertures & stern Devourer expression
    g.save();
    g.shadowColor = "#5ee7ff"; g.shadowBlur = 16;
    for (const s of [-1, 1]) {
      const x = X + s * 45, h = shut ? 3 : Math.max(5, 13 * open);
      g.fillStyle = "#1c1330"; g.beginPath(); g.roundRect(x - 26, 90, 52, 34, 5); g.fill();
      g.fillStyle = "#e4fbff"; g.beginPath(); g.roundRect(x - 20, 107 - h, 40, h * 2, 3); g.fill();
    }
    g.restore();
    g.strokeStyle = "#2b1938"; g.lineWidth = 8.5;
    if (mood === "happy") { g.beginPath(); g.moveTo(96, 178); g.quadraticCurveTo(X, 198, 160, 178); g.stroke(); }
    else { g.beginPath(); g.moveTo(94, 188); g.quadraticCurveTo(X, 176, 162, 188); g.stroke(); }
    return;
  }

  if (style === "surfer") {
    // sleek chrome contours + pure luminous silver-white cosmic eyes
    g.strokeStyle = "rgba(85,105,130,.5)"; g.lineWidth = 5;
    for (const s of [-1, 1]) { g.beginPath(); g.moveTo(X + s * 18, 78); g.quadraticCurveTo(X + s * 48, 70, X + s * 76, 80); g.stroke(); }
    g.save();
    g.shadowColor = "#bfefff"; g.shadowBlur = 14;
    for (const s of [-1, 1]) {
      const x = X + s * 44, h = shut ? 2.5 : Math.max(4, 12 * open);
      g.fillStyle = "#ffffff"; g.beginPath(); g.ellipse(x, 110, 22, h, -s * 0.08, 0, TAU); g.fill();
    }
    g.restore();
    g.strokeStyle = "rgba(70,88,112,.7)"; g.lineWidth = 7;
    if (mood === "happy") { g.beginPath(); g.moveTo(100, 176); g.quadraticCurveTo(X, 196, 156, 176); g.stroke(); }
    else if (mood === "sad") { g.beginPath(); g.moveTo(102, 192); g.quadraticCurveTo(X, 176, 154, 192); g.stroke(); }
    else { g.beginPath(); g.moveTo(102, 180); g.quadraticCurveTo(X, 186, 154, 180); g.stroke(); }
    return;
  }

  if (style === "rocket") {
    // dark raccoon bandit eye mask + mischievous bright amber eyes + white brow dashes
    g.fillStyle = "#1c1716";
    for (const s of [-1, 1]) {
      g.beginPath(); g.ellipse(X + s * 52, 108, 44, 34, s * 0.2, 0, TAU); g.fill();
    }
    g.strokeStyle = "#f2ece4"; g.lineWidth = 7;
    for (const s of [-1, 1]) {
      g.beginPath(); g.moveTo(X + s * 18, 68); g.quadraticCurveTo(X + s * 48, 56, X + s * 80, 66); g.stroke();
      const x = X + s * 46;
      if (shut) {
        g.strokeStyle = "#d9c8b4"; g.lineWidth = 6;
        g.beginPath(); g.moveTo(x - 18, 108); g.quadraticCurveTo(x, 118, x + 18, 108); g.stroke();
      } else {
        const k = mood === "smug" && s < 0 ? 0.7 : open;
        g.fillStyle = "#fff8eb"; g.beginPath(); g.ellipse(x, 106, 19, 20 * Math.min(1.15, k), 0, 0, TAU); g.fill();
        g.fillStyle = "#c96a16"; g.beginPath(); g.arc(x + (mood === "smug" ? 3 : 0), 107, 11, 0, TAU); g.fill();
        g.fillStyle = "#140e0c"; g.beginPath(); g.arc(x + (mood === "smug" ? 3 : 0), 107, 5.5, 0, TAU); g.fill();
        g.fillStyle = "#fff"; g.beginPath(); g.arc(x + 4, 102, 3.5, 0, TAU); g.fill();
      }
      g.strokeStyle = "#f2ece4"; g.lineWidth = 7;
    }
    return;
  }

  if (style === "magneto") {
    // stern silver-white brows & piercing Master of Magnetism gaze beneath his helmet
    const ink = "#1a100c";
    for (const s of [-1, 1]) {
      const x = X + s * 42;
      if (shut) {
        g.strokeStyle = ink; g.lineWidth = 7.5;
        g.beginPath(); g.moveTo(x - 20, 114); g.quadraticCurveTo(x, 126, x + 20, 114); g.stroke();
      } else {
        const k = mood === "smug" && s < 0 ? 0.72 : open;
        g.fillStyle = "#fffaf4"; g.beginPath(); g.ellipse(x, 114, 21, 22 * Math.min(1.12, k), 0, 0, TAU); g.fill();
        g.fillStyle = "#486888"; g.beginPath(); g.arc(x + 2, 115, 11, 0, TAU); g.fill();
        g.fillStyle = ink; g.beginPath(); g.arc(x + 2, 115, 5.5, 0, TAU); g.fill();
        g.fillStyle = "#fff"; g.beginPath(); g.arc(x + 5, 110, 3.5, 0, TAU); g.fill();
      }
      g.strokeStyle = "#eef3fa"; g.lineWidth = 9;
      g.beginPath(); g.moveTo(X + s * 16, 88); g.lineTo(X + s * 66, 78); g.stroke();
    }
    g.strokeStyle = ink; g.lineWidth = 8;
    if (mood === "happy") { g.beginPath(); g.moveTo(98, 178); g.quadraticCurveTo(X, 200, 158, 178); g.stroke(); }
    else { g.beginPath(); g.moveTo(98, 188); g.quadraticCurveTo(X, 176, 158, 186); g.stroke(); }
  }
}

export const faceTex = (mood, style) => tex(cv(256, 256, (g) => {
  if (style) return heroFace(g, mood, style);
  const ink = "#1a100c";
  g.lineCap = "round"; g.lineJoin = "round";
  const eye = (x, open = 1, look = 0) => {
    g.fillStyle = "#fffaf0"; g.beginPath(); g.ellipse(x, 112, 27, 33 * open, 0, 0, TAU); g.fill();
    g.fillStyle = ink; g.beginPath(); g.ellipse(x + look, 116, 14, 18 * open, 0, 0, TAU); g.fill();
    g.fillStyle = "#fff"; g.beginPath(); g.arc(x + look + 5, 109, 5, 0, TAU); g.fill();
  };
  const line = (w, pts) => { g.strokeStyle = ink; g.lineWidth = w; g.beginPath(); g.moveTo(pts[0], pts[1]); g.quadraticCurveTo(pts[2], pts[3], pts[4], pts[5]); g.stroke(); };
  const brows = (inner, outer) => { line(9, [58, outer, 78, (inner + outer) / 2 - 5, 104, inner]); line(9, [198, outer, 178, (inner + outer) / 2 - 5, 152, inner]); };
  if (mood === "drowsy") { for (const x of [84, 172]) { eye(x, 0.42); line(9, [x - 28, 100, x, 92, x + 28, 100]); } line(8, [112, 184, 128, 178, 144, 184]); return; }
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
