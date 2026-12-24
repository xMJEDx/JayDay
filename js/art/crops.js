/* Soil beds and crops. Every crop has five visible stages, pre-rendered per tile. */
(() => {
const A = G.art, P = A.P, SS = 2.5;
const E = A.ellipse;
const stem = (c, x0, y0, x1, y1, w, col) => { c.strokeStyle = col; c.lineWidth = w; c.lineCap = 'round'; c.beginPath(); c.moveTo(x0, y0); c.quadraticCurveTo((x0 + x1) / 2 + (x1 - x0) * 0.1, (y0 + y1) / 2 - 2, x1, y1); c.stroke(); };
const leaf = (c, x, y, len, wid, ang, col) => {
  c.save(); c.translate(x, y); c.rotate(ang);
  c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(len * 0.5, -wid, len, 0); c.quadraticCurveTo(len * 0.5, wid, 0, 0); c.fillStyle = col; c.fill();
  c.strokeStyle = 'rgba(255,255,220,.35)'; c.lineWidth = 0.7; c.beginPath(); c.moveTo(1, 0); c.lineTo(len * 0.8, 0); c.stroke();
  c.restore();
};
const fruit = (c, x, y, r, col) => { E(c, x, y + 0.8, r, r, 'rgba(20,40,10,.3)'); E(c, x, y, r, r, A.rad(c, x - r * 0.35, y - r * 0.4, r * 1.5, [[0, A.shade(col, 0.4)], [0.45, col], [1, A.shade(col, -0.25)]])); E(c, x - r * 0.3, y - r * 0.35, r * 0.28, r * 0.22, 'rgba(255,255,255,.7)'); };

/* one plant at screen (x,y); s = stage 1..4; r = random generator */
const PLANT = {
  wheat(c, x, y, s, r) {
    const h = [0, 7, 14, 23, 25][s], col = s === 4 ? '#e3b53f' : s === 3 ? '#8cbb47' : '#69ad3e';
    for (let i = -2; i <= 2; i++) {
      const tx = x + i * 3.2 + (r() - 0.5) * 3, ty = y - h - r() * 5;
      stem(c, x + i * 1.2, y, tx, ty, 1.5, col);
      if (s >= 3) { const g = s === 4 ? '#f7d25a' : '#a9cc5c'; for (let k = 0; k < 4; k++) { E(c, tx - 1.6, ty + k * 2.6, 1.7, 2.5, g, -0.5); E(c, tx + 1.6, ty + k * 2.6, 1.7, 2.5, A.shade(g, -0.14), 0.5); } stem(c, tx, ty, tx + 1, ty - 6, 0.7, g); }
      else leaf(c, x + i, y - 1, h * 0.9, 1.8, -1.57 + i * 0.3, col);
    }
  },
  corn(c, x, y, s, r) {
    const h = [0, 8, 18, 33, 36][s];
    stem(c, x, y, x + 1, y - h, 2.6, s === 4 ? '#8a9c3c' : '#5c9a3a');
    for (let i = 0; i < (s < 2 ? 2 : 5); i++) leaf(c, x, y - 2 - i * h * 0.17, 9 + s * 2, 3, i % 2 ? -0.55 - r() * 0.3 : -2.6 + r() * 0.3, i % 2 ? '#67ad3f' : '#7cbd47');
    if (s >= 3) { const col = s === 4 ? '#ffd23f' : '#b7d66a'; for (const [dx, dy] of [[-5, -h * 0.52], [5, -h * 0.68]]) { E(c, x + dx, y + dy, 3.4, 7, A.shade(col, -0.05), dx * 0.05); for (let k = -2; k <= 2; k++) E(c, x + dx - 0.8, y + dy + k * 2.4, 1, 1, A.shade(col, 0.35)); leaf(c, x + dx * 0.6, y + dy + 7, 12, 2.6, dx < 0 ? -1.9 : -1.2, '#8cbb47'); } for (let k = -1; k <= 1; k++) stem(c, x + 1, y - h, x + 1 + k * 4, y - h - 8, 1.1, s === 4 ? '#e8c35a' : '#b7d66a'); }
  },
  carrot(c, x, y, s, r) {
    if (s === 4) { c.beginPath(); c.moveTo(x - 4.6, y - 3); c.quadraticCurveTo(x, y - 7, x + 4.6, y - 3); c.lineTo(x + 0.6, y + 3); c.fillStyle = '#f58a22'; c.fill(); stem(c, x - 3, y - 3.4, x + 2, y - 3.4, 0.8, '#c9651a'); }
    const h = [0, 6, 11, 15, 17][s];
    for (let i = -2; i <= 2; i++) { const tx = x + i * 3.6, ty = y - 4 - h + Math.abs(i) * 3; stem(c, x, y - 3, tx, ty, 1.1, '#5da340'); if (s >= 2) for (let k = 0.35; k <= 1; k += 0.22) { const px = x + (tx - x) * k, py = y - 3 + (ty - y + 3) * k; E(c, px - 1.8, py, 2.2, 1.2, '#74bd48', -0.6); E(c, px + 1.8, py, 2.2, 1.2, '#63ad40', 0.6); } else E(c, tx, ty, 2.4, 1.5, '#8fce5a'); }
  },
  lettuce(c, x, y, s) {
    const k = [0, 0.35, 0.6, 0.85, 1][s];
    for (let i = 0; i < 7; i++) { const a = i * 0.9; E(c, x + Math.cos(a) * 7 * k, y - 4 * k + Math.sin(a) * 3.6 * k, 7 * k, 5 * k, i % 2 ? '#7fc44a' : '#93d257', a * 0.4); }
    E(c, x, y - 6 * k, 6.4 * k, 5.4 * k, '#b4e375'); if (s >= 3) { E(c, x - 1, y - 8 * k, 3.8 * k, 3 * k, '#d8f5a2'); stem(c, x - 2, y - 6, x + 1, y - 10, 0.7, '#f0ffd0'); }
  },
  tomato(c, x, y, s, r) {
    const h = [0, 7, 14, 22, 23][s];
    if (s >= 2) stem(c, x + 5, y, x + 5, y - h - 6, 1.6, '#b08455');
    stem(c, x, y, x, y - h, 1.8, '#4f8f38');
    for (let i = 0; i < 4 + s * 3; i++) leaf(c, x + (r() - 0.5) * 6, y - 3 - r() * h, 7 + s, 2.8, r() * 6.28, r() < 0.5 ? '#54993c' : '#68ad46');
    if (s === 3) for (const [dx, dy] of [[-4, -0.6], [3, -0.85], [1, -0.4]]) { E(c, x + dx, y + dy * h, 2.4, 2.4, '#fff06a'); E(c, x + dx, y + dy * h, 1, 1, '#e0a020'); }
    if (s === 4) for (const [dx, dy] of [[-5, -0.35], [4, -0.55], [-2, -0.78], [5, -0.2]]) { fruit(c, x + dx, y + dy * h, 3.6, '#e8392e'); E(c, x + dx, y + dy * h - 3.4, 1.8, 0.8, '#3f7a30'); }
  },
  potato(c, x, y, s, r) {
    const k = [0, 0.4, 0.7, 1, 0.9][s];
    for (let i = 0; i < 12; i++) leaf(c, x + (r() - 0.5) * 7 * k, y - 4 - r() * 9 * k, 7 * k + 2, 3 * k + 0.6, r() * 6.28, s === 4 ? (r() < 0.5 ? '#8a9c3c' : '#a3ad48') : r() < 0.5 ? '#458a39' : '#5da046');
    if (s === 3) for (const [dx, dy] of [[-4, -13], [4, -11]]) { for (let p = 0; p < 5; p++) E(c, x + dx + Math.cos(p * 1.26) * 2, y + dy + Math.sin(p * 1.26) * 1.6, 1.7, 1.4, '#f4eaff'); E(c, x + dx, y + dy, 1, 1, '#ffd23f'); }
    if (s === 4) for (const [dx, dy] of [[-6, 1], [3, 2.5], [8, -1]]) { E(c, x + dx, y + dy, 4.4, 3.4, A.rad(c, x + dx - 1.5, y + dy - 1.5, 7, [[0, '#f0d29a'], [1, '#b98a4e']]), 0.3); E(c, x + dx + 1, y + dy, 0.6, 0.6, '#8a6234'); }
  },
  strawberry(c, x, y, s, r) {
    const k = [0, 0.4, 0.7, 1, 1][s];
    for (let i = 0; i < 9; i++) { const a = r() * 6.28; leaf(c, x + Math.cos(a) * 3 * k, y - 3 - r() * 6 * k, 8 * k + 1, 4 * k + 0.5, a, r() < 0.5 ? '#428c3a' : '#58a344'); }
    if (s === 3) for (const [dx, dy] of [[-5, -9], [4, -7], [0, -11]]) { for (let p = 0; p < 5; p++) E(c, x + dx + Math.cos(p * 1.26) * 2.1, y + dy + Math.sin(p * 1.26) * 1.7, 1.8, 1.5, '#ffffff'); E(c, x + dx, y + dy, 1.1, 1, '#ffd23f'); }
    if (s === 4) for (const [dx, dy] of [[-7, -2], [6, -3], [-1, 1], [1, -8]]) { c.beginPath(); c.moveTo(x + dx - 3.4, y + dy - 2); c.quadraticCurveTo(x + dx, y + dy - 4.6, x + dx + 3.4, y + dy - 2); c.quadraticCurveTo(x + dx + 2.6, y + dy + 3, x + dx, y + dy + 4.4); c.quadraticCurveTo(x + dx - 2.6, y + dy + 3, x + dx - 3.4, y + dy - 2); c.fillStyle = '#f0304f'; c.fill(); for (const [sx, sy] of [[-1.2, -0.6], [1.4, 0.4], [0, 2]]) E(c, x + dx + sx, y + dy + sy, 0.5, 0.6, '#ffe08a'); E(c, x + dx, y + dy - 3.4, 2.4, 1, '#3f8a34'); }
  },
  sunflower(c, x, y, s) {
    const h = [0, 7, 16, 28, 32][s];
    stem(c, x, y, x, y - h, 2.4, '#4f9238');
    for (let i = 0; i < s + 1; i++) leaf(c, x, y - 3 - i * h * 0.16, 8 + s, 3.4, i % 2 ? -0.35 : -2.8, i % 2 ? '#58a03e' : '#6fb24a');
    if (s === 3) E(c, x, y - h, 4.4, 4.4, '#8fbf48');
    if (s === 4) { for (let p = 0; p < 12; p++) E(c, x + Math.cos(p * 0.524) * 6.6, y - h + Math.sin(p * 0.524) * 6.2, 4, 2, p % 2 ? '#ffc31f' : '#ffd84a', p * 0.524); E(c, x, y - h, 4.6, 4.4, '#7a4a1f'); E(c, x - 1.2, y - h - 1.2, 1.8, 1.6, '#a9702f'); }
  },
  pumpkin(c, x, y, s, r) {
    const k = [0, 0.35, 0.65, 0.9, 1][s];
    for (let i = 0; i < 9; i++) { const a = r() * 6.28; leaf(c, x + Math.cos(a) * 11 * k, y - 2 + Math.sin(a) * 6 * k, 10 * k + 1, 6 * k + 0.5, a, r() < 0.5 ? '#4c8f38' : '#63a544'); }
    if (s === 3) { for (let p = 0; p < 5; p++) E(c, x + 7 + Math.cos(p * 1.26) * 3, y - 5 + Math.sin(p * 1.26) * 2.6, 2.6, 2, '#ffc928'); E(c, x - 4, y - 5, 5, 4.4, '#8fbf48'); }
    if (s === 4) { for (const dx of [-7, 7, -3.5, 3.5, 0]) fruit(c, x + dx * 0.9, y - 7, 8.4 - Math.abs(dx) * 0.25, '#f5831f'); stem(c, x, y - 14, x + 3, y - 20, 2.8, '#6b8a3a'); }
  },
  watermelon(c, x, y, s, r) {
    const k = [0, 0.35, 0.65, 0.9, 1][s];
    for (let i = 0; i < 9; i++) { const a = r() * 6.28; leaf(c, x + Math.cos(a) * 11 * k, y - 2 + Math.sin(a) * 6 * k, 10 * k + 1, 5 * k + 0.5, a, r() < 0.5 ? '#3f8a3a' : '#57a046'); }
    if (s >= 3) { const R = s === 4 ? 11 : 6; E(c, x, y - R * 0.55, R * 1.15, R * 0.85, A.rad(c, x - 4, y - R, R * 2, [[0, '#8fd06a'], [0.5, '#3f9b4a'], [1, '#22682c']])); c.strokeStyle = '#1f5e28'; c.lineWidth = 1.5; for (const q of [-0.6, -0.2, 0.2, 0.6]) { c.beginPath(); c.ellipse(x + q * R * 0.6, y - R * 0.55, R * 0.3, R * 0.82, q * 0.3, -1.3, 1.3); c.stroke(); } }
  },
  grape(c, x, y, s, r) {
    const h = [0, 9, 16, 24, 25][s];
    stem(c, x, y, x, y - h, 2.2, '#a87f50'); if (s >= 2) stem(c, x - 9, y - h + 2, x + 9, y - h - 2, 1.6, '#a87f50');
    for (let i = 0; i < s * 4; i++) leaf(c, x + (r() - 0.5) * 14, y - h + 2 + (r() - 0.6) * 9, 8, 3.6, r() * 6.28, r() < 0.5 ? '#4f963c' : '#6aab48');
    if (s >= 3) for (const dx of [-5, 5]) for (let row = 0; row < 3; row++) for (let k = 0; k < 3 - row; k++) fruit(c, x + dx - (2 - row) * 1.7 + k * 3.4, y - h + 8 + row * 3.4, 2.3, s === 4 ? '#8b46b8' : '#a9cc5c');
  },
};
const SPOTS = {
  wheat: [[.22, .22], [.55, .2], [.82, .28], [.2, .52], [.5, .5], [.8, .56], [.26, .8], [.56, .8], [.8, .82]],
  big: [[.34, .32], [.72, .66]],
  grid: [[.28, .26], [.72, .3], [.5, .52], [.26, .74], [.74, .76]],
};
const spotsFor = (type) => type === 'wheat' || type === 'carrot' ? SPOTS.wheat : type === 'pumpkin' || type === 'watermelon' ? SPOTS.big : SPOTS.grid;

const cache = new Map();
/* stage 0 seeds, 1 sprout, 2 young, 3 almost there, 4 ripe */
A.cropStage = (k) => (k >= 1 ? 4 : k >= 0.62 ? 3 : k >= 0.3 ? 2 : k >= 0.08 ? 1 : 0);
A.cropSprite = (type, stage, v = 0) => {
  const key = `${type}:${stage}:${v}`; let sp = cache.get(key); if (sp) return sp;
  const x0 = -46, y0 = -46, w = 92, h = 90;
  const cv = document.createElement('canvas'); cv.width = w * SS; cv.height = h * SS;
  const c = cv.getContext('2d'); c.scale(SS, SS); c.translate(-x0, -y0);
  const rnd = G.seeded(type.length * 131 + stage * 17 + v * 7 + 11);
  const pts = spotsFor(type).map(([a, b]) => P(a + (rnd() - 0.5) * 0.08, b + (rnd() - 0.5) * 0.08)).sort((a, b) => a[1] - b[1]);
  for (const [x, y] of pts) {
    if (stage === 0) { E(c, x, y + 1, 6, 3.2, '#6b4429'); E(c, x, y, 4.6, 2.4, '#8f6140'); E(c, x - 1.4, y - 0.6, 1.3, 1, '#f1dfa4'); E(c, x + 1.6, y + 0.3, 1.2, 0.9, '#e6cf88'); }
    else { E(c, x, y + 1, 6 + stage, 3 + stage * 0.4, 'rgba(40,20,5,.22)'); PLANT[type](c, x, y, stage, rnd); }
  }
  sp = { cv, x: x0, y: y0, w, h }; cache.set(key, sp); return sp;
};
/* draw a plot's crop with a gentle breeze */
A.drawCrop = (c, x, y, type, stage, t) => {
  const sp = A.cropSprite(type, stage, (x * 3 + y) % 2 ? 1 : 0), [px, py] = P(x, y);
  const sway = stage >= 2 ? Math.sin(t * 1.5 + x * 1.3 + y * 0.7) * 0.028 : 0;
  c.save(); c.translate(px, py + 18); c.transform(1, 0, sway, 1, 0, 0);
  c.drawImage(sp.cv, sp.x, sp.y - 18, sp.w, sp.h); c.restore();
  if (stage === 4) {
    const a = (t * 1.3 + x * 0.61 + y * 0.37) % 2;
    if (a < 1) { const k = Math.sin(a * Math.PI), sx = px + Math.sin(x * 7 + y) * 14, sy = py - 4 + Math.cos(x + y * 5) * 8; c.fillStyle = `rgba(255,250,190,${k})`; c.beginPath(); for (let i = 0; i < 8; i++) { const r = i % 2 ? 1.6 : 6 * k, an = i * Math.PI / 4; c.lineTo(sx + Math.cos(an) * r, sy + Math.sin(an) * r); } c.fill(); }
  }
};

/* a raised bed of soil on the grass; kind: 'fallow' | 'tilled' | 'wet' */
const beds = new Map();
A.bed = (kind) => {
  let sp = beds.get(kind); if (sp) return sp;
  const cv = document.createElement('canvas'); cv.width = 72 * SS; cv.height = 46 * SS;
  const c = cv.getContext('2d'); c.scale(SS, SS); c.translate(36, 6);
  const inset = 0.04, rr = 0.16;
  const outline = (z) => {
    c.beginPath();
    const q = (ax, ay, bx, by, cx, cy, first) => { const a = P(ax, ay, z), b = P(bx, by, z), d = P(cx, cy, z); if (first) c.moveTo(...a); else c.lineTo(...a); c.quadraticCurveTo(...b, ...d); };
    const lo = inset, hi = 1 - inset;
    q(hi - rr, lo, hi, lo, hi, lo + rr, true); q(hi, hi - rr, hi, hi, hi - rr, hi); q(lo + rr, hi, lo, hi, lo, hi - rr); q(lo, lo + rr, lo, lo, lo + rr, lo); c.closePath();
  };
  const [top, side, furrow] = { fallow: ['#b98a57', '#85603a', '#a87b4a'], tilled: ['#a5703f', '#70492a', '#845630'], wet: ['#7d5132', '#54361f', '#613d24'] }[kind];
  outline(-0.02); c.fillStyle = 'rgba(40,25,10,.25)'; c.save(); c.translate(0, 3); c.fill(); c.restore();
  outline(0); c.fillStyle = side; c.fill();
  outline(0.11); c.fillStyle = A.lin(c, 0, -4, 0, 32, [[0, A.shade(top, 0.14)], [1, A.shade(top, -0.06)]]); c.fill();
  c.strokeStyle = 'rgba(255,225,180,.4)'; c.lineWidth = 1.2; c.stroke();
  const rnd = G.seeded(kind.length * 17);
  if (kind !== 'fallow') for (const f of [0.22, 0.42, 0.62, 0.82]) {
    c.lineCap = 'round'; c.strokeStyle = furrow; c.lineWidth = 3.4; c.beginPath(); c.moveTo(...P(0.14, f, 0.11)); c.lineTo(...P(0.86, f, 0.11)); c.stroke();
    c.strokeStyle = 'rgba(255,215,165,.28)'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(...P(0.15, f + 0.075, 0.11)); c.lineTo(...P(0.85, f + 0.075, 0.11)); c.stroke();
  }
  for (let i = 0; i < 30; i++) { const [x, y] = P(0.12 + rnd() * 0.76, 0.12 + rnd() * 0.76, 0.11); E(c, x, y, 0.8 + rnd() * 1.4, 0.6 + rnd(), rnd() < 0.5 ? 'rgba(60,35,15,.35)' : 'rgba(255,220,170,.3)'); }
  if (kind === 'fallow') for (let i = 0; i < 4; i++) { const [x, y] = P(0.2 + rnd() * 0.6, 0.2 + rnd() * 0.6, 0.11); c.strokeStyle = '#7fae45'; c.lineWidth = 1.3; c.beginPath(); c.moveTo(x - 3, y - 4); c.lineTo(x, y); c.lineTo(x + 2, y - 5); c.stroke(); }
  sp = { cv, x: -36, y: -6, w: 72, h: 46 }; beds.set(kind, sp); return sp;
};
})();
