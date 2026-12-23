/* One room at a time, with free furniture placement. */
(() => {
const D = G.data, A = G.art, H = G.sys.home, Hero = G.scene.hero;
const Room = (G.scene.room = { design: false, ghost: null, sel: null });
const WH = 3;
const id = () => G.S.player.room;
const rm = () => G.S.home.rooms[id()];
const size = () => D.ROOMS[id()].size;
const floorItems = () => rm().items.filter((i) => !i.wall);

Room.enter = (roomId) => {
  G.S.player.room = roomId; G.S.player.scene = 'room';
  Room.ghost = Room.sel = null; Hero.stop();
  Hero.x = size() / 2; Hero.y = size() - 0.6; Hero.back = true;
  G.scene.follow = true;
};
Room.blocked = (x, y) => {
  if (x < 0 || y < 0 || x >= size() || y >= size()) return true;
  return floorItems().some((it) => {
    if (H.layer(it.id) === 'rug') return false;
    const [w, d] = H.dims(it.id, it.r);
    return x >= it.x && x < it.x + w && y >= it.y && y < it.y + d;
  });
};
Room.path = (x, y) => Hero.findPath(Hero.x, Hero.y, x, y, size(), size(), Room.blocked);
Room.center = () => A.P(size() / 2, size() / 2, 0.8);
Room.update = (dt) => Hero.update(dt, { W: size(), H: size(), blocked: Room.blocked, path: Room.path, speed: 3.2 });

/* ---------- walls & floor ---------- */
const wp = (side, u, z) => (side === 'L' ? A.P(0, u, z) : A.P(u, 0, z));
const wq = (c, side, u0, u1, z0, z1, fill, stroke) => A.poly(c, [wp(side, u0, z1), wp(side, u1, z1), wp(side, u1, z0), wp(side, u0, z0)], fill, stroke);

function walls(c, reno) {
  const N = size(), w = D.WALLS[rm().wall];
  for (const side of ['L', 'R']) {
    const dim = side === 'L' ? 0 : -0.08;
    wq(c, side, 0, N, 0, WH, A.shade(w.c, dim));
    const col = A.shade(w.c2, dim);
    if (w.p === 'stripes') for (let u = 0.2; u < N; u += 0.6) wq(c, side, u, u + 0.24, 0, WH, col);
    if (w.p === 'dots') for (let u = 0.35; u < N; u += 0.6) for (let z = 0.45; z < WH; z += 0.55) { const [x, y] = wp(side, u + (Math.round(z * 2) % 2) * 0.25, z); A.ellipse(c, x, y, 3, 3, col); }
    if (w.p === 'brick') for (let row = 0; row * 0.25 < WH; row++) for (let u = -(row % 2) * 0.4; u < N; u += 0.8) wq(c, side, Math.max(0, u + 0.03), Math.min(N, u + 0.77), row * 0.25 + 0.03, Math.min(WH, row * 0.25 + 0.22), null, col);
    if (w.p === 'najd') for (const z of [1.0, 2.25]) for (let u = 0; u < N - 0.01; u += 0.5) { A.poly(c, [wp(side, u + 0.02, z), wp(side, u + 0.25, z + 0.42), wp(side, u + 0.48, z)], col); wq(c, side, u, u + 0.5, z - 0.12, z - 0.05, col); }
    if (w.p === 'panel') for (let u = 0.15; u < N - 0.5; u += 1.2) { wq(c, side, u, Math.min(N - 0.1, u + 0.9), 0.35, 1.0, null, col); wq(c, side, u, Math.min(N - 0.1, u + 0.9), 1.25, 2.6, null, col); }
    wq(c, side, 0, N, 0, 0.14, A.shade(w.c2, -0.3));
    wq(c, side, 0, N, WH - 0.1, WH, A.shade(w.c, 0.35));
  }
  if (!reno) {
    c.strokeStyle = 'rgba(70,50,35,.55)'; c.lineWidth = 1.4;
    for (const [side, u, z] of [['L', 1.2, 2.6], ['R', N - 1.5, 2.2], ['R', 1.4, 1.3]]) { c.beginPath(); c.moveTo(...wp(side, u, z)); for (const [du, dz] of [[0.3, -0.35], [0.15, -0.6], [0.5, -0.9], [0.4, -1.2]]) c.lineTo(...wp(side, u + du, z + dz)); c.stroke(); }
    for (const [side, u, z, r] of [['L', N - 2, 0.7, 20], ['R', 2.6, 2.3, 15], ['L', 2.4, 1.7, 11]]) { const [x, y] = wp(side, u, z); A.ellipse(c, x, y, r, r * 0.7, 'rgba(110,85,45,.22)'); }
  }
  /* wall tops */
  A.poly(c, [A.P(0, N, WH), A.P(0, 0, WH), A.P(N, 0, WH), A.P(N, -0.22, WH), A.P(-0.22, -0.22, WH), A.P(-0.22, N, WH)], '#6d4a34');
}

function floor(c, reno) {
  const N = size(), f = D.FLOORS[rm().floor], rnd = G.seeded(31);
  for (let x = 0; x < N; x++) for (let y = 0; y < N; y++) {
    const alt = (x + y) % 2;
    A.diamond(c, x, y, 1.01, 1.01, f.p === 'tile' && alt ? f.c2 : f.c);
    if (f.p === 'plank') {
      for (let i = 0; i < 3; i++) A.diamond(c, x, y + i / 3, 1, 1 / 3, (x + i + y * 2) % 3 === 0 ? f.c2 : null, 'rgba(80,45,20,.22)');
    } else if (f.p === 'tile') A.diamond(c, x, y, 1, 1, null, 'rgba(90,70,60,.25)');
    else if (f.p === 'marble') { A.diamond(c, x, y, 1, 1, null, f.c2); c.strokeStyle = 'rgba(140,125,115,.35)'; c.lineWidth = 1; c.beginPath(); c.moveTo(...A.P(x + rnd(), y)); c.quadraticCurveTo(...A.P(x + rnd(), y + 0.5), ...A.P(x + rnd(), y + 1)); c.stroke(); }
    else for (let i = 0; i < 5; i++) { const [px, py] = A.P(x + rnd(), y + rnd()); A.ellipse(c, px, py, 1, 0.8, f.c2); }
    if (!reno && rnd() < 0.3) { const [px, py] = A.P(x + 0.2 + rnd() * 0.6, y + 0.2 + rnd() * 0.6); A.ellipse(c, px, py, 8 + rnd() * 8, 4 + rnd() * 4, 'rgba(90,65,40,.2)'); }
  }
  /* slab edge + door mat */
  A.poly(c, [A.P(0, N), A.P(N, N), A.P(N, N, -0.3), A.P(0, N, -0.3)], '#8a6544');
  A.poly(c, [A.P(N, 0), A.P(N, N), A.P(N, N, -0.3), A.P(N, 0, -0.3)], '#6f4f35');
  A.diamond(c, N / 2 - 0.7, N - 0.55, 1.4, 0.5, '#9b5b43', '#f0d9ae');
}

function wallItem(c, it, t, alpha = 1) {
  const def = D.FURN[it.id], p = D.STYLES[it.s], s = it.wall, u = it.pos, w = def.size[0];
  const night = G.S.min >= 18.5 * 60;
  c.globalAlpha = alpha;
  if (it.id === 'window') {
    wq(c, s, u + 0.12, u + w - 0.12, 0.95, 2.45, p.wood);
    wq(c, s, u + 0.2, u + w - 0.2, 1.05, 2.35, night ? '#2b3a66' : G.S.weather === 'sun' ? '#a8ddf2' : '#b9c6cf');
    if (night) for (const [a, z] of [[0.45, 2.1], [1.3, 1.8], [1.55, 2.2]]) { const [x, y] = wp(s, u + a, z); A.ellipse(c, x, y, 1.3, 1.3, '#fff6c8'); }
    else { const [x, y] = wp(s, u + 0.6, 1.3); A.ellipse(c, x, y, 13, 9, '#7fb85f'); A.ellipse(c, x + 12, y + 4, 10, 8, '#69a850'); }
    wq(c, s, u + w / 2 - 0.04, u + w / 2 + 0.04, 1.05, 2.35, p.wood);
    wq(c, s, u + 0.2, u + w - 0.2, 1.68, 1.74, p.wood);
    A.poly(c, [wp(s, u + 0.05, 2.55), wp(s, u + 0.45, 2.55), wp(s, u + 0.18, 1.6), wp(s, u + 0.34, 0.85), wp(s, u + 0.02, 0.85)], p.fabric);
    A.poly(c, [wp(s, u + w - 0.05, 2.55), wp(s, u + w - 0.45, 2.55), wp(s, u + w - 0.18, 1.6), wp(s, u + w - 0.34, 0.85), wp(s, u + w - 0.02, 0.85)], p.fabric);
    wq(c, s, u + 0.02, u + w - 0.02, 2.5, 2.62, p.metal);
  } else if (it.id === 'painting') {
    wq(c, s, u + 0.1, u + 0.9, 1.3, 2.3, it.q > 1 ? '#d4af37' : p.wood);
    wq(c, s, u + 0.18, u + 0.82, 1.4, 2.2, '#bfe0ee'); wq(c, s, u + 0.18, u + 0.82, 1.4, 1.68, '#d9b77a');
    A.poly(c, [wp(s, u + 0.2, 1.68), wp(s, u + 0.45, 2.02), wp(s, u + 0.66, 1.68)], '#7a9a62');
    const [x, y] = wp(s, u + 0.68, 2.03); A.ellipse(c, x, y, 4, 4, '#ffb347');
  } else if (it.id === 'door') {
    wq(c, s, u + 0.08, u + 0.92, 0.1, 2.3, A.shade(p.wood, -0.3)); wq(c, s, u + 0.15, u + 0.85, 0.1, 2.22, p.wood);
    wq(c, s, u + 0.27, u + 0.73, 1.3, 2.05, null, A.shade(p.wood, -0.35)); wq(c, s, u + 0.27, u + 0.73, 0.35, 1.1, null, A.shade(p.wood, -0.35));
    const [x, y] = wp(s, u + (s === 'L' ? 0.25 : 0.75), 1.18); A.ellipse(c, x, y, 3, 3, '#f4c542');
  } else if (it.id === 'clock') {
    const [x, y] = wp(s, u + 0.5, 2.0);
    A.ellipse(c, x, y, 15, 15, p.wood); A.ellipse(c, x, y, 11.5, 11.5, '#fffaf0');
    const m = G.S.min;
    for (const [ang, len] of [[(m / 720) * Math.PI * 2, 6], [((m % 60) / 60) * Math.PI * 2, 9]]) { c.strokeStyle = '#3b2a20'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.sin(ang) * len, y - Math.cos(ang) * len); c.stroke(); }
  } else if (it.id === 'shelf') {
    wq(c, s, u + 0.1, u + w - 0.1, 1.55, 1.68, p.wood);
    [['#d9808c', 0.35], ['#f0c34e', 0.3], ['#6fae52', 0.42], ['#7ea6d9', 0.26]].forEach(([col, h], i) => wq(c, s, u + 0.22 + i * 0.42, u + 0.46 + i * 0.42, 1.68, 1.68 + h, col, 'rgba(0,0,0,.25)'));
  }
  c.globalAlpha = 1;
}

/* ---------- drawing ---------- */
let hit = [];
const itemSprite = (it) => A.furn(it.id, it.s, it.r, it.q);
Room.draw = (c, view, t) => {
  const r = rm(), N = size();
  floor(c, r.reno); walls(c, r.reno);
  for (const it of r.items) if (it.wall && !(Room.ghost?.u === it.u)) wallItem(c, it, t, 1);
  if (Room.design) {
    c.strokeStyle = 'rgba(255,255,255,.4)'; c.lineWidth = 1;
    for (let i = 0; i <= N; i++) { c.beginPath(); c.moveTo(...A.P(i, 0)); c.lineTo(...A.P(i, N)); c.moveTo(...A.P(0, i)); c.lineTo(...A.P(N, i)); c.stroke(); }
  }
  const items = floorItems().filter((i) => Room.ghost?.u !== i.u);
  hit = [];
  for (const it of items.filter((i) => H.layer(i.id) === 'rug')) { A.blit(c, itemSprite(it), it.x, it.y); hit.push(it); }
  const list = items.filter((i) => H.layer(i.id) !== 'rug').map((it) => {
    const [w, d] = H.dims(it.id, it.r);
    return { x: it.x, y: it.y, w, d, it, draw: () => { const [sx, sy] = A.P(it.x + w / 2, it.y + d / 2); A.ellipse(c, sx, sy + 2, (w + d) * 17, (w + d) * 8, 'rgba(60,35,20,.13)'); A.blit(c, itemSprite(it), it.x, it.y); } };
  });
  const hx = Hero.x, hy = Hero.y;
  if (!Room.design) list.push(Hero.sit && Hero.seat
    ? { x: Hero.seat.x + 0.01, y: Hero.seat.y + 0.01, w: Hero.seat.w, d: Hero.seat.d, over: true, draw: () => Hero.draw(c, ...A.P(hx, hy, 0.12), t) }
    : { x: hx - 0.2, y: hy - 0.2, w: 0.4, d: 0.4, draw: () => Hero.draw(c, ...A.P(hx, hy), t) });
  const back = (a, b) => (b.over ? a.it && a.x === Hero.seat?.x && a.y === Hero.seat?.y : a.over ? false : a.x + a.w <= b.x + 0.01 || a.y + a.d <= b.y + 0.01);
  list.sort((a, b) => (a.over ? 0.5 : 0) + a.x + a.y + (a.w + a.d) / 2 - ((b.over ? 0.5 : 0) + b.x + b.y + (b.w + b.d) / 2));
  for (const e of A.topo(list, back)) { e.draw(); if (e.it) hit.push(e.it); }

  const g = Room.ghost;
  if (g) {
    const ok = H.valid(id(), g.id, g, g.u);
    if (g.wall) { wq(c, g.wall, g.pos, g.pos + D.FURN[g.id].size[0], 0.1, WH - 0.15, ok ? 'rgba(90,220,110,.3)' : 'rgba(235,70,60,.4)'); wallItem(c, g, t, 0.85); }
    else {
      const [w, d] = H.dims(g.id, g.r);
      A.diamond(c, g.x, g.y, w, d, ok ? 'rgba(90,220,110,.45)' : 'rgba(235,70,60,.5)', ok ? '#2e9e50' : '#b52f28');
      c.globalAlpha = 0.82; A.blit(c, A.furn(g.id, g.s, g.r, g.q), g.x, g.y, 0.08); c.globalAlpha = 1;
    }
  }
  const s = Room.sel && r.items.find((i) => i.u === Room.sel);
  if (s && !g) {
    if (s.wall) wq(c, s.wall, s.pos, s.pos + D.FURN[s.id].size[0], 0.1, WH - 0.15, 'rgba(255,230,90,.2)', '#ffd23f');
    else { const [w, d] = H.dims(s.id, s.r); c.lineWidth = 3; A.poly(c, [A.P(s.x, s.y), A.P(s.x + w, s.y), A.P(s.x + w, s.y + d), A.P(s.x, s.y + d)], null, '#ffd23f', 3); }
  }
};
Room.lights = () => floorItems().filter((i) => D.FURN[i.id].light).map((i) => { const [w, d] = H.dims(i.id, i.r); return [...A.P(i.x + w / 2, i.y + d / 2, 1.2), 150]; })
  .concat([[...A.P(size() / 2, size() / 2, 1), 110]]);

/* ---------- design tools ---------- */
const sync = () => G.ui.designBar();
Room.toggle = (on) => { Room.design = on ?? !Room.design; Room.ghost = Room.sel = null; Hero.stop(); sync(); };
const firstFree = (g) => {
  const N = size();
  if (g.wall) { for (const wall of ['R', 'L']) for (let pos = 0; pos < N; pos++) if (H.valid(id(), g.id, { wall, pos }, g.u)) return Object.assign(g, { wall, pos }); return g; }
  const mid = (N - 1) / 2, cells = [];
  for (let x = 0; x < N; x++) for (let y = 0; y < N; y++) cells.push([x, y]);
  cells.sort((a, b) => Math.hypot(a[0] - mid, a[1] - mid) - Math.hypot(b[0] - mid, b[1] - mid));
  for (const [x, y] of cells) if (H.valid(id(), g.id, { x, y, r: g.r }, g.u)) return Object.assign(g, { x, y });
  return g;
};
Room.pickStored = (u) => {
  const p = G.S.home.store.find((s) => s.u === u); if (!p) return;
  Room.sel = null;
  const g = D.FURN[p.id].layer === 'wall' ? { ...p, wall: 'R', pos: 0 } : { ...p, x: 0, y: 0, r: 0 };
  Room.ghost = firstFree(g); sync();
};
Room.move = () => { const s = rm().items.find((i) => i.u === Room.sel); if (s) { Room.ghost = { ...s }; sync(); } };
Room.rotate = () => {
  const g = Room.ghost;
  if (!g) { const s = rm().items.find((i) => i.u === Room.sel); if (!s) return; Room.ghost = { ...s }; }
  const q = Room.ghost;
  if (q.wall) { q.wall = q.wall === 'L' ? 'R' : 'L'; G.sfx('tap'); }
  else {
    q.r = (q.r + 1) % 4;
    const [w, d] = H.dims(q.id, q.r), N = size();
    q.x = G.clamp(q.x, 0, N - w); q.y = G.clamp(q.y, 0, N - d); G.sfx('tap');
  }
  sync();
};
Room.confirm = () => {
  const g = Room.ghost; if (!g) return;
  const pos = g.wall ? { wall: g.wall, pos: g.pos } : { x: g.x, y: g.y, r: g.r };
  const fromStore = G.S.home.store.some((p) => p.u === g.u);
  if (!H.place(id(), g, pos)) { G.ui.toast(G.tr('It does not fit there.', 'ما يركب هنا.'), 'bad'); return; }
  Room.ghost = null; Room.sel = fromStore ? null : g.u; sync();
};
Room.cancel = () => { if (Room.ghost) Room.ghost = null; else Room.sel = null; sync(); };

/* move the ghost so its middle sits under the pointer */
Room.drag = (wx, wy) => {
  const g = Room.ghost; if (!g) return;
  const N = size();
  if (g.wall) {
    const wall = wx < 0 ? 'L' : 'R', u = Math.abs(wx) / A.HW;
    g.wall = wall; g.pos = G.clamp(Math.round(u - D.FURN[g.id].size[0] / 2), 0, N - D.FURN[g.id].size[0]);
  } else {
    const [gx, gy] = A.unP(wx, wy), [w, d] = H.dims(g.id, g.r);
    g.x = G.clamp(Math.round(gx - w / 2), 0, N - w); g.y = G.clamp(Math.round(gy - d / 2), 0, N - d);
  }
  sync();
};

function itemAt(wx, wy) {
  for (let i = hit.length - 1; i >= 0; i--) {
    const it = hit[i], sp = itemSprite(it), [ox, oy] = A.P(it.x, it.y), lx = wx - ox - sp.x, ly = wy - oy - sp.y;
    if (lx < 0 || ly < 0 || lx >= sp.w || ly >= sp.h) continue;
    if (sp.cv.getContext('2d').getImageData(lx * 2, ly * 2, 1, 1).data[3] > 40) return it;
  }
  for (const it of rm().items) if (it.wall) {
    const u = Math.abs(wx) / A.HW, z = ((it.wall === 'L' ? -wx : wx) / 2 - wy) / A.ZH;
    if ((wx < 0) === (it.wall === 'L') && u >= it.pos && u < it.pos + D.FURN[it.id].size[0] && z > 0.4 && z < 2.7) return it;
  }
  return null;
}

/* walk next to a piece of furniture, then use it */
function approach(it, fn, anim) {
  const [w, d] = H.dims(it.id, it.r), spots = [];
  for (let x = it.x; x < it.x + w; x++) spots.push([x, it.y + d], [x, it.y - 1]);
  for (let y = it.y; y < it.y + d; y++) spots.push([it.x + w, y], [it.x - 1, y]);
  const front = [[0, 1], [1, 0], [0, -1], [-1, 0]][it.r];
  const score = ([x, y]) => Math.hypot(x - Hero.x, y - Hero.y) - ((x + 0.5 - (it.x + w / 2)) * front[0] + (y + 0.5 - (it.y + d / 2)) * front[1] > 0 ? 20 : 0);
  const free = spots.filter(([x, y]) => !Room.blocked(x, y)).sort((a, b) => score(a) - score(b))[0];
  if (!free) return fn();
  Hero.task({ x: free[0] + 0.5, y: free[1] + 0.5, look: [it.x + w / 2, it.y + d / 2], fn, anim, dur: 0.9 }, true);
}

const once = (key, xp) => { if (G.S.daily[key]) return false; G.S.daily[key] = 1; G.sys.progress.xp(xp); return true; };
Room.use = (it) => {
  const def = D.FURN[it.id], ui = G.ui;
  if (def.station) return approach(it, () => ui.open('cook', def.station), 'cook');
  if (def.cat === 'seat') return approach(it, () => {
    const [w, d] = H.dims(it.id, it.r);
    Hero.sit = true; Hero.seat = { x: it.x, y: it.y, w, d };
    Hero.x = it.x + w / 2 + (w > 1 ? -0.4 : 0); Hero.y = it.y + d / 2 + (d > 1 ? -0.4 : 0); Hero.back = it.r >= 2; Hero.flip = it.r % 2 === 0;
    Hero.say(G.pick(['😌', '🎵', '☕']));
  });
  const uses = {
    sleep: () => ui.confirm(G.tr('Go to bed and start a new day?', 'تنام وتبدأ يوم جديد؟'), () => ui.sleep()),
    wardrobe: () => ui.open('character'),
    bag: () => ui.open('bag'),
    computer: () => ui.open('business'),
    tv: () => { Hero.say(once('tv', 8) ? '📺 +8 XP' : '📺'); },
    game: () => { Hero.say(once('game', 20) ? '🎮 +20 XP' : '🎮'); G.sfx('level'); },
    read: () => { Hero.say(once('read', 12) ? '📖 +12 XP' : '📖'); },
    bath: () => { Hero.say(once('bath', 10) ? '🫧 +10 XP' : '🫧'); G.sfx('water'); },
  };
  if (def.use) return approach(it, uses[def.use], def.use === 'computer' ? 'type' : null);
  return approach(it, () => Hero.say(G.pick(['✨', '😊', '👍'])), 'pick');
};

Room.tap = (wx, wy) => {
  if (Room.design) {
    if (Room.ghost) return Room.drag(wx, wy);
    const it = itemAt(wx, wy); Room.sel = it ? it.u : null; G.sfx('tap'); return sync();
  }
  const it = itemAt(wx, wy);
  if (it && !it.wall && H.layer(it.id) !== 'rug') { G.sfx('tap'); return Room.use(it); }
  const [gx, gy] = A.unP(wx, wy);
  if (gx >= 0 && gy >= 0 && gx < size() && gy < size() && !Room.blocked(Math.floor(gx), Math.floor(gy))) { Hero.stop(); Hero.task({ x: gx, y: gy }); }
};
Room.action = () => {
  const near = floorItems().find((it) => { if (H.layer(it.id) === 'rug') return false; const [w, d] = H.dims(it.id, it.r); return Hero.x > it.x - 0.9 && Hero.x < it.x + w + 0.9 && Hero.y > it.y - 0.9 && Hero.y < it.y + d + 0.9; });
  if (near) Room.use(near);
};
})();
