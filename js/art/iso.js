/* Isometric box renderer. Models are lists of solids in tile units; z unit = TH px. */
(() => {
const A = G.art;
const HW = 32, HH = 16, ZH = 32;
A.HW = HW; A.HH = HH; A.ZH = ZH;
A.P = (x, y, z = 0) => [(x - y) * HW, (x + y) * HH - z * ZH];
A.unP = (sx, sy) => [(sx / HW + sy / HH) / 2, (sy / HH - sx / HW) / 2];

const cache = new Map();
A.shade = (hex, f) => {
  const k = hex + f; let v = cache.get(k); if (v) return v;
  const n = parseInt(hex.slice(1), 16);
  let r = n >> 16, g = (n >> 8) & 255, b = n & 255;
  if (f >= 0) { r += (255 - r) * f; g += (255 - g) * f; b += (255 - b) * f; }
  else { r *= 1 + f; g *= 1 + f; b *= 1 + f * 0.85; }
  v = '#' + ((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1);
  cache.set(k, v); return v;
};

A.poly = (c, pts, fill, stroke, lw = 1) => {
  c.beginPath(); pts.forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]))); c.closePath();
  if (fill) { c.fillStyle = fill; c.fill(); }
  if (stroke) { c.strokeStyle = stroke; c.lineWidth = lw; c.lineJoin = 'round'; c.stroke(); }
};
A.ellipse = (c, x, y, rx, ry, fill) => { c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); c.fillStyle = fill; c.fill(); };
A.diamond = (c, x, y, w, d, fill, stroke, z = 0) => A.poly(c, [A.P(x, y, z), A.P(x + w, y, z), A.P(x + w, y + d, z), A.P(x, y + d, z)], fill, stroke);

/* point on a face: u runs left->right on screen, v runs top->bottom (both 0..1) */
A.facePt = (b, face, u, v) => face === 'y'
  ? A.P(b.x + u * b.w, b.y + b.d, b.z + b.h * (1 - v))
  : A.P(b.x + b.w, b.y + (1 - u) * b.d, b.z + b.h * (1 - v));
const quad = (c, b, face, [u0, v0, u1, v1], fill, stroke) =>
  A.poly(c, [A.facePt(b, face, u0, v0), A.facePt(b, face, u1, v0), A.facePt(b, face, u1, v1), A.facePt(b, face, u0, v1)], fill, stroke);
A.faceQuad = quad;

/* text painted onto a face */
A.faceText = (c, b, face, u, v, text, size, color) => {
  const [x, y] = A.facePt(b, face, u, v);
  c.save(); c.translate(x, y);
  c.transform(1, face === 'y' ? 0.5 : -0.5, 0, 1, 0, 0);
  c.font = `700 ${size}px system-ui, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle';
  const max = (face === 'y' ? b.w : b.d) * HW * 0.92;
  c.fillStyle = color; c.fillText(text, 0, 0, max);
  c.restore();
};

const EDGE = 'rgba(62,40,28,.28)';
function drawSolid(c, s) {
  const { x, y, z, w, d, h } = s;
  if (s.t === 'cyl') {
    const [cx, cy] = A.P(x + w / 2, y + d / 2, z), [, ty] = A.P(x + w / 2, y + d / 2, z + h);
    const rx = w * HW * 0.9, ry = rx / 2, top = (s.taper ?? 1) * rx;
    const g = c.createLinearGradient(cx - rx, 0, cx + rx, 0);
    g.addColorStop(0, A.shade(s.c, 0.18)); g.addColorStop(1, A.shade(s.c, -0.28));
    c.beginPath(); c.moveTo(cx - rx, cy); c.ellipse(cx, cy, rx, ry, 0, Math.PI, 0, true);
    c.lineTo(cx + top, ty); c.lineTo(cx - top, ty); c.closePath(); c.fillStyle = g; c.fill();
    A.ellipse(c, cx, ty, top, top / 2, s.top || A.shade(s.c, 0.3));
    return;
  }
  if (s.t === 'blob') {
    const [cx, cy] = A.P(x + w / 2, y + d / 2, z + h / 2), r = w * HW * 0.95;
    const g = c.createRadialGradient(cx - r * 0.35, cy - r * 0.4, r * 0.1, cx, cy, r);
    g.addColorStop(0, A.shade(s.c, 0.3)); g.addColorStop(1, A.shade(s.c, -0.22));
    c.beginPath(); c.arc(cx, cy, r, 0, Math.PI * 2); c.fillStyle = g; c.fill();
    if (s.dots) { const rnd = G.seeded((s.seed || 7) + 1); for (let i = 0; i < 7; i++) A.ellipse(c, cx + (rnd() - 0.5) * r * 1.4, cy + (rnd() - 0.5) * r * 1.4, 2.4, 2.4, s.dots); }
    return;
  }
  if (s.t === 'roof') {
    const zz = z + h;
    if (s.axis === 'x') {
      const r0 = A.P(x, y + d / 2, zz), r1 = A.P(x + w, y + d / 2, zz);
      A.poly(c, [A.P(x, y, z), A.P(x + w, y, z), r1, r0], A.shade(s.c, -0.3), EDGE);
      A.poly(c, [A.P(x + w, y, z), A.P(x + w, y + d, z), r1], s.gable, EDGE);
      A.poly(c, [A.P(x, y + d, z), A.P(x + w, y + d, z), r1, r0], s.c, EDGE);
      c.strokeStyle = A.shade(s.c, -0.18); c.lineWidth = 1.2;
      for (let i = 1; i < 6; i++) {
        const t = i / 6, a = A.P(x, y + d - (d / 2) * t, z + h * t), b = A.P(x + w, y + d - (d / 2) * t, z + h * t);
        c.beginPath(); c.moveTo(...a); c.lineTo(...b); c.stroke();
      }
      c.strokeStyle = A.shade(s.c, 0.3); c.lineWidth = 3; c.beginPath(); c.moveTo(...r0); c.lineTo(...r1); c.stroke();
    } else {
      const r0 = A.P(x + w / 2, y, zz), r1 = A.P(x + w / 2, y + d, zz);
      A.poly(c, [A.P(x, y, z), A.P(x, y + d, z), r1, r0], A.shade(s.c, 0.08), EDGE);
      A.poly(c, [A.P(x, y + d, z), A.P(x + w, y + d, z), r1], s.gable, EDGE);
      A.poly(c, [A.P(x + w, y, z), A.P(x + w, y + d, z), r1, r0], A.shade(s.c, -0.15), EDGE);
      c.strokeStyle = A.shade(s.c, 0.3); c.lineWidth = 3; c.beginPath(); c.moveTo(...r0); c.lineTo(...r1); c.stroke();
    }
    return;
  }
  if (s.t === 'awn') { /* striped awning on the +y face */
    const n = Math.max(3, Math.round(w * 3));
    for (let i = 0; i < n; i++) {
      const a = x + (w * i) / n, b = x + (w * (i + 1)) / n, col = i % 2 ? '#fdf6e8' : s.c;
      A.poly(c, [A.P(a, y, z + h), A.P(b, y, z + h), A.P(b, y + d, z), A.P(a, y + d, z)], col);
      const p = A.P((a + b) / 2, y + d, z);
      c.beginPath(); c.arc(p[0], p[1], 4, 0, Math.PI); c.fillStyle = col; c.fill();
    }
    return;
  }
  const top = [A.P(x, y, z + h), A.P(x + w, y, z + h), A.P(x + w, y + d, z + h), A.P(x, y + d, z + h)];
  A.poly(c, [A.P(x, y + d, z), A.P(x + w, y + d, z), top[2], top[3]], s.left || A.shade(s.c, -0.08), EDGE);
  A.poly(c, [A.P(x + w, y + d, z), A.P(x + w, y, z), top[1], top[2]], s.right || A.shade(s.c, -0.26), EDGE);
  A.poly(c, top, s.top || A.shade(s.c, 0.16), EDGE);
  if (s.dec) for (const dc of s.dec) {
    if (dc.text) A.faceText(c, s, dc.face, dc.u, dc.v, dc.text, dc.size, dc.c);
    else quad(c, s, dc.face, dc.r, dc.c, dc.line === false ? null : EDGE);
  }
}

/* painter's order for solids: is a behind b? */
const E = 0.001;
const behind = (a, b) => {
  if (a.z + a.h <= b.z + E) return true;
  if (b.z + b.h <= a.z + E) return false;
  if (a.x + a.w <= b.x + E) return true;
  if (b.x + b.w <= a.x + E) return false;
  if (a.y + a.d <= b.y + E) return true;
  if (b.y + b.d <= a.y + E) return false;
  return a.x + a.y + a.z + (a.w + a.d + a.h) / 2 < b.x + b.y + b.z + (b.w + b.d + b.h) / 2;
};
A.topo = (list, isBehind) => {
  const out = [], mark = new Array(list.length).fill(0);
  const visit = (i) => {
    if (mark[i]) return; mark[i] = 1;
    for (let j = 0; j < list.length; j++) if (!mark[j] && isBehind(list[j], list[i]) && !isBehind(list[i], list[j])) visit(j);
    out.push(list[i]);
  };
  for (let i = 0; i < list.length; i++) visit(i);
  return out;
};
A.drawModel = (c, solids, ox = 0, oy = 0, oz = 0) => {
  const [px, py] = A.P(ox, oy, oz);
  c.save(); c.translate(px, py);
  for (const s of A.topo(solids, behind)) drawSolid(c, s);
  c.restore();
};

/* rotate solids by r quarter turns inside a W x D footprint. front (+y) -> +x -> -y -> -x */
A.rotate = (solids, r, W, D) => solids.map((s) => {
  if (!r) return s;
  const o = { ...s };
  if (r === 1) { o.x = s.y; o.y = W - s.x - s.w; o.w = s.d; o.d = s.w; }
  if (r === 2) { o.x = W - s.x - s.w; o.y = D - s.y - s.d; }
  if (r === 3) { o.x = D - s.y - s.d; o.y = s.x; o.w = s.d; o.d = s.w; }
  if (s.dec) {
    const map = [{ y: 'y', x: 'x' }, { y: 'x', x: null }, { y: null, x: null }, { y: null, x: 'y' }][r];
    o.dec = s.dec.filter((d) => map[d.face]).map((d) => ({ ...d, face: map[d.face] }));
  }
  return o;
});

/* pre-render a model once, then blit it (2x for crisp zoom) */
const sprites = new Map();
A.sprite = (key, build) => {
  let sp = sprites.get(key); if (sp) return sp;
  const solids = build();
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
  for (const s of solids) {
    for (const dx of [0, 1]) for (const dy of [0, 1]) for (const dz of [0, 1]) {
      const [px, py] = A.P(s.x + dx * s.w, s.y + dy * s.d, s.z + dz * s.h);
      x0 = Math.min(x0, px); y0 = Math.min(y0, py); x1 = Math.max(x1, px); y1 = Math.max(y1, py);
    }
    if (s.t === 'blob' || s.t === 'cyl') {
      const [px, py] = A.P(s.x + s.w / 2, s.y + s.d / 2, s.z + s.h / 2), r = s.w * HW;
      x0 = Math.min(x0, px - r); x1 = Math.max(x1, px + r); y0 = Math.min(y0, py - r - s.h * ZH / 2); y1 = Math.max(y1, py + r + s.h * ZH / 2);
    }
  }
  x0 -= 8; y0 -= 8; x1 += 8; y1 += 10;
  const cv = document.createElement('canvas');
  cv.width = Math.ceil((x1 - x0) * 2); cv.height = Math.ceil((y1 - y0) * 2);
  const c = cv.getContext('2d'); c.scale(2, 2); c.translate(-x0, -y0);
  A.drawModel(c, solids);
  sp = { cv, x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
  sprites.set(key, sp); return sp;
};
A.blit = (c, sp, x, y, z = 0) => { const [px, py] = A.P(x, y, z); c.drawImage(sp.cv, px + sp.x, py + sp.y, sp.w, sp.h); };
A.clearSprites = () => sprites.clear();
})();
