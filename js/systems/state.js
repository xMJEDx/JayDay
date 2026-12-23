/* New-game state and inventory. All persistent data lives in G.S. */
(() => {
const D = G.data;
const room = (owned, items = []) => ({ owned, reno: false, wall: 0, floor: 0, items });

G.newState = () => {
  let u = 1;
  const it = (id, x, y, r = 0) => ({ u: u++, id, x, y, r, s: 'classic', q: 1 });
  const wl = (id, wall, pos) => ({ u: u++, id, wall, pos, s: 'classic', q: 1 });
  const rooms = {};
  for (const [id, def] of Object.entries(D.ROOMS)) rooms[id] = room(def.start);
  rooms.living.items = [it('sofa', 3, 1), it('ctable', 3, 3), it('plant', 7, 0), wl('window', 'R', 3)];
  rooms.kitchen.items = [it('stove', 1, 0), it('counter', 2, 0), it('sink', 3, 0), it('fridge', 4, 0), wl('window', 'L', 2)];
  rooms.bedroom.items = [it('bed', 2, 0), it('nightstand', 4, 0), wl('window', 'L', 3)];
  rooms.bathroom.items = [it('basin', 0, 2, 1), it('toilet', 3, 0)];

  const shops = {};
  for (const id in D.SHOPS) shops[id] = { owned: false, reno: false, lv: 1, rep: 20, stock: {}, goods: 0, rev: 0, sold: 0, last: 0 };

  const S = {
    v: 1, money: 500, bank: 0, xp: 0, level: 1, day: 1, min: 7 * 60, weather: 'sun', tomorrow: 'sun', event: -1,
    nextU: 100, inv: { wood: 6, fiber: 3, fertilizer: 3 }, bagLv: 0,
    player: { name: 'MJ', look: { skin: 2, hair: 1, hc: 0, shirt: '#3f7fb5', pants: '#35405a', outfit: 'tee', acc: 'none' }, x: 10.5, y: 20.4, scene: 'world', room: 'living' },
    farm: { parcels: [0], plots: {}, obs: {}, seed: 'lettuce', premium: false, gh: { built: false, slots: Array(12).fill(null) } },
    pens: { coop: { lv: 0, animals: [] }, barn: { lv: 0, animals: [] }, apiary: { lv: 0, animals: [] } },
    home: { rooms, store: [], pro: false },
    jobs: [], shops, staff: [], chefRecipe: '', orders: [], vehicles: [], vehicle: '',
    friends: {}, daily: {}, stats: { earned: 0 }, done: {}, ach: {}, seen: {}, told: {},
    reports: [], today: { in: {}, out: {} }, settings: { sound: true, music: false, lang: '' }, savedAt: 0,
  };

  /* scatter obstacles over the farm (same layout for every new game) */
  const rnd = G.seeded(4711), kinds = ['weed', 'weed', 'rock', 'stump', 'bush'];
  D.PARCELS.forEach((p, i) => {
    const [px, py, w, h] = p.rect;
    for (let x = px; x < px + w; x++) for (let y = py; y < py + h; y++) {
      const hit = i === 0 ? (x === 12 && y < 10) || (x === 8 && y === 8) : rnd() < 0.34;
      if (hit) S.farm.obs[`${x},${y}`] = kinds[Math.floor(rnd() * kinds.length)];
    }
  });
  return S;
};

/* ---------- inventory: keys are "id" or "id#quality" ---------- */
const inv = (G.sys.inv = {});
inv.idOf = (key) => key.split('#')[0];
inv.qOf = (key) => +(key.split('#')[1] || 1);
inv.key = (id, q = 1) => (q > 1 ? `${id}#${q}` : id);
inv.mult = (q) => [0, 1, 1.25, 1.6][q] || 1;
inv.used = () => Object.values(G.S.inv).reduce((a, b) => a + b, 0);
inv.cap = () => 100 + G.S.bagLv * 80 + (G.S.home.rooms.storage.owned ? 100 : 0);
inv.space = () => Math.max(0, inv.cap() - inv.used());
inv.count = (id) => [1, 2, 3].reduce((a, q) => a + (G.S.inv[inv.key(id, q)] || 0), 0);
inv.add = (id, n, q = 1) => {
  const k = inv.key(id, q), added = Math.min(n, inv.space());
  if (added > 0) { G.S.inv[k] = (G.S.inv[k] || 0) + added; G.S.seen[id] = 1; }
  if (added < n) G.ui.toast?.(G.tr('Storage is full! Sell or upgrade it.', 'المخزن مليان! بع أو كبّره.'), 'bad');
  return added;
};
inv.takeKey = (key, n) => {
  if ((G.S.inv[key] || 0) < n) return false;
  G.S.inv[key] -= n; if (!G.S.inv[key]) delete G.S.inv[key];
  return true;
};
/* take n of an item, lowest quality first; returns average quality or 0 */
inv.take = (id, n) => {
  if (inv.count(id) < n) return 0;
  let left = n, sum = 0;
  for (const q of [1, 2, 3]) {
    const k = inv.key(id, q), t = Math.min(left, G.S.inv[k] || 0);
    if (t) { inv.takeKey(k, t); left -= t; sum += t * q; }
  }
  return sum / n;
};
inv.value = () => Object.entries(G.S.inv).reduce((a, [k, n]) => a + D.ITEMS[inv.idOf(k)].price * inv.mult(inv.qOf(k)) * n, 0);

/* market price today (seasonal events boost some goods) */
inv.boost = (id) => {
  const e = D.EVENTS[G.S.event];
  return e && (e.boost.includes(id) || e.boost.includes(D.ITEMS[id].cat)) ? 1.4 : 1;
};
inv.price = (key) => { const id = inv.idOf(key); return Math.round(D.ITEMS[id].price * inv.mult(inv.qOf(key)) * inv.boost(id)); };
inv.sell = (key, n) => {
  n = Math.min(n, G.S.inv[key] || 0); if (!n) return;
  const total = inv.price(key) * n, id = inv.idOf(key), cat = D.ITEMS[id].cat;
  inv.takeKey(key, n);
  G.earn(cat === 'crop' || cat === 'fruit' ? 'crops' : cat === 'animal' ? 'animal' : ['craft', 'material', 'equip', 'supply'].includes(cat) ? 'crafts' : 'food', total);
  G.sfx('coin'); G.stat('sold', n);
};
})();
