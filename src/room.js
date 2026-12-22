// The private card room: bar, windows over the city, curtains, chandelier, carpet, table.
import * as T from "three";
import { carpetTex, woodTex, cityTex, glowTex, feltTex, rnd } from "./textures.js";
import { outline, sweep, flatShape, lathe, roundRect } from "./geo.js";

const std = (o) => new T.MeshStandardMaterial(o);
export const gold = std({ color: "#eab04a", metalness: 0.85, roughness: 0.28, emissive: "#6b3f08", emissiveIntensity: 0.55 });
export const brass = std({ color: "#c08f3c", metalness: 1, roughness: 0.32, side: T.DoubleSide });
const FLOOR = -1.05, BACK = -4.3;

// A little light box for reflections on brass, lacquer and glass.
export function envMap(renderer) {
  const s = new T.Scene(), box = new T.BoxGeometry();
  const add = (c, i, p, k) => { const m = new T.Mesh(box, new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(i), side: T.DoubleSide })); m.position.set(...p); m.scale.set(...k); s.add(m); };
  add("#1a0d08", 1, [0, 0, 0], [12, 8, 12]);
  add("#ffdca8", 9, [0, 3.6, 0], [3.4, 0.1, 3.4]);
  add("#ffb45e", 4, [0, 1.2, -5.6], [5, 1.6, 0.1]);
  add("#5b7cff", 2.2, [-5.6, 1.5, -1], [0.1, 2.6, 3]);
  add("#ff8f66", 1.6, [5.6, 1, 1], [0.1, 2, 3]);
  add("#ffe9cf", 2, [0, 2, 5.6], [4, 0.8, 0.1]);
  const p = new T.PMREMGenerator(renderer), t = p.fromScene(s, 0.03).texture;
  p.dispose();
  return t;
}

export function buildRoom() {
  const g = new T.Group();
  const add = (geo, mat, x = 0, y = 0, z = 0, ry = 0) => { const m = new T.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.y = ry; g.add(m); return m; };
  const floor = add(new T.PlaneGeometry(22, 22).rotateX(-Math.PI / 2), std({ map: carpetTex(), roughness: 0.95 }), 0, FLOOR, 0);
  floor.receiveShadow = true;

  const walnut = std({ map: woodTex(true, [1.4, 1]), roughness: 0.42 });
  const panelM = std({ map: woodTex(false, [0.8, 0.8]), roughness: 0.38 });
  const velvet = std({ color: "#6b1023", roughness: 0.86, side: T.DoubleSide });
  const wall = (x, z, ry, w) => {
    const h = new T.Group(); h.position.set(x, 0, z); h.rotation.y = ry; g.add(h);
    const put = (geo, mat, px, py, pz) => { const m = new T.Mesh(geo, mat); m.position.set(px, py, pz); h.add(m); return m; };
    put(new T.PlaneGeometry(w, 5), walnut, 0, 1.45, 0);
    put(new T.BoxGeometry(w, 0.05, 0.07), brass, 0, 0.02, 0.03);
    put(new T.BoxGeometry(w, 0.16, 0.08), walnut, 0, FLOOR + 0.08, 0.04);
    return { put };
  };
  const curtain = (() => {
    const c = new T.PlaneGeometry(0.62, 3.6, 40, 1), p = c.attributes.position;
    for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin(p.getX(i) * 58) * 0.045);
    c.computeVertexNormals(); return c;
  })();
  const city = new T.MeshBasicMaterial({ map: cityTex() });
  const windowOn = (w, x) => {
    const s = new T.Shape(); s.moveTo(-0.5, -0.75); s.lineTo(0.5, -0.75); s.lineTo(0.5, 1.2); s.absarc(0, 1.2, 0.5, 0, Math.PI); s.lineTo(-0.5, -0.75);
    const pane = new T.ShapeGeometry(s, 20), p = pane.attributes.position, uv = pane.attributes.uv;
    for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) + 0.5, (p.getY(i) + 0.75) / 2.45);
    w.put(pane, city, x, 0.3, 0.02);
    const o = new T.Shape(s.getPoints(20).map((v) => v.clone().multiplyScalar(1.1)));
    o.holes.push(new T.Path(s.getPoints(20)));
    w.put(new T.ExtrudeGeometry(o, { depth: 0.07, bevelEnabled: false }), brass, x, 0.3, 0.01);
    for (const y of [-0.1, 0.6, 1.2]) w.put(new T.BoxGeometry(1, 0.022, 0.03), brass, x, 0.3 + y, 0.04);
    w.put(new T.BoxGeometry(0.022, 2.4, 0.03), brass, x, 0.75, 0.04);
    for (const s2 of [-1, 1]) w.put(curtain, velvet, x + s2 * 0.76, 0.72, 0.14);
  };

  const back = wall(0, BACK, 0, 9);
  windowOn(back, -2.55); windowOn(back, 2.55);
  // backlit bar in the middle
  const glowing = new T.MeshBasicMaterial({ color: "#ffb254" });
  back.put(new T.PlaneGeometry(2.3, 1.95), glowing, 0, 0.95, 0.03);
  const shade = new T.MeshBasicMaterial({ map: glowTex("40,12,0"), transparent: true });
  back.put(new T.PlaneGeometry(3.6, 3.2), shade, 0, 2, 0.035);
  for (const x of [-1.22, 1.22]) {
    back.put(new T.CylinderGeometry(0.11, 0.11, 3.4, 10), panelM, x, 0.7, 0.12);
    for (const y of [-0.05, 2.05]) back.put(new T.CylinderGeometry(0.15, 0.15, 0.09, 20), brass, x, y, 0.12);
  }
  back.put(new T.BoxGeometry(2.8, 0.2, 0.34), panelM, 0, 2.1, 0.12);
  back.put(new T.BoxGeometry(2.84, 0.035, 0.38), brass, 0, 2.0, 0.12);
  back.put(new T.BoxGeometry(2.5, 1.1, 0.7), panelM, 0, FLOOR + 0.55, 0.4);
  back.put(new T.BoxGeometry(2.64, 0.06, 0.84), std({ color: "#1b1411", roughness: 0.12, metalness: 0.2 }), 0, 0.08, 0.4);
  back.put(new T.BoxGeometry(2.66, 0.022, 0.86), brass, 0, 0.04, 0.4);
  const bottle = lathe([[0, 0], [0.052, 0], [0.056, 0.02], [0.056, 0.2], [0.02, 0.27], [0.02, 0.35], [0.026, 0.36], [0, 0.365]], 12);
  const bottles = new T.InstancedMesh(bottle, std({ roughness: 0.12, metalness: 0.1, transparent: true, opacity: 0.86, emissive: "#5a2606", emissiveIntensity: 0.5 }), 42);
  const M = new T.Matrix4(), tint = ["#7a2c12", "#1f6a4a", "#c98a2b", "#54132a", "#d9c7a0", "#214a78"];
  for (let i = 0; i < 42; i++) {
    const row = Math.floor(i / 14), k = 0.82 + rnd() * 0.42;
    M.makeScale(k, k, k).setPosition(-0.98 + (i % 14) * 0.151, 0.3 + row * 0.55, BACK + 0.14);
    bottles.setMatrixAt(i, M); bottles.setColorAt(i, new T.Color(tint[Math.floor(rnd() * 6)]));
  }
  g.add(bottles);
  for (const y of [0.29, 0.84, 1.39]) back.put(new T.BoxGeometry(2.24, 0.03, 0.24), brass, 0, y, 0.13);

  for (const s of [-1, 1]) { const w = wall(s * 4.4, -0.2, -s * Math.PI / 2, 9); windowOn(w, -s * -1.6); windowOn(w, -s * 1.4); }

  // sconces with a soft halo
  const halo = new T.SpriteMaterial({ map: glowTex("255,178,92"), blending: T.AdditiveBlending, depthWrite: false, transparent: true });
  const lampM = new T.MeshBasicMaterial({ color: "#ffe3b0" });
  for (const x of [-1.62, 1.62, -3.55, 3.55]) {
    add(new T.CapsuleGeometry(0.05, 0.16, 6, 12), lampM, x, 1.02, BACK + 0.16);
    add(new T.CylinderGeometry(0.075, 0.05, 0.06, 16), brass, x, 0.88, BACK + 0.16);
    const h = new T.Sprite(halo); h.position.set(x, 1.02, BACK + 0.5); h.scale.setScalar(1.25); g.add(h);
  }

  // chandelier
  const ch = new T.Group(); ch.position.set(0, 1.95, -2.75); g.add(ch);
  const crystal = new T.InstancedMesh(new T.OctahedronGeometry(0.035), new T.MeshStandardMaterial({ color: "#fff3d8", roughness: 0.05, metalness: 0.3, emissive: "#ffc36b", emissiveIntensity: 0.55 }), 132);
  let n = 0;
  for (const [r, y, c] of [[0.62, 0, 40], [0.62, -0.09, 40], [0.4, 0.26, 28], [0.2, -0.2, 14], [0.09, -0.3, 10]]) for (let i = 0; i < c; i++) { const t = (i / c) * Math.PI * 2; M.makeScale(0.8, 1.7, 0.8).setPosition(Math.cos(t) * r, y - 0.05, Math.sin(t) * r); crystal.setMatrixAt(n++, M); }
  ch.add(crystal);
  for (const [r, y] of [[0.62, 0.03], [0.4, 0.3]]) { const ring = new T.Mesh(new T.TorusGeometry(r, 0.018, 8, 60).rotateX(Math.PI / 2), gold); ring.position.y = y; ch.add(ring); }
  const rod = new T.Mesh(new T.CylinderGeometry(0.015, 0.015, 2), gold); rod.position.y = 1.1; ch.add(rod);
  const h = new T.Sprite(halo); h.scale.setScalar(3); ch.add(h);
  return g;
}

export function buildTable(a, b, wide) {
  const g = new T.Group(), o = outline(a, b);
  const add = (geo, mat, cast) => { const m = new T.Mesh(geo, mat); m.receiveShadow = true; m.castShadow = !!cast; g.add(m); };
  add(flatShape(o, 0.02, 0, a, b), std({ map: feltTex(a, b, wide), roughness: 0.93, envMapIntensity: 0.25 }));
  add(sweep(o, [[0, 0], [0.004, 0.026], [0.024, 0.032], [0.034, 0.026]]), brass);
  add(sweep(o, [[0.034, 0.024], [0.14, 0.03]], 1.2), std({ map: woodTex(false, [1, 0.6]), roughness: 0.16, side: T.DoubleSide }));
  add(sweep(o, [[0.14, 0.03], [0.146, 0.044], [0.16, 0.044]]), brass);
  const pad = [];
  for (let i = 0; i <= 12; i++) { const t = Math.PI - (i / 12) * Math.PI * 1.12; pad.push([0.285 + Math.cos(t) * 0.13, 0.034 + Math.sin(t) * 0.078]); }
  add(sweep(o, pad), std({ color: "#3a1b14", roughness: 0.4, side: T.DoubleSide }), true);
  add(sweep(o, [[0.4, 0.01], [0.385, -0.02], [0.385, -0.05]]), brass);
  add(sweep(o, [[0.38, -0.05], [0.36, -0.2], [0.2, -0.3]], 1.2), std({ map: woodTex(true, [1, 1]), roughness: 0.25, side: T.DoubleSide }), true);
  add(sweep(o, [[-0.35, -0.2], [-0.42, FLOOR]], 1), std({ map: woodTex(true, [1, 1]), roughness: 0.4, side: T.DoubleSide }), true);
  // brass studs along the leather
  const M = new T.Matrix4(), count = Math.round(o.total / 0.085), studs = new T.InstancedMesh(new T.SphereGeometry(0.0095, 8, 6), gold, count);
  for (let i = 0; i < count; i++) { const p = o.at(i / count); M.makeTranslation(p.x + p.nx * 0.172, 0.052, p.z + p.nz * 0.172); studs.setMatrixAt(i, M); }
  g.add(studs);
  return { group: g, outline: o };
}
