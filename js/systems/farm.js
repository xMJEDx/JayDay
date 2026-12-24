/* Fields, fruit trees, greenhouse and animals. */
(() => {
const D = G.data, inv = G.sys.inv, F = (G.sys.farm = {});
const key = (x, y) => `${x},${y}`;
F.key = key;
F.parcelAt = (x, y) => D.PARCELS.findIndex(({ rect: [px, py, w, h] }) => x >= px && x < px + w && y >= py && y < py + h);
F.owned = (x, y) => G.S.farm.parcels.includes(F.parcelAt(x, y));
F.season = () => Math.floor((G.S.day - 1) / D.SEASON_DAYS) % 4;
F.wet = () => G.S.weather === 'rain';
F.sprinkled = (x, y) => { for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) if (G.S.farm.plots[key(x + dx, y + dy)]?.spr) return true; return false; };
F.seedCost = (c) => D.CROPS[c].seed * (G.S.farm.premium ? 2 : 1);
F.plantable = (c) => G.S.level >= D.CROPS[c].level && D.CROPS[c].seasons.includes(F.season());
F.seeds = (c) => G.S.seeds[c] || 0;
/* use a seed from the pouch first, otherwise buy one on the spot */
F.takeSeed = (c) => {
  if (!G.S.farm.premium && F.seeds(c) > 0) { G.S.seeds[c]--; return true; }
  return G.spend('seeds', F.seedCost(c));
};
F.buySeeds = (c, n) => { if (G.S.level < D.CROPS[c].level || !G.spend('seeds', D.CROPS[c].seed * n)) return false; G.S.seeds[c] = F.seeds(c) + n; G.sfx('coin'); return true; };

F.quality = (p) => {
  const bonus = (p.f ? 0.3 : 0) + (p.pr ? 0.3 : 0), r = Math.random();
  return r < 0.03 + bonus * 0.4 ? 3 : r < 0.18 + bonus ? 2 : 1;
};

/* what a tap would do on this tile with the current tool */
F.peek = (x, y, mode) => {
  const k = key(x, y), p = G.S.farm.plots[k], o = G.S.farm.obs[k];
  if (!F.owned(x, y)) return { a: 'locked' };
  if (o) return { a: 'clear' };
  if (mode === 'fert') return p?.c && !p.f && !p.ready ? { a: 'fert' } : { a: 'none' };
  if (mode === 'sprinkler') return p?.spr ? { a: 'unsprinkle' } : !p?.c && !p?.tree ? { a: 'sprinkle' } : { a: 'none' };
  if (mode.startsWith('tree:')) return !p || (p.t && !p.c) ? { a: 'tree', tree: mode.slice(5) } : { a: 'none' };
  if (mode === 'remove') return p ? { a: 'remove' } : { a: 'none' };
  if (p?.tree) return p.ready ? { a: 'pickfruit' } : { a: 'none' };
  if (p?.spr) return { a: 'none' };
  if (!p) return { a: 'till' };
  if (!p.c) return { a: 'plant' };
  if (p.ready) return { a: 'harvest' };
  if (!p.w) return { a: 'water' };
  return { a: 'none' };
};

F.act = (x, y, mode, quiet) => {
  const S = G.S, k = key(x, y), p = S.farm.plots[k], { a, tree } = F.peek(x, y, mode);
  const say = (en, ar, t) => !quiet && G.ui.toast(G.tr(en, ar), t);
  if (a === 'clear') {
    const o = S.farm.obs[k]; delete S.farm.obs[k];
    const [id, n] = o === 'rock' ? ['stone', G.randi(2, 3)] : o === 'stump' ? ['wood', G.randi(3, 4)] : o === 'bush' ? ['wood', 2] : ['fiber', G.randi(1, 2)];
    inv.add(id, n); G.sys.progress.xp(3); G.stat('cleared'); G.sfx('dig'); say(`+${n} ${D.ITEMS[id].n[0]}`, `+${n} ${D.ITEMS[id].n[1]}`);
  } else if (a === 'till') { S.farm.plots[k] = { t: 1 }; G.sfx('dig'); }
  else if (a === 'plant') {
    const c = S.farm.seed, def = D.CROPS[c];
    if (!F.plantable(c)) { say('That seed is out of season or locked. Pick another.', 'هالبذرة مو موسمها أو مقفلة. اختر غيرها.', 'bad'); return false; }
    if (!F.takeSeed(c)) return false;
    Object.assign(p, { c, p: 0, w: F.wet() || F.sprinkled(x, y), f: false, pr: S.farm.premium, ready: false, hours: def.hours });
    G.stat('planted'); G.sys.progress.xp(1); G.sfx('plant');
  } else if (a === 'water') { p.w = true; G.stat('watered'); G.sfx('water'); }
  else if (a === 'fert') {
    if (!inv.take('fertilizer', 1)) { say('No fertilizer. Craft or buy some.', 'ما عندك سماد. اصنعه أو اشتره.', 'bad'); return false; }
    p.f = true; G.sfx('plant');
  } else if (a === 'sprinkle') {
    if (!inv.take('sprinkler', 1)) { say('No sprinkler. Craft or buy one.', 'ما عندك رشاش. اصنعه أو اشتره.', 'bad'); return false; }
    S.farm.plots[k] = { spr: true };
    for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) { const n = S.farm.plots[key(x + dx, y + dy)]; if (n?.c) n.w = true; }
    G.sfx('place');
  } else if (a === 'unsprinkle') { if (inv.space() < 1) return false; delete S.farm.plots[k]; inv.add('sprinkler', 1); G.sfx('place'); }
  else if (a === 'tree') {
    const def = D.TREES[tree];
    if (S.level < def.level) return false;
    if (!G.spend('seeds', def.cost)) return false;
    S.farm.plots[k] = { tree, age: 0, cd: 0, ready: false }; G.sys.progress.xp(8); G.sfx('plant');
  } else if (a === 'harvest') {
    const def = D.CROPS[p.c];
    if (inv.space() < def.yield) { say('Storage is full!', 'المخزن مليان!', 'bad'); return false; }
    const q = F.quality(p), c = p.c; inv.add(c, def.yield, q);
    G.stat('harvested', def.yield); G.stat('h_' + c, def.yield); G.sys.progress.xp(Math.ceil(def.seed / 8) + 2); G.sfx('harvest');
    say(`+${def.yield} ${D.ITEMS[c].icon} ${'★'.repeat(q - 1)}`, `+${def.yield} ${D.ITEMS[c].icon} ${'★'.repeat(q - 1)}`, 'good');
    if (def.regrow) Object.assign(p, { p: def.hours - def.regrow, ready: false, w: F.wet() || F.sprinkled(x, y), f: false });
    else S.farm.plots[k] = { t: 1, last: c };
  } else if (a === 'pickfruit') {
    const def = D.TREES[p.tree];
    if (inv.space() < def.yield) { say('Storage is full!', 'المخزن مليان!', 'bad'); return false; }
    inv.add(p.tree, def.yield, G.randi(1, 2)); p.ready = false; p.cd = def.every;
    G.stat('harvested', def.yield); G.sys.progress.xp(10); G.sfx('harvest');
  } else if (a === 'remove') { if (p.spr) return F.act(x, y, 'sprinkler', quiet); delete S.farm.plots[k]; G.sfx('dig'); }
  else if (a === 'locked') { return false; }
  else {
    if (p?.c) say(`${D.ITEMS[p.c].n[0]}: ${Math.floor((p.p / p.hours) * 100)}% grown`, `${D.ITEMS[p.c].n[1]}: نضج ${Math.floor((p.p / p.hours) * 100)}%`);
    if (p?.tree) say('The tree is still growing fruit.', 'الشجرة لسا ما أثمرت.');
    return false;
  }
  return true;
};

F.buyParcel = (i) => {
  const p = D.PARCELS[i];
  if (G.S.farm.parcels.includes(i) || G.S.level < p.level || !G.spend('land', p.cost)) return false;
  G.S.farm.parcels.push(i); G.sfx('coin'); G.sys.progress.xp(60);
  return true;
};

const grow = (p, mins, speed = 1) => {
  if (!p?.c || p.ready) return;
  p.p += (mins / 60) * (p.f ? 1.4 : 1) * speed;
  if (p.p >= p.hours) { p.p = p.hours; p.ready = true; }
};
F.tick = (mins) => {
  for (const p of Object.values(G.S.farm.plots)) if (p.c && (p.w || F.wet())) grow(p, mins);
  for (const p of G.S.farm.gh.slots) grow(p, mins, 1.25);
};
F.morning = () => {
  for (const [k, p] of Object.entries(G.S.farm.plots)) {
    const [x, y] = k.split(',').map(Number);
    if (p.c) p.w = F.wet() || F.sprinkled(x, y);
    if (p.tree) {
      const def = D.TREES[p.tree];
      if (p.age < def.days) p.age++;
      else if (!p.ready && F.season() !== 3 && --p.cd <= 0) p.ready = true;
    }
  }
};

/* ---------- greenhouse ---------- */
F.ghBuild = () => {
  const g = G.S.farm.gh;
  if (g.built || G.S.level < 4 || !G.spend('building', 3000)) return;
  g.built = true; G.stat('greenhouse'); G.sys.progress.xp(120); G.sfx('place');
};
F.ghPlant = () => {
  const g = G.S.farm.gh, c = G.S.farm.seed;
  if (G.S.level < D.CROPS[c].level) return;
  g.slots.forEach((s, i) => {
    if (s || (F.seeds(c) < 1 && G.S.money < F.seedCost(c))) return;
    F.takeSeed(c);
    g.slots[i] = { c, p: 0, f: false, pr: G.S.farm.premium, ready: false, hours: D.CROPS[c].hours };
    G.stat('planted');
  });
  G.sfx('plant');
};
F.ghHarvest = () => {
  const g = G.S.farm.gh; let got = 0;
  g.slots.forEach((p, i) => {
    if (!p?.ready) return;
    const def = D.CROPS[p.c];
    if (inv.space() < def.yield) return;
    inv.add(p.c, def.yield, F.quality(p)); got += def.yield;
    G.stat('h_' + p.c, def.yield); G.sys.progress.xp(Math.ceil(def.seed / 8) + 2);
    if (def.regrow) Object.assign(p, { p: def.hours - def.regrow, ready: false }); else g.slots[i] = null;
  });
  if (got) { G.stat('harvested', got); G.sfx('harvest'); }
};

/* ---------- animals ---------- */
const P = (G.sys.pens = {});
P.cap = (id) => (G.S.pens[id].lv ? D.PENS[id].cap[G.S.pens[id].lv - 1] : 0);
P.build = (id) => {
  const pen = G.S.pens[id], def = D.PENS[id];
  if (pen.lv >= 2 || G.S.level < def.level + (pen.lv ? 2 : 0)) return;
  if (!G.spend('building', pen.lv ? def.up : def.build)) return;
  pen.lv++; G.stat('pen_' + id); G.sys.progress.xp(80); G.sfx('place');
};
P.buy = (type) => {
  const def = D.ANIMALS[type], pen = G.S.pens[def.home];
  if (pen.animals.length >= P.cap(def.home) || !G.spend('animals', def.cost)) return;
  pen.animals.push({ type, fed: false, ready: false, happy: 1, pet: 0, days: 0 }); G.sys.progress.xp(30); G.sfx('coin');
};
P.feed = (id, quiet) => {
  let n = 0;
  for (const a of G.S.pens[id].animals) if (!a.fed && a.type !== 'bee' && inv.take('feed', 1)) { a.fed = true; n++; }
  if (!quiet) n ? G.sfx('plant') : G.ui.toast(G.tr('Nothing to feed, or no feed in storage.', 'ما فيه أحد جوعان، أو ما عندك علف.'), 'bad');
};
P.pet = (id) => { for (const a of G.S.pens[id].animals) if (a.pet !== G.S.day) { a.pet = G.S.day; a.happy = Math.min(10, a.happy + 1); } G.sfx('harvest'); };
P.collect = (id) => {
  let n = 0;
  for (const a of G.S.pens[id].animals) {
    if (!a.ready || inv.space() < 1) continue;
    inv.add(D.ANIMALS[a.type].product, 1, a.happy >= 8 ? 3 : a.happy >= 4 ? 2 : 1); a.ready = false; n++;
    G.sys.progress.xp(6);
  }
  if (n) { G.stat('collected', n); G.sfx('harvest'); }
};
P.morning = () => {
  for (const pen of Object.values(G.S.pens)) for (const a of pen.animals) {
    a.days++;
    if (a.type === 'bee') { if (a.days % 2 === 0 && F.season() !== 3) a.ready = true; continue; }
    if (a.fed) a.ready = true; else a.happy = Math.max(0, a.happy - 1);
    a.fed = false;
  }
};
})();
