// Table outline maths and swept shapes.
import * as T from "three";

// Points around a capsule, starting at the near edge and running clockwise from above.
export function outline(a, b, n = 180) {
  const r = Math.min(a, b), dx = a - r, dz = b - r, raw = [];
  const arc = (cx, cz, from) => { for (let k = 0; k <= 40; k++) { const t = from + (k / 40) * (Math.PI / 2); raw.push([cx + Math.cos(t) * r, cz + Math.sin(t) * r, Math.cos(t), Math.sin(t)]); } };
  arc(-dx, dz, Math.PI / 2); arc(-dx, -dz, Math.PI); arc(dx, -dz, Math.PI * 1.5); arc(dx, dz, 0);
  raw.unshift([0, dz + r, 0, 1]); raw.push([0, dz + r, 0, 1]);
  const len = [0];
  for (let i = 1; i < raw.length; i++) len.push(len[i - 1] + Math.hypot(raw[i][0] - raw[i - 1][0], raw[i][1] - raw[i - 1][1]));
  const total = len.at(-1);
  const at = (t) => {
    const d = (((t % 1) + 1) % 1) * total;
    let i = 1; while (i < len.length - 1 && len[i] < d) i++;
    const k = len[i] === len[i - 1] ? 0 : (d - len[i - 1]) / (len[i] - len[i - 1]), p = raw[i - 1], q = raw[i];
    const nx = p[2] + (q[2] - p[2]) * k, nz = p[3] + (q[3] - p[3]) * k, m = Math.hypot(nx, nz) || 1;
    return { x: p[0] + (q[0] - p[0]) * k, z: p[1] + (q[1] - p[1]) * k, nx: nx / m, nz: nz / m };
  };
  return { at, total, pts: Array.from({ length: n }, (_, i) => at(i / n)) };
}

// Pull a profile (outward, up) along the outline.
export function sweep(o, profile, uScale = 1) {
  const n = o.pts.length, m = profile.length, pos = [], uv = [], idx = [];
  let L = 0; const vl = profile.map((p, i) => (L += i ? Math.hypot(p[0] - profile[i - 1][0], p[1] - profile[i - 1][1]) : 0));
  for (let i = 0; i <= n; i++) {
    const p = o.pts[i % n];
    profile.forEach(([out, y], j) => { pos.push(p.x + p.nx * out, y, p.z + p.nz * out); uv.push((i / n) * o.total * uScale, vl[j] / (L || 1)); });
  }
  for (let i = 0; i < n; i++) for (let j = 0; j < m - 1; j++) { const a = i * m + j, b = a + m; idx.push(a, a + 1, b, b, a + 1, b + 1); }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new T.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  const N = g.attributes.normal; // join the two ends so no seam shows
  for (let j = 0; j < m; j++) { const e = n * m + j, v = [N.getX(j) + N.getX(e), N.getY(j) + N.getY(e), N.getZ(j) + N.getZ(e)], l = Math.hypot(...v) || 1; N.setXYZ(j, v[0] / l, v[1] / l, v[2] / l); N.setXYZ(e, v[0] / l, v[1] / l, v[2] / l); }
  return g;
}

export function flatShape(o, out, y, a, b) {
  const s = new T.Shape(o.pts.map((p) => new T.Vector2(p.x + p.nx * out, -(p.z + p.nz * out))));
  const g = new T.ShapeGeometry(s); g.rotateX(-Math.PI / 2); g.translate(0, y, 0);
  const p = g.attributes.position, uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / (2 * a) + 0.5, 0.5 - p.getZ(i) / (2 * b));
  return g;
}

export const lathe = (pts, seg = 28) => new T.LatheGeometry(pts.map(([x, y]) => new T.Vector2(x, y)), seg);
export function roundRect(w, h, r) {
  const s = new T.Shape(), x = -w / 2, y = -h / 2;
  s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r); s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r); s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y);
  return s;
}
