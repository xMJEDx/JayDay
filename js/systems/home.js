/* Rooms and furniture. */
(() => {
const D = G.data, H = (G.sys.home = {});
const R = () => G.S.home.rooms;

H.dims = (id, r) => { const [w, d] = D.FURN[id].size; return r % 2 ? [d, w] : [w, d]; };
H.layer = (id) => D.FURN[id].layer || 'floor';
H.price = (id, s) => Math.round(D.FURN[id].price * D.STYLES[s].mul);
H.sellPrice = (it) => Math.round(H.price(it.id, it.s) * 0.5 * it.q);
H.upCost = (it) => Math.round(H.price(it.id, it.s) * 0.8 * it.q);

/* ---------- the floor plan: which room covers a tile, and where the doorways are ---------- */
H.HX = 12; H.HY = 18;
H.roomAt = (x, y, S = G.S) => {
  x -= H.HX; y -= H.HY;
  for (const [id, def] of Object.entries(D.ROOMS)) {
    const [rx, ry] = def.at, [w, d] = def.size;
    if (x >= rx && y >= ry && x < rx + w && y < ry + d && S.home.rooms[id].owned) return id;
  }
  return null;
};
/* doorway keys: 'h:x:y' = on the line between rows y-1 and y, 'v:x:y' = between columns x-1 and x */
H.doors = (S = G.S) => {
  const out = new Set(), ids = Object.keys(D.ROOMS).filter((id) => S.home.rooms[id].owned);
  const box = (id) => { const d = D.ROOMS[id]; return [d.at[0] + H.HX, d.at[1] + H.HY, d.size[0], d.size[1]]; };
  for (const a of ids) {
    const [ax, ay, aw, ad] = box(a);
    for (const b of ids) {
      const [bx, by, bw, bd] = box(b);
      if (ax + aw === bx) { const lo = Math.max(ay, by), hi = Math.min(ay + ad, by + bd); if (hi - lo >= 2) out.add(`v:${bx}:${lo + Math.floor((hi - lo) / 2)}`); }
      if (ay + ad === by) { const lo = Math.max(ax, bx), hi = Math.min(ax + aw, bx + bw); if (hi - lo >= 2) out.add(`h:${lo + Math.floor((hi - lo) / 2)}:${by}`); }
    }
    /* front door on any side of the house that faces the street */
    const fx = ax + Math.floor(aw / 2), fy = ay + ad;
    if (!H.roomAt(fx, fy, S) && !ids.some((b) => { const [bx, by, bw] = box(b); return by === fy && bx < ax + aw && bx + bw > ax; })) out.add(`h:${fx}:${fy}`);
  }
  out.add(`h:${H.HX + 9}:${H.HY}`); /* kitchen back door to the farm */
  return out;
};
/* floor tiles that must stay free so doorways can be walked through */
H.doorCells = (roomId, S = G.S) => {
  const def = D.ROOMS[roomId], x0 = def.at[0] + H.HX, y0 = def.at[1] + H.HY, [w, d] = def.size, out = new Set();
  for (const k of H.doors(S)) {
    const [t, x, y] = k.split(':'), X = +x, Y = +y;
    for (const [cx, cy] of t === 'h' ? [[X, Y - 1], [X, Y]] : [[X - 1, Y], [X, Y]]) if (cx >= x0 && cy >= y0 && cx < x0 + w && cy < y0 + d) out.add(`${cx - x0},${cy - y0}`);
  }
  return out;
};

H.valid = (roomId, id, pos, ignore, S = G.S) => {
  const [W, Dp] = D.ROOMS[roomId].size, items = S.home.rooms[roomId].items, layer = H.layer(id);
  if (layer === 'wall') {
    const w = D.FURN[id].size[0], max = pos.wall === 'L' ? Dp : W;
    if (pos.pos < 0 || pos.pos + w > max) return false;
    const def = D.ROOMS[roomId], doors = H.doors(S);
    for (let i = pos.pos; i < pos.pos + w; i++) if (doors.has(pos.wall === 'L' ? `v:${def.at[0] + H.HX}:${def.at[1] + H.HY + i}` : `h:${def.at[0] + H.HX + i}:${def.at[1] + H.HY}`)) return false;
    return !items.some((o) => o.u !== ignore && o.wall === pos.wall && pos.pos < o.pos + D.FURN[o.id].size[0] && o.pos < pos.pos + w);
  }
  const [w, d] = H.dims(id, pos.r);
  if (pos.x < 0 || pos.y < 0 || pos.x + w > W || pos.y + d > Dp) return false;
  if (layer !== 'rug') { const keep = H.doorCells(roomId, S); for (let x = pos.x; x < pos.x + w; x++) for (let y = pos.y; y < pos.y + d; y++) if (keep.has(`${x},${y}`)) return false; }
  return !items.some((o) => {
    if (o.u === ignore || o.wall || H.layer(o.id) !== layer) return false;
    const [ow, od] = H.dims(o.id, o.r);
    return pos.x < o.x + ow && o.x < pos.x + w && pos.y < o.y + od && o.y < pos.y + d;
  });
};

/* anything that no longer fits (smaller room, new doorway) goes safely to storage */
H.sanitize = (S = G.S) => {
  let moved = 0;
  for (const [id, rm] of Object.entries(S.home.rooms)) {
    if (!rm.owned) continue;
    const keep = [];
    for (const it of rm.items) {
      const pos = it.wall ? { wall: it.wall, pos: it.pos } : { x: it.x, y: it.y, r: it.r };
      const all = rm.items; rm.items = keep;
      const ok = H.valid(id, it.id, pos, it.u, S);
      rm.items = all;
      if (ok) keep.push(it); else { S.home.store.push({ u: it.u, id: it.id, s: it.s, q: it.q }); moved++; }
    }
    rm.items = keep;
  }
  return moved;
};
/* a new room has to touch the house */
H.touches = (roomId) => {
  const a = D.ROOMS[roomId];
  return Object.entries(D.ROOMS).some(([id, b]) => R()[id].owned && id !== roomId &&
    a.at[0] <= b.at[0] + b.size[0] && b.at[0] <= a.at[0] + a.size[0] && a.at[1] <= b.at[1] + b.size[1] && b.at[1] <= a.at[1] + a.size[1] &&
    (Math.min(a.at[0] + a.size[0], b.at[0] + b.size[0]) - Math.max(a.at[0], b.at[0]) >= 2 || Math.min(a.at[1] + a.size[1], b.at[1] + b.size[1]) - Math.max(a.at[1], b.at[1]) >= 2));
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
  G.scene.world.celebrate?.(roomId);
};
/* place the starter pieces, moving one aside if a doorway is in the way */
H.furnish = (roomId) => {
  const items = R()[roomId].items, [W, Dp] = D.ROOMS[roomId].size;
  if (items.length) return;
  for (const [id, a, b] of D.STARTER[roomId] || []) {
    let pos;
    if (typeof a === 'string') pos = [b, ...Array(Math.max(W, Dp)).keys()].map((p) => ({ wall: a, pos: p })).find((q) => H.valid(roomId, id, q));
    else {
      const cells = [{ x: a, y: b, r: 0 }];
      for (let y = 0; y < Dp; y++) for (let x = 0; x < W; x++) cells.push({ x, y, r: 0 });
      pos = cells.find((q) => H.valid(roomId, id, q));
    }
    if (pos) items.push({ u: G.S.nextU++, id, s: 'classic', q: 1, ...pos });
  }
};
H.buyRoom = (roomId) => {
  const def = D.ROOMS[roomId], rm = R()[roomId];
  if (rm.owned || G.S.level < def.level) return;
  if (!H.touches(roomId)) { G.ui.toast(G.tr('Build the room next to it first.', 'ابنِ الغرفة اللي جنبها أول.'), 'bad'); return; }
  if (!G.spend('renovation', def.cost)) return;
  rm.owned = true; rm.reno = true; G.stat('rooms'); G.sys.progress.xp(120); G.sfx('level');
  if (H.sanitize()) G.ui.toast(G.tr('Some furniture moved to storage to clear the new doorway.', 'بعض الأثاث راح للمخزن عشان يفضى الباب الجديد.'));
  H.furnish(roomId);
  G.scene.world.celebrate?.(roomId);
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
