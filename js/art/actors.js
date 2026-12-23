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
A.ACCS = { none: ['None', 'بدون'], glasses: ['Glasses', 'نظارة'], cap: ['Cap', 'كاب'], headphones: ['Headphones', 'سماعات'], shemagh: ['Shemagh', 'شماغ'] };

const rr = (c, x, y, w, h, r, fill) => { c.beginPath(); c.roundRect(x, y, w, h, r); c.fillStyle = fill; c.fill(); };
const limb = (c, x0, y0, x1, y1, w, color) => { c.strokeStyle = color; c.lineWidth = w; c.lineCap = 'round'; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke(); };

/* x,y = feet. o: {flip, back, walk (phase|null), act, t, sit, sleep} */
A.person = (c, x, y, look, o = {}) => {
  const skin = A.SKINS[look.skin], hair = A.HAIRS[look.hc], thobe = look.outfit === 'thobe';
  const t = o.t || 0, walking = o.walk != null;
  const sw = walking ? Math.sin(o.walk) * 4.5 : 0;
  const bob = walking ? Math.abs(Math.cos(o.walk)) * 1.6 : Math.sin(t * 2.4) * 0.6;
  c.save(); c.translate(x, y);
  if (!o.sit) E(c, 0, 0, 12, 5.5, 'rgba(40,30,20,.22)');
  if (o.flip) c.scale(-1, 1);
  const lift = o.sit ? -8 : 0;
  c.translate(0, -bob + lift);
  const shoe = '#4a342a';
  if (o.sit) { limb(c, -4, -10, 4, -5, 6, look.pants); limb(c, 3, -10, 10, -5, 6, look.pants); E(c, 6, -3, 4, 2.6, shoe); E(c, 12, -3, 4, 2.6, shoe); }
  else {
    limb(c, -4, -15, -4 + sw, -3, 6.4, look.pants); limb(c, 4, -15, 4 - sw, -3, 6.4, look.pants);
    E(c, -3.4 + sw, -2 - Math.max(0, sw) * .4, 4.4, 2.7, shoe); E(c, 4.6 - sw, -2 - Math.max(0, -sw) * .4, 4.4, 2.7, shoe);
  }
  /* torso */
  if (thobe) { c.beginPath(); c.moveTo(-8, -30); c.lineTo(8, -30); c.lineTo(10, -6); c.lineTo(-10, -6); c.closePath(); c.fillStyle = look.shirt; c.fill(); c.strokeStyle = 'rgba(0,0,0,.18)'; c.lineWidth = 1; c.stroke(); if (!o.back) limb(c, 0, -28, 0, -18, 1, 'rgba(0,0,0,.25)'); }
  else {
    rr(c, -9, -31, 18, 18, 6, look.shirt);
    rr(c, 3, -31, 6, 18, 5, A.shade(look.shirt, -.14));
    if (!o.back && look.outfit === 'jacket') { rr(c, -2.6, -30, 5.2, 17, 1, '#f4f1ea'); }
    if (look.outfit === 'hoodie') { E(c, 0, -30, 7, 3.4, A.shade(look.shirt, -.2)); if (!o.back) rr(c, -5, -21, 10, 5, 2, A.shade(look.shirt, -.12)); }
    rr(c, -8.5, -16, 17, 3.4, 1.5, A.shade(look.pants, -.1));
  }
  /* arms + tool */
  const swing = Math.sin(t * 12), act = o.act;
  let lx = -11 - sw * .5, ly = -17, rx = 11 + sw * .5, ry = -17;
  if (act === 'hoe') { rx = 13; ry = -28 + swing * 9; lx = 4; ly = -22 + swing * 6; }
  if (act === 'water') { rx = 15; ry = -22; }
  if (act === 'pick') { rx = 12; ry = -10 + swing * 3; lx = -12; ly = -11 - swing * 3; }
  if (act === 'cook' || act === 'type') { rx = 13; ry = -20 + swing * 2; lx = 7; ly = -20 - swing * 2; }
  if (act === 'cheer') { rx = 14; ry = -40 + swing * 2; lx = -14; ly = -40 - swing * 2; }
  if (act === 'wave') { rx = 15 + swing * 3; ry = -38; }
  const sleeve = A.shade(look.shirt, -.08);
  limb(c, -8, -27, lx, ly, 5, sleeve); limb(c, 8, -27, rx, ry, 5, sleeve);
  E(c, lx, ly, 2.8, 2.8, skin); E(c, rx, ry, 2.8, 2.8, skin);
  if (act === 'hoe') { limb(c, lx - 2, ly + 2, rx + 7, ry - 6, 2.4, '#86603f'); rr(c, rx + 4, ry - 10, 9, 4.5, 1.5, '#8d8a86'); }
  if (act === 'water') { rr(c, rx - 1, ry - 4, 11, 9, 3, '#5f9fc4'); limb(c, rx + 9, ry - 1, rx + 16, ry - 5, 2.4, '#4a86aa'); for (let i = 0; i < 4; i++) { const k = (t * 2 + i / 4) % 1; E(c, rx + 17 + k * 5, ry - 4 + k * 20, 1.5, 2.2, '#7fd0f0'); } }
  if (act === 'cook') { E(c, 14, -23, 7, 3, '#4a474f'); limb(c, 20, -23, 27, -24, 2.4, '#4a474f'); E(c, 14, -27 - Math.abs(swing) * 5, 2.6, 2.6, '#f2b33d'); }
  /* head */
  const hy = -41;
  E(c, 0, hy, 11.5, 11.5, skin);
  if (!o.back) { E(c, -10.5, hy + 1, 2.4, 3, skin); }
  const hs = look.hair;
  c.fillStyle = hair;
  const cap = (r, a0, a1, dy = 0) => { c.beginPath(); c.arc(0, hy + dy, r, a0, a1); c.closePath(); c.fill(); };
  if (o.back) { cap(12, 0, Math.PI * 2, -.5); if (hs === 3) rr(c, -12, hy - 2, 24, 17, 9, hair); if (hs === 4) E(c, 0, hy + 10, 5, 7, hair); if (hs === 5) { E(c, 0, hy, 11, 11, A.shade(hair, .12)); } }
  else {
    if (hs === 0) { cap(12.2, Math.PI * .98, Math.PI * 2.02, -1); rr(c, -12, hy - 4, 4, 8, 2, hair); }
    if (hs === 1) { cap(12.4, Math.PI * .92, Math.PI * 2.05, -1.5); c.beginPath(); c.moveTo(-10, hy - 8); c.quadraticCurveTo(4, hy - 18, 13, hy - 4); c.quadraticCurveTo(4, hy - 8, -10, hy - 4); c.fill(); }
    if (hs === 2) for (const [dx, dy, r] of [[-9, -6, 5.5], [-3, -10, 6], [4, -10, 6], [10, -5, 5], [-11, 0, 4]]) E(c, dx, hy + dy, r, r, hair);
    if (hs === 3) { cap(12.6, Math.PI * .9, Math.PI * 2.1, -1); rr(c, -13, hy - 4, 6, 18, 3, hair); rr(c, 8, hy - 4, 5, 17, 3, hair); }
    if (hs === 4) { cap(12.2, Math.PI * .96, Math.PI * 2.04, -1.5); E(c, -12, hy - 4, 5, 6, hair); }
    if (hs === 5) cap(11.8, Math.PI * 1.06, Math.PI * 1.94, -1);
    /* face */
    const blink = (t + x * .01) % 4 < .12;
    for (const ex of [-1.5, 6.5]) blink ? limb(c, ex - 1.6, hy + 1, ex + 1.6, hy + 1, 1.2, '#33241c') : E(c, ex, hy + 1, 1.7, 2.2, '#33241c');
    c.strokeStyle = '#9b4f3c'; c.lineWidth = 1.3; c.beginPath(); c.arc(2.5, hy + 4.5, act === 'cheer' || act === 'wave' ? 3.4 : 2.4, .15, Math.PI - .15); c.stroke();
    E(c, -5.5, hy + 4.5, 2.4, 1.5, 'rgba(235,110,100,.35)'); E(c, 10, hy + 4.5, 2, 1.4, 'rgba(235,110,100,.35)');
  }
  const acc = look.acc;
  if (acc === 'glasses' && !o.back) { c.strokeStyle = '#2b2b30'; c.lineWidth = 1.2; for (const ex of [-1.5, 6.5]) { c.beginPath(); c.arc(ex, hy + 1, 3.6, 0, 7); c.stroke(); } limb(c, 2.1, hy + 1, 2.9, hy + 1, 1.2, '#2b2b30'); }
  if (acc === 'cap') { c.fillStyle = '#c2554b'; cap(12.6, Math.PI, Math.PI * 2, -3.5); if (!o.back) rr(c, 2, hy - 6, 15, 3.6, 2, '#a5433b'); }
  if (acc === 'headphones') { c.strokeStyle = '#34343c'; c.lineWidth = 3; c.beginPath(); c.arc(0, hy, 13.4, Math.PI * 1.02, Math.PI * 1.98); c.stroke(); rr(c, -15.5, hy - 3, 6, 10, 3, '#e8913a'); if (o.back) rr(c, 9.5, hy - 3, 6, 10, 3, '#e8913a'); }
  if (acc === 'shemagh') {
    c.fillStyle = '#fbf5ef'; c.beginPath(); c.moveTo(-13, hy - 2); c.quadraticCurveTo(0, hy - 22, 13, hy - 2); c.lineTo(15, hy + 13); c.lineTo(7, hy + 9); c.lineTo(9, hy - 3); c.quadraticCurveTo(0, hy - 8, -9, hy - 3); c.lineTo(-7, hy + 10); c.lineTo(-15, hy + 14); c.closePath();
    if (o.back) { c.beginPath(); c.moveTo(-13, hy - 2); c.quadraticCurveTo(0, hy - 22, 13, hy - 2); c.lineTo(15, hy + 13); c.lineTo(0, hy + 18); c.lineTo(-15, hy + 13); c.closePath(); }
    c.fill(); c.save(); c.clip(); c.strokeStyle = 'rgba(196,48,44,.75)'; c.lineWidth = 1;
    for (let i = -22; i < 24; i += 5) { limb(c, i - 10, hy - 20, i + 14, hy + 20, .9, 'rgba(196,48,44,.7)'); limb(c, i + 14, hy - 20, i - 10, hy + 20, .9, 'rgba(196,48,44,.7)'); }
    c.restore(); limb(c, -10.5, hy - 8, 10.5, hy - 8, 2.6, '#222');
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
  if (kind === 'cow') { E(c, 0, 0, 19, 7, 'rgba(0,0,0,.18)'); for (const lx of [-12, -5, 6, 12]) limb(c, lx, -2, lx, -12, 4, '#e9e4da'); rr(c, -17, -28, 32, 19, 9, '#fbf8f1'); E(c, -8, -21, 6, 5, '#3c3433'); E(c, 6, -25, 5, 4, '#3c3433'); rr(c, 9, -37 + peck, 15, 15, 7, '#fbf8f1'); rr(c, 14, -29 + peck, 11, 8, 4, '#f0aaa6'); E(c, 17, -32 + peck, 1.4, 1.8, '#222'); limb(c, 12, -36 + peck, 9, -40 + peck, 2.5, '#d8c493'); limb(c, 21, -36 + peck, 23, -40 + peck, 2.5, '#d8c493'); limb(c, -17, -24, -21, -14, 1.6, '#3c3433'); }
  if (kind === 'sheep') { E(c, 0, 0, 15, 6, 'rgba(0,0,0,.18)'); for (const lx of [-8, -3, 4, 9]) limb(c, lx, -2, lx, -10, 3, '#4a3f3a'); for (const [dx, dy, r] of [[-9, -15, 8], [0, -20, 9], [8, -15, 8], [-2, -13, 9]]) E(c, dx, dy, r, r, '#f5f0e6'); E(c, 14, -19 + peck, 6, 7, '#4a3f3a'); E(c, 13, -26 + peck, 5, 4, '#f5f0e6'); E(c, 16, -20 + peck, 1.2, 1.5, '#fff'); }
  if (kind === 'bee') { for (let i = 0; i < 4; i++) { const bx = Math.cos(t * 3 + i * 1.7) * 16, by = -26 + Math.sin(t * 4.3 + i * 2) * 8; E(c, bx - 1, by - 3, 2.4, 1.6, 'rgba(255,255,255,.85)'); E(c, bx, by, 3, 2.2, '#ffc928'); limb(c, bx, by - 2, bx, by + 2, 1.2, '#33241c'); } }
  c.restore();
};

/* crop in a plot; x,y = plot centre, k = growth 0..1 */
A.crop = (c, x, y, type, k, t) => {
  const def = G.data.CROPS[type];
  const spots = type === 'pumpkin' || type === 'watermelon' ? [[0, 2]] : [[-13, 0], [0, -6], [13, 0], [0, 7]];
  const sway = Math.sin(t * 1.6 + x * .05) * 1.2;
  for (const [dx, dy] of spots) {
    const px = x + dx, py = y + dy;
    if (k < .25) { limb(c, px, py, px, py - 4, 1.4, '#5f9a3c'); E(c, px - 2.5, py - 5, 2.6, 1.6, '#8fce5a'); E(c, px + 2.5, py - 5, 2.6, 1.6, '#8fce5a'); continue; }
    const s = .45 + k * .55, ripe = k >= 1;
    if (type === 'pumpkin' || type === 'watermelon') {
      for (const [lx, ly] of [[-11, -2], [10, -4], [-6, 5], [9, 4]]) E(c, px + lx * s, py + ly * s, 7 * s, 4.5 * s, '#5f9a47');
      if (k > .55) { const r = (k - .3) * 14; E(c, px, py - r * .6, r * 1.15, r * .85, ripe ? def.color : '#8fbf5a'); c.strokeStyle = A.shade(def.color, -.3); c.lineWidth = 1.4; for (const q of [-.55, 0, .55]) { c.beginPath(); c.ellipse(px + q * r * .6, py - r * .6, r * .3, r * .82, q * .2, -1.5, 1.5); c.stroke(); } limb(c, px, py - r * 1.4, px + 2, py - r * 1.75, 2.2, '#6b8a3a'); }
    } else if (type === 'wheat' || type === 'corn') {
      const h = (type === 'corn' ? 24 : 17) * s;
      for (const q of [-3.5, 0, 3.5]) { limb(c, px + q * .5, py, px + q + sway, py - h, 1.5, ripe && type === 'wheat' ? '#d3a83e' : '#6c9e42'); if (k > .65) E(c, px + q + sway, py - h - 2, type === 'corn' ? 2.6 : 2, type === 'corn' ? 5 : 4.2, ripe ? def.color : '#a9c45c'); }
      if (type === 'corn') { limb(c, px, py - h * .4, px - 8, py - h * .6, 2.2, '#7fb24c'); limb(c, px, py - h * .3, px + 8, py - h * .5, 2.2, '#7fb24c'); }
    } else if (type === 'sunflower') {
      limb(c, px, py, px + sway, py - 22 * s, 2, '#5f9a3c'); E(c, px - 4, py - 9 * s, 5 * s, 2.8 * s, '#74b04c');
      if (k > .6) { const hx = px + sway, hy = py - 23 * s; for (let i = 0; i < 9; i++) E(c, hx + Math.cos(i * .7) * 5 * s, hy + Math.sin(i * .7) * 5 * s, 2.6 * s, 2.6 * s, ripe ? def.color : '#d8d26a'); E(c, hx, hy, 3.6 * s, 3.6 * s, '#6b421f'); }
    } else {
      const leaf = type === 'lettuce' ? '#9ed464' : '#5d9e45';
      for (const [lx, ly, r] of [[-4, -4, 5], [4, -4, 5], [0, -8, 5.5]]) E(c, px + lx * s + sway * .4, py + ly * s, r * s, r * s * .85, A.shade(leaf, ly < -5 ? .12 : 0));
      if (type === 'lettuce') { if (ripe) E(c, px, py - 7, 4, 3.5, '#d4f0a0'); }
      else if (type === 'carrot' || type === 'potato') { for (const q of [-2, 2]) limb(c, px + q, py - 6 * s, px + q * 2 + sway, py - 15 * s, 1.4, '#6fb04a'); if (k > .7) { if (type === 'carrot') E(c, px, py - 1, 3, 2.6, def.color); else { E(c, px - 3, py, 3, 2.4, def.color); E(c, px + 3, py + 1, 2.6, 2, def.color); } } }
      else if (k > .7) { const col = ripe ? def.color : '#b7cf6a'; const fr = type === 'grape' ? [[-3, -6], [0, -4], [3, -6], [0, -8], [0, -1]] : [[-4, -4], [4, -6], [1, -10]]; for (const [fx, fy] of fr) E(c, px + fx * s, py + fy * s, 2.5, 2.7, col); }
    }
    if (ripe && dy === -6 || (ripe && spots.length === 1)) { const g = (Math.sin(t * 4 + x) + 1) / 2; c.globalAlpha = g; limb(c, px + 8, py - 26, px + 8, py - 20, 1.6, '#fff6b0'); limb(c, px + 5, py - 23, px + 11, py - 23, 1.6, '#fff6b0'); c.globalAlpha = 1; }
  }
};
})();
