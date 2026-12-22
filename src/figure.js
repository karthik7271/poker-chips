// The people at the table, with a throne for the richest and a cage for the poorest.
import * as T from "three";
import { faceTex, stripeTex, glowTex, MOODS } from "./textures.js";
import { lathe, roundRect } from "./geo.js";
import { gold } from "./room.js";
import { buildPerson } from "./cast.js";

let K;
function kit() {
  if (K) return K;
  const std = (o) => new T.MeshStandardMaterial(o);
  const extr = (s, depth, bevel = 0.012) => new T.ExtrudeGeometry(s, { depth, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 3, curveSegments: 16 });
  const face = new T.SphereGeometry(0.1385, 24, 18, Math.PI / 2 - 0.86, 1.72, Math.PI / 2 - 0.8, 1.6);
  const arch = (w, h) => { const s = new T.Shape(); s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); s.lineTo(w / 2, h - w / 2); s.absarc(0, h - w / 2, w / 2, 0, Math.PI); s.lineTo(-w / 2, 0); return s; };
  const throne = new T.Shape(); // stepped deco back
  [[-0.25, -0.1], [0.25, -0.1], [0.25, 0.56], [0.19, 0.56], [0.19, 0.68], [0.12, 0.68], [0.12, 0.78], [0.05, 0.78], [0, 0.88], [-0.05, 0.78], [-0.12, 0.78], [-0.12, 0.68], [-0.19, 0.68], [-0.19, 0.56], [-0.25, 0.56]].forEach(([x, y], i) => (i ? throne.lineTo(x, y) : throne.moveTo(x, y)));
  K = {
    face,
    chair: extr(arch(0.44, 0.5), 0.05, 0.025), leather: std({ color: "#5d1a1f", roughness: 0.42 }),
    throneBack: extr(throne, 0.05), cushion: extr(roundRect(0.36, 0.54, 0.08), 0.03, 0.02), velvet: std({ color: "#a30f2c", roughness: 0.7, side: T.DoubleSide }),
    arm: extr(roundRect(0.07, 0.07, 0.02), 0.3), knob: new T.SphereGeometry(0.043, 18, 14),
    crownBand: new T.CylinderGeometry(0.105, 0.098, 0.05, 32, 1, true), spike: new T.ConeGeometry(0.029, 0.088, 4), gem: new T.SphereGeometry(0.0155, 12, 10),
    ruby: std({ color: "#d1122f", roughness: 0.08, emissive: "#6d0312" }), sapphire: std({ color: "#1f5fe0", roughness: 0.08, emissive: "#0a1f66" }),
    cape: lathe([[0.19, -0.1], [0.185, 0], [0.15, 0.13], [0.112, 0.235]], 28), ermine: new T.TorusGeometry(0.108, 0.034, 12, 28).rotateX(Math.PI / 2), fur: std({ color: "#f8f2e4", roughness: 1 }),
    bar: new T.CylinderGeometry(0.0095, 0.0095, 0.78, 8), ring: new T.TorusGeometry(0.235, 0.0155, 8, 40).rotateX(Math.PI / 2), dome: new T.TorusGeometry(0.235, 0.0095, 6, 24, Math.PI),
    steel: std({ color: "#aab2bd", metalness: 1, roughness: 0.32 }), iron: std({ color: "#2c3037", metalness: 0.85, roughness: 0.42 }),
    ball: new T.SphereGeometry(0.068, 22, 16), link: new T.TorusGeometry(0.017, 0.0055, 6, 12), lock: extr(roundRect(0.075, 0.065, 0.012), 0.022, 0.005),
    cap: new T.CylinderGeometry(0.108, 0.122, 0.062, 28), stripes: std({ map: stripeTex(), roughness: 0.75 }),
    faces: Object.fromEntries(MOODS.map((m) => [m, new T.MeshStandardMaterial({ map: faceTex(m), transparent: true, roughness: 0.35, polygonOffset: true, polygonOffsetFactor: -1 })])),
    sun: new T.SpriteMaterial({ map: glowTex("255,196,84"), blending: T.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0.85 }),
    cold: new T.SpriteMaterial({ map: glowTex("110,160,255"), blending: T.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0.5 }),
  };
  return K;
}
const mesh = (geo, mat, x = 0, y = 0, z = 0, cast = true) => { const m = new T.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = cast; return m; };

function makeCrown() {
  const k = kit(), g = new T.Group(), band = mesh(k.crownBand, gold); band.material = gold.clone(); band.material.side = T.DoubleSide; g.add(band);
  for (let i = 0; i < 8; i++) {
    const t = (i / 8) * Math.PI * 2, x = Math.sin(t) * 0.1, z = Math.cos(t) * 0.1;
    g.add(mesh(k.spike, gold, x, 0.062, z), mesh(k.gem, gold, x, 0.112, z, false), mesh(k.gem, i % 2 ? k.ruby : k.sapphire, x * 1.05, 0, z * 1.05, false));
  }
  return g;
}
function makeThrone() {
  const k = kit(), g = new T.Group();
  g.add(mesh(k.throneBack, gold, 0, 0, -0.25), mesh(k.cushion, k.velvet, 0, 0.26, -0.185));
  for (const s of [-1, 1]) { g.add(mesh(k.arm, gold, s * 0.235, 0.07, -0.2), mesh(k.knob, gold, s * 0.235, 0.09, 0.12), mesh(k.knob, gold, s * 0.24, 0.62, -0.22)); }
  g.add(mesh(k.knob, k.ruby, 0, 0.7, -0.19));
  return g;
}
function makeCage() {
  const k = kit(), g = new T.Group();
  for (let i = 0; i < 12; i++) { const t = ((i + 0.5) / 12) * Math.PI * 2; g.add(mesh(k.bar, k.steel, Math.sin(t) * 0.235, 0.27, Math.cos(t) * 0.235)); }
  for (const y of [-0.11, 0.23, 0.66]) { const r = mesh(k.ring, k.steel, 0, y); g.add(r); }
  for (let i = 0; i < 4; i++) { const d = mesh(k.dome, k.steel, 0, 0.66); d.scale.y = 0.55; d.rotation.y = (i * Math.PI) / 4; g.add(d); }
  g.add(mesh(k.knob, k.steel, 0, 0.8), mesh(k.lock, gold, 0, 0.215, 0.24));
  return g;
}
function makeBall() {
  const k = kit(), g = new T.Group(); g.add(mesh(k.ball, k.iron, 0.2, -0.0, 0.34));
  for (let i = 0; i < 6; i++) { const l = mesh(k.link, k.steel, 0.16 - i * 0.024, -0.03 + Math.abs(i - 3) * 0.006, 0.31 - i * 0.024, false); l.rotation.set(i % 2 ? 1.5 : 0, i, 0); g.add(l); }
  return g;
}

const facesFor = (style) => { const k = kit(); return style ? ((k.styled ||= {})[style] ||= Object.fromEntries(MOODS.map((m) => [m, new T.MeshStandardMaterial({ map: faceTex(m, style), transparent: true, roughness: 0.35, polygonOffset: true, polygonOffsetFactor: -2 })]))) : k.faces; };
export class Figure {
  constructor(hue, me, look = 0) {
    this.me = me; this.look = look;
    const k = kit(), p = (this.p = buildPerson(look, hue, me));
    this.root = new T.Group();
    this.person = new T.Group(); this.root.add(this.person);
    this.neck = new T.Group(); this.neck.position.y = 0.385;
    this.faces = facesFor(p.eyes); this.face = mesh(k.face, this.faces.calm, 0, 0, 0, false);
    this.neck.add(p.head, this.face);
    this.person.add(p.body, p.arms, this.neck);
    this.plain = { chest: p.chest.material, sleeves: p.sleeves.material };
    this.chair = mesh(k.chair, k.leather, 0, -0.1, -0.24); this.root.add(this.chair);
    this.tilt = me ? -0.12 : -0.24; this.role = null; this.mood = "calm"; this.phase = Math.random() * 9; this.hop = 0;
  }
  setMood(m) { this.mood = m; this.face.material = this.faces[m]; }
  // props drop in or lift away; `tween` is the world's animator, or null to snap
  setRole(role, tween) {
    if (role === this.role) return;
    const k = kit(), old = this.role; this.role = role;
    const away = (o, y) => { if (!o) return; if (!tween) return void o.removeFromParent(); const y0 = o.position.y; tween(700, 0, (e) => { o.position.y = y0 + (y - y0) * e * e; }, () => o.removeFromParent()); };
    const drop = (o, from, dur, delay, bounce) => {
      const y1 = o.position.y; if (!tween) return; o.position.y = y1 + from;
      tween(dur, delay, (e) => { const f = bounce ? 1 - Math.abs(Math.cos(e * Math.PI * 1.5)) * Math.pow(1 - e, 1.4) : 1 - Math.pow(1 - e, 3); o.position.y = y1 + from * (1 - f); });
    };
    if (old === "king") { away(this.crown, 2.4); away(this.throne, -1.5); this.cape.removeFromParent(); this.sun.removeFromParent(); }
    if (old === "jail") { away(this.cage, 2.8); this.ball.removeFromParent(); this.cap.removeFromParent(); this.cold.removeFromParent(); }
    this.p.chest.material = role === "jail" ? k.stripes : this.plain.chest;
    this.p.sleeves.material = role === "jail" ? k.stripes : this.plain.sleeves;
    this.p.hat.visible = this.p.cape.visible = !role; // hats make way for a crown or a prison cap
    this.chair.visible = role !== "king" && !this.me;
    if (role === "king") {
      this.throne = makeThrone(); this.root.add(this.throne); drop(this.throne, -1.3, 900, 100);
      this.crown = makeCrown(); this.crown.position.y = this.p.crownY; this.crown.scale.setScalar(this.p.crownS); this.crown.rotation.z = -0.07; this.neck.add(this.crown); drop(this.crown, 1.5, 900, 800, true);
      this.cape = new T.Group(); this.cape.add(mesh(k.cape, k.velvet), mesh(k.ermine, k.fur, 0, 0.245)); this.cape.children[0].scale.set(1, 1, 1); this.person.add(this.cape);
      this.sun = new T.Sprite(k.sun); this.sun.position.set(0, 0.4, -0.34); this.sun.scale.setScalar(1.7); this.root.add(this.sun);
    }
    if (role === "jail") {
      this.cage = makeCage(); this.cage.scale.set(1.14, 1.06, 1.14); this.root.add(this.cage); drop(this.cage, 2.6, 900, 250, true);
      this.ball = makeBall(); this.root.add(this.ball);
      this.cap = mesh(k.cap, k.stripes, 0, this.p.crownY - 0.005); this.cap.scale.setScalar(this.p.crownS * 1.1); this.cap.rotation.x = -0.12; this.neck.add(this.cap);
      this.cold = new T.Sprite(k.cold); this.cold.position.set(0, 0.3, -0.3); this.cold.scale.setScalar(1.3); this.root.add(this.cold);
    }
  }
  tick(t, turn, asleep) {
    const s = t / 1000 + this.phase;
    this.neck.rotation.z = asleep ? 0.24 : Math.sin(s * 0.9) * 0.035;
    this.neck.rotation.x = this.tilt + (asleep ? 0.3 : turn ? 0.06 + Math.sin(s * 5) * 0.05 : Math.sin(s * 0.7) * 0.03);
    this.p.arms.rotation.x = -(this.cheer || 0) * 1.9 + (turn ? Math.max(0, Math.sin(s * 9)) * 0.05 : 0);
    this.person.scale.y = 1 + Math.sin(s * 1.7) * 0.008;
    this.person.position.y = turn ? Math.abs(Math.sin(s * 2.6)) * 0.03 : 0;
    if (this.role === "jail" && !asleep) this.neck.rotation.y = Math.sin(s * 0.6) * 0.32;
    else this.neck.rotation.y = 0;
    if (this.mood === "calm" || this.mood === "blink") this.face.material = this.faces[s % 4.3 < 0.13 ? "blink" : "calm"];
  }
  dispose() { this.root.removeFromParent(); }
}
