/* Isometric renderer: soft rounded solids, lit faces, ground shadows. Models are lists of solids in tile units; z unit = ZH px. */
(() => {
const A = G.art;
const HW = 32, HH = 16, ZH = 32, SS = 2.5;
A.HW = HW; A.HH = HH; A.ZH = ZH;
A.P = (x, y, z = 0) => [(x - y) * HW, (x + y) * HH - z * ZH];
A.unP = (sx, sy) => [(sx / HW + sy / HH) / 2, (sy / HH - sx / HW) / 2];

const cache = new Map();
A.shade = (hex, f) => {
  const k = hex + f; let v = cache.get(k); if (v) return v;
  const n = parseInt(hex.slice(1), 16);
  let r = n >> 16, g = (n >> 8) & 255, b = n & 255;
  if (f >= 0) { r += (255 - r) * f; g += (255 - g) * f; b += (255 - b) * f; }
  else { r *= 1 + f; g *= 1 + f * 1.05; b *= 1 + f * 0.8; }
  v = '#' + ((1 << 24) | (Math.round(r) << 16) | (Math.round(g) << 8) | Math.round(b)).toString(16).slice(1);
  cache.set(k, v); return v;
};

const path = (c, pts) => { c.beginPath(); pts.forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]))); c.closePath(); };
A.poly = (c, pts, fill, stroke, lw = 1) => {
  path(c, pts);
  if (fill) { c.fillStyle = fill; c.fill(); }
  if (stroke) { c.strokeStyle = stroke; c.lineWidth = lw; c.lineJoin = 'round'; c.stroke(); }
};
A.ellipse = (c, x, y, rx, ry, fill, rot = 0) => { c.beginPath(); c.ellipse(x, y, Math.max(0, rx), Math.max(0, ry), rot, 0, Math.PI * 2); c.fillStyle = fill; c.fill(); };
A.diamond = (c, x, y, w, d, fill, stroke, z = 0, lw = 1) => A.poly(c, [A.P(x, y, z), A.P(x + w, y, z), A.P(x + w, y + d, z), A.P(x, y + d, z)], fill, stroke, lw);
A.lin = (c, x0, y0, x1, y1, stops) => { const g = c.createLinearGradient(x0, y0, x1, y1); stops.forEach(([o, col]) => g.addColorStop(o, col)); return g; };
A.rad = (c, x, y, r, stops, r0 = 0) => { const g = c.createRadialGradient(x, y, r0, x, y, r); stops.forEach(([o, col]) => g.addColorStop(o, col)); return g; };
/* soft round shadow on the ground */
A.shadow = (c, x, y, rx, ry, a = 0.3) => {
  c.save(); c.translate(x, y); c.scale(1, ry / rx);
  c.beginPath(); c.arc(0, 0, rx, 0, 7); c.fillStyle = A.rad(c, 0, 0, rx, [[0, `rgba(40,30,20,${a})`], [0.6, `rgba(40,30,20,${a * 0.7})`], [1, 'rgba(40,30,20,0)']]); c.fill();
  c.restore();
};

/* point on a face: u runs left->right on screen, v runs top->bottom (both 0..1) */
A.facePt = (b, face, u, v) => face === 'y'
  ? A.P(b.x + u * b.w, b.y + b.d, b.z + b.h * (1 - v))
  : A.P(b.x + b.w, b.y + (1 - u) * b.d, b.z + b.h * (1 - v));
const quad = (c, b, face, [u0, v0, u1, v1], fill, stroke) =>
  A.poly(c, [A.facePt(b, face, u0, v0), A.facePt(b, face, u1, v0), A.facePt(b, face, u1, v1), A.facePt(b, face, u0, v1)], fill, stroke);
A.faceQuad = quad;
A.faceText = (c, b, face, u, v, text, size, color) => {
  const [x, y] = A.facePt(b, face, u, v);
  c.save(); c.translate(x, y);
  c.transform(1, face === 'y' ? 0.5 : -0.5, 0, 1, 0, 0);
  c.font = `800 ${size}px ui-rounded, system-ui, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle';
  const max = (face === 'y' ? b.w : b.d) * HW * 0.92;
  c.fillStyle = color; c.fillText(text, 0, 0, max);
  c.restore();
};

/* footprint outline of a rounded box, as [x, y, normalAngle] */
const outline = (x, y, w, d, r, from, to) => {
  const pts = [], corners = [[x + w - r, y + r, -90], [x + w - r, y + d - r, 0], [x + r, y + d - r, 90], [x + r, y + r, 180]];
  for (const [cx, cy, a0] of corners) for (let i = 0; i <= 4; i++) {
    const a = a0 + i * 22.5;
    if (from !== undefined && (a < from || a > to)) continue;
    pts.push([cx + r * Math.cos((a * Math.PI) / 180), cy + r * Math.sin((a * Math.PI) / 180), a]);
  }
  return pts;
};

const EDGE = 'rgba(70,42,24,.22)';
function drawBox(c, s) {
  const { x, y, z, w, d, h } = s;
  const r = s.sharp || h < 0.05 ? 0.001 : Math.min(s.r ?? 0.085, w * 0.45, d * 0.45);
  const top = outline(x, y, w, d, r).map(([px, py]) => A.P(px, py, z + h));
  const front = outline(x, y, w, d, r, -45, 135);
  const up = front.map(([px, py]) => A.P(px, py, z + h)), down = front.map(([px, py]) => A.P(px, py, z));
  const lx = up[up.length - 1][0], rx = up[0][0];
  const left = s.left || A.shade(s.c, -0.07), right = s.right || A.shade(s.c, -0.27);
  const mid = G.clamp((A.P(x + w, y + d)[0] - lx) / (rx - lx || 1), 0.05, 0.95);
  const blend = Math.min(0.08, r * 0.6);
  path(c, [...up, ...down.slice().reverse()]);
  c.fillStyle = A.lin(c, lx, 0, rx, 0, [[0, A.shade(left, 0.05)], [Math.max(0, mid - blend), left], [Math.min(1, mid + blend), right], [1, A.shade(right, -0.06)]]);
  c.fill();
  if (h > 0.12 && !s.flat) {
    const yb = A.P(x + w, y + d, z)[1];
    path(c, [...up, ...down.slice().reverse()]);
    c.fillStyle = A.lin(c, 0, yb - h * ZH, 0, yb, [[0, 'rgba(255,240,215,.10)'], [0.55, 'rgba(0,0,0,0)'], [1, 'rgba(50,25,10,.22)']]);
    c.fill();
  }
  const t = s.top || A.shade(s.c, 0.14);
  const [bx, by] = A.P(x, y, z + h), [fx, fy] = A.P(x + w, y + d, z + h);
  path(c, top);
  c.fillStyle = h < 0.05 || s.flat ? t : A.lin(c, bx, by, fx, fy + 1, [[0, A.shade(t, 0.12)], [1, A.shade(t, -0.04)]]);
  c.fill();
  if (h >= 0.05) {
    c.strokeStyle = EDGE; c.lineWidth = 0.8;
    path(c, top); c.stroke();
    c.beginPath(); down.forEach((p, i) => (i ? c.lineTo(...p) : c.moveTo(...p))); c.stroke();
    if (!s.flat) { c.strokeStyle = 'rgba(255,255,255,.34)'; c.lineWidth = 1.1; c.beginPath(); up.forEach((p, i) => (i ? c.lineTo(p[0], p[1] + 0.7) : c.moveTo(p[0], p[1] + 0.7))); c.stroke(); }
  }
  if (s.dec) for (const dc of s.dec) {
    if (dc.text) A.faceText(c, s, dc.face, dc.u, dc.v, dc.text, dc.size, dc.c);
    else quad(c, s, dc.face, dc.r, dc.c, dc.line === false ? null : EDGE);
  }
}

function drawLeaves(c, s) {
  const [cx, cy] = A.P(s.x + s.w / 2, s.y + s.d / 2, s.z + s.h / 2), r = s.w * HW * 0.92;
  const rnd = G.seeded((s.seed || 3) * 97 + Math.round(r * 13) + 5);
  c.beginPath(); c.arc(cx, cy + 2, r * 0.92, 0, 7); c.fillStyle = A.shade(s.c, -0.26); c.fill();
  const n = Math.round(G.clamp(r * 2.6, 14, 90)), size = G.clamp(r * 0.24, 2.6, 7);
  for (let i = 0; i < n; i++) {
    const a = rnd() * 6.283, q = Math.sqrt(rnd()) * r * 0.93;
    const px = cx + Math.cos(a) * q, py = cy + Math.sin(a) * q * 0.92;
    const light = (-(px - cx) * 0.55 - (py - cy) * 0.85) / r;
    A.ellipse(c, px, py, size * 1.15, size * 0.72, A.shade(s.c, G.clamp(light * 0.34 + rnd() * 0.12 - 0.06, -0.24, 0.38)), rnd() * 3.14);
  }
  for (let i = 0; i < n / 5; i++) A.ellipse(c, cx - r * 0.35 + rnd() * r * 0.55, cy - r * 0.55 + rnd() * r * 0.45, size * 0.7, size * 0.45, 'rgba(255,255,210,.3)', rnd() * 3);
  if (s.dots) for (let i = 0; i < (s.n || 8); i++) {
    const a = rnd() * 6.283, q = Math.sqrt(rnd()) * r * 0.78, px = cx + Math.cos(a) * q, py = cy + Math.sin(a) * q * 0.85, rr = Math.max(2, r * 0.13);
    A.ellipse(c, px, py + 1, rr, rr, 'rgba(0,0,0,.22)'); A.ellipse(c, px, py, rr, rr, s.dots); A.ellipse(c, px - rr * 0.3, py - rr * 0.35, rr * 0.35, rr * 0.3, 'rgba(255,255,255,.65)');
  }
}

function drawRoof(c, s) {
  const { x, y, z, w, d, h } = s, zz = z + h;
  const alongX = s.axis ? s.axis === 'x' : w >= d;
  const hip = s.hip === false ? 0 : Math.min(w, d) * 0.36;
  const r0 = alongX ? A.P(x + hip, y + d / 2, zz) : A.P(x + w / 2, y + hip, zz);
  const r1 = alongX ? A.P(x + w - hip, y + d / 2, zz) : A.P(x + w / 2, y + d - hip, zz);
  const c00 = A.P(x, y, z), c10 = A.P(x + w, y, z), c01 = A.P(x, y + d, z), c11 = A.P(x + w, y + d, z);
  const slope = (pts, col, eaveA, eaveB, topA, topB) => {
    path(c, pts); c.fillStyle = A.lin(c, 0, Math.min(topA[1], topB[1]), 0, Math.max(eaveA[1], eaveB[1]), [[0, A.shade(col, 0.14)], [1, A.shade(col, -0.1)]]); c.fill();
    c.save(); path(c, pts); c.clip();
    const lerp = (p, q, t) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
    for (let i = 1; i < 8; i++) {
      const a = lerp(eaveA, topA, i / 8), b = lerp(eaveB, topB, i / 8);
      c.strokeStyle = A.shade(col, -0.24); c.lineWidth = 1.3; c.beginPath(); c.moveTo(...a); c.lineTo(...b); c.stroke();
      c.strokeStyle = 'rgba(255,255,255,.16)'; c.lineWidth = 0.8; c.beginPath(); c.moveTo(a[0], a[1] + 1.5); c.lineTo(b[0], b[1] + 1.5); c.stroke();
      const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
      for (let k = (i % 2) * 6; k < len; k += 12) { const p = lerp(a, b, k / len); c.strokeStyle = 'rgba(0,0,0,.14)'; c.beginPath(); c.moveTo(...p); c.lineTo(p[0], p[1] + 5); c.stroke(); }
    }
    c.restore(); A.poly(c, pts, null, EDGE);
  };
  if (alongX) {
    slope([c00, c10, r1, r0], A.shade(s.c, -0.22), c00, c10, r0, r1);
    slope([c00, c01, r0], A.shade(s.c, -0.05), c00, c01, r0, r0);
    slope([c01, c11, r1, r0], s.c, c01, c11, r0, r1);
    if (hip) slope([c11, c10, r1], A.shade(s.c, -0.16), c11, c10, r1, r1); else A.poly(c, [c10, c11, r1], s.gable || A.shade(s.c, 0.4), EDGE);
  } else {
    slope([c00, c10, r0], A.shade(s.c, -0.22), c00, c10, r0, r0);
    slope([c00, c01, r1, r0], A.shade(s.c, 0.02), c00, c01, r0, r1);
    slope([c10, c11, r1, r0], A.shade(s.c, -0.17), c10, c11, r0, r1);
    if (hip) slope([c01, c11, r1], s.c, c01, c11, r1, r1); else A.poly(c, [c01, c11, r1], s.gable || A.shade(s.c, 0.4), EDGE);
  }
  c.strokeStyle = A.shade(s.c, 0.32); c.lineWidth = 3.2; c.lineCap = 'round'; c.beginPath(); c.moveTo(...r0); c.lineTo(...r1); c.stroke();
}

function drawSolid(c, s) {
  const { x, y, z, w, d, h } = s;
  if (s.t === 'fn') return s.draw(c);
  if (s.t === 'cyl') {
    const [cx, cy] = A.P(x + w / 2, y + d / 2, z), [, ty] = A.P(x + w / 2, y + d / 2, z + h);
    const rx = w * HW * 0.9, ry = rx / 2, top = (s.taper ?? 1) * rx;
    c.beginPath(); c.moveTo(cx - rx, cy); c.ellipse(cx, cy, rx, ry, 0, Math.PI, 0, true);
    c.lineTo(cx + top, ty); c.lineTo(cx - top, ty); c.closePath();
    c.fillStyle = A.lin(c, cx - rx, 0, cx + rx, 0, [[0, A.shade(s.c, -0.04)], [0.3, A.shade(s.c, 0.22)], [1, A.shade(s.c, -0.34)]]); c.fill();
    c.strokeStyle = EDGE; c.lineWidth = 0.8; c.stroke();
    A.ellipse(c, cx, ty, top, top / 2, s.top || A.shade(s.c, 0.26));
    c.beginPath(); c.ellipse(cx, ty, top, top / 2, 0, 0, Math.PI); c.strokeStyle = 'rgba(255,255,255,.3)'; c.stroke();
    return;
  }
  if (s.t === 'blob') {
    const [cx, cy] = A.P(x + w / 2, y + d / 2, z + h / 2), r = w * HW * 0.95;
    c.beginPath(); c.arc(cx, cy, r, 0, 7);
    c.fillStyle = A.rad(c, cx - r * 0.3, cy - r * 0.35, r * 1.35, [[0, A.shade(s.c, 0.4)], [0.45, s.c], [1, A.shade(s.c, -0.3)]]); c.fill();
    A.ellipse(c, cx - r * 0.35, cy - r * 0.42, r * 0.24, r * 0.17, 'rgba(255,255,255,.35)', -0.6);
    return;
  }
  if (s.t === 'leaf') return drawLeaves(c, s);
  if (s.t === 'roof') return drawRoof(c, s);
  if (s.t === 'awn') {
    const n = Math.max(3, Math.round(w * 3));
    for (let i = 0; i < n; i++) {
      const a = x + (w * i) / n, b = x + (w * (i + 1)) / n, col = i % 2 ? '#fdf6e8' : s.c;
      const p0 = A.P(a, y, z + h), p1 = A.P(b, y, z + h), p2 = A.P(b, y + d, z), p3 = A.P(a, y + d, z);
      A.poly(c, [p0, p1, p2, p3], A.lin(c, 0, p0[1], 0, p2[1], [[0, A.shade(col, -0.06)], [1, col]]));
      const p = A.P((a + b) / 2, y + d, z);
      c.beginPath(); c.arc(p[0], p[1], (w / n) * HW * 0.55, 0, Math.PI); c.fillStyle = A.shade(col, -0.08); c.fill();
    }
    return;
  }
  drawBox(c, s);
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
  const out = [], mark = new Uint8Array(list.length), n = list.length;
  const visit = (i) => {
    mark[i] = 1;
    for (let j = 0; j < n; j++) if (!mark[j] && isBehind(list[j], list[i]) && !isBehind(list[i], list[j])) visit(j);
    out.push(list[i]);
  };
  for (let i = 0; i < n; i++) if (!mark[i]) visit(i);
  return out;
};
A.drawModel = (c, solids, ox = 0, oy = 0, oz = 0) => {
  const [px, py] = A.P(ox, oy, oz);
  c.save(); c.translate(px, py);
  for (const s of solids.ordered ? solids : A.topo(solids, behind)) drawSolid(c, s);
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

/* pre-render a model once, then blit it. opts.shadow = [x, y, w, d] footprint for a soft ground shadow */
const sprites = new Map();
A.sprite = (key, build, opts) => {
  let sp = sprites.get(key); if (sp) return sp;
  const solids = build();
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
  const see = (px, py) => { x0 = Math.min(x0, px); y0 = Math.min(y0, py); x1 = Math.max(x1, px); y1 = Math.max(y1, py); };
  for (const s of solids) {
    for (const dx of [0, 1]) for (const dy of [0, 1]) for (const dz of [0, 1]) see(...A.P(s.x + dx * s.w, s.y + dy * s.d, s.z + dz * s.h));
    if (s.t === 'blob' || s.t === 'leaf' || s.t === 'cyl') {
      const [px, py] = A.P(s.x + s.w / 2, s.y + s.d / 2, s.z + s.h / 2), r = s.w * HW * 1.15;
      see(px - r, py - r - (s.h * ZH) / 2); see(px + r, py + r + (s.h * ZH) / 2);
    }
  }
  const sh = opts?.shadow;
  if (sh) { see(...A.P(sh[0] - 0.4, sh[1] + sh[3] + 0.4)); see(...A.P(sh[0] + sh[2] + 0.4, sh[1] - 0.4)); see(...A.P(sh[0] + sh[2] + 0.4, sh[1] + sh[3] + 0.4)); }
  x0 -= 10; y0 -= 10; x1 += 10; y1 += 12;
  const cv = document.createElement('canvas');
  cv.width = Math.ceil((x1 - x0) * SS); cv.height = Math.ceil((y1 - y0) * SS);
  const c = cv.getContext('2d', { willReadFrequently: false }); c.scale(SS, SS); c.translate(-x0, -y0);
  if (sh) {
    const [sx, sy, sw, sd] = sh, g = 0.1;
    c.save(); c.shadowColor = 'rgba(45,30,15,.42)'; c.shadowBlur = 9 * SS; c.shadowOffsetX = 2000; c.translate(-2000 / SS, 0);
    A.poly(c, [A.P(sx + g, sy + g), A.P(sx + sw + g, sy + g), A.P(sx + sw + g, sy + sd + g), A.P(sx + g, sy + sd + g)], '#000');
    c.restore();
  }
  A.drawModel(c, solids);
  sp = { cv, x: x0, y: y0, w: x1 - x0, h: y1 - y0, ss: SS };
  sprites.set(key, sp); return sp;
};
A.blit = (c, sp, x, y, z = 0) => { const [px, py] = A.P(x, y, z); c.drawImage(sp.cv, px + sp.x, py + sp.y, sp.w, sp.h); };
/* is world point (wx, wy) on an opaque pixel of a sprite placed at tile (x, y)? */
A.hit = (sp, x, y, wx, wy) => {
  const [ox, oy] = A.P(x, y), lx = wx - ox - sp.x, ly = wy - oy - sp.y;
  if (lx < 0 || ly < 0 || lx >= sp.w || ly >= sp.h) return false;
  try { return sp.cv.getContext('2d').getImageData(Math.floor(lx * sp.ss), Math.floor(ly * sp.ss), 1, 1).data[3] > 110; } catch { return true; }
};
A.clearSprites = () => sprites.clear();
})();
