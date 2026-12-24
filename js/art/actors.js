/* People, animals, crops and vehicles drawn as vector paths at screen position. */
(() => {
const A = G.art;
const E = A.ellipse;
A.SKINS = ['#f6d3b3', '#e8b98f', '#c98f62', '#9a6541', '#6e4429'];
A.HAIRS = ['#1f1a18', '#5a3825', '#a9713d', '#d9b25f', '#8b2f22', '#9aa0a8'];
A.HAIRSTYLES = [['Short', 'قصير'], ['Side part', 'فرق جانبي'], ['Curly', 'مجعد'], ['Long', 'طويل'], ['Tied', 'مربوط'], ['Buzz', 'حلاقة خفيفة']];
A.SHIRTS = ['#3f7fb5', '#e8913a', '#6f8f4e', '#c2554b', '#7c6bb0', '#2f3b52', '#f4f1ea', '#d9808c'];
A.PANTS = ['#35405a', '#6b5437', '#3f3f46', '#8a8f99', '#4f6b4a', '#f4f1ea'];
A.OUTFITS = { tee: ['T-shirt', 'تيشيرت'], hoodie: ['Hoodie', 'هودي'], jacket: ['Jacket', 'جاكيت'], thobe: ['Thobe', 'ثوب'] };
A.BEARDS = { none: ['Clean', 'بدون'], stubble: ['Stubble', 'خفيفة'], short: ['Short beard', 'دقن قصير'], full: ['Full beard', 'لحية'] };
A.ACCS = { none: ['None', 'بدون'], glasses: ['Glasses', 'نظارة'], cap: ['Cap', 'كاب'], headphones: ['Headphones', 'سماعات'], shemagh: ['Shemagh', 'شماغ'] };

const rr = (c, x, y, w, h, r, fill) => { c.beginPath(); c.roundRect(x, y, w, h, r); c.fillStyle = fill; c.fill(); };
const limb = (c, x0, y0, x1, y1, w, color) => { c.strokeStyle = color; c.lineWidth = w; c.lineCap = 'round'; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke(); };
/* a rounded 3D-looking limb: dark core, lit stripe */
const tube = (c, pts, w, color) => {
  c.lineCap = 'round'; c.lineJoin = 'round';
  const stroke = (lw, col, dx) => { c.strokeStyle = col; c.lineWidth = lw; c.beginPath(); pts.forEach((p, i) => (i ? c.lineTo(p[0] + dx, p[1]) : c.moveTo(p[0] + dx, p[1]))); c.stroke(); };
  stroke(w, A.shade(color, -0.22), 0); stroke(w * 0.72, color, -w * 0.1); stroke(w * 0.26, A.shade(color, 0.2), -w * 0.22);
};
const ball = (c, x, y, rx, ry, color) => E(c, x, y, rx, ry, A.rad(c, x - rx * 0.35, y - ry * 0.4, Math.max(rx, ry) * 1.6, [[0, A.shade(color, 0.22)], [0.45, color], [1, A.shade(color, -0.26)]]));

/* x,y = feet. o: {flip, back, walk (phase|null), act, t, sit} */
A.person = (c, x, y, look, o = {}) => {
  const skin = A.SKINS[look.skin], hair = A.HAIRS[look.hc], thobe = look.outfit === 'thobe';
  const t = o.t || 0, walking = o.walk != null, act = o.act;
  const ph = walking ? o.walk : 0, sw = walking ? Math.sin(ph) : 0;
  const bob = walking ? Math.abs(Math.cos(ph)) * 2 : Math.sin(t * 2.2) * 0.7;
  c.save(); c.translate(x, y);
  if (!o.sit) A.shadow(c, 0, 0, 16, 7.5, 0.34);
  if (o.flip) c.scale(-1, 1);
  const f = o.back ? 0 : 2; /* three-quarter shift of the face */
  c.translate(0, -bob + (o.sit ? -7 : 0));
  /* legs and shoes */
  const shoe = '#6b3f2a';
  const foot = (fx, fy) => { E(c, fx + 1.5, fy + 1, 5.6, 2.6, '#efe6d8'); ball(c, fx + 1, fy - 1, 5.2, 3.3, shoe); };
  if (o.sit) {
    tube(c, [[-4, -16], [5, -10], [6, -2]], 7.4, look.pants); foot(6, -2);
    tube(c, [[4, -17], [13, -11], [14, -3]], 7.4, look.pants); foot(14, -3);
  } else {
    for (const [hx, s] of [[-4.2, sw], [4.2, -sw]]) {
      const lift = Math.max(0, s) * 3.2, fx = hx + s * 5.5, fy = -2.5 - lift;
      tube(c, [[hx, -18], [hx + s * 2.4 + Math.max(0, s) * 1.5, -10.5 - lift * 0.5], [fx, fy - 1]], 7.6, thobe ? look.shirt : look.pants);
      foot(fx, fy);
    }
  }
  /* back arm */
  const swing = Math.sin(t * 11);
  let lh = [-13 - sw * 2, -19 - sw * 1], rh = [13 + sw * 2, -19 + sw * 1];
  if (act === 'hoe') { rh = [14, -31 + swing * 10]; lh = [4, -24 + swing * 7]; }
  if (act === 'water') { rh = [16, -24]; }
  if (act === 'pick') { rh = [13, -11 + swing * 4]; lh = [-13, -13 - swing * 4]; }
  if (act === 'cook' || act === 'type') { rh = [14, -23 + swing * 2]; lh = [6, -23 - swing * 2]; }
  if (act === 'cheer') { rh = [16, -47 + swing * 2]; lh = [-16, -47 - swing * 2]; }
  if (act === 'wave') { rh = [17 + swing * 3, -42]; }
  const arm = (sx, h) => {
    const elbow = [(sx + h[0]) / 2 + Math.sign(sx) * 2.4, (-31 + h[1]) / 2 + 1.5];
    tube(c, [[sx, -31], elbow, h], 6.2, look.shirt);
    ball(c, h[0], h[1], 3.3, 3.3, skin);
  };
  const farLeft = !act || act === 'pick' || act === 'cheer';
  if (farLeft) arm(-8.5, lh);
  /* torso */
  const body = () => {
    c.beginPath();
    if (thobe) { c.moveTo(-6, -36); c.quadraticCurveTo(-11, -34, -10, -26); c.lineTo(-11.5, -7); c.quadraticCurveTo(0, -3.5, 11.5, -7); c.lineTo(10, -26); c.quadraticCurveTo(11, -34, 6, -36); }
    else { c.moveTo(-6, -36); c.quadraticCurveTo(-11.5, -34.5, -10, -25); c.lineTo(-9, -16.5); c.quadraticCurveTo(0, -12.5, 9, -16.5); c.lineTo(10, -25); c.quadraticCurveTo(11.5, -34.5, 6, -36); }
    c.closePath();
  };
  body(); c.fillStyle = A.lin(c, -11, 0, 11, 0, [[0, A.shade(look.shirt, 0.16)], [0.45, look.shirt], [1, A.shade(look.shirt, -0.26)]]); c.fill();
  c.strokeStyle = 'rgba(50,25,10,.25)'; c.lineWidth = 0.9; c.stroke();
  if (!thobe) {
    tube(c, [[-6, -17], [6, -17]], 4.4, look.pants);
    if (look.outfit === 'jacket' && !o.back) { rr(c, f - 3, -35, 6, 19, 2, '#f7f3ea'); limb(c, f - 3, -35, f - 0.6, -28, 1.4, A.shade(look.shirt, -0.3)); limb(c, f + 3, -35, f + 0.6, -28, 1.4, A.shade(look.shirt, -0.3)); }
    if (look.outfit === 'hoodie') { ball(c, o.back ? 0 : -1, -34, o.back ? 8.5 : 9, o.back ? 6 : 3.6, A.shade(look.shirt, -0.1)); if (!o.back) { rr(c, f - 6, -25, 12, 6, 3, A.shade(look.shirt, -0.13)); limb(c, f - 2, -33, f - 2.5, -27, 1, '#f4f1ea'); limb(c, f + 2, -33, f + 2.5, -27, 1, '#f4f1ea'); } }
    if (look.outfit === 'tee' && !o.back) { c.beginPath(); c.arc(f, -35.5, 4, 0, Math.PI); c.fillStyle = A.shade(skin, -0.08); c.fill(); }
  } else if (!o.back) { limb(c, f, -34, f, -20, 1, 'rgba(0,0,0,.25)'); for (const yy of [-31, -27, -23]) E(c, f + 1.6, yy, 0.8, 0.8, 'rgba(0,0,0,.35)'); }
  /* front arm and whatever it holds */
  if (!farLeft) arm(-8.5, lh);
  arm(8.5, rh);
  const [rx, ry] = rh;
  if (act === 'hoe') { tube(c, [[lh[0] - 2, lh[1] + 3], [rx + 8, ry - 7]], 2.8, '#9a6b42'); rr(c, rx + 4, ry - 12, 11, 5, 2, '#9aa3ab'); }
  if (act === 'water') { ball(c, rx + 6, ry + 1, 7, 6, '#4f9fd0'); tube(c, [[rx + 11, ry], [rx + 19, ry - 5]], 2.8, '#3f86b5'); for (let i = 0; i < 5; i++) { const k = (t * 2 + i / 5) % 1; E(c, rx + 20 + k * 7, ry - 4 + k * 24, 1.4, 2.4, `rgba(120,200,245,${1 - k * 0.6})`); } }
  if (act === 'cook') { E(c, 16, -26, 8, 3.4, '#4a474f'); tube(c, [[23, -26], [30, -27]], 2.8, '#4a474f'); ball(c, 16, -30 - Math.abs(swing) * 6, 3, 3, '#f2b33d'); }
  if (act === 'pick') ball(c, rx + 2, ry - 2, 3, 3, '#8fce5a');
  /* head */
  const hy = -48.5, R = 13.4, hs = look.hair;
  if (!o.back) ball(c, -11.6, hy + 2, 2.8, 3.6, skin);
  rr(c, -3.6, -39, 7.2, 5, 2, A.shade(skin, -0.16));
  c.beginPath(); c.moveTo(-R, hy - 2); c.bezierCurveTo(-R, hy - R * 1.3, R, hy - R * 1.3, R, hy - 2); c.bezierCurveTo(R, hy + 8, 6 + f, hy + R * 0.98, f, hy + R * 0.98); c.bezierCurveTo(-6 + f, hy + R * 0.98, -R, hy + 8, -R, hy - 2);
  c.fillStyle = A.rad(c, -4, hy - 4, R * 1.7, [[0, A.shade(skin, 0.18)], [0.55, skin], [1, A.shade(skin, -0.2)]]); c.fill();
  const hairFill = () => A.lin(c, -R, hy - R - 4, R, hy + R, [[0, A.shade(hair, 0.22)], [0.5, hair], [1, A.shade(hair, -0.3)]]);
  if (!o.back) {
    const blink = (t + x * 0.013) % 3.7 < 0.11;
    for (const ex of [f - 4.6, f + 4.8]) {
      if (blink) limb(c, ex - 2.2, hy + 1.4, ex + 2.2, hy + 1.4, 1.4, '#3b2418');
      else { E(c, ex, hy + 1.2, 2.7, 3.2, '#ffffff'); E(c, ex + 0.5, hy + 1.6, 2, 2.4, '#4a2c1a'); E(c, ex + 0.6, hy + 1.8, 1.1, 1.4, '#1b0f08'); E(c, ex - 0.2, hy + 0.5, 0.8, 0.8, '#ffffff'); }
      c.strokeStyle = A.shade(hair, -0.1); c.lineWidth = 1.7; c.lineCap = 'round'; c.beginPath(); c.moveTo(ex - 2.6, hy - 3.6); c.quadraticCurveTo(ex, hy - 5.2, ex + 2.6, hy - 3.8); c.stroke();
    }
    E(c, f + 1.2, hy + 5, 1.7, 1.2, A.shade(skin, -0.14));
    const beard = look.beard || 'none';
    if (beard !== 'none') {
      c.beginPath(); c.moveTo(-R + 1.6, hy + 2); c.bezierCurveTo(-R + 2, hy + 10, f - 6, hy + R + (beard === 'full' ? 4 : 0.4), f, hy + R + (beard === 'full' ? 4.5 : 0.4));
      c.bezierCurveTo(f + 6, hy + R + (beard === 'full' ? 4 : 0.4), R - 1, hy + 10, R - 0.8, hy + 2); c.bezierCurveTo(R - 5, hy + 8, f + 5, hy + 6, f, hy + 6.4); c.bezierCurveTo(f - 5, hy + 6, -R + 6, hy + 8, -R + 1.6, hy + 2);
      c.globalAlpha = beard === 'stubble' ? 0.3 : 0.96; c.fillStyle = hair; c.fill(); c.globalAlpha = 1;
    }
    const happy = act === 'cheer' || act === 'wave';
    c.beginPath(); c.arc(f + 0.4, hy + 7, happy ? 3.4 : 2.7, 0.2, Math.PI - 0.2); c.strokeStyle = '#8a3f30'; c.lineWidth = 1.4; c.stroke();
    if (happy) { c.closePath(); c.fillStyle = '#8a3f30'; c.fill(); }
    E(c, f - 8, hy + 5.6, 2.8, 1.8, 'rgba(240,100,90,.3)'); E(c, f + 8.6, hy + 5.6, 2.4, 1.7, 'rgba(240,100,90,.3)');
  }
  /* hair */
  const top = (dip, side) => { c.beginPath(); c.moveTo(-R - 0.6, hy + side); c.bezierCurveTo(-R - 2.4, hy - R * 1.55, R + 2.4, hy - R * 1.55, R + 0.6, hy + side); c.quadraticCurveTo(R - 3, hy - 4, 5, hy - dip); c.quadraticCurveTo(-4, hy - dip - 3, -R + 3, hy - 3); c.closePath(); c.fillStyle = hairFill(); c.fill(); };
  if (o.back) {
    E(c, 0, hy - 1, R + 0.6, R + 0.6, hairFill());
    if (hs === 3) rr(c, -R - 0.5, hy - 2, R * 2 + 1, 19, 9, hairFill());
    if (hs === 4) ball(c, 0, hy + 11, 5.4, 7.6, hair);
    if (hs === 2) for (const [dx, dy, r] of [[-10, -6, 6], [-3, -12, 6.5], [5, -12, 6.5], [11, -5, 6], [-8, 5, 6], [8, 5, 6], [0, 2, 7]]) ball(c, dx, hy + dy, r, r, hair);
  } else if (hs === 2) {
    for (const [dx, dy, r] of [[-11, -4, 5.5], [-8, -10, 6], [-1, -13.5, 6.4], [7, -11.5, 6.2], [11.5, -5, 5], [-12, 3, 3.6], [1, -8.5, 5]]) ball(c, dx, hy + dy, r, r, hair);
  } else if (hs === 5) { c.globalAlpha = 0.85; top(8.5, -3); c.globalAlpha = 1; }
  else {
    top(hs === 1 ? 5.5 : 7, hs === 3 ? 6 : 1);
    if (hs === 1) { c.beginPath(); c.moveTo(-9, hy - 9); c.bezierCurveTo(-2, hy - 21, 14, hy - 18, 14.4, hy - 4); c.quadraticCurveTo(7, hy - 11, -9, hy - 7); c.fillStyle = hairFill(); c.fill(); }
    if (hs === 0) { c.beginPath(); c.moveTo(-6, hy - 12); c.bezierCurveTo(0, hy - 22, 12, hy - 18, 12, hy - 8); c.quadraticCurveTo(4, hy - 12, -6, hy - 9); c.fillStyle = hairFill(); c.fill(); }
    if (hs === 3) { tube(c, [[-R + 1.5, hy - 3], [-R + 0.5, hy + 14]], 6, hair); tube(c, [[R - 1.5, hy - 3], [R - 0.5, hy + 13]], 5, hair); }
    if (hs === 4) ball(c, -R - 1, hy - 6, 5.6, 6.6, hair);
  }
  if (hs !== 2 && hs !== 5) { c.strokeStyle = 'rgba(255,255,255,.28)'; c.lineWidth = 1.8; c.lineCap = 'round'; c.beginPath(); c.arc(-1, hy - 2, R - 2.5, Math.PI * 1.2, Math.PI * 1.45); c.stroke(); }
  const acc = look.acc;
  if (acc === 'glasses' && !o.back) { c.strokeStyle = '#2b2b30'; c.lineWidth = 1.3; for (const ex of [f - 4.6, f + 4.8]) { c.beginPath(); c.roundRect(ex - 3.9, hy - 2.2, 7.8, 7, 3); c.fillStyle = 'rgba(190,225,255,.18)'; c.fill(); c.stroke(); } limb(c, f - 0.7, hy + 0.6, f + 0.9, hy + 0.6, 1.3, '#2b2b30'); }
  if (acc === 'cap') { c.beginPath(); c.moveTo(-R - 0.6, hy - 5); c.bezierCurveTo(-R - 1, hy - R * 1.6, R + 1, hy - R * 1.6, R + 0.6, hy - 5); c.closePath(); c.fillStyle = A.lin(c, -R, 0, R, 0, [[0, '#e0665a'], [1, '#a23c34']]); c.fill(); if (!o.back) rr(c, f - 1, hy - 8, 19, 4.2, 2.1, '#a5433b'); E(c, 0, hy - 17.4, 2, 1.5, '#a5433b'); }
  if (acc === 'headphones') { c.strokeStyle = '#34343c'; c.lineWidth = 3.4; c.beginPath(); c.arc(0, hy - 1, R + 2, Math.PI * 1.02, Math.PI * 1.98); c.stroke(); ball(c, -R - 1.4, hy + 1, 4, 5.6, '#e8913a'); if (o.back) ball(c, R + 1.4, hy + 1, 4, 5.6, '#e8913a'); }
  if (acc === 'shemagh') {
    c.beginPath();
    if (o.back) { c.moveTo(-R - 1, hy - 2); c.bezierCurveTo(-R, hy - 24, R, hy - 24, R + 1, hy - 2); c.lineTo(R + 5, hy + 17); c.lineTo(0, hy + 24); c.lineTo(-R - 5, hy + 17); c.closePath(); }
    else { c.moveTo(-R - 1, hy - 1); c.bezierCurveTo(-R, hy - 25, R, hy - 25, R + 1, hy - 1); c.lineTo(R + 4, hy + 18); c.lineTo(R - 4, hy + 13); c.lineTo(R - 2.5, hy - 3); c.quadraticCurveTo(0, hy - 11, -R + 2.5, hy - 3); c.lineTo(-R + 4, hy + 13); c.lineTo(-R - 5, hy + 19); c.closePath(); }
    c.fillStyle = A.lin(c, -R, hy - 20, R, hy + 18, [[0, '#ffffff'], [1, '#e9e0d6']]); c.fill(); c.save(); c.clip();
    for (let i = -28; i < 30; i += 5) { limb(c, i - 12, hy - 24, i + 16, hy + 26, 0.9, 'rgba(196,48,44,.72)'); limb(c, i + 16, hy - 24, i - 12, hy + 26, 0.9, 'rgba(196,48,44,.72)'); }
    c.restore(); tube(c, [[-R + 1.5, hy - 10], [0, hy - 13.5], [R - 1.5, hy - 10]], 3.2, '#26222a');
  }
  c.restore();
};

A.vehicle = (c, x, y, kind, flip, t) => {
  c.save(); c.translate(x, y); if (flip) c.scale(-1, 1);
  const wheel = (wx, wy, r) => { E(c, wx, wy, r, r, '#2e2d33'); E(c, wx, wy, r * .45, r * .45, '#c9ced4'); limb(c, wx, wy, wx + Math.cos(t * 14) * r * .8, wy + Math.sin(t * 14) * r * .8, 1, '#c9ced4'); };
  if (kind === 'bike') { wheel(-13, -6, 7.5); wheel(14, -6, 7.5); limb(c, -13, -6, -2, -18, 2.6, '#c2554b'); limb(c, -2, -18, 14, -6, 2.6, '#c2554b'); limb(c, -2, -18, 10, -20, 2.6, '#c2554b'); limb(c, 10, -22, 14, -6, 2.4, '#8a8f99'); limb(c, 8, -23, 14, -23, 2.4, '#333'); }
  if (kind === 'scooter') { wheel(-13, -5, 6.5); wheel(15, -5, 6.5); rr(c, -20, -16, 22, 11, 6, '#3e9e9a'); rr(c, -3, -10, 18, 5, 2, '#2f7d79'); limb(c, 14, -8, 11, -30, 5, '#3e9e9a'); limb(c, 7, -30, 15, -31, 3, '#333'); E(c, 14, -24, 3, 3, '#ffe27a'); rr(c, -17, -20, 14, 5, 2.5, '#4a342a'); }
  if (kind === 'car') { rr(c, -28, -22, 58, 17, 8, '#c2554b'); rr(c, -16, -36, 32, 17, 9, '#c2554b'); rr(c, -12, -33, 12, 11, 4, '#bfe3ee'); rr(c, 3, -33, 10, 11, 4, '#bfe3ee'); E(c, 28, -15, 3, 3.5, '#ffe27a'); E(c, -27, -15, 2.5, 3.5, '#8e2a24'); wheel(-16, -6, 8); wheel(17, -6, 8); }
  c.restore();
};

A.animal = (c, x, y, kind, t, flip) => {
  c.save(); c.translate(x, y); if (flip) c.scale(-1, 1);
  const peck = Math.max(0, Math.sin(t * 2 + x)) > .9 ? 4 : 0;
  if (kind === 'chicken') { E(c, 0, 0, 7, 3, 'rgba(0,0,0,.18)'); limb(c, -2, -1, -2, -5, 1.2, '#e8a23a'); limb(c, 2, -1, 2, -5, 1.2, '#e8a23a'); E(c, -1, -9, 8, 6.5, '#fffaf0'); E(c, -8, -12, 3.5, 4, '#efe6d4'); E(c, 6, -15 + peck, 4.5, 4.5, '#fffaf0'); E(c, 6, -20 + peck, 2, 2.4, '#d8423a'); E(c, 11, -14 + peck, 2.6, 1.6, '#f0a02c'); E(c, 7.4, -16 + peck, 1, 1, '#222'); }
  if (kind === 'duck') { E(c, -1, -5, 9, 5.5, '#fffaf0'); E(c, -9, -8, 3.5, 3, '#fffaf0'); E(c, -2, -6, 5, 3, '#efe6d4'); E(c, 6, -11, 4.6, 4.6, '#fffaf0'); E(c, 11, -10, 3.2, 1.7, '#f0a02c'); E(c, 7.4, -12, 1, 1, '#222'); }
  if (kind === 'cow') { E(c, 0, 0, 19, 7, 'rgba(0,0,0,.18)'); for (const lx of [-12, -5, 6, 12]) limb(c, lx, -2, lx, -12, 4, '#e9e4da'); rr(c, -17, -28, 32, 19, 9, '#fbf8f1'); E(c, -8, -21, 6, 5, '#3c3433'); E(c, 6, -25, 5, 4, '#3c3433'); rr(c, 9, -37 + peck, 15, 15, 7, '#fbf8f1'); rr(c, 14, -29 + peck, 11, 8, 4, '#f0aaa6'); E(c, 17, -32 + peck, 1.4, 1.8, '#222'); limb(c, 12, -36 + peck, 9, -40 + peck, 2.5, '#d8c493'); limb(c, 21, -36 + peck, 23, -40 + peck, 2.5, '#d8c493'); limb(c, -17, -24, -21, -14, 1.6, '#3c3433'); }
  if (kind === 'sheep') { E(c, 0, 0, 15, 6, 'rgba(0,0,0,.18)'); for (const lx of [-8, -3, 4, 9]) limb(c, lx, -2, lx, -10, 3, '#4a3f3a'); for (const [dx, dy, r] of [[-9, -15, 8], [0, -20, 9], [8, -15, 8], [-2, -13, 9]]) E(c, dx, dy, r, r, '#f5f0e6'); E(c, 14, -19 + peck, 6, 7, '#4a3f3a'); E(c, 13, -26 + peck, 5, 4, '#f5f0e6'); E(c, 16, -20 + peck, 1.2, 1.5, '#fff'); }
  if (kind === 'bee') { for (let i = 0; i < 4; i++) { const bx = Math.cos(t * 3 + i * 1.7) * 16, by = -26 + Math.sin(t * 4.3 + i * 2) * 8; E(c, bx - 1, by - 3, 2.4, 1.6, 'rgba(255,255,255,.85)'); E(c, bx, by, 3, 2.2, '#ffc928'); limb(c, bx, by - 2, bx, by + 2, 1.2, '#33241c'); } }
  c.restore();
};

})();
