/* Cooking/crafting jobs, shops, employees, delivery orders, bank, vehicles. */
(() => {
const D = G.data, inv = G.sys.inv;

/* ---------- production ---------- */
const P = (G.sys.prod = {});
P.recipe = (out) => D.RECIPES.find((r) => r.out === out);
P.busy = (st) => G.S.jobs.filter((j) => j.st === st).length;
P.mins = (r) => Math.round(r.mins * (G.S.home.pro && r.station !== 'bench' ? 0.6 : 1));
P.why = (r) => {
  if (G.S.level < r.level) return G.tr(`Level ${r.level}`, `مستوى ${r.level}`);
  if (r.pro && !G.S.home.pro) return G.tr('Needs pro kitchen', 'يبي مطبخ احترافي');
  const n = G.sys.home.stationCount(r.station);
  if (!n) return G.tr(`Place a ${D.STATIONS[r.station][0].toLowerCase()} at home`, `حط ${D.STATIONS[r.station][1]} في البيت`);
  if (P.busy(r.station) >= n) return G.tr('Station busy', 'مشغول');
  if (Object.entries(r.need).some(([id, q]) => inv.count(id) < q)) return G.tr('Missing ingredients', 'ناقص مكونات');
  return '';
};
P.start = (out) => {
  const r = P.recipe(out); if (!r || P.why(r)) return false;
  let sum = 0, n = 0;
  for (const [id, q] of Object.entries(r.need)) { sum += inv.take(id, q) * q; n += q; }
  G.S.jobs.push({ out, st: r.station, left: P.mins(r), total: P.mins(r), q: Math.min(3, Math.max(1, Math.round(sum / n))) });
  G.sfx('plant');
  return true;
};
P.tick = (mins) => { for (const j of G.S.jobs) j.left = Math.max(0, j.left - mins); };
P.collect = (quiet) => {
  let n = 0;
  G.S.jobs = G.S.jobs.filter((j) => {
    const r = P.recipe(j.out);
    if (j.left > 0 || inv.space() < r.qty) return true;
    const item = D.ITEMS[j.out], graded = ['meal', 'bakery', 'dessert', 'coffee', 'juice', 'craft'].includes(item.cat);
    inv.add(j.out, r.qty, graded ? j.q : 1); n++;
    G.stat(j.st === 'bench' ? 'crafted' : 'cooked'); G.sys.progress.xp(Math.max(3, Math.round(item.price / 14)));
    return false;
  });
  if (n && !quiet) G.sfx('harvest');
};

/* ---------- shops ---------- */
const B = (G.sys.biz = {});
B.accepts = (id, item) => { const a = D.SHOPS[id].accepts; return a.includes(item) || a.includes(D.ITEMS[item].cat); };
B.buy = (id) => {
  const def = D.SHOPS[id], s = G.S.shops[id];
  if (s.owned || G.S.level < def.level || !G.spend('business', def.price)) return;
  s.owned = true; G.stat('own_' + id); G.stat('shops'); G.sys.progress.xp(150); G.sfx('level');
};
B.renovate = (id) => {
  const s = G.S.shops[id];
  if (!s.owned || s.reno || !G.spend('renovation', D.SHOPS[id].renov)) return;
  s.reno = true; G.sys.progress.xp(80); G.sfx('level');
};
B.upCost = (id) => Math.round(D.SHOPS[id].price * 0.45 * G.S.shops[id].lv);
B.upgrade = (id) => {
  const s = G.S.shops[id];
  if (!s.reno || s.lv >= 3 || !G.spend('business', B.upCost(id))) return;
  s.lv++; G.sys.progress.xp(120); G.sfx('level');
};
B.goodsCap = (id) => 40 * G.S.shops[id].lv;
B.restockAll = () => {
  const before = G.S.money;
  for (const [id, s] of Object.entries(G.S.shops)) if (s.reno) B.order(id, B.goodsCap(id));
  const cost = before - G.S.money;
  G.ui.toast(cost ? G.tr(`All shops restocked (-${G.fmt(cost)})`, `تعبّت كل المحلات (-${G.fmt(cost)})`) : G.tr('Shelves are already full.', 'الرفوف مليانة.'), cost ? 'good' : '');
};
B.empty = (id) => !G.S.shops[id].goods && !B.stockCount(id);
B.stockCount = (id) => Object.values(G.S.shops[id].stock).reduce((a, b) => a + b, 0);
B.order = (id, n) => {
  const s = G.S.shops[id], g = D.SHOPS[id].goods;
  n = Math.min(n, B.goodsCap(id) - s.goods, Math.floor(G.S.money / g.cost));
  if (n > 0 && G.spend('supplies', n * g.cost)) { s.goods += n; G.sfx('coin'); }
};
B.stock = (id, key, n) => {
  const s = G.S.shops[id];
  n = Math.min(n, G.S.inv[key] || 0, 60 * s.lv - B.stockCount(id));
  if (n > 0 && B.accepts(id, inv.idOf(key)) && inv.takeKey(key, n)) { s.stock[key] = (s.stock[key] || 0) + n; G.sfx('place'); }
};
B.unstock = (id, key) => {
  const s = G.S.shops[id], n = Math.min(s.stock[key] || 0, inv.space());
  if (!n) return;
  inv.add(inv.idOf(key), n, inv.qOf(key)); s.stock[key] -= n; if (!s.stock[key]) delete s.stock[key];
};
B.shelfPrice = (key) => Math.round(inv.price(key) * 1.35);
B.staffOn = (id, role) => G.S.staff.find((e) => e.role === role && e.at === id);
B.traffic = (id) => {
  const s = G.S.shops[id], def = D.SHOPS[id];
  const weather = { sun: 1, cloud: 0.95, rain: 0.75, snow: 0.7 }[G.S.weather];
  const mgr = B.staffOn(id, 'manager'), cash = B.staffOn(id, 'cashier');
  const eventUp = G.S.event >= 0 ? 1.2 : 1;
  return def.traffic * (1 + 0.45 * (s.lv - 1)) * (0.5 + s.rep / 100) * weather * eventUp
    * (mgr ? 1.25 : 1) * (cash ? 0.85 + 0.15 * cash.skill : 1);
};
/* one opening hour of sales for one shop */
B.hour = (id) => {
  const s = G.S.shops[id], def = D.SHOPS[id];
  const x = B.traffic(id) / 14, n = Math.floor(x) + (Math.random() < x % 1 ? 1 : 0);
  let rev = 0;
  for (let i = 0; i < n; i++) {
    const keys = Object.keys(s.stock);
    if (keys.length) {
      const k = G.pick(keys); s.stock[k]--; if (!s.stock[k]) delete s.stock[k];
      rev += B.shelfPrice(k); s.sold++;
      s.rep = Math.min(100, s.rep + 0.12 * inv.qOf(k));
    } else if (s.goods > 0) {
      s.goods--; s.sold++;
      const boost = G.S.event === 0 && id === 'flower' ? 1.4 : 1;
      rev += Math.round(def.goods.sell * boost);
      s.rep = Math.min(100, s.rep + 0.04);
    } else s.rep = Math.max(0, s.rep - 0.2);
  }
  s.rev += rev; s.last += rev;
  if (rev) G.earn('shop', rev);
};
B.hourly = (hour) => {
  if (hour < 8 || hour >= 22) return;
  for (const [id, s] of Object.entries(G.S.shops)) if (s.reno && B.staffOn(id, 'cashier')) B.hour(id);
};
/* work the counter yourself for two hours */
B.shift = (id) => {
  if (!G.S.shops[id].reno || B.staffOn(id, 'cashier')) return;
  const h = Math.floor(G.S.min / 60);
  if (h < 8 || h >= 21) { G.ui.toast(G.tr('The shop opens 8:00 to 22:00.', 'المحل يفتح من 8 إلى 22.'), 'bad'); return; }
  const before = G.S.shops[id].rev;
  for (let i = 0; i < 2; i++) { B.hour(id); G.sys.time.advance(60); }
  G.stat('shifts'); G.sys.progress.xp(12);
  G.ui.toast(G.tr(`Shift done: +${G.fmt(G.S.shops[id].rev - before)} coins`, `خلصت الوردية: +${G.fmt(G.S.shops[id].rev - before)} ريال`), 'good');
};

/* ---------- employees ---------- */
const E = (G.sys.staff = {});
const NAMES = [['Sami', 'سامي'], ['Lina', 'لينا'], ['Fahad', 'فهد'], ['Maha', 'مها'], ['Yousef', 'يوسف'], ['Sara', 'سارة'], ['Bandar', 'بندر'], ['Dana', 'دانة'], ['Nawaf', 'نواف'], ['Hind', 'هند']];
E.wage = (e) => Math.round(D.ROLES[e.role].wage * (1 + 0.35 * (e.skill - 1)));
E.max = () => Math.max(0, (G.S.level - 4) * 3);
E.hire = (role) => {
  if (G.S.staff.length >= E.max() || !G.spend('salaries', D.ROLES[role].wage * 2)) return;
  const used = G.S.staff.map((e) => e.name[0]);
  const name = G.pick(NAMES.filter((n) => !used.includes(n[0]))) || G.pick(NAMES);
  let at = '';
  if (D.ROLES[role].shop) at = Object.keys(G.S.shops).find((id) => G.S.shops[id].reno && !B.staffOn(id, role)) || '';
  G.S.staff.push({ id: G.S.nextU++, role, name, skill: 1, at }); G.stat('hired'); G.sys.progress.xp(40); G.sfx('coin');
};
E.fire = (id) => { G.S.staff = G.S.staff.filter((e) => e.id !== id); };
E.trainCost = (e) => D.ROLES[e.role].wage * 8 * e.skill;
E.train = (id) => { const e = G.S.staff.find((s) => s.id === id); if (e && e.skill < 3 && G.spend('salaries', E.trainCost(e))) { e.skill++; G.sfx('harvest'); } };
/* move a shop worker to the next open shop */
E.reassign = (id) => {
  const e = G.S.staff.find((s) => s.id === id);
  const open = Object.keys(G.S.shops).filter((k) => G.S.shops[k].reno && (!B.staffOn(k, e.role) || k === e.at));
  if (!open.length) { G.ui.toast(G.tr('Buy and renovate a shop first.', 'اشترِ محل ورممه أول.'), 'bad'); return; }
  e.at = open[(open.indexOf(e.at) + 1) % open.length];
};
E.hourly = () => {
  const S = G.S, F = G.sys.farm;
  for (const e of S.staff) {
    if (e.role === 'farmer') {
      let budget = 4 * e.skill;
      for (const [k, p] of Object.entries(S.farm.plots)) {
        if (budget <= 0) break;
        const [x, y] = k.split(',').map(Number);
        const a = F.peek(x, y, 'smart').a;
        if (a === 'water') { p.w = true; budget--; }
        else if (a === 'harvest' || a === 'pickfruit') {
          const c = p.c;
          if (F.act(x, y, 'smart', true)) {
            budget--;
            const now = S.farm.plots[k];
            if (c && now && !now.c && F.plantable(c) && (F.seeds(c) > 0 || S.money >= F.seedCost(c))) { const keep = S.farm.seed; S.farm.seed = c; F.act(x, y, 'smart', true); F.act(x, y, 'smart', true); S.farm.seed = keep; }
          }
        }
      }
      for (const id in S.pens) { G.sys.pens.feed(id, true); G.sys.pens.collect(id); }
    }
    if (e.role === 'chef') {
      P.collect(true);
      for (let i = 0; i < e.skill && S.chefRecipe; i++) if (!P.start(S.chefRecipe)) break;
    }
    if (e.role === 'courier') { const o = S.orders.find((q) => G.sys.orders.can(q)); if (o) G.sys.orders.deliver(o.id); }
    if (e.role === 'manager') {
      const open = Object.keys(S.shops).filter((id) => S.shops[id].reno).sort((a, b) => (a === e.at ? -1 : b === e.at ? 1 : S.shops[a].goods - S.shops[b].goods));
      for (const id of open.slice(0, 3 * e.skill)) if (S.shops[id].goods < B.goodsCap(id) / 2) B.order(id, B.goodsCap(id));
    }
  }
};

/* ---------- delivery orders ---------- */
const O = (G.sys.orders = {});
O.candidates = () => {
  const S = G.S, list = Object.entries(D.CROPS).filter(([c, d]) => d.level <= S.level && d.seasons.includes(G.sys.farm.season())).map(([c]) => c);
  for (const pen of Object.values(S.pens)) for (const a of pen.animals) list.push(D.ANIMALS[a.type].product);
  for (const r of D.RECIPES) if (r.station !== 'bench' && r.level <= S.level && G.sys.home.stationCount(r.station) && (!r.pro || S.home.pro)) list.push(r.out);
  return [...new Set(list)];
};
O.refresh = () => {
  const S = G.S;
  S.orders = S.orders.filter((o) => o.due >= S.day);
  const pool = O.candidates();
  while (S.orders.length < 3) {
    const npc = G.pick(D.NPCS.filter((n) => !S.orders.some((o) => o.npc === n.id)));
    const items = {};
    for (let i = 0; i < (S.level > 2 && Math.random() < 0.5 ? 2 : 1); i++) { const it = G.pick(pool); items[it] = D.ITEMS[it].price > 100 ? G.randi(1, 2) : G.randi(2, 5); }
    const reward = Math.round(Object.entries(items).reduce((a, [id, n]) => a + D.ITEMS[id].price * n, 0) * 1.6 + 25);
    S.orders.push({ id: S.nextU++, npc: npc.id, items, reward, due: S.day + 2 });
  }
};
O.can = (o) => Object.entries(o.items).every(([id, n]) => inv.count(id) >= n);
O.deliver = (oid) => {
  const o = G.S.orders.find((q) => q.id === oid);
  if (!o || !O.can(o)) return false;
  for (const [id, n] of Object.entries(o.items)) inv.take(id, n);
  G.earn('orders', o.reward); G.S.orders = G.S.orders.filter((q) => q !== o);
  G.S.friends[o.npc] = (G.S.friends[o.npc] || 0) + 8;
  G.stat('delivered'); G.sys.progress.xp(30); G.sfx('coin');
  G.ui.toast(G.tr(`Delivered! +${G.fmt(o.reward)}`, `تم التوصيل! +${G.fmt(o.reward)}`), 'good');
  return true;
};

/* ---------- bank, storage and vehicles ---------- */
const K = (G.sys.bank = {});
K.deposit = (n) => { n = Math.min(n, G.S.money); if (n > 0) { G.S.money -= n; G.S.bank += n; G.sfx('coin'); } };
K.withdraw = (n) => { n = Math.min(n, G.S.bank); if (n > 0) { G.S.bank -= n; G.S.money += n; G.sfx('coin'); } };
K.bagCost = () => [600, 1800, 4500, 10000, 22000][G.S.bagLv];
K.upgradeBag = () => { if (G.S.bagLv < 5 && G.spend('equipment', K.bagCost())) { G.S.bagLv++; G.sfx('level'); } };
K.buySupply = (id, n) => {
  const it = D.ITEMS[id];
  n = Math.min(n, inv.space(), Math.floor(G.S.money / it.buy));
  if (n > 0 && G.spend(it.cat === 'equip' ? 'equipment' : 'supplies', it.buy * n)) { inv.add(id, n); G.sfx('coin'); }
  else if (n <= 0) G.ui.toast(G.tr('Not enough coins or space.', 'ما فيه فلوس أو مساحة كافية.'), 'bad');
};
K.vehicle = (id) => {
  const v = D.VEHICLES[id], S = G.S;
  if (!S.vehicles.includes(id)) {
    if (S.level < v.level || !G.spend('vehicles', v.cost)) return;
    S.vehicles.push(id); G.stat('veh_' + id); S.vehicle = id; G.sys.progress.xp(60); G.sfx('level');
  } else S.vehicle = S.vehicle === id ? '' : id;
};
})();
