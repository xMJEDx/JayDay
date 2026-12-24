/* The city: a separate place with the businesses you can buy and grow. */
(() => {
const D = G.data, A = G.art, Hero = G.scene.hero, World = G.scene.world, P = A.P, FX = G.scene.fx;
const W = 31, Ht = 25;
const City = (G.scene.city = { W, H: Ht, entry: [15.5, 15.5], marker: null });

const AT = {
  coffee: [2, 4], juice: [8, 4], flower: [14, 4], bakery: [20, 4],
  grocery: [2, 11], hardware: [8, 11], restaurant: [20, 11],
  clothing: [2, 16], furniture: [8, 16], supermarket: [20, 16],
};
const isRoad = (x, y) => y === 8 || y === 9 || y === 21 || y === 22 || x === 25 || x === 26;
const isWalk = (x, y) => !isRoad(x, y) && (y === 7 || y === 10 || y === 15 || y === 20 || y === 23 || x === 24 || x === 27);
const isPark = (x, y) => x >= 13 && x <= 17 && y >= 16 && y <= 19;
const isPlaza = (x, y) => x >= 12 && x <= 18 && y >= 11 && y <= 14;
const LAMPS = [[6, 7], [12, 7], [18, 7], [6, 10], [12, 10], [18, 10], [6, 20], [12, 20], [18, 20], [24, 13], [24, 3]];

let objects = [], solid = null, signs = [];
const obj = (kind, x, y, w, d, sprite, extra = {}) => ({ kind, x, y, w, d, sprite, solid: true, ...extra });

City.build = () => {
  const S = G.S, season = G.sys.farm.season(), night = World.isNight(), lang = G.lang;
  objects = [];
  for (const [id, [x, y]] of Object.entries(AT)) {
    const s = S.shops[id], state = !s.owned ? 0 : !s.reno ? 1 : 1 + s.lv;
    objects.push(obj('shop', x, y, 4, 3, () => A.shop(id, state, night, lang), { id, door: [x + 2, y + 3.6] }));
  }
  [1, 5, 9, 13, 17, 21].forEach((x, i) => objects.push(obj('block', x, 0, 3, 2.6, () => A.block(i, night))));
  [3, 11, 16].forEach((y, i) => objects.push(obj('block', 28, y, 3, 2.6, () => A.block(i + 2, night))));
  objects.push(obj('fountain', 13, 11, 4, 4, () => A.fountain()));
  for (const [x, y] of LAMPS) objects.push(obj('lamp', x, y, 1, 1, () => A.lampPost(), { lamp: true }));
  objects.push(obj('seat', 13, 16, 2, 1, () => A.bench()), obj('seat', 16, 19, 2, 1, () => A.bench()));
  for (const [x, y, k, v] of [[13, 18, 'round', 0], [17, 16, 'blossom', 1], [14, 19, 'pine', 0], [18, 11, 'round', 3], [12, 14, 'round', 4], [0, 13, 'palm', 0], [0, 17, 'palm', 1], [6, 13, 'round', 2], [6, 18, 'blossom', 2], [23, 13, 'round', 1], [30, 7, 'round', 5], [30, 14, 'blossom', 0], [30, 19, 'round', 2], [1, 24, 'round', 1], [8, 24, 'pine', 1], [16, 24, 'round', 3], [22, 24, 'pine', 0]]) objects.push(obj('tree', x, y, 1, 1, () => A.tree(k, season, v)));
  for (const [x, y, v] of [[12, 11, 0], [18, 14, 3], [15, 17, 1], [14, 16, 4], [17, 18, 2], [6, 5, 5], [12, 5, 1], [18, 5, 2], [6, 12, 3], [6, 16, 0], [23, 17, 4]]) objects.push(obj('deco', x, y, 1, 1, () => A.flowers(season, v), { solid: false }));
  solid = new Uint8Array(W * Ht);
  for (const o of objects) if (o.solid) for (let x = Math.floor(o.x); x < Math.ceil(o.x + o.w - 0.3) && x < W; x++) for (let y = Math.floor(o.y); y < Math.ceil(o.y + o.d - 0.3); y++) solid[y * W + x] = 1;
  City.stamp = City.stampNow();
};
City.stampNow = () => [G.sys.farm.season(), World.isNight(), G.lang, ...Object.values(G.S.shops).map((s) => `${+s.owned}${+s.reno}${s.lv}`)].join();
City.blocked = (x, y) => x < 0 || y < 0 || x >= W || y >= Ht || !!solid[y * W + x];
const findPath = (ax, ay, bx, by) => Hero.findPath(ax, ay, bx, by, W, Ht, City.blocked);
City.path = (tx, ty) => findPath(Hero.x, Hero.y, tx, ty);

/* ---------- ground ---------- */
let ground = null, groundKey = '';
const ORIGIN_X = Ht * A.HW, SCALE = 1.5;
function paintGround() {
  const snow = G.sys.farm.season() === 3;
  const cv = ground || document.createElement('canvas');
  cv.width = (W + Ht) * A.HW * SCALE; cv.height = ((W + Ht) * A.HH + 34) * SCALE;
  const c = cv.getContext('2d'); c.setTransform(SCALE, 0, 0, SCALE, 0, 0); c.translate(ORIGIN_X, 0);
  const rnd = G.seeded(12);
  const grass = snow ? '#d6e6de' : '#86c153';
  A.diamond(c, 0, 0, W, Ht, snow ? '#dcd8d0' : '#d9c9ae');
  for (let x = 0; x < W; x++) for (let y = 0; y < Ht; y++) {
    if (isRoad(x, y)) { A.diamond(c, x, y, 1.02, 1.02, '#6f6b73'); for (let i = 0; i < 4; i++) { const [px, py] = P(x + rnd(), y + rnd()); A.ellipse(c, px, py, 1.3, 0.9, rnd() < 0.5 ? '#7d7982' : '#625e66'); } continue; }
    if (isWalk(x, y)) { for (const [a, b] of [[0, 0], [0.5, 0], [0, 0.5], [0.5, 0.5]]) A.diamond(c, x + a + 0.02, y + b + 0.02, 0.46, 0.46, ['#e4d8c2', '#dccfb8', '#e9dfcb'][Math.floor(rnd() * 3)], 'rgba(120,100,80,.25)'); continue; }
    if (isPlaza(x, y)) { A.diamond(c, x + 0.03, y + 0.03, 0.94, 0.94, (x + y) % 2 ? '#d8a98a' : '#e6c2a2', 'rgba(120,70,50,.3)'); continue; }
    if (isPark(x, y) || x > 27 || y > 23 || y < 3 || x < 1) { A.diamond(c, x, y, 1.02, 1.02, grass); if (!snow) for (let i = 0; i < 3; i++) { const [px, py] = P(x + rnd(), y + rnd()); c.strokeStyle = '#6aa842'; c.lineWidth = 1.3; c.beginPath(); c.moveTo(px - 3, py - 4); c.lineTo(px, py); c.lineTo(px + 2, py - 5); c.stroke(); if (rnd() < 0.12) A.ellipse(c, px + 6, py, 2.2, 1.7, ['#fff', '#ffe27a', '#ffb3c6'][Math.floor(rnd() * 3)]); } continue; }
    A.diamond(c, x + 0.03, y + 0.03, 0.94, 0.94, null, 'rgba(130,100,70,.14)');
  }
  c.strokeStyle = '#f7e9ad'; c.lineWidth = 2.5; c.setLineDash([16, 13]);
  for (const y of [9, 22]) { c.beginPath(); c.moveTo(...P(0, y)); c.lineTo(...P(25, y)); c.stroke(); }
  c.beginPath(); c.moveTo(...P(26, 0)); c.lineTo(...P(26, Ht)); c.stroke();
  c.setLineDash([]);
  for (const x of [5, 11, 17, 23]) for (const y of [8, 21]) for (let i = 0; i < 4; i++) A.diamond(c, x + 0.1, y + 0.1 + i * 0.5, 0.85, 0.26, '#f3efe6');
  const edge = (a, b, col) => A.poly(c, [a, b, [b[0], b[1] + 30], [a[0], a[1] + 30]], col);
  edge(P(0, Ht), P(W, Ht), '#a99478'); edge(P(W, Ht), P(W, 0), '#87745d');
  ground = cv; groundKey = `${snow}`;
}

/* ---------- street life ---------- */
let customers = [], custT = 0;
const cars = [
  { col: '#e05a48', axis: 'x', line: 8, pos: 2, speed: 2.6 }, { col: '#3f7fb5', axis: 'x', line: 21, pos: 18, speed: -2.1 },
  { col: '#f2b93b', axis: 'y', line: 25, pos: 12, speed: 2.2 },
];
City.reset = () => { customers = []; };
const wander = (p, hx, hy, r) => {
  const tx = G.clamp(Math.floor(hx + G.rand(-r, r)), 1, W - 2), ty = G.clamp(Math.floor(hy + G.rand(-r, r)), 3, Ht - 2);
  if (!City.blocked(tx, ty)) p.path = findPath(p.x, p.y, tx, ty).slice(0, 14);
};
function updatePeople(dt) {
  for (const n of World.npcs) {
    if (!n.city) continue;
    if (n.talking > 0) { n.talking -= dt; continue; }
    n.moving = World.stepPerson(n, dt, n.d.id === 'majed' ? 2.6 : 1.3);
    if (!n.moving && (n.wait -= dt) <= 0) { n.wait = G.rand(2, 7); wander(n, n.d.home[0], n.d.home[1], n.d.id === 'majed' ? 9 : 3); }
  }
  const h = G.S.min / 60, open = Object.entries(G.S.shops).filter(([, s]) => s.reno).map(([id]) => id);
  const look = () => ({ skin: G.randi(0, 4), hair: G.randi(0, 4), hc: G.randi(0, 3), shirt: G.pick(A.SHIRTS), pants: G.pick(A.PANTS), outfit: G.pick(['tee', 'hoodie', 'jacket', 'thobe']), acc: G.pick(['none', 'none', 'glasses', 'cap', 'shemagh']) });
  if ((custT -= dt) <= 0) {
    custT = 1.4;
    if (customers.length < 5 + Math.min(10, open.length * 3)) {
      /* passers-by, and shoppers heading for your open shops */
      const shop = open.length && h >= 8 && h < 22 && Math.random() < 0.65 ? G.pick(open) : null;
      const x = G.pick([0.5, 23.5]), y = G.pick([7.5, 10.5, 15.5, 20.5]);
      const [tx, ty] = shop ? [AT[shop][0] + 2, AT[shop][1] + 3] : [x > 12 ? 1 : 23, G.pick([7, 10, 15, 20, 23])];
      customers.push({ x, y, look: look(), walk: 0, leave: !shop, shop, path: findPath(x, y, tx, ty) });
    }
  }
  for (const k of customers) {
    k.moving = World.stepPerson(k, dt, 1.5);
    if (!k.moving) {
      if (k.leave) k.gone = true;
      else { k.leave = true; k.happy = 2.2; k.path = findPath(k.x, k.y, G.pick([0, 23]), Math.floor(k.y)); }
    }
    if (k.happy > 0) k.happy -= dt;
  }
  customers = customers.filter((k) => !k.gone);
  for (const car of cars) {
    car.pos += car.speed * dt;
    const max = car.axis === 'x' ? 23 : Ht;
    if (car.pos > max) car.pos = -1; if (car.pos < -1) car.pos = max;
  }
}

City.update = (dt) => {
  if (City.stamp !== City.stampNow()) City.build();
  Hero.indoors = false;
  Hero.update(dt, { W, H: Ht, blocked: City.blocked, path: City.path, speed: 3.8 * (D.VEHICLES[G.S.vehicle]?.speed || 1) });
  updatePeople(dt); FX.update(dt);
};

/* ---------- drawing ---------- */
City.draw = (c, view, t) => {
  if (!ground || groundKey !== `${G.sys.farm.season() === 3}`) paintGround();
  c.drawImage(ground, -ORIGIN_X, 0, ground.width / SCALE, ground.height / SCALE);
  signs = [];
  const seen = (x, y, m = 240) => { const [px, py] = P(x, y); return px > view.x0 - m && px < view.x1 + m && py > view.y0 - m && py < view.y1 + m + 140; };
  const list = [];
  for (const o of objects) if (seen(o.x + o.w / 2, o.y + o.d / 2)) list.push({ x: o.x, y: o.y, w: o.w, d: o.d, o, draw: () => A.blit(c, o.sprite(), o.x, o.y) });
  for (const car of cars) {
    const x = car.axis === 'x' ? car.pos : car.line, y = car.axis === 'x' ? car.line : car.pos;
    if (seen(x, y)) list.push({ x, y, w: car.axis === 'x' ? 2 : 1, d: car.axis === 'x' ? 1 : 2, draw: () => A.blit(c, A.car(car.col, car.axis), x, y) });
  }
  const actor = (x, y, draw) => { if (seen(x, y)) list.push({ x: x - 0.2, y: y - 0.2, w: 0.4, d: 0.4, draw: () => draw(...P(x, y)) }); };
  for (const n of World.npcs) if (n.city) actor(n.x, n.y, (px, py) => World.drawNpc(c, n, px, py, t));
  for (const k of customers) actor(k.x, k.y, (px, py) => { A.person(c, px, py, k.look, { walk: k.moving ? k.walk : null, flip: k.flip, back: k.back, t }); if (k.happy > 0) A.bubble(c, px, py - 70, '🛍️'); });
  const heroItem = { x: Hero.x - 0.2, y: Hero.y - 0.2, w: 0.4, d: 0.4, draw: () => Hero.draw(c, ...P(Hero.x, Hero.y), t) };
  list.push(heroItem);
  const sorted = World.sortDraw(list);
  const hi = sorted.indexOf(heroItem), [hx, hy] = P(Hero.x, Hero.y);
  sorted.forEach((it, i) => {
    const o = it.o;
    if (o && i > hi && (o.w > 1 || o.kind === 'tree')) {
      const sp = o.sprite(), [ox, oy] = P(o.x, o.y);
      if (hx > ox + sp.x + 10 && hx < ox + sp.x + sp.w - 10 && hy - 20 > oy + sp.y && hy - 20 < oy + sp.y + sp.h - 14) c.globalAlpha = 0.45;
    }
    it.draw(); c.globalAlpha = 1;
  });
  /* what each storefront needs from you */
  const S = G.S, biz = G.sys.biz;
  for (const [id, [x, y]] of Object.entries(AT)) {
    const s = S.shops[id], def = D.SHOPS[id];
    if (!seen(x + 2, y + 1)) continue;
    const [px, py] = P(x + 2, y + 1.5, 3.3);
    const lines = [`${def.icon} ${G.N(def.n)}`];
    let tone = '#fffaf0';
    if (!s.owned) { lines.push(S.level < def.level ? `🔒 ${G.tr('Lv', 'م')}${def.level}` : `${G.tr('For sale', 'للبيع')} ${G.fmt(def.price)}`); tone = S.level < def.level ? '#e6ddd0' : '#fff1c4'; }
    else if (!s.reno) { lines.push(`🔨 ${G.fmt(def.renov)}`); tone = '#ffd873'; }
    else {
      const warn = !biz.staffOn(id, 'cashier') ? G.tr('no cashier', 'بدون كاشير') : biz.empty(id) ? G.tr('restock', 'عبّي الرف') : `${'⭐'.repeat(s.lv)}`;
      lines.push(warn); tone = '#dff3c4';
    }
    World.sign(c, px, py, lines, () => City.goShop(id), tone, signs);
  }
  FX.draw(c);
};

City.lights = () => {
  const out = objects.filter((o) => o.lamp).map((o) => [...P(o.x + 0.5, o.y + 0.5, 1.7), 120]);
  for (const o of objects) if (o.kind === 'shop') out.push([...P(o.x + 2, o.y + 3.2, 0.8), G.S.shops[o.id].reno ? 130 : 60]);
  out.push([...P(Hero.x, Hero.y, 1), 80]);
  return out;
};

/* ---------- interaction ---------- */
City.goShop = (id) => {
  const [x, y] = AT[id];
  Hero.task({ x: x + 2, y: y + 3.5, look: [x + 2, y + 2], fn: () => G.ui.open('shop_', id) }, true);
};
City.tap = (wx, wy) => {
  G.ui.hideDialog();
  for (const n of World.npcs) if (n.city && World.tapNpc(n, wx, wy)) return;
  for (let i = signs.length - 1; i >= 0; i--) { const s = signs[i]; if (wx >= s.x0 && wx <= s.x1 && wy >= s.y0 && wy <= s.y1) { G.sfx('tap'); return s.fn(); } }
  for (const o of objects) if (o.kind === 'shop' && A.hit(o.sprite(), o.x, o.y, wx, wy)) { G.sfx('tap'); return City.goShop(o.id); }
  const [gx, gy] = A.unP(wx, wy);
  if (!City.blocked(Math.floor(gx), Math.floor(gy))) { Hero.stop(); Hero.task({ x: gx, y: gy }); City.marker = { x: gx, y: gy, t: 0.6 }; }
};
City.action = () => {
  const n = World.npcs.find((p) => p.city && Math.hypot(p.x - Hero.x, p.y - Hero.y) < 1.8);
  if (n) return World.talk(n);
  const o = objects.find((q) => q.door && Math.hypot(Hero.x - q.door[0], Hero.y - q.door[1]) < 1.8);
  if (o) G.ui.open('shop_', o.id);
};
City.drawMarker = (c, dt) => {
  const m = City.marker; if (!m || (m.t -= dt) <= 0) return;
  const [px, py] = P(m.x, m.y);
  c.strokeStyle = `rgba(255,255,255,${m.t * 1.6})`; c.lineWidth = 2.5; c.beginPath(); c.ellipse(px, py, 18 - m.t * 14, 9 - m.t * 7, 0, 0, 7); c.stroke();
};
})();
