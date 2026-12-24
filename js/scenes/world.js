/* The property: one house, the farm behind it, the yard and the street, all on one map. */
(() => {
const D = G.data, A = G.art, F = G.sys.farm, H = G.sys.home, Hero = G.scene.hero, Room = G.scene.room, P = A.P;
const W = 36, Ht = 40;
const World = (G.scene.world = { W, H: Ht, tool: null, pending: null, marker: null });

/* ---------- shared sparkle and floating text ---------- */
const FX = (G.scene.fx = { list: [] });
FX.burst = (gx, gy, colors, n = 10, z = 0.2) => {
  const [x, y] = P(gx, gy, z);
  for (let i = 0; i < n && FX.list.length < 400; i++) FX.list.push({ x: x + G.rand(-10, 10), y: y + G.rand(-5, 5), vx: G.rand(-55, 55), vy: G.rand(-130, -40), g: 260, t: G.rand(0.55, 1), c: G.pick(colors), r: G.rand(1.6, 3.6) });
};
FX.float = (gx, gy, text) => { const [x, y] = P(gx, gy, 1.1); FX.list.push({ x, y, vx: 0, vy: -28, g: 0, t: 1.3, text }); };
FX.update = (dt) => {
  for (const p of FX.list) { p.t -= dt; p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; }
  FX.list = FX.list.filter((p) => p.t > 0);
};
FX.draw = (c) => {
  for (const p of FX.list) {
    c.globalAlpha = Math.min(1, p.t * 2.5);
    if (p.text) { c.font = '800 14px ui-rounded, system-ui, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineWidth = 3.5; c.strokeStyle = '#5a3820'; c.strokeText(p.text, p.x, p.y); c.fillStyle = '#fff6c8'; c.fillText(p.text, p.x, p.y); }
    else A.ellipse(c, p.x, p.y, p.r, p.r, p.c);
  }
  c.globalAlpha = 1;
};
World.burst = FX.burst;

/* ---------- layout ---------- */
const POND = { x: 31.6, y: 3.8, r: 2.7 };
const isPond = (x, y) => Math.hypot(x + 0.5 - POND.x, (y + 0.5 - POND.y) * 1.15) < POND.r;
const PATHS = [[19, 1, 1, 17], [13, 5, 13, 1], [12, 10, 15, 1], [3, 16, 24, 1], [21, 17, 1, 1], [6, 16, 1, 18], [15, 28, 1, 6], [20, 28, 1, 6], [6, 32, 23, 1]];
const LAMPS = [[4, 34], [11, 34], [18, 34], [25, 34], [32, 34], [11, 15], [27, 15]];
/* [kind, x, y, w, d, extra] */
const SPOTS = [
  ['warehouse', 7, 12, 3, 2.2, { sprite: () => A.barn(3, 2.2, 1.2, '#4f86b8'), door: [8.5, 15.2], label: ['Warehouse', 'المستودع'] }],
  ['pen', 2, 12, 3.4, 2.6, { pen: 'barn', sprite: () => A.barn(), door: [4.5, 15.3], icon: '🐄' }],
  ['silo', 2, 8, 2, 2, { sprite: () => A.silo(), door: [4.5, 9.5], label: ['Silo', 'الصومعة'] }],
  ['mill', 3, 3, 2, 2, { sprite: () => A.windmill(), door: [5.5, 4.5], label: ['Windmill', 'الطاحونة'] }],
  ['pen', 7, 17, 2.3, 1.7, { pen: 'coop', sprite: () => A.coop(), door: [8.2, 19.4], icon: '🐔' }],
  ['pen', 8, 7, 2, 1.2, { pen: 'apiary', sprite: () => A.apiary(), door: [9, 8.8], icon: '🐝' }],
  ['gh', 27, 8, 4, 3, { sprite: () => A.greenhouse(G.S.farm.gh.built), door: [29, 11.6], label: ['Greenhouse', 'البيت المحمي'] }],
  ['bench', 8, 23, 2, 1, { sprite: () => A.workbench(), door: [9, 24.6], label: ['Workbench', 'طاولة النجارة'] }],
  ['stall', 7, 29, 3, 1.5, { sprite: () => A.stall(), door: [8.5, 31.2], label: ['Market stall', 'بسطة السوق'] }],
  ['mail', 18, 33, 1, 1, { sprite: () => A.mailbox(), door: [18.5, 34.5], label: ['Orders', 'الطلبات'], walkable: true }],
  ['well', 10, 17, 1, 1, { sprite: () => A.well(), door: [10.5, 18.5] }],
];
/* yard things that step aside when a room is built over them */
const YARD = [
  ['tree', 24, 20, 'round', 1], ['tree', 29, 19, 'blossom', 2], ['tree', 29, 29, 'round', 4], ['tree', 23, 30, 'blossom', 0],
  ['bench', 24, 23], ['flowers', 23, 19, 0], ['flowers', 26, 19, 3], ['flowers', 23, 26, 1], ['flowers', 27, 26, 2], ['flowers', 24, 24, 4],
  ['flowers', 13, 29, 2], ['flowers', 17, 29, 5], ['flowers', 22, 29, 1], ['bush', 12, 30, 0], ['bush', 18, 30, 1], ['lamp', 22, 26], ['bush', 30, 24, 2], ['flowers', 27, 22, 5], ['bush', 25, 31, 3],
];
const FIXED = [
  ['tree', 10, 26, 'round', 0], ['tree', 3, 22, 'round', 2], ['tree', 3, 28, 'blossom', 1], ['tree', 10, 3, 'round', 5], ['tree', 11, 6, 'pine', 0], ['tree', 9, 1, 'pine', 1],
  ['tree', 28, 2, 'round', 3], ['tree', 27, 5, 'round', 1], ['tree', 33, 10, 'round', 0], ['tree', 29, 14, 'blossom', 2], ['tree', 33, 17, 'round', 4], ['tree', 33, 24, 'round', 2], ['tree', 33, 30, 'blossom', 3],
  ['hay', 6, 13], ['hay', 6, 14], ['crate', 10, 14, 0], ['crate', 10, 12, 1], ['trough', 3, 17], ['scarecrow', 26, 12], ['bench', 2, 25],
  ['flowers', 12, 16, 3], ['flowers', 17, 17, 1], ['flowers', 24, 17, 2], ['flowers', 26, 17, 4], ['bush', 14, 17, 1], ['bush', 28, 16, 2], ['flowers', 5, 26, 0], ['flowers', 8, 26, 4], ['flowers', 31, 7, 5], ['bush', 27, 12, 0],
];
const makeDeco = ([kind, x, y, a, v], season) => {
  const o = { kind: 'deco', x, y, w: 1, d: 1 };
  if (kind === 'tree') return { ...o, kind: 'tree', solid: true, sprite: () => A.tree(a, season, v) };
  if (kind === 'flowers') return { ...o, sprite: () => A.flowers(season, a) };
  if (kind === 'bush') return { ...o, sprite: () => A.bush(season, a) };
  if (kind === 'bench') return { ...o, w: 2, solid: true, sprite: () => A.bench() };
  if (kind === 'crate') return { ...o, solid: true, sprite: () => A.crate(a) };
  if (kind === 'lamp') return { ...o, solid: true, lamp: true, sprite: () => A.lampPost() };
  return { ...o, solid: true, sprite: () => A[kind]() };
};

let objects = [], solid = null, doors = new Set();
const nearRoom = (x, y, w = 1) => { for (let i = x - 1; i <= x + w; i++) for (let j = y - 1; j <= y + 1; j++) if (H.roomAt(i, j)) return true; return false; };

World.build = () => {
  const S = G.S, season = F.season();
  doors = H.doors();
  objects = [];
  for (const [kind, x, y, w, d, extra] of SPOTS) {
    const built = kind !== 'pen' || S.pens[extra.pen].lv > 0;
    const label = extra.label || D.PENS[extra.pen]?.n;
    objects.push({ kind, x, y, w, d, ...extra, label, built, solid: built && !extra.walkable });
  }
  for (const e of FIXED) objects.push(makeDeco(e, season));
  for (const e of YARD) if (!nearRoom(e[1], e[2], e[0] === 'bench' ? 2 : 1)) objects.push(makeDeco(e, season));
  for (const [x, y] of LAMPS) objects.push({ kind: 'deco', x, y, w: 1, d: 1, solid: true, lamp: true, sprite: () => A.lampPost() });
  /* fences with gates where the paths pass */
  const fence = (x, y, dir) => objects.push({ kind: 'fence', x, y, w: 1, d: 1, solid: true, sprite: () => A.fence(dir) });
  for (let x = 12; x <= 26; x++) if (![19, 21].includes(x)) fence(x, 15, 'x');
  for (let y = 1; y <= 14; y++) if (![5, 10].includes(y)) { fence(12, y, 'y'); fence(26, y, 'y'); }
  for (let x = 9; x <= 31; x++) if (![14, 15, 16, 19, 20, 21, 22, 27, 28, 29].includes(x) && !H.roomAt(x, 33) && x !== 18) fence(x, 33, 'x');
  /* wild meadow on land that is not bought yet */
  D.PARCELS.forEach((par, i) => {
    if (S.farm.parcels.includes(i)) return;
    const [px, py, w, d] = par.rect, wild = G.seeded(31 + i);
    for (let n = 0; n < (w * d) / 3; n++) {
      const x = px + Math.floor(wild() * w), y = py + Math.floor(wild() * d), v = Math.floor(wild() * 6);
      objects.push({ kind: 'deco', x, y, w: 1, d: 1, sprite: () => (v > 3 ? A.bush(season, v) : v > 1 ? A.flowers(season, v) : A.tuft(v)) });
    }
  });
  /* a ring of trees around the property */
  const rnd = G.seeded(99);
  for (let x = 0; x < W; x += 1) for (let y = 0; y < Ht; y += 1) {
    const edge = x === 0 || y === 0 || x === W - 1 || y === Ht - 1 || (x === W - 2 && y % 3 === 0);
    const r = rnd(), v = Math.floor(rnd() * 6);
    if (edge && r < 0.55 && (y < 34 || y > 37) && !isPond(x, y)) objects.push({ kind: 'tree', x, y, w: 1, d: 1, solid: true, sprite: () => A.tree(v < 2 ? 'pine' : 'round', season, v) });
  }
  solid = new Uint8Array(W * Ht);
  for (const o of objects) if (o.solid) for (let x = Math.floor(o.x); x < Math.ceil(o.x + o.w - 0.3); x++) for (let y = Math.floor(o.y); y < Math.ceil(o.y + o.d - 0.3); y++) solid[y * W + x] = 1;
  for (let x = 0; x < W; x++) for (let y = 0; y < Ht; y++) if (isPond(x, y)) solid[y * W + x] = 1;
  World.stamp = World.stampNow();
};
World.stampNow = () => {
  const S = G.S;
  return [F.season(), G.lang, S.farm.gh.built, S.farm.parcels.length, ...Object.values(S.pens).map((p) => p.lv), ...Object.values(S.home.rooms).map((r) => +r.owned)].join();
};

/* ---------- walking ---------- */
let furn = new Set();
function scanFurniture() {
  furn = new Set();
  for (const id of Room.owned()) {
    const [ox, oy] = Room.origin(id);
    for (const it of G.S.home.rooms[id].items) {
      if (it.wall || H.layer(it.id) === 'rug') continue;
      const [w, d] = H.dims(it.id, it.r);
      for (let x = 0; x < w; x++) for (let y = 0; y < d; y++) furn.add((oy + it.y + y) * W + ox + it.x + x);
    }
  }
}
World.blocked = (x, y) => x < 0 || y < 0 || x >= W || y >= Ht || !!solid[y * W + x] || furn.has(y * W + x) || !!G.S.farm.plots[`${x},${y}`]?.tree;
/* walls can only be crossed through a doorway */
World.pass = (ax, ay, bx, by) => {
  if (ax !== bx && ay !== by) return (World.pass(ax, ay, bx, ay) && World.pass(bx, ay, bx, by)) || (World.pass(ax, ay, ax, by) && World.pass(ax, by, bx, by));
  if (H.roomAt(ax, ay) === H.roomAt(bx, by)) return true;
  return doors.has(ax !== bx ? `v:${Math.max(ax, bx)}:${ay}` : `h:${ax}:${Math.max(ay, by)}`);
};
const findPath = (ax, ay, bx, by) => Hero.findPath(ax, ay, bx, by, W, Ht, World.blocked, World.pass);
World.path = (tx, ty) => { scanFurniture(); return findPath(Hero.x, Hero.y, tx, ty); };
World.isNight = () => G.S.min >= 18.5 * 60;

/* ---------- ground (pre-rendered once per season) ---------- */
let ground = null, groundKey = '';
const ORIGIN_X = Ht * A.HW, SCALE = 1.5;
function paintGround() {
  const season = F.season(), snow = season === 3;
  const cv = ground || document.createElement('canvas');
  cv.width = (W + Ht) * A.HW * SCALE; cv.height = ((W + Ht) * A.HH + 34) * SCALE;
  const c = cv.getContext('2d'); c.setTransform(SCALE, 0, 0, SCALE, 0, 0); c.translate(ORIGIN_X, 0);
  const [base, light, dark, blade] = [['#86c153', '#a2d566', '#6eac45', '#5c9a39'], ['#7db44b', '#98c85c', '#66993e', '#548434'], ['#b6ae4e', '#d0c362', '#9d9440', '#847c33'], ['#d6e6de', '#eef6f1', '#bfd5ca', '#a7c2b4']][season];
  const rnd = G.seeded(5);
  /* one continuous lawn: soft patches instead of a grid of squares */
  A.diamond(c, 0, 0, W, Ht, base);
  c.save(); c.beginPath(); [P(0, 0), P(W, 0), P(W, Ht), P(0, Ht)].forEach((p, i) => (i ? c.lineTo(...p) : c.moveTo(...p))); c.clip();
  for (let i = 0; i < 520; i++) {
    const [px, py] = P(rnd() * W, rnd() * Ht), r = 20 + rnd() * 62, col = rnd() < 0.5 ? light : dark;
    const g = c.createRadialGradient(px, py * 2, 0, px, py * 2, r);
    g.addColorStop(0, col + '88'); g.addColorStop(1, col + '00');
    c.save(); c.scale(1, 0.5); c.fillStyle = g; c.fillRect(px - r, py * 2 - r, r * 2, r * 2); c.restore();
  }
  c.lineCap = 'round';
  for (let i = 0; i < 3400; i++) {
    const [px, py] = P(rnd() * W, rnd() * Ht);
    c.strokeStyle = rnd() < 0.6 ? blade : light; c.lineWidth = 1.3;
    c.beginPath(); c.moveTo(px - 3.5, py - 4); c.quadraticCurveTo(px - 1, py - 1, px, py); c.quadraticCurveTo(px + 1, py - 3, px + 2.5, py - 6); c.stroke();
  }
  if (!snow) for (let i = 0; i < 260; i++) {
    const [px, py] = P(rnd() * W, rnd() * Ht), col = ['#ffffff', '#ffe27a', '#ffb3c6', '#c9b8ff'][Math.floor(rnd() * 4)];
    for (let k = 0; k < 3; k++) { const x = px + (rnd() - 0.5) * 16, y = py + (rnd() - 0.5) * 8; A.ellipse(c, x, y, 2.3, 1.8, col); A.ellipse(c, x, y, 0.9, 0.7, '#f0a23c'); }
  }
  /* stone paths */
  for (const [x, y, w, d] of PATHS) A.diamond(c, x - 0.06, y - 0.06, w + 0.12, d + 0.12, snow ? '#c3c0b8' : '#c2a574');
  for (const [x, y, w, d] of PATHS) A.diamond(c, x + 0.04, y + 0.04, w - 0.08, d - 0.08, snow ? '#d9d6cc' : '#dcc294');
  for (const [x, y, w, d] of PATHS) for (let i = 0; i < w * d * 3; i++) {
    const [px, py] = P(x + 0.15 + rnd() * (w - 0.3), y + 0.15 + rnd() * (d - 0.3)), r = 4 + rnd() * 6;
    A.ellipse(c, px, py + 1.2, r, r * 0.52, snow ? '#b3b0a9' : '#b39567'); A.ellipse(c, px, py, r, r * 0.5, snow ? '#e6e4dc' : ['#e9d5a8', '#d9bd8a', '#e4cb9b'][i % 3]);
  }
  /* the street */
  for (const y of [34, 37]) { A.diamond(c, 0, y, W, 1, '#d8ccb6'); for (let x = 0; x < W; x += 0.5) A.diamond(c, x + 0.02, y + 0.04, 0.46, 0.92, null, 'rgba(120,100,80,.22)'); }
  A.diamond(c, 0, 35, W, 2, '#6f6b73');
  for (let i = 0; i < 700; i++) { const [px, py] = P(rnd() * W, 35 + rnd() * 2); A.ellipse(c, px, py, 1.3, 0.9, rnd() < 0.5 ? '#7d7982' : '#625e66'); }
  c.strokeStyle = '#f7e9ad'; c.lineWidth = 2.5; c.setLineDash([16, 13]); c.beginPath(); c.moveTo(...P(0, 36)); c.lineTo(...P(W, 36)); c.stroke(); c.setLineDash([]);
  c.restore();
  /* pond */
  const [px, py] = P(POND.x, POND.y);
  A.ellipse(c, px, py, 122, 62, snow ? '#d8d2c4' : '#c9b184');
  A.ellipse(c, px, py + 2, 110, 55, snow ? '#cfe6f0' : '#4fa8c6');
  A.ellipse(c, px - 16, py - 6, 68, 28, snow ? '#e4f2f8' : '#72c6dc');
  for (let i = 0; i < 16; i++) { const a = i * 0.41 + rnd(); A.ellipse(c, px + Math.cos(a) * 114, py + Math.sin(a) * 58, 6 + rnd() * 6, 4 + rnd() * 3, rnd() < 0.5 ? '#a5a29d' : '#bbb8b2'); }
  if (!snow) for (const [dx, dy] of [[-52, 14], [46, -10], [22, 24]]) { A.ellipse(c, px + dx, py + dy, 12, 6.5, '#4f9a48'); A.ellipse(c, px + dx + 3, py + dy - 2, 3.2, 3, '#ff9fbd'); }
  /* the cut edge of the land */
  const edge = (a, b, col, col2) => { A.poly(c, [a, b, [b[0], b[1] + 30], [a[0], a[1] + 30]], col2); A.poly(c, [a, b, [b[0], b[1] + 7], [a[0], a[1] + 7]], col); };
  edge(P(0, Ht), P(W, Ht), dark, '#9a7048'); edge(P(W, Ht), P(W, 0), blade, '#7b5636');
  ground = cv; groundKey = `${season}`;
}

/* ---------- people ---------- */
World.npcs = [];
World.resetPeople = () => {
  World.npcs = D.NPCS.map((d) => ({ d, city: !!d.city, x: d.home[0] + 0.5, y: d.home[1] + 0.5, path: [], wait: Math.random() * 3, walk: 0 }));
  hands = [];
};
World.stepPerson = (p, dt, speed) => {
  if (!p.path.length) return false;
  const [tx, ty] = p.path[0], dx = tx - p.x, dy = ty - p.y, d = Math.hypot(dx, dy), s = speed * dt;
  if (d <= s) { p.x = tx; p.y = ty; p.path.shift(); } else { p.x += (dx / d) * s; p.y += (dy / d) * s; }
  if (Math.abs(dx - dy) > 0.05) p.flip = dx - dy < 0;
  p.back = dx + dy < -0.05; p.walk += dt * speed * 3.1;
  return true;
};
const wander = (p, hx, hy, r) => {
  const tx = G.clamp(Math.floor(hx + G.rand(-r, r)), 1, W - 2), ty = G.clamp(Math.floor(hy + G.rand(-r, r)), 1, Ht - 2);
  if (!World.blocked(tx, ty) && !H.roomAt(tx, ty)) p.path = findPath(p.x, p.y, tx, ty).slice(0, 14);
};
/* hired farm hands walk the fields */
let hands = [];
function updatePeople(dt) {
  for (const n of World.npcs) {
    if (n.city) continue;
    if (n.talking > 0) { n.talking -= dt; continue; }
    n.moving = World.stepPerson(n, dt, 1.3);
    if (!n.moving && (n.wait -= dt) <= 0) { n.wait = G.rand(2, 7); wander(n, n.d.home[0], n.d.home[1], 3); }
  }
  const list = G.S.staff.filter((e) => e.role === 'farmer');
  if (hands.length !== list.length) hands = list.map((e, i) => ({ x: 19.5, y: 6.5 + i, path: [], wait: i, walk: 0 }));
  for (const p of hands) {
    p.moving = World.stepPerson(p, dt, 1.4);
    if (!p.moving) { p.acting = p.wait > 0.5; if ((p.wait -= dt) <= 0) { p.wait = 2.5; const keys = Object.keys(G.S.farm.plots); if (keys.length) { const [x, y] = G.pick(keys).split(',').map(Number); p.path = findPath(p.x, p.y, x, y); } } }
  }
}

World.update = (dt) => {
  if (World.stamp !== World.stampNow()) World.build();
  doors = H.doors();
  scanFurniture();
  const room = H.roomAt(Math.floor(Hero.x), Math.floor(Hero.y));
  Hero.indoors = !!room; if (room) G.S.player.room = room;
  const speed = 3.8 * (D.VEHICLES[G.S.vehicle]?.speed || 1) * (Hero.cur?.farm ? 2 : 1);
  Hero.update(dt, { W, H: Ht, blocked: World.blocked, pass: World.pass, path: World.path, speed });
  updatePeople(dt); FX.update(dt);
  G.S.player.x = Hero.x; G.S.player.y = Hero.y;
};

/* ---------- signs that can be tapped ---------- */
let signs = [];
World.sign = (c, x, y, lines, fn, tone = '#fffaf0', list = signs) => {
  const k = G.clamp(1 / G.scene.cam.z, 0.85, 1.7);
  c.save(); c.translate(x, y); c.scale(k, k);
  c.font = '800 12px ui-rounded, system-ui, sans-serif';
  const w = Math.max(30, ...lines.map((l) => c.measureText(l).width + 16)), h = lines.length * 15 + 9;
  c.fillStyle = 'rgba(40,20,5,.28)'; c.beginPath(); c.roundRect(-w / 2, -h / 2 + 3, w, h, 11); c.fill();
  c.fillStyle = tone; c.strokeStyle = '#8a5f3a'; c.lineWidth = 2; c.beginPath(); c.roundRect(-w / 2, -h / 2, w, h, 11); c.fill(); c.stroke();
  c.fillStyle = '#4a2f1e'; c.textAlign = 'center'; c.textBaseline = 'middle';
  lines.forEach((l, i) => c.fillText(l, 0, -h / 2 + 12.5 + i * 15));
  c.restore();
  list.push({ x0: x - (w / 2) * k, x1: x + (w / 2) * k, y0: y - (h / 2) * k - 5, y1: y + (h / 2) * k + 5, fn });
};
const lockText = (level) => (G.S.level < level ? ` · 🔒${G.tr('Lv', 'م')}${level}` : '');

function houseSigns(c) {
  const S = G.S;
  for (const [id, def] of Object.entries(D.ROOMS)) {
    const rm = S.home.rooms[id], [ox, oy] = Room.origin(id), [w, d] = def.size;
    if (!rm.owned) {
      if (!H.touches(id) || S.level < def.level - 2) continue;
      const [px, py] = P(ox + w / 2, oy + d / 2);
      World.sign(c, px, py, [`＋ ${G.N(def.n)}`, `${G.fmt(def.cost)}${lockText(def.level)}`], () => {
        if (S.level < def.level) return G.ui.toast(G.tr(`Unlocks at level ${def.level}.`, `تنفتح في المستوى ${def.level}.`));
        G.ui.confirm(G.tr(`Build the ${def.n[0]} for ${G.fmt(def.cost)}?`, `تبني ${def.n[1]} بـ${G.fmt(def.cost)}؟`), () => H.buyRoom(id));
      }, '#fff1c4');
    } else if (!rm.reno) {
      const [px, py] = P(ox + w * 0.5, oy + 0.15, 2.45);
      World.sign(c, px, py, ['🔨'], () => G.ui.confirm(G.tr(`Renovate the ${def.n[0]} for ${G.fmt(def.cost)}?`, `ترمم ${def.n[1]} بـ${G.fmt(def.cost)}؟`), () => H.renovate(id)), '#ffd873');
    }
  }
}
function lotOutline(c, x, y, w, d, col = 'rgba(255,255,255,.75)') {
  c.setLineDash([9, 7]); A.diamond(c, x + 0.1, y + 0.1, w - 0.2, d - 0.2, 'rgba(120,90,50,.14)', col, 0, 2.5); c.setLineDash([]);
}

World.celebrate = (roomId) => {
  const [ox, oy] = Room.origin(roomId), [w, d] = D.ROOMS[roomId].size;
  for (let i = 0; i < 12; i++) FX.burst(ox + Math.random() * w, oy + Math.random() * d, ['#ffe27a', '#ffffff', '#ffb3c6', '#9fe0f5', '#b6f08a'], 10, Math.random() * 1.5);
  World.build(); G.scene.flyTo(ox + w / 2, oy + d / 2);
};

/* ---------- drawing ---------- */
function drawFields(c, t) {
  const S = G.S, wet = F.wet();
  D.PARCELS.forEach((par, i) => {
    const [x, y, w, d] = par.rect;
    if (!S.farm.parcels.includes(i)) return lotOutline(c, x, y, w, d);
    A.diamond(c, x - 0.12, y - 0.12, w + 0.24, d + 0.24, '#a98456', 'rgba(80,50,25,.5)');
    for (let j = y; j < y + d; j++) for (let k = x; k < x + w; k++) {
      const p = S.farm.plots[`${k},${j}`], kind = !p || p.spr || p.tree ? 'fallow' : p.w || wet ? 'wet' : 'tilled';
      const sp = A.bed(kind), [px, py] = P(k, j);
      c.drawImage(sp.cv, px + sp.x, py + sp.y, sp.w, sp.h);
    }
  });
  /* tiles waiting for the farmer */
  for (const q of [Hero.cur, ...Hero.queue]) if (q?.farm) { const [x, y] = q.key.split(',').map(Number); A.diamond(c, x + 0.14, y + 0.14, 0.72, 0.72, 'rgba(255,255,255,.28)', '#fff6c8', 0.11, 2); }
  if (World.pending) { const [x, y] = World.pending, k = 0.04 + Math.sin(t * 6) * 0.03; A.diamond(c, x - k, y - k, 1 + 2 * k, 1 + 2 * k, null, '#ffd23f', 0.11, 3); }
}

let hitList = [];
const isBehind = (a, b) => {
  if (a.axis && b.axis && a.axis === b.axis && a.line === b.line) {
    const R = a.axis === 'R', a0 = R ? a.x : a.y, a1 = a0 + (R ? a.w : a.d), b0 = R ? b.x : b.y, b1 = b0 + (R ? b.w : b.d);
    if (a0 < b1 - 0.01 && b0 < a1 - 0.01) return a.kind < b.kind;
  }
  if (a.axis && !b.axis) {
    const R = a.axis === 'R';
    if (R ? b.x < a.x + a.w && b.x + b.w > a.x : b.y < a.y + a.d && b.y + b.d > a.y) return R ? b.y + b.d / 2 >= a.line : b.x + b.w / 2 >= a.line;
  }
  if (b.axis && !a.axis) {
    const R = b.axis === 'R';
    if (R ? a.x < b.x + b.w && a.x + a.w > b.x : a.y < b.y + b.d && a.y + a.d > b.y) return R ? a.y + a.d / 2 < b.line : a.x + a.w / 2 < b.line;
  }
  return a.x + a.w <= b.x + 0.01 || a.y + a.d <= b.y + 0.01;
};
World.sortDraw = (list) => {
  list.sort((a, b) => a.x + a.y + (a.w + a.d) / 2 - (b.x + b.y + (b.w + b.d) / 2));
  for (const e of list) { e.u0 = e.x - e.y - e.d; e.u1 = e.x + e.w - e.y; }
  return A.topo(list, (a, b) => a.u1 + 1.6 >= b.u0 && b.u1 + 1.6 >= a.u0 && isBehind(a, b));
};

World.draw = (c, view, t) => {
  const S = G.S;
  if (!ground || groundKey !== `${F.season()}`) paintGround();
  c.drawImage(ground, -ORIGIN_X, 0, ground.width / SCALE, ground.height / SCALE);
  signs = [];
  drawFields(c, t);
  for (const o of objects) if (o.pen && !o.built) lotOutline(c, o.x - 0.3, o.y - 0.3, o.w + 0.6, o.d + 0.6);
  for (const [id, def] of Object.entries(D.ROOMS)) if (!S.home.rooms[id].owned && H.touches(id) && S.level >= def.level - 2) { const [ox, oy] = Room.origin(id); lotOutline(c, ox, oy, ...def.size, 'rgba(255,236,160,.9)'); }
  Room.drawFloors(c);

  const seen = (x, y, m = 220) => { const [px, py] = P(x, y); return px > view.x0 - m && px < view.x1 + m && py > view.y0 - m && py < view.y1 + m + 120; };
  const list = [];
  for (const o of objects) if (o.built !== false && seen(o.x + o.w / 2, o.y + o.d / 2)) list.push({ x: o.x, y: o.y, w: o.w, d: o.d, o, draw: () => { A.blit(c, o.sprite(), o.x, o.y); if (o.kind === 'mill') A.sails(c, o.x, o.y, t); } });
  const house = Room.items(c, t);
  if (Hero.sit && Hero.seat) {
    const seat = house.find((e) => e.ref?.u === Hero.seat.u);
    if (seat) { const d = seat.draw; seat.draw = (g) => { d(g); Hero.draw(g, ...P(Hero.x, Hero.y, 0.12), t); }; }
    else Hero.sit = false;
  }
  for (const e of Room.wallList()) list.push({ ...e, draw: () => e.draw(c) });
  for (const e of house) list.push({ ...e, draw: () => e.draw(c) });
  for (const [k, p] of Object.entries(S.farm.plots)) {
    const [x, y] = k.split(',').map(Number);
    if (!seen(x, y)) continue;
    const [px, py] = P(x + 0.5, y + 0.5);
    let draw = null;
    if (p.c) draw = () => {
      A.drawCrop(c, x, y, p.c, A.cropStage(p.ready ? 1 : (p.p / p.hours) * 0.98), t);
      if (!p.w && !p.ready && !F.wet()) { c.font = '13px system-ui'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('💧', px + 12, py - 20 + Math.sin(t * 3) * 2); }
      else if (p.f && !p.ready) A.ellipse(c, px + 16, py - 6, 2.4, 2.4, '#fff3a0');
    };
    else if (p.tree) draw = () => A.blit(c, A.fruitTree(p.tree, p.age >= D.TREES[p.tree].days ? 2 : p.age > 0 ? 1 : 0, p.ready, F.season()), x, y);
    else if (p.spr) draw = () => { A.ellipse(c, px, py, 7, 3.5, '#6d7780'); c.fillStyle = '#aab6bf'; c.fillRect(px - 2, py - 14, 4, 14); A.ellipse(c, px, py - 15, 5, 3, '#5f9fc4'); for (let i = 0; i < 9; i++) { const a = i * 0.7 + t * 2, q = (t * 1.5 + i / 9) % 1; A.ellipse(c, px + Math.cos(a) * q * 34, py - 15 + Math.sin(a) * q * 17 + q * q * 15, 1.6, 1.6, `rgba(190,235,255,${1 - q})`); } };
    if (draw) list.push({ x: x + 0.2, y: y + 0.2, w: 0.6, d: 0.6, draw });
  }
  for (const [k, o] of Object.entries(S.farm.obs)) {
    const [x, y] = k.split(',').map(Number);
    if (!seen(x, y)) continue;
    const sp = o === 'rock' ? A.rock : o === 'stump' ? A.stump : o === 'weed' ? A.weed : () => A.bush(F.season(), 2);
    list.push({ x: x + 0.2, y: y + 0.2, w: 0.6, d: 0.6, draw: () => A.blit(c, sp(), x, y) });
  }
  const actor = (x, y, draw) => { if (seen(x, y)) list.push({ x: x - 0.2, y: y - 0.2, w: 0.4, d: 0.4, draw: () => draw(...P(x, y)) }); };
  for (const [penId, pen] of Object.entries(S.pens)) {
    const base = { coop: [7.4, 20], barn: [2.4, 15.6], apiary: [8.4, 8.8] }[penId];
    pen.animals.forEach((a, i) => {
      const bee = a.type === 'bee';
      const x = base[0] + (i % 4) * 0.85 + (bee ? 0 : Math.sin(t * 0.3 + i * 2) * 0.3), y = base[1] + Math.floor(i / 4) * 0.8 + (bee ? 0 : Math.cos(t * 0.23 + i) * 0.3);
      actor(x, y, (px, py) => { A.animal(c, px, py, a.type, t + i, Math.sin(t * 0.3 + i * 2 + 1.6) < 0); if (a.ready) A.bubble(c, px, py - 36, D.ITEMS[D.ANIMALS[a.type].product].icon); });
    });
  }
  if (F.season() !== 3) for (let i = 0; i < 3; i++) {
    const a = t * 0.22 + i * 2.1, x = POND.x + Math.cos(a) * (1.3 + i * 0.25), y = POND.y + Math.sin(a) * (0.9 + i * 0.2);
    actor(x, y, (px, py) => { A.ellipse(c, px, py + 3, 11, 4, 'rgba(255,255,255,.45)'); A.animal(c, px, py + 4, 'duck', t + i, Math.sin(a) > 0); });
  }
  for (const n of World.npcs) if (!n.city) actor(n.x, n.y, (px, py) => World.drawNpc(c, n, px, py, t));
  S.staff.filter((e) => e.role === 'farmer').forEach((e, i) => { const p = hands[i]; if (p) actor(p.x, p.y, (px, py) => A.person(c, px, py, { skin: 2, hair: 0, hc: 0, shirt: '#c9a24b', pants: '#4f6b4a', outfit: 'tee', acc: 'cap' }, { walk: p.moving ? p.walk : null, flip: p.flip, back: p.back, t: t + i, act: !p.moving && p.acting ? 'water' : null })); });
  const heroItem = { x: Hero.x - 0.2, y: Hero.y - 0.2, w: 0.4, d: 0.4, draw: () => Hero.draw(c, ...P(Hero.x, Hero.y), t) };
  if (!(Hero.sit && Hero.seat)) list.push(heroItem);

  const sorted = World.sortDraw(list);
  const hi = sorted.indexOf(heroItem), [hx, hy] = P(Hero.x, Hero.y);
  hitList = [];
  sorted.forEach((it, i) => {
    const o = it.o;
    /* remember furniture in draw order, so a tap picks the piece on top */
    if (it.furn || it.wallIt) Room.hit.push({ room: it.ref.room, it: it.furn || it.wallIt, x: it.x, y: it.y });
    let fade = false;
    if (o) {
      hitList.push(o);
      if (hi >= 0 && i > hi && (o.w > 1 || o.kind === 'tree')) {
        const sp = o.sprite(), [ox, oy] = P(o.x, o.y);
        fade = hx > ox + sp.x + 10 && hx < ox + sp.x + sp.w - 10 && hy - 20 > oy + sp.y && hy - 20 < oy + sp.y + sp.h - 14;
      }
    }
    if (fade) c.globalAlpha = 0.45;
    it.draw(c); c.globalAlpha = 1;
  });
  Room.overlay(c, t);

  /* bunting over the street during events */
  if (S.event >= 0) for (let x = 2; x < W - 2; x += 2) {
    const a = P(x, 34, 2), b = P(x + 2, 34, 2);
    c.strokeStyle = '#7a5434'; c.lineWidth = 1; c.beginPath(); c.moveTo(...a); c.quadraticCurveTo((a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + 12, ...b); c.stroke();
    for (let i = 1; i < 5; i++) { const q = i / 5, px = a[0] + (b[0] - a[0]) * q, py = a[1] + (b[1] - a[1]) * q + 22 * q * (1 - q); A.poly(c, [[px - 4, py], [px + 4, py], [px, py + 9]], ['#e2463b', '#ffd23f', '#3f9fc4', '#6fae52'][i % 4]); }
  }
  /* signs: locked land, empty pens, rooms to build or renovate */
  D.PARCELS.forEach((par, i) => {
    if (S.farm.parcels.includes(i) || S.level < par.level - 2) return;
    const [x, y, w, d] = par.rect, [px, py] = P(x + w / 2, y + d / 2);
    World.sign(c, px, py, [`🌱 ${G.tr('New field', 'أرض جديدة')}`, `${G.fmt(par.cost)}${lockText(par.level)}`], () => G.ui.open('land', i), '#e9f7c9');
  });
  for (const o of objects) if (o.pen && !o.built) {
    const def = D.PENS[o.pen], [px, py] = P(o.x + o.w / 2, o.y + o.d / 2);
    if (S.level >= def.level - 2) World.sign(c, px, py, [`${o.icon} ${G.N(def.n)}`, `${G.fmt(def.build)}${lockText(def.level)}`], () => G.ui.open('pen', o.pen), '#e9f7c9');
  }
  if (!Room.ghost) houseSigns(c);
  /* names of nearby places */
  for (const o of objects) {
    if (!o.label || o.built === false || !o.door || Math.hypot(Hero.x - o.door[0], Hero.y - o.door[1]) > 2.6) continue;
    const [px, py] = P(o.door[0], o.door[1]);
    A.bubble(c, px, py + 30, G.N(o.label));
  }
  World.drawBubble(c);
  FX.draw(c);
};
World.drawNpc = (c, n, px, py, t) => {
  A.person(c, px, py, n.d.look, { walk: n.moving ? n.walk : null, flip: n.flip, back: n.back, t, act: n.talking > 0 ? 'wave' : null });
  const order = G.S.orders.find((o) => o.npc === n.d.id);
  if (n.talking > 0) A.bubble(c, px, py - 72, '💬');
  else if (order) A.bubble(c, px, py - 72, G.sys.orders.can(order) ? '📦✓' : '📦');
  c.font = '800 11px ui-rounded, system-ui'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineWidth = 3; c.strokeStyle = 'rgba(60,40,25,.85)'; c.strokeText(G.N(n.d.n), px, py + 12); c.fillStyle = '#fff'; c.fillText(G.N(n.d.n), px, py + 12);
};
/* a short note over a plot, such as how long it still needs */
let note = null;
World.note = (x, y, text) => { note = { x, y, text, until: performance.now() + 2200 }; };
World.drawBubble = (c) => {
  if (!note || performance.now() > note.until) return;
  const [px, py] = P(note.x + 0.5, note.y + 0.5);
  A.bubble(c, px, py - 36, note.text);
};

World.lights = () => {
  const out = [];
  for (const o of objects) if (o.lamp) out.push([...P(o.x + 0.5, o.y + 0.5, 1.7), 110]);
  out.push(...Room.lights());
  out.push([...P(Hero.x, Hero.y, 1), 80]);
  return out;
};

/* ---------- farming ---------- */
World.setTool = (kind) => {
  World.tool = kind || null;
  if (!kind) World.pending = null;
  G.ui.tray();
};
const ANIM = { till: 'hoe', clear: 'hoe', plant: 'pick', water: 'water', harvest: 'pick', pickfruit: 'pick', fert: 'pick', sprinkle: 'hoe', unsprinkle: 'pick', tree: 'hoe', remove: 'hoe' };
const modeFor = (tool) => (tool && !['plant', 'water', 'harvest'].includes(tool) ? tool : 'smart');
const wanted = { plant: ['till', 'plant'], water: ['water'], harvest: ['harvest', 'pickfruit'] };

function run(x, y, mode, sow) {
  const before = F.peek(x, y, mode).a, p = G.S.farm.plots[`${x},${y}`], obs = G.S.farm.obs[`${x},${y}`];
  const crop = p?.c || p?.tree;
  if (before === 'none') return;
  if (!F.act(x, y, mode, true)) { F.act(x, y, mode, false); Hero.stop(); return; }
  const cx = x + 0.5, cy = y + 0.5;
  if (before === 'till' || before === 'clear' || before === 'remove') FX.burst(cx, cy, ['#a5703f', '#845630', '#c99a63'], 9);
  if (before === 'water') FX.burst(cx, cy, ['#8fd8f5', '#c9f0ff', '#5fb8d8'], 12, 0.9);
  if (before === 'plant' || before === 'fert') FX.burst(cx, cy, ['#f1dfa4', '#e6cf88', '#ffffff'], 7, 0.5);
  if (before === 'harvest' || before === 'pickfruit') {
    const n = (before === 'harvest' ? D.CROPS[crop] : D.TREES[crop]).yield, icon = D.ITEMS[crop].icon;
    FX.burst(cx, cy, ['#ffe27a', '#ffffff', D.CROPS[crop]?.color || D.TREES[crop]?.color || '#b6f08a'], 14, 0.6);
    FX.float(cx, cy, `+${n} ${icon}`);
    const [px, py] = P(cx, cy, 0.5);
    G.ui.fly(icon, ...G.scene.toScreen(px, py), Math.min(3, n));
  }
  if (before === 'clear') FX.float(cx, cy, obs === 'rock' ? '🪨' : obs === 'weed' ? '🌿' : '🪵');
  /* sowing goes all the way: till, seed, water */
  if (sow && before === 'till' && F.plantable(G.S.farm.seed)) {
    if (!F.act(x, y, 'smart', true)) { F.act(x, y, 'smart', false); Hero.stop(); return; }
  }
  if ((before === 'till' || before === 'plant') && F.peek(x, y, 'smart').a === 'water') F.act(x, y, 'smart', true);
}
World.queue = (x, y, mode, sow) => {
  const { a } = F.peek(x, y, mode);
  if (a === 'none' || a === 'locked') return false;
  Hero.task({ key: `${x},${y}`, farm: true, x: x + 0.5, y: y + 0.5, anim: ANIM[a], dur: a === 'clear' ? 0.75 : 0.28, fn: () => run(x, y, mode, sow) });
  return true;
};
/* dragging a tool across the field */
World.apply = (x, y) => {
  const tool = World.tool;
  if (!tool || !F.owned(x, y)) return false;
  const mode = modeFor(tool), { a } = F.peek(x, y, mode);
  if (wanted[tool] && !wanted[tool].includes(a)) return false;
  return World.queue(x, y, mode, tool === 'plant');
};
World.pickSeed = (crop) => {
  G.S.farm.seed = crop;
  const at = World.pending; World.pending = null; World.setTool('plant');
  if (at) {
    const [x, y] = at, key = `${x},${y}`;
    Hero.queue = Hero.queue.filter((q) => q.key !== key); if (Hero.cur?.key === key) Hero.stop();
    World.queue(x, y, 'smart', true);
  }
};
const timeLeft = (p) => { const h = Math.max(0, (p.hours - p.p) / (p.f ? 1.4 : 1)); return h < 1 ? `${Math.ceil(h * 60)}${G.tr('m', ' د')}` : `${Math.ceil(h)}${G.tr('h', ' س')}`; };
World.farmTap = (x, y) => {
  const i = F.parcelAt(x, y);
  if (!F.owned(x, y)) return G.ui.open('land', i);
  if (G.S.farm.obs[`${x},${y}`]) return World.queue(x, y, 'smart');
  const tool = World.tool;
  if (tool && !wanted[tool]) { if (!World.queue(x, y, tool)) G.ui.toast(G.tr('That tool does nothing here.', 'هالأداة ما تنفع هنا.')); return; }
  const { a } = F.peek(x, y, 'smart'), p = G.S.farm.plots[`${x},${y}`];
  if (a === 'harvest' || a === 'pickfruit') { World.pending = null; World.setTool('harvest'); return World.queue(x, y, 'smart'); }
  if (a === 'water') { World.pending = null; World.setTool('water'); return World.queue(x, y, 'smart'); }
  if (a === 'till' || a === 'plant') {
    if (tool === 'plant' && !World.pending && F.plantable(G.S.farm.seed)) return World.queue(x, y, 'smart', true);
    World.pending = [x, y]; World.setTool('plant'); G.scene.reveal(x + 0.5, y + 0.5);
    if (a === 'till') World.queue(x, y, 'smart', false);
    return;
  }
  if (p?.c) World.note(x, y, `${D.ITEMS[p.c].icon} ${Math.floor((p.p / p.hours) * 100)}% · ${timeLeft(p)}`);
  else if (p?.tree) World.note(x, y, G.tr('Fruit is on the way', 'الثمر في الطريق'));
  else if (p?.spr) World.note(x, y, G.tr('Sprinkler', 'رشاش'));
  World.setTool(null);
};

/* queue the same job on every matching owned tile */
World.bulk = (want) => {
  const tiles = [];
  D.PARCELS.forEach((par, i) => {
    if (!G.S.farm.parcels.includes(i)) return;
    const [px, py, w, h] = par.rect;
    for (let y = py; y < py + h; y++) for (let x = px; x < px + w; x++) {
      const a = F.peek(x, y, 'smart').a;
      if ((want === 'water' && a === 'water') || (want === 'harvest' && (a === 'harvest' || a === 'pickfruit')) || (want === 'plant' && (a === 'plant' || a === 'till')) || (want === 'clear' && a === 'clear')) tiles.push([x, y]);
    }
  });
  if (!tiles.length) return G.ui.toast(G.tr('Nothing to do right now.', 'ما فيه شي تسويه الحين.'));
  Hero.stop(); World.pending = null;
  for (const [x, y] of tiles.slice(0, 60)) World.queue(x, y, 'smart', want === 'plant');
  G.scene.focusFarm();
};

/* ---------- places and people ---------- */
World.open = (o) => {
  const ui = G.ui, map = { warehouse: 'bag', silo: 'bag', bench: 'craft', stall: 'market', gh: 'greenhouse', mail: 'orders' };
  if (map[o.kind]) return ui.open(map[o.kind]);
  if (o.pen) return ui.open('pen', o.pen);
  if (o.kind === 'mill') return ui.toast(G.tr('The windmill creaks happily.', 'الطاحونة تدور بهدوء.'));
  if (o.kind === 'well') return ui.toast(G.tr('Cool, fresh water.', 'ماي بارد وصافي.'));
};
World.goTo = (o) => Hero.task({ x: o.door[0], y: o.door[1], look: [o.door[0], o.door[1] - 1], fn: () => World.open(o) }, true);
World.find = (kind, id) => objects.find((o) => o.kind === kind && (id === undefined || o.pen === id));
World.goPlace = (kind, id) => { const o = World.find(kind, id); if (o) World.goTo(o); };
World.npc = (id) => World.npcs.find((n) => n.d.id === id);

World.talk = (n) => {
  const S = G.S, order = S.orders.find((o) => o.npc === n.d.id);
  n.talking = 3.5; n.path = [];
  n.flip = Hero.x - n.x - (Hero.y - n.y) < 0; n.back = false;
  Hero.face(n.x - Hero.x, n.y - Hero.y);
  if (order && G.sys.orders.can(order)) { G.sys.orders.deliver(order.id); Hero.say('😊'); return; }
  const first = !S.daily['talk_' + n.d.id];
  if (first) { S.daily['talk_' + n.d.id] = 1; S.friends[n.d.id] = (S.friends[n.d.id] || 0) + 4; G.sys.progress.xp(4); G.stat('talked'); }
  const hearts = Math.min(10, Math.floor((S.friends[n.d.id] || 0) / 10));
  let extra = '';
  if (first && hearts >= 2 && !S.daily.gift && Math.random() < 0.25) {
    S.daily.gift = 1; const gift = G.pick(['fertilizer', 'feed', 'sugar', 'beans', 'wood']);
    G.sys.inv.add(gift, 2); extra = G.tr(`\nHere, take these: 2 × ${D.ITEMS[gift].icon}`, `\nخذ هذي هدية: 2 × ${D.ITEMS[gift].icon}`);
  }
  const lines = [...n.d.lines];
  if (S.weather === 'rain') lines.push(['Lovely rain today!', 'ما شاء الله على هالمطر!']);
  if (S.event >= 0) lines.push([`Enjoy the ${D.EVENTS[S.event].n[0]}!`, `استمتع بـ${D.EVENTS[S.event].n[1]}!`]);
  if (order) lines.push(['I left an order in your mailbox.', 'تركت لك طلب في صندوقك.']);
  G.ui.dialog(`${G.N(n.d.n)} · ${G.N(n.d.role)} ${'❤️'.repeat(Math.ceil(hearts / 2))}`, G.N(G.pick(lines)) + extra);
  G.sfx('tap');
};
World.tapNpc = (n, wx, wy) => {
  const [px, py] = P(n.x, n.y);
  if (Math.abs(wx - px) >= 18 || wy <= py - 62 || wy >= py + 10) return false;
  Hero.task({ x: n.x + 0.9, y: n.y + 0.3, fn: () => World.talk(n) }, true); n.talking = 4; n.path = [];
  return true;
};

/* the field tile under a world point, or null */
World.fieldAt = (wx, wy) => {
  const [gx, gy] = A.unP(wx, wy), x = Math.floor(gx), y = Math.floor(gy);
  return F.parcelAt(x, y) >= 0 ? [x, y] : null;
};

/* wx, wy are world screen coords */
World.tap = (wx, wy) => {
  G.ui.hideDialog(); G.ui.wheel(null); note = null;
  if (Room.ghost) return Room.drag(wx, wy);
  for (let i = signs.length - 1; i >= 0; i--) { const s = signs[i]; if (wx >= s.x0 && wx <= s.x1 && wy >= s.y0 && wy <= s.y1) { G.sfx('tap'); return s.fn(); } }
  for (const n of World.npcs) if (!n.city && World.tapNpc(n, wx, wy)) return;
  const ref = Room.itemAt(wx, wy);
  if (ref) { G.sfx('tap'); World.setTool(null); return Room.menu(ref); }
  Room.sel = null;
  const [gx, gy] = A.unP(wx, wy), tx = Math.floor(gx), ty = Math.floor(gy);
  const field = World.fieldAt(wx, wy);
  if (field) return World.farmTap(...field);
  if (World.tool) World.setTool(null);
  for (let i = hitList.length - 1; i >= 0; i--) {
    const o = hitList[i];
    if (o.door && A.hit(o.sprite(), o.x, o.y, wx, wy)) { G.sfx('tap'); return World.goTo(o); }
  }
  if (Room.design) return;
  scanFurniture();
  if (!World.blocked(tx, ty)) { Hero.stop(); Hero.task({ x: gx, y: gy }); World.marker = { x: gx, y: gy, t: 0.6 }; }
};

World.action = () => {
  /* E / space: use whatever is closest */
  const n = World.npcs.find((p) => !p.city && Math.hypot(p.x - Hero.x, p.y - Hero.y) < 1.8);
  if (n) return World.talk(n);
  const o = objects.find((q) => q.door && Math.hypot(Hero.x - q.door[0], Hero.y - q.door[1]) < 1.6);
  if (o) return World.open(o);
  const x = Math.floor(Hero.x), y = Math.floor(Hero.y), room = H.roomAt(x, y);
  if (room) {
    const [ox, oy] = Room.origin(room);
    const near = G.S.home.rooms[room].items.filter((it) => !it.wall && H.layer(it.id) !== 'rug' && Room.verb(it.id))
      .map((it) => { const [w, d] = H.dims(it.id, it.r); return [Math.hypot(ox + it.x + w / 2 - Hero.x, oy + it.y + d / 2 - Hero.y), it]; }).sort((a, b) => a[0] - b[0])[0];
    if (near && near[0] < 2.2) return Room.use({ room, u: near[1].u });
    return;
  }
  if (F.parcelAt(x, y) >= 0) World.farmTap(x, y);
};

World.drawMarker = (c, dt) => {
  const m = World.marker; if (!m || (m.t -= dt) <= 0) return;
  const [px, py] = P(m.x, m.y);
  c.strokeStyle = `rgba(255,255,255,${m.t * 1.6})`; c.lineWidth = 2.5; c.beginPath(); c.ellipse(px, py, 18 - m.t * 14, 9 - m.t * 7, 0, 0, 7); c.stroke();
};
})();
