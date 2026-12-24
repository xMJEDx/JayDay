/* Trees, farm buildings, decorations and city storefronts. */
(() => {
const A = G.art, S = A.shade, { B, Cy, Bl, Lf, F, legs } = A.kit, P = A.P;
const fn = (x, y, z, w, d, h, draw) => ({ t: 'fn', x, y, z, w, d, h, draw });
const ordered = (list) => { list.ordered = true; return list; };
const fp = (w, d, g = 0.1) => ({ shadow: [g, g, w - g * 2, d - g * 2] });
/* quad on a wall plane: axis 'y' = the wall facing the viewer's left (constant y), 'x' = facing right */
const wallQ = (c, axis, at, u0, u1, z0, z1, fill, stroke, lw) => A.poly(c, axis === 'y'
  ? [P(u0, at, z1), P(u1, at, z1), P(u1, at, z0), P(u0, at, z0)]
  : [P(at, u0, z1), P(at, u1, z1), P(at, u1, z0), P(at, u0, z0)], fill, stroke, lw);
A.wallQ = wallQ;

/* a window with frame, glass, shine, sill and optional flower box */
A.windowOn = (c, axis, at, u0, u1, z0, z1, o = {}) => {
  const frame = o.frame || '#fffaf0';
  wallQ(c, axis, at, u0 - 0.07, u1 + 0.07, z0 - 0.07, z1 + 0.07, frame, 'rgba(80,50,30,.35)', 1);
  const [, ty] = P(u0, at, z1), [, by] = P(u0, at, z0);
  wallQ(c, axis, at, u0, u1, z0, z1, A.lin(c, 0, ty, 0, by + 8, o.lit ? [[0, '#fff0b0'], [1, '#ffb950']] : [[0, '#bfe9fa'], [1, '#5d9fc2']]));
  const mu = (u0 + u1) / 2, mz = (z0 + z1) / 2;
  wallQ(c, axis, at, mu - 0.025, mu + 0.025, z0, z1, frame); wallQ(c, axis, at, u0, u1, mz - 0.025, mz + 0.025, frame);
  if (!o.lit) wallQ(c, axis, at, u0 + 0.06, u0 + 0.16, mz + 0.06, z1 - 0.06, 'rgba(255,255,255,.55)');
  wallQ(c, axis, at, u0 - 0.13, u1 + 0.13, z0 - 0.16, z0 - 0.06, o.sill || S(frame, -0.14));
  if (o.box) {
    wallQ(c, axis, at, u0 - 0.08, u1 + 0.08, z0 - 0.34, z0 - 0.14, '#a8673f', 'rgba(60,30,10,.3)', 1);
    for (let i = 0; i < 6; i++) { const u = u0 + ((u1 - u0) * (i + 0.5)) / 6, [x, y] = axis === 'y' ? P(u, at, z0 - 0.08) : P(at, u, z0 - 0.08); A.ellipse(c, x, y, 4.2, 3.4, '#4f9a48'); A.ellipse(c, x, y - 3, 2.8, 2.8, ['#ff6f8f', '#ffd23f', '#ffffff'][i % 3]); }
  }
};
A.doorOn = (c, axis, at, u0, u1, h, col) => {
  wallQ(c, axis, at, u0 - 0.1, u1 + 0.1, 0, h + 0.12, '#fffaf0', 'rgba(80,50,30,.35)', 1);
  wallQ(c, axis, at, u0, u1, 0, h, col, S(col, -0.35), 1.2);
  const w = u1 - u0;
  wallQ(c, axis, at, u0 + w * 0.16, u1 - w * 0.16, h * 0.52, h * 0.9, null, S(col, -0.3), 1.5);
  wallQ(c, axis, at, u0 + w * 0.16, u1 - w * 0.16, h * 0.08, h * 0.42, null, S(col, -0.3), 1.5);
  const [x, y] = axis === 'y' ? P(u1 - w * 0.18, at, h * 0.47) : P(at, u0 + w * 0.18, h * 0.47);
  A.ellipse(c, x, y, 2.6, 2.6, '#ffd54a');
};

/* ---------- plants ---------- */
const LEAF = [['#62b34a', '#77c254', '#4fa33f'], ['#4d9c42', '#63ad4a', '#3d8a3c'], ['#e0962f', '#d0642c', '#e8b83a'], ['#a9c6c4', '#d9e8ea', '#8fb3ac']];
A.tree = (kind, season, v = 0) => A.sprite(`tree:${kind}:${season}:${v}`, () => {
  const L = LEAF[season], c = L[v % 3];
  if (kind === 'pine') {
    const col = season === 3 ? '#5f8b7d' : '#2f7a4a';
    return [Cy(.5, .5, 0, .1, .45, '#7b5233'), Cy(.5, .5, .35, .5, .62, col, { taper: .28, top: S(col, .1) }), Cy(.5, .5, .78, .4, .6, S(col, .07), { taper: .24 }), Cy(.5, .5, 1.2, .3, .65, season === 3 ? '#e4eef0' : S(col, .15), { taper: .02 })];
  }
  if (kind === 'palm') return [Cy(.5, .5, 0, .12, .75, '#a87f50', { taper: .9 }), Cy(.5, .5, .72, .11, .75, '#b58a58', { taper: .85 }), Cy(.5, .5, 1.44, .09, .6, '#a87f50'), fn(0, 0, 1.6, 1, 1, 1, (g) => {
    const [x, y] = P(.5, .5, 2.05);
    for (let i = 0; i < 9; i++) { const a = -Math.PI + i * 0.72, ex = x + Math.cos(a) * 34, ey = y + Math.sin(a) * 15 + 4; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo((x + ex) / 2, ey - 24, ex, ey + 6); g.quadraticCurveTo((x + ex) / 2, ey - 10, x, y + 4); g.fillStyle = i % 2 ? '#3f8f3d' : '#5aa845'; g.fill(); }
    for (const [dx, dy] of [[-5, 5], [4, 7], [0, 10]]) A.ellipse(g, x + dx, y + dy, 3.4, 4.4, '#c9761f');
  })];
  const blossom = season === 0 && kind === 'blossom';
  const col = blossom ? '#f7a8c4' : c;
  return [Cy(.5, .5, 0, .14, .55, '#8a603c', { taper: .8 }), Cy(.5, .5, .5, .1, .45, '#8a603c'),
    Lf(.22, .66, 1.18, .36, S(col, -.07), { seed: v + 1 }), Lf(.8, .38, 1.24, .38, S(col, -.02), { seed: v + 2 }), Lf(.5, .5, 1.5, .52, col, { seed: v + 3, dots: season === 0 && !blossom && v % 3 === 0 ? '#fff0f4' : null, n: 9 }),
    Lf(.55, .6, 1.96, .34, S(col, .08), { seed: v + 4 })];
}, fp(1, 1, .02));
A.fruitTree = (type, stage, ready, season) => A.sprite(`ft:${type}:${stage}:${ready}:${season}`, () => {
  const def = G.data.TREES[type], k = [.5, .74, 1][stage];
  if (type === 'date') return [Cy(.5, .5, 0, .1, .9 * k, '#a87f50'), Cy(.5, .5, .9 * k, .09, .7 * k, '#b58a58'), Lf(.24, .62, 1.7 * k, .26 * k, '#3f8f3d', { seed: 2 }), Lf(.78, .38, 1.7 * k, .26 * k, '#3f8f3d', { seed: 3 }), Lf(.5, .5, 1.9 * k, .34 * k, '#5aa845', { seed: 4, dots: ready ? def.color : null, n: 14 })];
  const leaf = season === 3 ? '#7ba07a' : season === 2 ? '#a9b04a' : '#4d9e43';
  return [Cy(.5, .5, 0, .09, .6 * k, '#8a603c'), Lf(.3, .62, .9 * k, .28 * k, S(leaf, -.08), { seed: 5, dots: ready ? def.color : null, n: 4 }), Lf(.5, .5, 1.15 * k, .46 * k, leaf, { seed: 6, dots: ready ? def.color : null, n: 11 }), Lf(.6, .5, 1.5 * k, .26 * k, S(leaf, .1), { seed: 7, dots: ready ? def.color : null, n: 4 })];
}, fp(1, 1, .1));
A.bush = (season, v) => A.sprite(`bush:${season}:${v}`, () => {
  const c = ['#56a84a', '#459641', '#c08a36', '#a3bfba'][season], dots = season < 2 ? ['#ff86a8', '#ffd23f', '#c89bff', '#ffffff'][v % 4] : null;
  return [Lf(.36, .56, .22, .27, c, { seed: v }), Lf(.66, .44, .26, .3, S(c, .07), { seed: v + 1, dots: v % 2 ? dots : null, n: 6 })];
}, fp(1, 1, .15));
A.flowers = (season, v) => A.sprite(`fl:${season}:${v}`, () => {
  const col = ['#ff6f91', '#ffd23f', '#b28cff', '#ff9a52', '#ffffff'];
  if (season === 3) return [Bl(.4, .5, .07, .13, '#f4f8fb'), Bl(.65, .6, .05, .09, '#e6eef4')];
  return [fn(0, 0, 0, 1, 1, .4, (g) => {
    const r = G.seeded(v * 31 + 7);
    for (let i = 0; i < 9; i++) {
      const [x, y] = P(.15 + r() * .7, .15 + r() * .7, 0), h = 6 + r() * 7, k = col[(v + (i % 2)) % 5];
      g.strokeStyle = '#4c8f3c'; g.lineWidth = 1.4; g.beginPath(); g.moveTo(x, y); g.lineTo(x, y - h); g.stroke(); A.ellipse(g, x - 2.5, y - 2, 3, 1.5, '#5da845', -0.5);
      for (let p = 0; p < 5; p++) A.ellipse(g, x + Math.cos(p * 1.257) * 2.7, y - h + Math.sin(p * 1.257) * 2.2, 2.3, 2, k);
      A.ellipse(g, x, y - h, 1.5, 1.3, k === '#ffd23f' ? '#c9761f' : '#ffe27a');
    }
  })];
});
A.tuft = (v) => A.sprite('tuft' + v, () => [fn(0, 0, 0, 1, 1, .3, (g) => {
  const r = G.seeded(v * 13 + 3);
  for (let i = 0; i < 16; i++) { const [x, y] = P(.3 + r() * .4, .3 + r() * .4); g.strokeStyle = r() < .5 ? '#5c9c3c' : '#78b84a'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + (r() - .5) * 4, y - 7, x + (r() - .5) * 11, y - 8 - r() * 6); g.stroke(); }
})]);
A.rock = () => A.sprite('rock', () => [Bl(.42, .56, .15, .27, '#a5a29d'), Bl(.68, .44, .11, .19, '#bbb8b2'), Bl(.66, .72, .06, .11, '#97948f')], fp(1, 1, .2));
A.stump = () => A.sprite('stump', () => [Cy(.5, .5, 0, .26, .28, '#8a5f3a', { top: '#d8ab74', taper: .9 }), Cy(.5, .5, .28, .15, .012, '#b98d58', { top: '#c99a63' }), Cy(.5, .5, .29, .06, .012, '#b98d58', { top: '#a9774a' })], fp(1, 1, .2));
A.weed = () => A.sprite('weed', () => [Lf(.4, .52, .1, .17, '#8a9c3a', { seed: 3 }), Lf(.64, .55, .1, .14, '#a3b04a', { seed: 4 }), Lf(.5, .34, .08, .12, '#76873a', { seed: 5 })]);

/* ---------- fences and props ---------- */
A.fence = (dir) => A.sprite('fence' + dir, () => {
  const w = '#f3e3c3', posts = [.04, .54];
  return dir === 'x' ? [...posts.map((p) => B(p, .44, 0, .12, .12, .56, w, { r: .04 })), B(0, .47, .34, 1, .06, .09, S(w, -.06), { sharp: true }), B(0, .47, .16, 1, .06, .09, S(w, -.06), { sharp: true })]
    : [...posts.map((p) => B(.44, p, 0, .12, .12, .56, w, { r: .04 })), B(.47, 0, .34, .06, 1, .09, S(w, -.06), { sharp: true }), B(.47, 0, .16, .06, 1, .09, S(w, -.06), { sharp: true })];
});
A.hay = () => A.sprite('hay', () => [B(.1, .18, 0, .8, .6, .46, '#e8c35a', { r: .1, dec: [F([.24, 0, .32, 1], '#b9853a'), F([.68, 0, .76, 1], '#b9853a')] }), B(.3, .34, .46, .56, .46, .34, '#f0cf6c', { r: .1 })], fp(1, 1, .1));
A.crate = (v) => A.sprite('crate' + v, () => {
  const veg = ['#e2463b', '#f08a2c', '#8fce5a', '#f5cf3d'][v % 4];
  return [B(.12, .12, 0, .76, .76, .36, '#c48f56', { r: .04, dec: [F([.05, .2, .95, .34], '#8f6134'), F([.05, .6, .95, .74], '#8f6134'), F([.05, .2, .95, .34], '#8f6134', 'x'), F([.05, .6, .95, .74], '#8f6134', 'x')] }),
    ...[[.34, .34], [.6, .34], [.34, .6], [.62, .62], [.48, .47]].map(([x, y], i) => Bl(x, y, .42 + (i === 4 ? .08 : 0), .13, veg))];
}, fp(1, 1, .12));
A.trough = () => A.sprite('trough', () => [B(.06, .3, 0, 1.88, .5, .3, '#9a6b42', { r: .06 }), B(.14, .36, .3, 1.72, .38, .015, '#7fd0ee', { sharp: true })], fp(2, 1, .08));
A.scarecrow = () => A.sprite('scarecrow', () => [Cy(.5, .5, 0, .05, 1.1, '#8a603c'), B(.08, .46, .78, .84, .08, .1, '#a87f50'), B(.3, .38, .55, .4, .26, .5, '#4f7fb5', { r: .1 }), Bl(.5, .5, 1.3, .22, '#efd7a0'), Cy(.5, .5, 1.46, .3, .05, '#d8a94a'), Cy(.5, .5, 1.5, .17, .2, '#d8a94a', { taper: .6 })], fp(1, 1, .28));
A.well = () => A.sprite('well', () => ordered([Cy(.5, .5, 0, .46, .48, '#b4aea5', { top: '#8d8880' }), Cy(.5, .5, .48, .34, .02, '#3f7f9a', { top: '#57a6c4' }), B(.04, .46, 0, .1, .1, 1.3, '#8a603c'), B(.86, .46, 0, .1, .1, 1.3, '#8a603c'), B(.1, .48, .92, .8, .06, .06, '#8a603c'), { t: 'roof', x: -.04, y: .12, z: 1.3, w: 1.08, d: .76, h: .42, c: '#c8503c', gable: '#e9cf9c', axis: 'x', hip: false }]), fp(1, 1, .08));
A.bench = () => A.sprite('bench', () => [...legs(2, 1, .34, '#4a474f'), B(.05, .25, .34, 1.9, .5, .09, '#c48f56'), B(.05, .2, .46, 1.9, .09, .44, '#b07d4b')], fp(2, 1, .1));
A.lampPost = () => A.sprite('lamp', () => [Cy(.5, .5, 0, .14, .1, '#3c3a44'), Cy(.5, .5, .1, .045, 1.65, '#4a4754'), Cy(.5, .5, 1.75, .15, .28, '#ffe29a', { taper: 1.25 }), Cy(.5, .5, 2.03, .22, .16, '#3c3a44', { taper: .15 })], fp(1, 1, .3));
A.mailbox = () => A.sprite('mail', () => [Cy(.5, .5, 0, .06, .62, '#8a603c'), B(.26, .34, .62, .48, .36, .34, '#e05a48', { r: .14, dec: [F([.18, .3, .82, .5], '#fff')] }), B(.74, .46, .82, .05, .06, .32, '#ffd23f')], fp(1, 1, .3));
A.workbench = () => A.sprite('wb', () => [...legs(2, 1, .6, '#7a5434', .14), B(0, .05, .6, 2, .9, .13, '#c48f56'), B(.2, .25, .73, .5, .18, .13, '#9aa3ab'), B(.3, .42, .73, .08, .4, .06, '#a9744a'), B(1.3, .3, .73, .46, .46, .3, '#d9a764')], fp(2, 1, .08));
A.stall = () => A.sprite('stall', () => ordered([
  B(.1, .15, 0, .1, .1, 1.5, '#8a603c'), B(2.8, .15, 0, .1, .1, 1.5, '#8a603c'),
  B(.1, .5, 0, 2.8, .8, .62, '#d9a764', { dec: [F([.03, .12, .97, .9], '#c48f56'), { face: 'y', text: '🥕 🍅 🌽', u: .5, v: .52, size: 14, c: '#fff' }] }),
  ...[0, 1, 2, 3, 4, 5].flatMap((i) => [Bl(.4 + i * .44, .76, .72, .13, ['#e2463b', '#f08a2c', '#8fce5a', '#e2463b', '#f5cf3d', '#8b55b8'][i]), Bl(.55 + i * .42, 1.02, .7, .11, ['#f5cf3d', '#8fce5a', '#e2463b', '#f08a2c', '#8fce5a', '#f08a2c'][i])]),
  B(.1, 1.25, .62, .1, .1, .9, '#8a603c'), B(2.8, 1.25, .62, .1, .1, .9, '#8a603c'),
  { t: 'awn', x: -.05, y: .05, z: 1.45, w: 3.1, d: 1.45, h: .42, c: '#e05a48' },
]), fp(3, 1.5, .05));

/* ---------- farm buildings ---------- */
function barnShape(g, W, D, H, red) {
  const trim = '#fff6e6';
  /* side wall */
  A.poly(g, [P(W, 0, 0), P(W, D, 0), P(W, D, H), P(W, 0, H)], A.lin(g, ...P(W, D, 0), ...P(W, 0, 0), [[0, S(red, -0.2)], [1, S(red, -0.32)]]), 'rgba(60,20,10,.3)');
  for (let u = 0.25; u < D; u += 0.25) { g.strokeStyle = 'rgba(60,10,5,.2)'; g.lineWidth = 1; g.beginPath(); g.moveTo(...P(W, u, 0)); g.lineTo(...P(W, u, H)); g.stroke(); }
  A.windowOn(g, 'x', W, D * 0.34, D * 0.66, H * 0.34, H * 0.68);
  /* front with gambrel gable */
  const m = W / 2, gable = [P(0, D, 0), P(W, D, 0), P(W, D, H), P(W * 0.8, D, H + 0.72), P(m, D, H + 1.1), P(W * 0.2, D, H + 0.72), P(0, D, H)];
  A.poly(g, gable, A.lin(g, 0, P(m, D, H + 1.1)[1], 0, P(W, D, 0)[1], [[0, S(red, 0.08)], [1, S(red, -0.1)]]), 'rgba(60,20,10,.35)');
  g.save(); g.beginPath(); gable.forEach((p, i) => (i ? g.lineTo(...p) : g.moveTo(...p))); g.clip();
  for (let u = 0.22; u < W; u += 0.22) { g.strokeStyle = 'rgba(70,15,5,.18)'; g.lineWidth = 1; g.beginPath(); g.moveTo(...P(u, D, 0)); g.lineTo(...P(u, D, H + 1.2)); g.stroke(); }
  g.restore();
  /* big doors with X braces */
  const d0 = W * 0.28, d1 = W * 0.72, dh = H * 0.82;
  wallQ(g, 'y', D, d0 - 0.09, d1 + 0.09, 0, dh + 0.1, trim);
  wallQ(g, 'y', D, d0, d1, 0, dh, S(red, -0.12));
  g.strokeStyle = trim; g.lineWidth = 3;
  for (const [a, b] of [[d0, m], [m, d1]]) { g.beginPath(); g.moveTo(...P(a, D, 0.04)); g.lineTo(...P(b, D, dh)); g.moveTo(...P(b, D, 0.04)); g.lineTo(...P(a, D, dh)); g.stroke(); wallQ(g, 'y', D, a, b, 0, dh, null, trim, 2.5); }
  A.windowOn(g, 'y', D, m - 0.28, m + 0.28, H + 0.14, H + 0.58);
  /* roof: two visible slopes on each side */
  const roof = (ax, az, bx, bz, col) => {
    const pts = [P(ax, -0.15, az), P(ax, D + 0.22, az), P(bx, D + 0.22, bz), P(bx, -0.15, bz)];
    A.poly(g, pts, col, 'rgba(40,20,10,.3)');
    g.strokeStyle = 'rgba(0,0,0,.16)'; g.lineWidth = 1.1;
    for (let i = 1; i < 4; i++) { const k = i / 4; g.beginPath(); g.moveTo(...P(ax + (bx - ax) * k, -0.15, az + (bz - az) * k)); g.lineTo(...P(ax + (bx - ax) * k, D + 0.22, az + (bz - az) * k)); g.stroke(); }
  };
  const rc = '#8d5a46';
  roof(-0.18, H - 0.08, W * 0.2, H + 0.78, S(rc, -0.25)); roof(W * 0.2, H + 0.78, m, H + 1.18, S(rc, 0.18));
  roof(W + 0.18, H - 0.08, W * 0.8, H + 0.78, S(rc, -0.12)); roof(W * 0.8, H + 0.78, m, H + 1.18, S(rc, 0.02));
  g.strokeStyle = trim; g.lineWidth = 3.5; g.lineJoin = 'round'; g.beginPath();
  [P(-0.18, D + 0.22, H - 0.08), P(W * 0.2, D + 0.22, H + 0.78), P(m, D + 0.22, H + 1.18), P(W * 0.8, D + 0.22, H + 0.78), P(W + 0.18, D + 0.22, H - 0.08)].forEach((p, i) => (i ? g.lineTo(...p) : g.moveTo(...p))); g.stroke();
}
A.barn = (W = 3.4, D = 2.6, H = 1.5, col = '#cf4a3a') => A.sprite(`barn:${W}:${D}:${col}`, () => [fn(-.2, -.2, 0, W + .4, D + .45, H + 1.3, (g) => barnShape(g, W, D, H, col))], fp(W, D, .02));
A.silo = () => A.sprite('silo', () => [Cy(1, 1, 0, .8, 2.3, '#d8dde0'), Cy(1, 1, .5, .82, .08, '#a9b2b8'), Cy(1, 1, 1.2, .82, .08, '#a9b2b8'), Cy(1, 1, 1.9, .82, .08, '#a9b2b8'), Cy(1, 1, 2.3, .84, .5, '#cf4a3a', { taper: .45 }), Cy(1, 1, 2.8, .38, .24, '#cf4a3a', { taper: .1 })], fp(2, 2, .15));
/* windmill tower; the sails turn live, around A.MILL_HUB */
A.windmill = () => A.sprite('mill', () => [Cy(1, 1, 0, .86, .5, '#b9a68a', { taper: .9 }), Cy(1, 1, .5, .76, 2.1, '#f1e3c6', { taper: .68 }), Cy(1, 1, 2.6, .58, .7, '#c8503c', { taper: .2 }), B(.8, 1.62, 0, .4, .2, .8, '#8a5a3b', { r: .08 }), Cy(1, 1.58, 1.5, .14, .02, '#8fc6dc')], fp(2, 2, .1));
A.sails = (c, x, y, t) => {
  const [hx, hy] = P(x + 1.62, y + 1.62, 2.35);
  c.save(); c.translate(hx, hy); c.rotate(t * 0.7);
  for (let i = 0; i < 4; i++) {
    c.rotate(Math.PI / 2);
    c.fillStyle = '#8a603c'; c.fillRect(-2, 0, 4, 58);
    c.fillStyle = '#fbf3e0'; c.strokeStyle = '#a87f50'; c.lineWidth = 1; c.beginPath(); c.rect(2, 16, 15, 40); c.fill(); c.stroke();
    for (let k = 24; k < 56; k += 9) { c.beginPath(); c.moveTo(2, k); c.lineTo(17, k); c.stroke(); }
  }
  A.ellipse(c, 0, 0, 6, 6, '#c8503c'); A.ellipse(c, -1.5, -1.5, 2, 2, '#f08a76');
  c.restore();
};
A.coop = () => A.sprite('coop', () => ordered([
  B(.2, .2, 0, .14, .14, .3, '#8a603c'), B(1.9, .2, 0, .14, .14, .3, '#8a603c'), B(.2, 1.35, 0, .14, .14, .3, '#8a603c'), B(1.9, 1.35, 0, .14, .14, .3, '#8a603c'),
  B(.1, .1, .3, 2.05, 1.5, 1.05, '#f2c56b', { r: .04, dec: [F([.12, .25, .42, .98], '#7a4a2e'), F([.56, .22, .86, .6], '#fff6e6'), F([.6, .28, .82, .54], '#8fc6dc'), F([.25, .25, .75, .65], '#fff6e6', 'x'), F([.3, .31, .7, .59], '#8fc6dc', 'x')] }),
  B(.28, 1.6, .05, .5, .55, .08, '#a87f50'),
  { t: 'roof', x: -.1, y: -.1, z: 1.35, w: 2.45, d: 1.9, h: .75, c: '#c8503c', gable: '#f2c56b', axis: 'x', hip: false },
]), fp(2.3, 1.7, .05));
A.apiary = () => A.sprite('api', () => [0, 1].flatMap((i) => {
  const x = .15 + i * .98;
  return [B(x, .4, 0, .1, .1, .22, '#8a603c'), B(x + .55, .4, 0, .1, .1, .22, '#8a603c'), B(x, .34, .22, .7, .68, .3, '#ffd873', { r: .05 }), B(x + .02, .36, .52, .66, .64, .28, '#f7f0dc', { r: .05 }), B(x, .34, .8, .7, .68, .26, '#ffd873', { r: .05, dec: [F([.3, .55, .7, .72], '#4a342a')] }), { t: 'roof', x: x - .08, y: .26, z: 1.06, w: .86, d: .84, h: .34, c: '#c8503c', gable: '#f7f0dc', axis: 'x', hip: false }];
}), fp(2, 1.2, .1));
A.greenhouse = (built) => A.sprite('gh:' + built, () => [fn(-.2, -.2, 0, 4.4, 3.4, 2.4, (g) => {
  const W = 4, D = 3, H = 1.25;
  A.diamond(g, 0, 0, W, D, built ? '#c9b490' : '#b9a68a', 'rgba(80,60,40,.4)');
  if (built) for (let i = 0; i < 4; i++) { A.diamond(g, .35 + i * .9, .3, .55, 2.4, '#8a5a3b'); for (let k = 0; k < 6; k++) { const [x, y] = P(.62 + i * .9, .5 + k * .4, .12); A.ellipse(g, x, y, 7, 5, k % 2 ? '#4f9a48' : '#6fb24c'); A.ellipse(g, x + 2, y - 2, 2, 2, ['#e2463b', '#ffd23f', '#f08a2c', '#ee3f62'][i]); } }
  const glass = built ? 'rgba(190,236,245,.38)' : 'rgba(190,210,215,.14)', frame = built ? '#f4fbfb' : '#a9a29a';
  const panel = (pts) => A.poly(g, pts, glass, frame, 2);
  for (let i = 0; i < 4; i++) { panel([P(i, D, 0), P(i + 1, D, 0), P(i + 1, D, H), P(i, D, H)]); }
  for (let i = 0; i < 3; i++) { panel([P(W, i, 0), P(W, i + 1, 0), P(W, i + 1, H), P(W, i, H)]); }
  if (built) {
    panel([P(0, D, H), P(W, D, H), P(W, D / 2, H + .9), P(0, D / 2, H + .9)]);
    panel([P(0, 0, H), P(W, 0, H), P(W, D / 2, H + .9), P(0, D / 2, H + .9)]);
    panel([P(W, 0, H), P(W, D, H), P(W, D / 2, H + .9)]);
    for (let i = 1; i < 4; i++) { g.strokeStyle = frame; g.lineWidth = 2; g.beginPath(); g.moveTo(...P(i, D, H)); g.lineTo(...P(i, D / 2, H + .9)); g.lineTo(...P(i, 0, H)); g.stroke(); }
    g.strokeStyle = 'rgba(255,255,255,.7)'; g.lineWidth = 3; g.beginPath(); g.moveTo(...P(.3, D, .25)); g.lineTo(...P(.8, D, 1.05)); g.stroke();
  }
})], fp(4, 3, .05));

/* ---------- city ---------- */
const PROP = {
  coffee: () => [Cy(.5, .5, 0, .42, .62, '#ffffff', { taper: 1.2, top: '#6b3f22' }), B(.9, .42, .16, .22, .12, .32, '#ffffff'), Bl(.45, .45, .95, .13, '#f4ece0'), Bl(.6, .55, 1.2, .1, '#f4ece0')],
  juice: () => [Cy(.5, .5, 0, .34, .7, '#ffb02e', { taper: 1.25 }), Cy(.62, .42, .6, .03, .6, '#e05a48'), Bl(.2, .72, .72, .2, '#ff8a1f')],
  flower: () => [Cy(.5, .5, 0, .3, .3, '#d98a5a', { taper: 1.25 }), Lf(.5, .5, .55, .36, '#4f9a48', { dots: '#ff7fa8', n: 14, seed: 3 })],
  bakery: () => [B(-.1, .2, 0, 1.2, .6, .5, '#e0a152', { r: .28, dec: [F([.2, .06, .3, .5], '#f7d495'), F([.45, .06, .55, .5], '#f7d495'), F([.7, .06, .8, .5], '#f7d495')] })],
  grocery: () => [B(.1, .1, 0, .8, .8, .4, '#c48f56'), Bl(.3, .4, .52, .2, '#e2463b'), Bl(.65, .35, .55, .22, '#8fce5a'), Bl(.5, .7, .5, .2, '#f08a2c')],
  hardware: () => [B(.42, .42, 0, .16, .16, .9, '#9a6b42'), B(.1, .36, .8, .8, .28, .3, '#9aa3ab')],
  restaurant: () => [Cy(.5, .5, 0, .46, .06, '#ffffff'), Cy(.5, .5, .06, .34, .34, '#d8dde0', { taper: .5 }), Bl(.5, .5, .5, .08, '#ffd23f')],
  clothing: () => [Cy(.5, .5, 0, .04, .8, '#9aa3ab'), B(.2, .4, .4, .6, .2, .55, '#6c7fc4', { r: .1 }), Bl(.5, .5, 1.08, .14, '#e8b98f')],
  furniture: () => [B(0, .2, 0, 1.1, .6, .26, '#c2554b', { r: .14 }), B(0, .2, .26, 1.1, .2, .4, '#c2554b', { r: .1 })],
  supermarket: () => [B(.05, .25, .24, .9, .5, .4, '#9aa3ab', { r: .08 }), Cy(.2, .7, 0, .1, .2, '#3c3a44'), Cy(.8, .7, 0, .1, .2, '#3c3a44')],
};
/* state: 0 for sale, 1 waiting for renovation, 2+ open (level + 1) */
A.shop = (id, state, lit, lang) => A.sprite(`shop:${id}:${state}:${lit}:${lang}`, () => {
  const def = G.data.SHOPS[id], open = state >= 2, lvl = state - 1;
  const worn = state === 1, fresh = !worn;
  const wall = worn ? '#cabfae' : S(def.color, open ? .74 : .66), trim = worn ? '#948a80' : def.color;
  const W = 4, Dp = 3, H = id === 'supermarket' ? 2.9 : 2.5;
  const list = [
    B(0, 0, 0, W, Dp, H, wall, { sharp: true }),
    fn(0, 0, 0, W, Dp, H, (g) => {
      wallQ(g, 'y', Dp, 0, W, 0, .22, S(trim, -.25)); wallQ(g, 'x', W, 0, Dp, 0, .22, S(trim, -.35));
      /* display window with the goods inside */
      for (const [u0, u1] of [[.3, 1.45], [2.55, 3.7]]) {
        A.windowOn(g, 'y', Dp, u0, u1, .45, 1.35, { lit: lit && open, frame: fresh ? '#fffaf0' : '#d8d0c4' });
        if (fresh) { const [x, y] = P((u0 + u1) / 2, Dp, .66); g.font = '15px system-ui'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(def.icon, x, y); }
      }
      A.doorOn(g, 'y', Dp, 1.65, 2.35, 1.4, S(trim, -.1));
      A.windowOn(g, 'x', W, .35, 1.25, .7, 1.6, { lit: lit && open }); A.windowOn(g, 'x', W, 1.75, 2.65, .7, 1.6, { lit: lit && open });
      /* sign board */
      wallQ(g, 'y', Dp, .25, W - .25, H - .66, H - .14, fresh ? S(trim, -.14) : '#8d8379', '#fff6e2', 2.5);
      A.faceText(g, { x: 0, y: 0, z: 0, w: W, d: Dp, h: H }, 'y', .5, .4 / H, G.N(def.n), 13, '#fffdf6');
      if (worn) { for (const [a, b] of [[.35, 1.4], [2.6, 3.65]]) { wallQ(g, 'y', Dp, a, b, .75, .92, '#9b7248'); wallQ(g, 'y', Dp, a, b, 1.1, 1.26, '#9b7248'); } }
      if (state === 0) { wallQ(g, 'y', Dp, 1.45, 2.55, .65, 1.15, '#ffffff', '#c2362b', 2.5); A.faceText(g, { x: 0, y: 0, z: 0, w: W, d: Dp, h: H }, 'y', .5, 1 - .9 / H, lang === 'ar' ? 'للبيع' : 'FOR SALE', 10, '#c2362b'); }
    }),
    B(-.14, -.14, H, W + .28, Dp + .28, .2, trim, { r: .04 }),
    B(.2, .2, H + .2, W - .4, Dp - .4, .1, S(wall, -.12), { sharp: true }),
  ];
  if (fresh) list.push({ t: 'awn', x: .12, y: Dp, z: 1.45, w: W - .24, d: .62, h: .36, c: def.color });
  const prop = (PROP[id] || (() => []))().map((s) => ({ ...s, x: s.x + 1.5, y: s.y + 1, z: s.z + H + .3 }));
  if (fresh) list.push(...prop);
  if (lvl >= 2) list.push(Cy(.3, Dp + .72, 0, .2, .34, '#c96f48', { taper: 1.2 }), Lf(.3, Dp + .72, .62, .26, '#4f9a48', { dots: '#ffd23f', seed: 2 }), Cy(W - .3, Dp + .72, 0, .2, .34, '#c96f48', { taper: 1.2 }), Lf(W - .3, Dp + .72, .62, .26, '#4f9a48', { dots: '#ff8fa3', seed: 4 }));
  if (lvl >= 3) list.push(B(.5, .5, H + .3, .55, .55, .5, '#f4c542'), Bl(.78, .78, H + 1.05, .24, '#ffe27a'));
  return ordered(list);
}, fp(4, 3, 0));
/* homes and offices that fill out the city streets */
A.block = (v, lit) => A.sprite(`block:${v}:${lit}`, () => {
  const wall = ['#f2d5b8', '#cfe0d4', '#e8d3e2', '#d6def0', '#f5e2a8'][v % 5], roof = ['#b85c48', '#4f7f8a', '#8a5f9a', '#56749a', '#a8743c'][v % 5], H = 2.2 + (v % 3) * .45;
  return ordered([B(0, 0, 0, 3, 2.6, H, wall, { sharp: true }), fn(0, 0, 0, 3, 2.6, H, (g) => {
    A.doorOn(g, 'y', 2.6, 1.15, 1.85, 1.25, S(roof, -.1));
    for (let z = .55; z + .7 < H + .05; z += 1.1) { for (const u of [.25, 2.1]) A.windowOn(g, 'y', 2.6, u, u + .65, z, z + .7, { lit }); A.windowOn(g, 'x', 3, .45, 1.1, z, z + .7, { lit }); A.windowOn(g, 'x', 3, 1.55, 2.2, z, z + .7, { lit: false }); }
  }), { t: 'roof', x: -.22, y: -.22, z: H, w: 3.44, d: 3.04, h: 1.1, c: roof, gable: S(wall, -.06) }]);
}, fp(3, 2.6, 0));
A.fountain = () => A.sprite('fountain', () => ordered([Cy(2, 2, 0, 1.9, .34, '#d9d2c6', { top: '#c4bcae' }), Cy(2, 2, .34, 1.6, .02, '#5fb8d8', { top: '#7fd0ee' }), Cy(2, 2, .34, .34, .7, '#d9d2c6'), Cy(2, 2, 1.04, .72, .14, '#d9d2c6', { taper: 1.25, top: '#7fd0ee' }), Cy(2, 2, 1.18, .14, .45, '#d9d2c6'), Cy(2, 2, 1.63, .3, .1, '#d9d2c6', { taper: 1.25, top: '#9fe0f5' })]), fp(4, 4, .2));
A.car = (col, dir) => A.sprite(`car:${col}:${dir}`, () => {
  const wheel = (x, y) => Cy(x, y, 0, .2, .3, '#2f2d36', { top: '#4a4752' });
  const s = [wheel(.35, .9), wheel(1.55, .9), B(.05, .12, .14, 1.9, .84, .38, col, { r: .16 }), B(.5, .18, .52, 1.0, .72, .36, col, { r: .16, dec: [F([.08, .14, .46, .8], '#bfe6f5'), F([.54, .14, .92, .8], '#bfe6f5'), F([.12, .14, .88, .8], '#bfe6f5', 'x')] }), B(1.86, .2, .24, .1, .18, .14, '#ffe27a'), B(1.86, .7, .24, .1, .18, .14, '#ffe27a')];
  return dir === 'x' ? s : A.rotate(s, 1, 2, 1.08);
}, fp(dir === 'x' ? 2 : 1.08, dir === 'x' ? 1.08 : 2, .08));
})();
