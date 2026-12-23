/* Rooms and furniture. */
(() => {
const D = G.data, H = (G.sys.home = {});
const R = () => G.S.home.rooms;

H.dims = (id, r) => { const [w, d] = D.FURN[id].size; return r % 2 ? [d, w] : [w, d]; };
H.layer = (id) => D.FURN[id].layer || 'floor';
H.price = (id, s) => Math.round(D.FURN[id].price * D.STYLES[s].mul);
H.sellPrice = (it) => Math.round(H.price(it.id, it.s) * 0.5 * it.q);
H.upCost = (it) => Math.round(H.price(it.id, it.s) * 0.8 * it.q);

H.valid = (roomId, id, pos, ignore) => {
  const size = D.ROOMS[roomId].size, items = R()[roomId].items, layer = H.layer(id);
  if (layer === 'wall') {
    const w = D.FURN[id].size[0];
    if (pos.pos < 0 || pos.pos + w > size) return false;
    return !items.some((o) => o.u !== ignore && o.wall === pos.wall && pos.pos < o.pos + D.FURN[o.id].size[0] && o.pos < pos.pos + w);
  }
  const [w, d] = H.dims(id, pos.r);
  if (pos.x < 0 || pos.y < 0 || pos.x + w > size || pos.y + d > size) return false;
  return !items.some((o) => {
    if (o.u === ignore || o.wall || H.layer(o.id) !== layer) return false;
    const [ow, od] = H.dims(o.id, o.r);
    return pos.x < o.x + ow && o.x < pos.x + w && pos.y < o.y + od && o.y < pos.y + d;
  });
};

H.buy = (id, style) => {
  const def = D.FURN[id];
  if (G.S.level < Math.max(def.level, D.STYLES[style].level) || !G.spend('furniture', H.price(id, style))) return false;
  G.S.home.store.push({ u: G.S.nextU++, id, s: style, q: 1 });
  G.sfx('coin'); G.S.seen['f_' + id] = 1;
  return true;
};
H.place = (roomId, piece, pos) => {
  if (!H.valid(roomId, piece.id, pos, piece.u)) return false;
  const i = G.S.home.store.findIndex((p) => p.u === piece.u);
  if (i >= 0) {
    G.S.home.store.splice(i, 1);
    const it = { u: piece.u, id: piece.id, s: piece.s, q: piece.q, ...pos };
    R()[roomId].items.push(it);
    G.stat('placed'); G.sys.progress.xp(5);
  } else Object.assign(R()[roomId].items.find((o) => o.u === piece.u), pos);
  G.sfx('place');
  return true;
};
H.remove = (roomId, u) => { const items = R()[roomId].items, i = items.findIndex((o) => o.u === u); return i < 0 ? null : items.splice(i, 1)[0]; };
H.store = (roomId, u) => { const it = H.remove(roomId, u); if (it) G.S.home.store.push({ u: it.u, id: it.id, s: it.s, q: it.q }); G.sfx('place'); };
H.sell = (roomId, u) => {
  let it = roomId ? H.remove(roomId, u) : null;
  if (!it) { const i = G.S.home.store.findIndex((p) => p.u === u); if (i >= 0) it = G.S.home.store.splice(i, 1)[0]; }
  if (it) { G.earn('furniture', H.sellPrice(it)); G.sfx('coin'); }
};
H.upgrade = (roomId, u) => {
  const it = R()[roomId].items.find((o) => o.u === u);
  if (it && it.q < 3 && G.spend('furniture', H.upCost(it))) { it.q++; G.sfx('harvest'); }
};
H.restyle = (roomId, u) => {
  const it = R()[roomId].items.find((o) => o.u === u); if (!it) return;
  const avail = Object.keys(D.STYLES).filter((k) => G.S.level >= D.STYLES[k].level);
  const next = avail[(avail.indexOf(it.s) + 1) % avail.length];
  if (next === it.s) { G.ui.toast(G.tr('More styles unlock at level 2.', 'ستايلات أكثر تنفتح في المستوى 2.')); return; }
  if (G.spend('furniture', Math.round(H.price(it.id, next) * 0.35))) { it.s = next; G.sfx('place'); }
};

H.renovate = (roomId) => {
  const def = D.ROOMS[roomId], rm = R()[roomId];
  if (!rm.owned || rm.reno || !G.spend('renovation', def.cost)) return;
  rm.reno = true; G.stat('reno_' + roomId); G.sys.progress.xp(50); G.sfx('level');
};
H.buyRoom = (roomId) => {
  const def = D.ROOMS[roomId], rm = R()[roomId];
  if (rm.owned || G.S.level < def.level || !G.spend('renovation', def.cost)) return;
  rm.owned = true; rm.reno = true; G.stat('rooms'); G.sys.progress.xp(120); G.sfx('level');
};
H.paint = (roomId, kind, i) => {
  const rm = R()[roomId], list = kind === 'wall' ? D.WALLS : D.FLOORS;
  if (rm[kind] === i) return;
  if (!G.spend('renovation', list[i].cost)) return;
  rm[kind] = i; G.sfx('place');
};
H.proKitchen = () => {
  if (G.S.home.pro || G.S.level < 5 || !G.spend('renovation', 3500)) return;
  G.S.home.pro = true; G.sys.progress.xp(150); G.sfx('level');
};
H.tier = () => { const n = Object.values(R()).filter((r) => r.owned).length; return n >= 9 ? 2 : n >= 6 ? 1 : 0; };
H.painted = () => R().living.reno;
H.comfort = () => Math.round(Object.values(R()).filter((r) => r.owned).reduce((sum, r) =>
  sum + (r.reno ? 10 : 0) + r.items.reduce((a, it) => a + (H.price(it.id, it.s) * it.q) / 100, 0), 0));
H.stationCount = (st) => st === 'bench' ? 2 : Object.values(R()).filter((r) => r.owned).reduce((n, r) => n + r.items.filter((it) => D.FURN[it.id].station === st).length, 0);
})();
