/* The outdoor estate and town. */
(() => {
const D = G.data, A = G.art, F = G.sys.farm, Hero = G.scene.hero;
const W = 52, H = 40;
const World = (G.scene.world = { W, H });

const SHOP_AT = {
  coffee: [27, 16], juice: [32, 16], flower: [37, 16], bakery: [42, 16], grocery: [47, 16],
  hardware: [27, 30], restaurant: [32, 30], clothing: [37, 30], furniture: [42, 30], supermarket: [47, 30],
};
const COTTAGES = [[5, 26], [14, 27], [2, 31], [17, 32]];
const LAMPS = [];
for (let x = 3; x < W; x += 7) LAMPS.push([x, 21], [x + 3, 38]);
const POND = { x: 10, y: 32.5, r: 2.6 };

const isRoad = (x, y) => y === 22 || y === 23 || y === 36 || y === 37 || x === 25;
const isWalk = (x, y) => y === 21 || y === 24 || y === 35 || y === 38 || x === 24 || x === 26 || (x > 26 && (y === 19 || y === 33 || y === 20 || y === 34));
const isPond = (x, y) => Math.hypot(x + 0.5 - POND.x, (y + 0.5 - POND.y) * 1.2) < POND.r;
const isPath = (x, y) => (x === 10 && y >= 12 && y <= 21) || (y === 20 && x >= 2 && x <= 23) || (y === 7 && x >= 2 && x <= 23) || (x === 19 && y >= 3 && y <= 20) || (y === 12 && x >= 8 && x <= 23);

/* ---------- static objects ---------- */
let objects = [], blocked = null;
const obj = (kind, x, y, w, d, sprite, extra = {}) => ({ kind, x, y, w, d, sprite, solid: true, ...extra });

World.build = () => {
  const S = G.S, season = F.season(), night = World.isNight(), lang = G.lang;
  objects = [];
  objects.push(obj('house', 7, 15, 6 + (G.sys.home.tier() >= 1 ? 1.6 : 0), 4, () => A.house(G.sys.home.tier(), G.sys.home.painted(), night), { door: [10.5, 19.6], label: ['My house', 'بيتي'] }));
  objects.push(obj('warehouse', 1, 14, 3, 2.4, () => A.warehouse(S.bagLv), { door: [2.5, 17], label: ['Warehouse', 'المستودع'] }));
  objects.push(obj('bench', 2, 18, 2, 1, () => A.workbench(), { door: [3, 19.6], label: ['Workbench', 'طاولة النجارة'] }));
  objects.push(obj('gh', 14, 15, 4, 3, () => A.greenhouse(S.farm.gh.built), { door: [16, 18.6], label: ['Greenhouse', 'البيت المحمي'] }));
  objects.push(obj('stall', 21, 18, 3, 1.6, () => A.stall(), { door: [22.5, 20.4], label: ['Market stall', 'بسطة السوق'] }));
  objects.push(obj('coop', 20, 9, 2.4, 1.8, () => A.penBuilding('coop', S.pens.coop.lv > 0), { door: [21, 11.6], label: D.PENS.coop.n, pen: 'coop' }));
  objects.push(obj('barn', 20, 3, 3.4, 2.6, () => A.penBuilding('barn', S.pens.barn.lv > 0), { door: [21.5, 6.5], label: D.PENS.barn.n, pen: 'barn' }));
  objects.push(obj('apiary', 21, 13, 2, 1.9, () => A.penBuilding('apiary', S.pens.apiary.lv > 0), { door: [20.5, 14], label: D.PENS.apiary.n, pen: 'apiary' }));
  objects.push(obj('mail', 12, 20, 1, 1, () => A.mailbox(), { door: [12.5, 21.4], label: ['Orders mailbox', 'صندوق الطلبات'], solid: false }));
  objects.push(obj('well', 16, 13, 1, 1, () => A.well(), { door: [16.5, 14.4] }));
  for (const [id, [x, y]] of Object.entries(SHOP_AT)) {
    const s = S.shops[id], state = !s.owned ? 0 : !s.reno ? 1 : 1 + s.lv;
    objects.push(obj('shop', x, y, 4, 3, () => A.shop(id, state, night, lang), { id, door: [x + 2, y + 3.7], label: D.SHOPS[id].n }));
  }
  COTTAGES.forEach(([x, y], i) => objects.push(obj('cottage', x, y, 3, 2.5, () => A.cottage(i, night), { door: [x + 1.5, y + 3] })));
  for (const [x, y] of LAMPS) if (!isRoad(x, y)) objects.push(obj('lamp', x, y, 1, 1, () => A.lampPost()));
  objects.push(obj('seat', 6, 34, 2, 1, () => A.bench()), obj('seat', 13, 30, 2, 1, () => A.bench()));
  /* fences around the pens and the front garden */
  for (let x = 2; x <= 18; x++) if (x !== 10) objects.push(obj('fence', x, 2, 1, 1, () => A.fence('x'), { solid: false }));
  for (let y = 3; y <= 11; y++) objects.push(obj('fence', 1, y, 1, 1, () => A.fence('y'), { solid: false }));

  const rnd = G.seeded(99), taken = new Set();
  for (const o of objects) for (let x = Math.floor(o.x) - 1; x <= Math.ceil(o.x + o.w); x++) for (let y = Math.floor(o.y) - 1; y <= Math.ceil(o.y + o.d) + 1; y++) taken.add(`${x},${y}`);
  for (let x = 0; x < W; x++) for (let y = 0; y < H; y++) {
    if (taken.has(`${x},${y}`) || isRoad(x, y) || isWalk(x, y) || isPath(x, y) || isPond(x, y) || F.parcelAt(x, y) >= 0) continue;
    const edge = x < 1 || y < 1 || x >= W - 1 || y >= H - 1;
    const r = rnd(), v = Math.floor(rnd() * 6);
    const townGap = x > 26 && y > 14 && y < 34;
    if ((edge && r < 0.6) || (!edge && !townGap && r < 0.055) || (x > 27 && y < 13 && r < 0.14)) {
      const kind = v === 0 ? 'pine' : v === 1 && y > 24 ? 'palm' : 'round';
      objects.push(obj('tree', x, y, 1, 1, () => A.tree(kind, season, v)));
      taken.add(`${x},${y}`); taken.add(`${x + 1},${y}`); taken.add(`${x},${y + 1}`);
    } else if (r < 0.11) objects.push(obj('deco', x, y, 1, 1, () => (v % 2 ? A.bush(season, v) : A.flowers(season, v)), { solid: false }));
  }
  blocked = new Uint8Array(W * H);
  for (const o of objects) if (o.solid) for (let x = Math.floor(o.x); x < Math.ceil(o.x + o.w - 0.3); x++) for (let y = Math.floor(o.y); y < Math.ceil(o.y + o.d - 0.3); y++) blocked[y * W + x] = 1;
  for (let x = 0; x < W; x++) for (let y = 0; y < H; y++) if (isPond(x, y)) blocked[y * W + x] = 1;
  World.stamp = World.stampNow();
};
World.stampNow = () => {
  const S = G.S;
  return [F.season(), World.isNight(), G.lang, G.sys.home.tier(), G.sys.home.painted(), S.bagLv, S.farm.gh.built,
    ...Object.values(S.pens).map((p) => p.lv), ...Object.values(S.shops).map((s) => `${+s.owned}${+s.reno}${s.lv}`)].join();
};
World.blocked = (x, y) => x < 0 || y < 0 || x >= W || y >= H || !!blocked[y * W + x] || !!G.S.farm.plots[`${x},${y}`]?.tree;
World.path = (tx, ty) => Hero.findPath(Hero.x, Hero.y, tx, ty, W, H, World.blocked);
World.isNight = () => G.S.min >= 18.5 * 60;

/* ---------- ground (pre-rendered once per season) ---------- */
let ground = null, groundKey = '';
const ORIGIN_X = H * A.HW, SCALE = 1.5;
function paintGround() {
  const season = F.season(), snow = season === 3;
  const cv = ground || document.createElement('canvas');
  cv.width = (W + H) * A.HW * SCALE; cv.height = ((W + H) * A.HH + 20) * SCALE;
  const c = cv.getContext('2d'); c.scale(SCALE, SCALE); c.translate(ORIGIN_X, 0);
  const grass = [['#8cc463', '#86be5d', '#93ca69'], ['#83b955', '#7db350', '#8ac05b'], ['#b9b257', '#b1aa52', '#c2b95d'], ['#cfe0d6', '#c8dacf', '#d8e7de']][season];
  const rnd = G.seeded(5);
  for (let x = 0; x < W; x++) for (let y = 0; y < H; y++) {
    let col = grass[Math.floor(rnd() * 3)];
    if (isWalk(x, y)) col = (x + y) % 2 ? '#d9cdb8' : '#d2c5ae';
    if (isRoad(x, y)) col = '#77737a';
    A.diamond(c, x, y, 1.02, 1.02, col);
    if (isWalk(x, y) && !isRoad(x, y)) A.diamond(c, x + 0.06, y + 0.06, 0.88, 0.88, null, 'rgba(120,100,80,.18)');
    if (isPath(x, y) && !isRoad(x, y) && !isWalk(x, y)) {
      A.diamond(c, x + 0.04, y + 0.04, 0.92, 0.92, snow ? '#d9d6cc' : '#d8bd8c');
      for (let i = 0; i < 4; i++) { const [px, py] = A.P(x + 0.15 + rnd() * 0.7, y + 0.15 + rnd() * 0.7); A.ellipse(c, px, py, 3 + rnd() * 3, 1.6 + rnd() * 1.6, snow ? '#c3c0b8' : '#c4a674'); }
    } else if (!isRoad(x, y) && !isWalk(x, y)) {
      for (let i = 0; i < 3; i++) {
        const [px, py] = A.P(x + rnd(), y + rnd());
        c.strokeStyle = snow ? 'rgba(255,255,255,.9)' : 'rgba(60,110,40,.35)'; c.lineWidth = 1.2;
        c.beginPath(); c.moveTo(px - 3, py - 3); c.lineTo(px, py); c.lineTo(px + 2, py - 4); c.stroke();
      }
      if (!snow && rnd() < 0.05) { const [px, py] = A.P(x + rnd(), y + rnd()); A.ellipse(c, px, py, 2.2, 1.7, ['#fff', '#ffe27a', '#ffb3c6'][Math.floor(rnd() * 3)]); }
    }
  }
  /* lane markings and zebra crossing */
  c.strokeStyle = '#f3e7b3'; c.lineWidth = 2; c.setLineDash([14, 12]);
  for (const y of [23, 37]) { c.beginPath(); c.moveTo(...A.P(0, y)); c.lineTo(...A.P(W, y)); c.stroke(); }
  c.setLineDash([]);
  for (const x of [10, 29, 34, 39, 44, 49]) for (let i = 0; i < 4; i++) A.diamond(c, x + 0.1, 22.1 + i * 0.5, 0.8, 0.26, '#eee9e0');
  /* pond */
  const [px, py] = A.P(POND.x, POND.y);
  A.ellipse(c, px, py, 116, 60, snow ? '#d8d2c4' : '#c9b184');
  A.ellipse(c, px, py + 2, 104, 52, snow ? '#cfe6f0' : '#5fb0c9');
  A.ellipse(c, px - 18, py - 6, 60, 26, snow ? '#e4f2f8' : '#77c3d8');
  if (!snow) for (const [dx, dy] of [[-48, 16], [42, -10], [20, 22]]) { A.ellipse(c, px + dx, py + dy, 11, 6, '#5d9e45'); A.ellipse(c, px + dx + 3, py + dy - 2, 3, 3, '#ff9fbd'); }
  /* soft edge under the whole map */
  A.poly(c, [A.P(0, H), A.P(W, H), [A.P(W, H)[0], A.P(W, H)[1] + 18], [A.P(0, H)[0], A.P(0, H)[1] + 18]], '#8a6544');
  A.poly(c, [A.P(W, 0), A.P(W, H), [A.P(W, H)[0], A.P(W, H)[1] + 18], [A.P(W, 0)[0], A.P(W, 0)[1] + 18]], '#6f4f35');
  ground = cv; groundKey = `${season}`;
}

/* ---------- people ---------- */
const npcs = [];
let customers = [], custT = 0;
World.resetPeople = () => {
  npcs.length = 0; customers = [];
  for (const d of D.NPCS) npcs.push({ d, x: d.home[0] + 0.5, y: d.home[1] + 0.5, path: [], wait: Math.random() * 3, walk: 0 });
};
const stepPerson = (p, dt, speed) => {
  if (!p.path.length) return false;
  const [tx, ty] = p.path[0], dx = tx - p.x, dy = ty - p.y, d = Math.hypot(dx, dy), s = speed * dt;
  if (d <= s) { p.x = tx; p.y = ty; p.path.shift(); } else { p.x += (dx / d) * s; p.y += (dy / d) * s; }
  if (Math.abs(dx - dy) > 0.05) p.flip = dx - dy < 0;
  p.back = dx + dy < -0.05; p.walk += dt * speed * 3.1;
  return true;
};
const wander = (p, hx, hy, r) => {
  const tx = G.clamp(Math.floor(hx + G.rand(-r, r)), 1, W - 2), ty = G.clamp(Math.floor(hy + G.rand(-r, r)), 1, H - 2);
  if (!World.blocked(tx, ty)) p.path = Hero.findPath(p.x, p.y, tx, ty, W, H, World.blocked).slice(0, 14);
};
function updatePeople(dt) {
  for (const n of npcs) {
    if (n.talking > 0) { n.talking -= dt; continue; }
    n.moving = stepPerson(n, dt, n.d.id === 'majed' ? 2.6 : 1.3);
    if (!n.moving && (n.wait -= dt) <= 0) { n.wait = G.rand(2, 7); wander(n, n.d.home[0], n.d.home[1], n.d.id === 'majed' ? 12 : 4); }
  }
  /* customers visit shops that are open for business */
  const h = G.S.min / 60, open = Object.entries(G.S.shops).filter(([, s]) => s.reno).map(([id]) => id);
  if ((custT -= dt) <= 0) {
    custT = 1.6;
    if (open.length && h >= 8 && h < 22 && customers.length < Math.min(14, open.length * 3)) {
      const id = G.pick(open), [sx, sy] = SHOP_AT[id];
      if (Math.random() < G.sys.biz.traffic(id) / 80) {
        const x = sx + G.rand(-4, 8), y = sy + 4.5;
        const look = { skin: G.randi(0, 4), hair: G.randi(0, 4), hc: G.randi(0, 3), shirt: G.pick(A.SHIRTS), pants: G.pick(A.PANTS), outfit: G.pick(['tee', 'hoodie', 'jacket', 'thobe']), acc: G.pick(['none', 'none', 'glasses', 'cap', 'shemagh']) };
        if (!World.blocked(Math.floor(x), Math.floor(y))) customers.push({ x, y, look, walk: 0, leave: false, path: Hero.findPath(x, y, sx + 2, sy + 3, W, H, World.blocked) });
      }
    }
  }
  for (const k of customers) {
    k.moving = stepPerson(k, dt, 1.5);
    if (!k.moving) {
      if (k.leave) k.gone = true;
      else { k.leave = true; k.happy = 2; k.path = Hero.findPath(k.x, k.y, k.x + G.randi(-5, 5), k.y + 1, W, H, World.blocked); }
    }
    if (k.happy > 0) k.happy -= dt;
  }
  customers = customers.filter((k) => !k.gone);
}

/* hired farm hands walk the fields */
let hands = [];
function updateHands(dt) {
  const list = G.S.staff.filter((e) => e.role === 'farmer');
  if (hands.length !== list.length) hands = list.map((e, i) => ({ x: 9.5 + i, y: 12.5, path: [], wait: i, walk: 0 }));
  for (const p of hands) {
    p.moving = stepPerson(p, dt, 1.4);
    if (!p.moving) { p.acting = p.wait > 0.5; if ((p.wait -= dt) <= 0) { p.wait = 2.5; const keys = Object.keys(G.S.farm.plots); if (keys.length) { const [x, y] = G.pick(keys).split(',').map(Number); p.path = Hero.findPath(p.x, p.y, x, y, W, H, World.blocked); } } }
  }
}

World.update = (dt) => {
  if (World.stamp !== World.stampNow()) World.build();
  Hero.update(dt, { W, H, blocked: World.blocked, path: World.path, speed: 3.8 * (D.VEHICLES[G.S.vehicle]?.speed || 1) });
  updatePeople(dt); updateHands(dt);
  G.S.player.x = Hero.x; G.S.player.y = Hero.y;
};

/* ---------- drawing ---------- */
function drawSoil(c, t) {
  const S = G.S;
  D.PARCELS.forEach((p, i) => {
    const [x, y, w, h] = p.rect, own = S.farm.parcels.includes(i);
    A.diamond(c, x, y, w, h, own ? 'rgba(150,110,60,.28)' : 'rgba(40,60,30,.16)', own ? 'rgba(120,80,40,.6)' : 'rgba(255,255,255,.55)');
    if (!own) {
      const [px, py] = A.P(x + w / 2, y + h / 2);
      A.bubble(c, px, py, `🔒 ${G.fmt(p.cost)}${S.level < p.level ? ` · ${G.tr('Lv', 'م')} ${p.level}` : ''}`);
    }
  });
  for (const [k, p] of Object.entries(S.farm.plots)) {
    const [x, y] = k.split(',').map(Number);
    if (p.spr) { A.diamond(c, x + 0.05, y + 0.05, 0.9, 0.9, '#9c7550'); continue; }
    const wet = p.w || F.wet();
    A.diamond(c, x + 0.04, y + 0.04, 0.92, 0.92, wet ? '#7a5236' : '#a97c52', '#6b4930');
    c.strokeStyle = wet ? '#5f3e29' : '#8c6240'; c.lineWidth = 2;
    for (const f of [0.28, 0.52, 0.76]) { c.beginPath(); c.moveTo(...A.P(x + 0.14, y + f)); c.lineTo(...A.P(x + 0.86, y + f)); c.stroke(); }
    if (p.f) { for (const [a, b] of [[0.2, 0.2], [0.8, 0.4], [0.4, 0.85]]) { const [px, py] = A.P(x + a, y + b); A.ellipse(c, px, py, 2, 1.4, '#f4e7a1'); } }
    if (p.c && !p.w && !p.ready && !F.wet()) { const [px, py] = A.P(x + 0.85, y + 0.15); c.font = '10px system-ui'; c.textAlign = 'center'; c.fillText('💧', px, py - 6 + Math.sin(t * 3) * 2); }
  }
}

let hitList = [];
World.draw = (c, view, t) => {
  if (!ground || groundKey !== `${F.season()}`) paintGround();
  c.drawImage(ground, -ORIGIN_X, 0, ground.width / SCALE, ground.height / SCALE);
  drawSoil(c, t);
  const seen = (x, y, m = 200) => { const [px, py] = A.P(x, y); return px > view.x0 - m && px < view.x1 + m && py > view.y0 - m && py < view.y1 + m + 100; };

  const list = [];
  for (const o of objects) if (seen(o.x + o.w / 2, o.y + o.d / 2)) list.push({ x: o.x, y: o.y, w: o.w, d: o.d, o, draw: () => A.blit(c, o.sprite(), o.x, o.y) });
  for (const [k, p] of Object.entries(G.S.farm.plots)) {
    const [x, y] = k.split(',').map(Number);
    if (!seen(x, y)) continue;
    const [px, py] = A.P(x + 0.5, y + 0.5);
    let draw = null;
    if (p.c) draw = () => A.crop(c, px, py, p.c, p.ready ? 1 : p.p / p.hours * 0.98, t);
    else if (p.tree) draw = () => A.blit(c, A.fruitTree(p.tree, p.age >= D.TREES[p.tree].days ? 2 : p.age > 0 ? 1 : 0, p.ready, F.season()), x, y);
    else if (p.spr) draw = () => { A.ellipse(c, px, py, 7, 3.5, '#6d7780'); c.fillStyle = '#aab6bf'; c.fillRect(px - 2, py - 12, 4, 12); A.ellipse(c, px, py - 13, 5, 3, '#5f9fc4'); for (let i = 0; i < 8; i++) { const a = i * 0.79 + t * 2, q = (t * 1.5 + i / 8) % 1; A.ellipse(c, px + Math.cos(a) * q * 30, py - 13 + Math.sin(a) * q * 15 + q * q * 12, 1.4, 1.4, `rgba(190,235,255,${1 - q})`); } };
    if (draw) list.push({ x: x + 0.2, y: y + 0.2, w: 0.6, d: 0.6, draw });
  }
  for (const [k, o] of Object.entries(G.S.farm.obs)) {
    const [x, y] = k.split(',').map(Number);
    if (!seen(x, y)) continue;
    const sp = o === 'rock' ? A.rock : o === 'stump' ? A.stump : o === 'weed' ? A.weed : () => A.bush(F.season(), 2);
    list.push({ x: x + 0.2, y: y + 0.2, w: 0.6, d: 0.6, draw: () => A.blit(c, sp(), x, y) });
  }
  const actor = (x, y, draw) => { if (seen(x, y)) list.push({ x: x - 0.2, y: y - 0.2, w: 0.4, d: 0.4, draw: () => draw(...A.P(x, y)) }); };
  for (const [penId, pen] of Object.entries(G.S.pens)) {
    const base = { coop: [20, 11.2], barn: [20.2, 6.2], apiary: [21.4, 15] }[penId];
    pen.animals.forEach((a, i) => {
      const bee = a.type === 'bee';
      const x = base[0] + (i % 4) * 0.85 + (bee ? 0 : Math.sin(t * 0.3 + i * 2) * 0.3), y = base[1] + Math.floor(i / 4) * 0.8 + (bee ? 0 : Math.cos(t * 0.23 + i) * 0.3);
      actor(x, y, (px, py) => { A.animal(c, px, py, a.type, t + i, Math.sin(t * 0.3 + i * 2 + 1.6) < 0); if (a.ready) A.bubble(c, px, py - 36, D.ITEMS[D.ANIMALS[a.type].product].icon); });
    });
  }
  for (const n of npcs) actor(n.x, n.y, (px, py) => {
    A.person(c, px, py, n.d.look, { walk: n.moving ? n.walk : null, flip: n.flip, back: n.back, t, act: n.talking > 0 ? 'wave' : null });
    const order = G.S.orders.find((o) => o.npc === n.d.id);
    if (n.talking > 0) A.bubble(c, px, py - 64, '💬');
    else if (order) A.bubble(c, px, py - 64, G.sys.orders.can(order) ? '📦✓' : '📦');
    c.font = '700 10px system-ui'; c.textAlign = 'center'; c.lineWidth = 3; c.strokeStyle = 'rgba(60,40,25,.8)'; c.strokeText(G.N(n.d.n), px, py + 13); c.fillStyle = '#fff'; c.fillText(G.N(n.d.n), px, py + 13);
  });
  for (const k of customers) actor(k.x, k.y, (px, py) => { A.person(c, px, py, k.look, { walk: k.moving ? k.walk : null, flip: k.flip, back: k.back, t }); if (k.happy > 0) A.bubble(c, px, py - 60, '🛍️'); });
  G.S.staff.filter((e) => e.role === 'farmer').forEach((e, i) => { const p = hands[i]; if (p) actor(p.x, p.y, (px, py) => A.person(c, px, py, { skin: 2, hair: 0, hc: 0, shirt: '#c9a24b', pants: '#4f6b4a', outfit: 'tee', acc: 'cap' }, { walk: p.moving ? p.walk : null, flip: p.flip, back: p.back, t: t + i, act: !p.moving && p.acting ? 'water' : null })); });
  const heroItem = { x: Hero.x - 0.2, y: Hero.y - 0.2, w: 0.4, d: 0.4, draw: () => Hero.draw(c, ...A.P(Hero.x, Hero.y), t) };
  list.push(heroItem);

  const back = (a, b) => a.x + a.w <= b.x + 0.01 || a.y + a.d <= b.y + 0.01;
  list.sort((a, b) => a.x + a.y + (a.w + a.d) / 2 - (b.x + b.y + (b.w + b.d) / 2));
  const sorted = A.topo(list, back);
  const hi = sorted.indexOf(heroItem), [hx, hy] = A.P(Hero.x, Hero.y);
  hitList = [];
  sorted.forEach((it, i) => {
    const o = it.o;
    let fade = false;
    if (o) {
      hitList.push(o);
      if (i > hi && (o.w > 1 || o.kind === 'tree')) {
        const sp = o.sprite(), [ox, oy] = A.P(o.x, o.y);
        fade = hx > ox + sp.x + 10 && hx < ox + sp.x + sp.w - 10 && hy - 20 > oy + sp.y && hy - 20 < oy + sp.y + sp.h - 14;
      }
    }
    if (fade) c.globalAlpha = 0.45;
    it.draw(); c.globalAlpha = 1;
  });
  /* labels over places */
  for (const o of objects) {
    if (!o.label || Math.hypot(Hero.x - o.door[0], Hero.y - o.door[1]) > 3.2) continue;
    const [px, py] = A.P(o.door[0], o.door[1]);
    A.bubble(c, px, py + 30, G.N(o.label));
  }
  /* event bunting over the main street */
  if (G.S.event >= 0) for (let x = 27; x < W - 1; x += 2) {
    const a = A.P(x, 21, 2), b = A.P(x + 2, 21, 2);
    c.strokeStyle = '#7a5434'; c.lineWidth = 1; c.beginPath(); c.moveTo(...a); c.quadraticCurveTo((a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + 12, ...b); c.stroke();
    for (let i = 1; i < 5; i++) { const q = i / 5, px = a[0] + (b[0] - a[0]) * q, py = a[1] + (b[1] - a[1]) * q + 22 * q * (1 - q); A.poly(c, [[px - 4, py], [px + 4, py], [px, py + 9]], ['#e2463b', '#ffd23f', '#3f9fc4', '#6fae52'][i % 4]); }
  }
};

World.lights = () => {
  const out = [];
  for (const [x, y] of LAMPS) out.push([...A.P(x + 0.5, y + 0.5, 1.7), 100]);
  for (const o of objects) if (o.kind === 'house' || o.kind === 'cottage' || (o.kind === 'shop' && G.S.shops[o.id].reno)) out.push([...A.P(o.door[0], o.door[1] - 0.4, 0.8), 95]);
  out.push([...A.P(Hero.x, Hero.y, 1), 70]);
  return out;
};

/* ---------- interaction ---------- */
const walkThen = (x, y, fn, anim) => Hero.task({ x, y, fn, anim, look: [x, y - 1] }, true);

World.open = (o) => {
  const ui = G.ui;
  if (o.kind === 'house') return ui.enterHouse();
  const map = { warehouse: 'bag', bench: 'craft', stall: 'market', gh: 'greenhouse', mail: 'orders' };
  if (map[o.kind]) return ui.open(map[o.kind]);
  if (o.pen) return ui.open('pen', o.pen);
  if (o.kind === 'shop') return ui.open('shop', o.id);
  if (o.kind === 'cottage') return ui.toast(G.tr('A neighbour lives here. Catch them outside!', 'بيت الجيران. دوّرهم برّا!'));
  if (o.kind === 'well') return ui.toast(G.tr('Cool, fresh water.', 'ماي بارد وصافي.'));
};
World.goTo = (o) => walkThen(o.door[0], o.door[1], () => World.open(o));
World.find = (kind, id) => objects.find((o) => o.kind === kind && (id === undefined || o.id === id));
World.goPlace = (kind, id) => { const o = World.find(kind, id); if (o) World.goTo(o); };
World.npc = (id) => npcs.find((n) => n.d.id === id);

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

/* wx, wy are world screen coords */
World.tap = (wx, wy) => {
  G.ui.hideDialog();
  for (const n of npcs) {
    const [px, py] = A.P(n.x, n.y);
    if (Math.abs(wx - px) < 18 && wy > py - 58 && wy < py + 8) {
      Hero.task({ x: n.x + 0.9, y: n.y + 0.3, fn: () => World.talk(n) }, true); n.talking = 4; n.path = []; return;
    }
  }
  const [gx, gy] = A.unP(wx, wy), tx = Math.floor(gx), ty = Math.floor(gy);
  const onFarm = tx >= 0 && ty >= 0 && F.parcelAt(tx, ty) >= 0;
  if (!onFarm) for (let i = hitList.length - 1; i >= 0; i--) {
    const o = hitList[i];
    if (!o.door) continue;
    const sp = o.sprite(), [ox, oy] = A.P(o.x, o.y), lx = wx - ox - sp.x, ly = wy - oy - sp.y;
    if (lx < 0 || ly < 0 || lx >= sp.w || ly >= sp.h) continue;
    if (sp.cv.getContext('2d').getImageData(lx * 2, ly * 2, 1, 1).data[3] > 40) { G.sfx('tap'); return World.goTo(o); }
  }
  if (onFarm) return World.farmTap(tx, ty);
  if (!World.blocked(tx, ty)) { Hero.stop(); Hero.task({ x: gx, y: gy }); World.marker = { x: gx, y: gy, t: 0.6 }; }
};

const ANIM = { till: 'hoe', clear: 'hoe', plant: 'pick', water: 'water', harvest: 'pick', pickfruit: 'pick', fert: 'pick', sprinkle: 'hoe', unsprinkle: 'pick', tree: 'hoe', remove: 'hoe' };
World.farmTap = (x, y) => {
  const i = F.parcelAt(x, y);
  if (!F.owned(x, y)) return G.ui.open('land', i);
  const mode = G.ui.tool || 'smart', { a } = F.peek(x, y, mode);
  if (a === 'none') {
    if (!F.act(x, y, mode)) Hero.task({ x: x + 0.5, y: y + 0.5 }, true);
    return;
  }
  Hero.task({
    key: `${x},${y}`, x: x + 0.5, y: y + 0.5, anim: ANIM[a], dur: a === 'clear' ? 0.9 : 0.45,
    fn: () => {
      const before = F.peek(x, y, mode).a;
      if (!F.act(x, y, mode)) return;
      /* smart tool chains till -> plant -> water so one tap sows a tile */
      if (mode === 'smart' && before === 'till' && F.plantable(G.S.farm.seed) && G.S.money >= F.seedCost(G.S.farm.seed)) F.act(x, y, mode, true);
      if (mode === 'smart' && (before === 'till' || before === 'plant') && F.peek(x, y, mode).a === 'water') F.act(x, y, mode, true);
    },
  });
};

/* queue the same job on every matching owned tile */
World.bulk = (want) => {
  const tiles = [];
  D.PARCELS.forEach((p, i) => {
    if (!G.S.farm.parcels.includes(i)) return;
    const [px, py, w, h] = p.rect;
    for (let y = py; y < py + h; y++) for (let x = px; x < px + w; x++) {
      const a = F.peek(x, y, 'smart').a;
      if ((want === 'water' && a === 'water') || (want === 'harvest' && (a === 'harvest' || a === 'pickfruit')) || (want === 'plant' && (a === 'plant' || a === 'till')) || (want === 'clear' && a === 'clear')) tiles.push([x, y]);
    }
  });
  if (!tiles.length) return G.ui.toast(G.tr('Nothing to do right now.', 'ما فيه شي تسويه الحين.'));
  Hero.stop();
  const keep = G.ui.tool; G.ui.setTool('smart');
  for (const [x, y] of tiles.slice(0, 60)) World.farmTap(x, y);
  if (keep !== 'smart') G.ui.setTool(keep);
};

World.action = () => {
  /* E / space: use whatever is closest */
  const n = npcs.find((p) => Math.hypot(p.x - Hero.x, p.y - Hero.y) < 1.8);
  if (n) return World.talk(n);
  const o = objects.find((q) => q.door && Math.hypot(Hero.x - q.door[0], Hero.y - q.door[1]) < 1.6);
  if (o) return World.open(o);
  const x = Math.floor(Hero.x), y = Math.floor(Hero.y);
  if (F.parcelAt(x, y) >= 0) World.farmTap(x, y);
};

World.drawMarker = (c, dt) => {
  const m = World.marker; if (!m || (m.t -= dt) <= 0) return;
  const [px, py] = A.P(m.x, m.y);
  c.strokeStyle = `rgba(255,255,255,${m.t * 1.6})`; c.lineWidth = 2; c.beginPath(); c.ellipse(px, py, 18 - m.t * 14, 9 - m.t * 7, 0, 0, 7); c.stroke();
};
World.SHOP_AT = SHOP_AT;
World.mapInfo = { isRoad, isPond, isPath };
})();
