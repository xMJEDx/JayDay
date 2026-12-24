/* The one house: connected rooms with cut-away walls, furniture, and decorating. */
(() => {
const D = G.data, A = G.art, H = G.sys.home, Hero = G.scene.hero, P = A.P;
const Room = (G.scene.room = { design: false, ghost: null, sel: null });
const SS = 2.5, TALL = 2.6, MID = 1.3, LOW = 0.32;
const origin = (id) => [H.HX + D.ROOMS[id].at[0], H.HY + D.ROOMS[id].at[1]];
Room.origin = origin;
Room.owned = () => Object.keys(D.ROOMS).filter((id) => G.S.home.rooms[id].owned);
Room.item = (ref) => ref && G.S.home.rooms[ref.room].items.find((i) => i.u === ref.u);
Room.center = () => {
  let x0 = 99, y0 = 99, x1 = 0, y1 = 0;
  for (const id of Room.owned()) { const [x, y] = origin(id), [w, d] = D.ROOMS[id].size; x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x + w); y1 = Math.max(y1, y + d); }
  return { x0, y0, x1, y1, x: (x0 + x1) / 2, y: (y0 + y1) / 2 };
};

/* ---------- floors ---------- */
const floors = new Map();
function floorSprite(id) {
  const rm = G.S.home.rooms[id], [w, d] = D.ROOMS[id].size, key = `${w}x${d}:${rm.floor}:${rm.reno}:${id}`;
  let sp = floors.get(key); if (sp) return sp;
  const x0 = -d * A.HW - 4, y0 = -4, W = (w + d) * A.HW + 8, Ht = (w + d) * A.HH + 8;
  const cv = document.createElement('canvas'); cv.width = W * SS; cv.height = Ht * SS;
  const c = cv.getContext('2d'); c.scale(SS, SS); c.translate(-x0, -y0);
  const f = D.FLOORS[rm.floor], rnd = G.seeded(31 + w * 7 + d + rm.floor);
  A.diamond(c, 0, 0, w, d, f.c);
  c.save(); c.beginPath(); [P(0, 0), P(w, 0), P(w, d), P(0, d)].forEach((p, i) => (i ? c.lineTo(...p) : c.moveTo(...p))); c.clip();
  if (f.p === 'plank') {
    for (let y = 0; y < d * 3; y++) for (let x = -(y % 2) * 1.1; x < w; x += 2.2) {
      A.diamond(c, x, y / 3, 2.2, 1 / 3, A.shade(rnd() < 0.5 ? f.c : f.c2, rnd() * 0.1 - 0.03), 'rgba(70,38,15,.3)');
      c.strokeStyle = 'rgba(90,50,20,.18)'; c.lineWidth = 0.8;
      for (let k = 0; k < 2; k++) { const gy = y / 3 + 0.08 + k * 0.14, gx = x + 0.2 + rnd() * 0.8; c.beginPath(); c.moveTo(...P(gx, gy)); c.quadraticCurveTo(...P(gx + 0.5, gy + (rnd() - 0.5) * 0.12), ...P(gx + 1, gy)); c.stroke(); }
      c.strokeStyle = 'rgba(255,235,200,.22)'; c.beginPath(); c.moveTo(...P(x + 0.05, y / 3 + 0.03)); c.lineTo(...P(x + 2.1, y / 3 + 0.03)); c.stroke();
    }
  } else if (f.p === 'tile') {
    for (let x = 0; x < w; x++) for (let y = 0; y < d; y++) for (const [a, b] of [[0, 0], [0.5, 0], [0, 0.5], [0.5, 0.5]]) {
      const alt = ((x + a) * 2 + (y + b) * 2) % 2, col = alt ? f.c2 : f.c;
      A.diamond(c, x + a + 0.012, y + b + 0.012, 0.476, 0.476, A.shade(col, rnd() * 0.08 - 0.03));
      c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = 0.8; c.beginPath(); c.moveTo(...P(x + a + 0.03, y + b + 0.45)); c.lineTo(...P(x + a + 0.03, y + b + 0.03)); c.lineTo(...P(x + a + 0.45, y + b + 0.03)); c.stroke();
    }
  } else if (f.p === 'marble') {
    for (let x = 0; x < w; x++) for (let y = 0; y < d; y++) A.diamond(c, x, y, 1, 1, (x + y) % 2 ? f.c : A.shade(f.c, -0.05), A.shade(f.c2, 0.1));
    c.strokeStyle = 'rgba(140,125,115,.3)'; c.lineWidth = 1;
    for (let i = 0; i < w * d; i++) { const x = rnd() * w, y = rnd() * d; c.beginPath(); c.moveTo(...P(x, y)); c.bezierCurveTo(...P(x + rnd() - 0.3, y + 0.3), ...P(x + rnd() - 0.6, y + 0.6), ...P(x + rnd() - 0.3, y + 1)); c.stroke(); }
  } else {
    for (let i = 0; i < w * d * 60; i++) { const [px, py] = P(rnd() * w, rnd() * d); A.ellipse(c, px, py, 1.1, 0.8, rnd() < 0.5 ? f.c2 : A.shade(f.c, 0.16)); }
    A.diamond(c, 0.25, 0.25, w - 0.5, d - 0.5, null, A.shade(f.c, 0.25), 0, 2);
  }
  /* soft shade along the back walls */
  for (let i = 0; i < 7; i++) { A.diamond(c, 0, 0, w, 0.1 + i * 0.09, 'rgba(60,30,10,.028)'); A.diamond(c, 0, 0, 0.1 + i * 0.09, d, 'rgba(60,30,10,.028)'); }
  A.ellipse(c, ...P(w * 0.6, d * 0.6), (w + d) * 9, (w + d) * 4.5, 'rgba(255,230,170,.09)');
  if (!rm.reno) {
    for (let i = 0; i < w * d * 0.7; i++) { const [px, py] = P(rnd() * w, rnd() * d); A.ellipse(c, px, py, 7 + rnd() * 12, 4 + rnd() * 5, 'rgba(80,60,40,.2)'); }
    for (let i = 0; i < w * d * 0.5; i++) { const x = rnd() * (w - 0.5), y = rnd() * (d - 0.5); if (rnd() < 0.5) A.diamond(c, x, y, 0.18 + rnd() * 0.3, 0.07, rnd() < 0.5 ? '#8b6a48' : '#b9a68a', 'rgba(50,30,10,.4)'); else { c.strokeStyle = 'rgba(50,30,15,.5)'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(...P(x, y)); c.lineTo(...P(x + 0.2, y + 0.15)); c.lineTo(...P(x + 0.25, y + 0.4)); c.stroke(); } }
  }
  c.restore();
  sp = { cv, x: x0, y: y0, w: W, h: Ht }; floors.set(key, sp); return sp;
}

/* ---------- walls ---------- */
/* one tile of wall on the line starting at (0,0); axis 'R' runs along x, 'L' along y */
const walls = new Map();
function wallSprite(paint, axis, h, reno, outer) {
  const key = `${paint}:${axis}:${h}:${reno}:${outer}`;
  let sp = walls.get(key); if (sp) return sp;
  const x0 = -44, y0 = -h * A.ZH - 16, W = 88, Ht = h * A.ZH + 40;
  const cv = document.createElement('canvas'); cv.width = W * SS; cv.height = Ht * SS;
  const c = cv.getContext('2d'); c.scale(SS, SS); c.translate(-x0, -y0);
  const w = D.WALLS[paint], dim = axis === 'R' ? 0 : -0.1;
  const at = (u, z) => (axis === 'R' ? P(u, 0, z) : P(0, u, z));
  const q = (u0, u1, z0, z1, fill, stroke, lw) => A.poly(c, [at(u0, z1), at(u1, z1), at(u1, z0), at(u0, z0)], fill, stroke, lw);
  const base = outer ? (reno ? '#f3e0b8' : '#b9ab97') : w.c, c2 = A.shade(w.c2, dim);
  q(0, 1.005, 0, h, A.lin(c, 0, -h * A.ZH, 0, 8, [[0, A.shade(base, dim + 0.08)], [1, A.shade(base, dim - 0.07)]]));
  c.save(); c.beginPath(); [at(0, h), at(1.005, h), at(1.005, 0), at(0, 0)].forEach((p, i) => (i ? c.lineTo(...p) : c.moveTo(...p))); c.clip();
  if (!outer) {
    if (w.p === 'stripes') for (const u of [0.06, 0.56]) q(u, u + 0.2, 0, h, c2);
    if (w.p === 'dots') for (let z = 0.35, r = 0; z < h; z += 0.42, r++) for (const u of [0.2, 0.7]) { const [x, y] = at(u + (r % 2) * 0.22, z); A.ellipse(c, x, y, 2.6, 2.6, c2); }
    if (w.p === 'brick') for (let row = 0; row * 0.24 < h; row++) for (let u = -(row % 2) * 0.25; u < 1; u += 0.5) q(u + 0.02, u + 0.48, row * 0.24 + 0.02, row * 0.24 + 0.22, A.shade(w.c, dim + ((row + u * 2) % 3) * 0.05 - 0.04), c2, 1);
    if (w.p === 'najd') for (const z of [0.55, h - 0.55]) for (const u of [0, 0.5]) { A.poly(c, [at(u + 0.02, z), at(u + 0.25, z + 0.3), at(u + 0.48, z)], c2); q(u, u + 0.5, z - 0.11, z - 0.05, c2); }
    if (w.p === 'panel') q(0.12, 0.9, 0.34, Math.max(0.5, h - 0.34), null, c2, 1.6);
    if (w.p === 'plain' && h > 1) { q(0, 1.005, 0, h * 0.34, A.shade(w.c2, dim - 0.05)); q(0, 1.005, h * 0.34, h * 0.34 + 0.08, A.shade(w.c, 0.45)); }
  }
  c.restore();
  if (!reno && h > 1) {
    c.strokeStyle = 'rgba(75,55,40,.5)'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(...at(0.62, h - 0.05)); c.lineTo(...at(0.45, h - 0.35)); c.lineTo(...at(0.56, h - 0.6)); c.lineTo(...at(0.4, h - 0.85)); c.stroke();
    const [x, y] = at(0.3, 0.6); A.ellipse(c, x, y, 11, 9, 'rgba(120,95,55,.2)');
  }
  if (h > 0.5) { q(0, 1.005, 0, 0.12, '#fdf6e8'); q(0, 1.005, 0, 0.03, 'rgba(60,35,15,.3)'); }
  /* thickness along the top */
  const back = (u, z) => (axis === 'R' ? P(u, -0.14, z) : P(-0.14, u, z));
  A.poly(c, [at(0, h), at(1.005, h), back(1.005, h), back(0, h)], outer ? '#8a5f45' : '#fdf3dd', 'rgba(90,55,30,.35)', 0.8);
  c.strokeStyle = 'rgba(90,55,30,.45)'; c.lineWidth = 1; c.beginPath(); c.moveTo(...at(0, h)); c.lineTo(...at(1.005, h)); c.stroke();
  sp = { cv, x: x0, y: y0, w: W, h: Ht }; walls.set(key, sp); return sp;
}
const jamb = (c, x, y, h) => { /* wooden post at the side of a doorway */
  const [px, py] = P(x, y), top = py - h * A.ZH;
  c.fillStyle = A.lin(c, px - 4, 0, px + 4, 0, [[0, '#c48f56'], [1, '#8a5a34']]); c.beginPath(); c.roundRect(px - 3.5, top - 4, 7, h * A.ZH + 5, 3); c.fill();
  A.ellipse(c, px, top - 4, 4.4, 2.6, '#e0ac6e');
};

/* all wall pieces for the rooms that exist, as sortable items */
Room.wallList = () => {
  const out = [], doors = H.doors(), at = (x, y) => H.roomAt(x, y);
  const height = (x, y, dx, dy) => { if (at(x + dx, y + dy)) return MID; for (let k = 1; k <= 3; k++) if (at(x + dx - k, y + dy - k)) return MID; return TALL; };
  for (const id of Room.owned()) {
    const [ox, oy] = origin(id), [w, d] = D.ROOMS[id].size, rm = G.S.home.rooms[id];
    const seg = (axis, x, y, h, outer) => {
      const horiz = axis === 'R';
      if (doors.has(`${horiz ? 'h' : 'v'}:${x}:${y}`)) {
        const jh = Math.min(h, MID);
        out.push({ axis, line: horiz ? y : x, x, y, w: 0, d: 0, kind: 0, draw: (c) => jamb(c, x, y, jh) }, { axis, line: horiz ? y : x, x: horiz ? x + 1 : x, y: horiz ? y : y + 1, w: 0, d: 0, kind: 1, draw: (c) => jamb(c, horiz ? x + 1 : x, horiz ? y : y + 1, jh) });
        return;
      }
      out.push({ axis, line: horiz ? y : x, x, y, w: horiz ? 1 : 0, d: horiz ? 0 : 1, kind: 0, h, room: id, draw: (c) => { const sp = wallSprite(rm.wall, axis, h, rm.reno, outer), [px, py] = P(x, y); c.drawImage(sp.cv, px + sp.x, py + sp.y, sp.w, sp.h); } });
    };
    for (let i = 0; i < w; i++) seg('R', ox + i, oy, height(ox + i, oy, 0, -1), false);
    for (let j = 0; j < d; j++) seg('L', ox, oy + j, height(ox, oy + j, -1, 0), false);
    for (let i = 0; i < w; i++) if (!at(ox + i, oy + d)) seg('R', ox + i, oy + d, LOW, true);
    for (let j = 0; j < d; j++) if (!at(ox + w, oy + j)) seg('L', ox + w, oy + j, LOW, true);
  }
  return out;
};

/* ---------- things hung on walls ---------- */
function wallItem(c, room, it, alpha = 1) {
  const def = D.FURN[it.id], p = D.STYLES[it.s], [ox, oy] = origin(room), axis = it.wall, u = it.pos, w = def.size[0];
  const [sx, sy] = axis === 'R' ? [ox + u, oy] : [ox, oy + u];
  const h = Room.wallHeight(sx, sy, axis), k = h / TALL;
  const at = (a, z) => (axis === 'R' ? P(ox + u + a, oy, z * k) : P(ox, oy + u + a, z * k));
  const q = (a0, a1, z0, z1, fill, stroke, lw) => A.poly(c, [at(a0, z1), at(a1, z1), at(a1, z0), at(a0, z0)], fill, stroke, lw);
  const night = G.S.min >= 18.5 * 60;
  c.globalAlpha = alpha;
  if (it.id === 'window') {
    q(0.1, w - 0.1, 0.85, 2.3, '#fffaf0', 'rgba(80,50,30,.4)', 1);
    const [, ty] = at(1, 2.2), [, by] = at(1, 0.95);
    q(0.2, w - 0.2, 0.95, 2.2, A.lin(c, 0, ty, 0, by + 10, night ? [[0, '#243266'], [1, '#4a5a90']] : G.S.weather === 'sun' ? [[0, '#aee6ff'], [1, '#e8f8ff']] : [[0, '#9fb2c0'], [1, '#cdd8de']]));
    if (night) for (const [a, z] of [[0.5, 1.9], [1.2, 1.55], [1.5, 2.0]]) A.ellipse(c, ...at(a, z), 1.3, 1.3, '#fff6c8');
    else { A.ellipse(c, ...at(0.6, 1.12), 12 * k + 3, 8 * k + 2, '#7fc45a'); A.ellipse(c, ...at(1.3, 1.08), 10 * k + 3, 7 * k + 2, '#64ab46'); }
    q(w / 2 - 0.035, w / 2 + 0.035, 0.95, 2.2, '#fffaf0'); q(0.2, w - 0.2, 1.54, 1.6, '#fffaf0');
    q(0.02, w - 0.02, 0.72, 0.86, p.wood);
    A.poly(c, [at(0.0, 2.42), at(0.46, 2.42), at(0.2, 1.5), at(0.36, 0.86), at(0, 0.86)], p.fabric);
    A.poly(c, [at(w, 2.42), at(w - 0.46, 2.42), at(w - 0.2, 1.5), at(w - 0.36, 0.86), at(w, 0.86)], p.fabric);
    q(-0.04, w + 0.04, 2.36, 2.5, p.metal);
  } else if (it.id === 'painting') {
    q(0.08, 0.92, 1.2, 2.25, it.q > 1 ? '#e3bd55' : p.wood, 'rgba(60,35,15,.45)', 1);
    q(0.16, 0.84, 1.3, 2.15, '#bfe8f8'); q(0.16, 0.84, 1.3, 1.58, '#e0c080');
    A.poly(c, [at(0.18, 1.58), at(0.44, 1.98), at(0.68, 1.58)], '#7aa862'); A.ellipse(c, ...at(0.68, 1.96), 3.6 * k + 1, 3.6 * k + 1, '#ffb347');
  } else if (it.id === 'door') {
    q(0.06, 0.94, 0, 2.3, A.shade(p.wood, -0.3)); q(0.13, 0.87, 0, 2.22, p.wood);
    q(0.25, 0.75, 1.25, 2.02, null, A.shade(p.wood, -0.35), 1.4); q(0.25, 0.75, 0.3, 1.05, null, A.shade(p.wood, -0.35), 1.4);
    A.ellipse(c, ...at(axis === 'L' ? 0.25 : 0.75, 1.12), 2.6, 2.6, '#ffd54a');
  } else if (it.id === 'clock') {
    const [x, y] = at(0.5, 1.8), r = 9 + 6 * k;
    A.ellipse(c, x, y, r, r, p.wood); A.ellipse(c, x, y, r * 0.76, r * 0.76, '#fffaf0');
    const m = G.S.min;
    for (const [ang, len] of [[(m / 720) * Math.PI * 2, r * 0.42], [((m % 60) / 60) * Math.PI * 2, r * 0.62]]) { c.strokeStyle = '#3b2a20'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.sin(ang) * len, y - Math.cos(ang) * len); c.stroke(); }
  } else if (it.id === 'shelf') {
    q(0.08, w - 0.08, 1.45, 1.58, p.wood, 'rgba(60,35,15,.45)', 1);
    [['#d9808c', 0.36], ['#f0c34e', 0.3], ['#6fae52', 0.44], ['#7ea6d9', 0.28]].forEach(([col, hh], i) => q(0.2 + i * 0.42, 0.44 + i * 0.42, 1.58, 1.58 + hh, col, 'rgba(0,0,0,.25)', 0.8));
  }
  c.globalAlpha = 1;
}
Room.wallHeight = (x, y, axis) => {
  const dx = axis === 'L' ? -1 : 0, dy = axis === 'R' ? -1 : 0;
  if (H.roomAt(x + dx, y + dy)) return MID;
  for (let k = 1; k <= 3; k++) if (H.roomAt(x + dx - k, y + dy - k)) return MID;
  return TALL;
};

/* ---------- drawing ---------- */
Room.drawFloors = (c) => {
  for (const id of Room.owned()) {
    const [ox, oy] = origin(id), [w, d] = D.ROOMS[id].size;
    /* foundation and the step down to the garden */
    const lip = (pts, col) => A.poly(c, pts, col, 'rgba(60,35,15,.35)');
    lip([P(ox, oy + d), P(ox + w, oy + d), P(ox + w, oy + d, -0.28), P(ox, oy + d, -0.28)], '#c2a184');
    lip([P(ox + w, oy), P(ox + w, oy + d), P(ox + w, oy + d, -0.28), P(ox + w, oy, -0.28)], '#a2846a');
  }
  for (const id of Room.owned()) {
    const [ox, oy] = origin(id), sp = floorSprite(id), [px, py] = P(ox, oy);
    c.drawImage(sp.cv, px + sp.x, py + sp.y, sp.w, sp.h);
  }
  for (const k of H.doors()) {
    const [t, x, y] = k.split(':');
    if (t === 'h') A.diamond(c, +x + 0.06, +y - 0.09, 0.88, 0.18, '#c99a63', 'rgba(70,40,15,.5)');
    else A.diamond(c, +x - 0.09, +y + 0.06, 0.18, 0.88, '#c99a63', 'rgba(70,40,15,.5)');
    if (t === 'h' && !H.roomAt(+x, +y)) { A.diamond(c, +x + 0.02, +y + 0.12, 0.96, 0.66, '#b5563f', '#f2dcae', 0, 2); }
  }
};
const itemSprite = (it) => A.furn(it.id, it.s, it.r, it.q);
/* furniture and wall pieces as sortable items; rugs are painted flat straight away */
Room.items = (c, t) => {
  const out = [];
  Room.hit = [];
  for (const id of Room.owned()) {
    const [ox, oy] = origin(id);
    for (const it of G.S.home.rooms[id].items) {
      if (Room.ghost?.u === it.u) continue;
      if (it.wall) {
        const size = D.FURN[it.id].size[0], R = it.wall === 'R', x = R ? ox + it.pos : ox, y = R ? oy : oy + it.pos;
        out.push({ axis: it.wall, line: R ? oy : ox, x, y, w: R ? size : 0, d: R ? 0 : size, kind: 2, ref: { room: id, u: it.u }, wallIt: it, draw: (g) => wallItem(g, id, it) });
        continue;
      }
      const [w, d] = H.dims(it.id, it.r), x = ox + it.x, y = oy + it.y;
      if (H.layer(it.id) === 'rug') { A.blit(c, itemSprite(it), x, y); Room.hit.push({ room: id, it, x, y }); continue; }
      out.push({ x, y, w, d, ref: { room: id, u: it.u }, furn: it, draw: (g) => A.blit(g, itemSprite(it), x, y) });
    }
  }
  return out;
};
/* overlays drawn above everything: selection, ghost, renovation and new-room signs */
Room.overlay = (c, t) => {
  const s = Room.item(Room.sel), g = Room.ghost;
  if (s && !g) {
    const [ox, oy] = origin(Room.sel.room);
    if (s.wall) { const size = D.FURN[s.id].size[0], R = s.wall === 'R', a = R ? P(ox + s.pos, oy) : P(ox, oy + s.pos), b = R ? P(ox + s.pos + size, oy) : P(ox, oy + s.pos + size); c.strokeStyle = '#ffd23f'; c.lineWidth = 4; c.beginPath(); c.moveTo(...a); c.lineTo(...b); c.stroke(); }
    else { const [w, d] = H.dims(s.id, s.r); A.diamond(c, ox + s.x, oy + s.y, w, d, 'rgba(255,220,70,.18)', '#ffd23f', 0, 3); }
  }
  if (g) {
    const ok = H.valid(g.room, g.id, g, g.u), [ox, oy] = origin(g.room);
    if (g.wall) {
      const size = D.FURN[g.id].size[0], R = g.wall === 'R', q = (z) => (R ? [P(ox + g.pos, oy, z), P(ox + g.pos + size, oy, z)] : [P(ox, oy + g.pos, z), P(ox, oy + g.pos + size, z)]);
      const [a, b] = q(0), [e, f] = q(2.4);
      A.poly(c, [e, f, b, a], ok ? 'rgba(90,220,110,.3)' : 'rgba(235,70,60,.4)', ok ? '#2e9e50' : '#b52f28', 2);
      wallItem(c, g.room, g, 0.85);
    } else {
      const [w, d] = H.dims(g.id, g.r);
      A.diamond(c, ox + g.x, oy + g.y, w, d, ok ? 'rgba(90,220,110,.45)' : 'rgba(235,70,60,.5)', ok ? '#2e9e50' : '#b52f28', 0, 2);
      c.globalAlpha = 0.85; A.blit(c, A.furn(g.id, g.s, g.r, g.q), ox + g.x, oy + g.y, 0.14 + Math.sin(t * 6) * 0.03); c.globalAlpha = 1;
    }
  }
};
Room.lights = () => Room.owned().flatMap((id) => {
  const [ox, oy] = origin(id), [rw, rd] = D.ROOMS[id].size;
  return G.S.home.rooms[id].items.filter((i) => !i.wall && D.FURN[i.id].light).map((i) => { const [w, d] = H.dims(i.id, i.r); return [...P(ox + i.x + w / 2, oy + i.y + d / 2, 1.2), 140]; })
    .concat([[...P(ox + rw / 2, oy + rd / 2, 1), rw * 34]]);
});

/* ---------- picking ---------- */
Room.itemAt = (wx, wy) => {
  for (let i = Room.hit.length - 1; i >= 0; i--) {
    const h = Room.hit[i];
    if (h.it.wall) {
      const [ox, oy] = origin(h.room), size = D.FURN[h.it.id].size[0];
      const R = h.it.wall === 'R', u = R ? wx / A.HW + oy - ox : ox - wx / A.HW - oy;
      const base = (R ? (ox + u + oy) : (ox + oy + u)) * A.HH, z = (base - wy) / A.ZH, k = Room.wallHeight(R ? ox + h.it.pos : ox, R ? oy : oy + h.it.pos, h.it.wall) / TALL;
      if (u >= h.it.pos && u < h.it.pos + size && z > 0.6 * k && z < 2.5 * k) return { room: h.room, u: h.it.u };
    } else if (A.hit(itemSprite(h.it), h.x, h.y, wx, wy)) return { room: h.room, u: h.it.u };
  }
  return null;
};

/* ---------- decorating ---------- */
const sync = () => G.ui.tray();
Room.toggle = (on) => {
  Room.design = on ?? !Room.design; Room.ghost = Room.sel = null; Hero.stop();
  if (Room.design) { G.scene.world.setTool(null); G.ui.wheel(null); G.scene.focusHouse(); }
  sync();
};
const firstFree = (g) => {
  const [W, Dp] = D.ROOMS[g.room].size;
  if (g.wall) { for (const wall of ['R', 'L']) for (let pos = 0; pos < (wall === 'R' ? W : Dp); pos++) if (H.valid(g.room, g.id, { wall, pos }, g.u)) return Object.assign(g, { wall, pos }); return null; }
  const cells = [];
  for (let x = 0; x < W; x++) for (let y = 0; y < Dp; y++) cells.push([x, y]);
  cells.sort((a, b) => Math.hypot(a[0] - (W - 1) / 2, a[1] - (Dp - 1) / 2) - Math.hypot(b[0] - (W - 1) / 2, b[1] - (Dp - 1) / 2));
  for (const [x, y] of cells) if (H.valid(g.room, g.id, { x, y, r: g.r }, g.u)) return Object.assign(g, { x, y });
  return null;
};
/* take a piece out of storage, starting in the room the player is looking at */
Room.pickStored = (u) => {
  const p = G.S.home.store.find((s) => s.u === u); if (!p) return;
  Room.sel = null;
  const here = G.scene.viewRoom(), order = [here, ...Room.owned().filter((r) => r !== here)].filter(Boolean);
  for (const room of order) {
    const base = D.FURN[p.id].layer === 'wall' ? { ...p, room, wall: 'R', pos: 0 } : { ...p, room, x: 0, y: 0, r: 0 };
    const g = firstFree(base);
    if (g) { Room.ghost = g; const [ox, oy] = origin(room), [w, d] = D.ROOMS[room].size; G.scene.flyTo(ox + w / 2, oy + d / 2); return sync(); }
  }
  G.ui.toast(G.tr('No free space for it in any room.', 'ما فيه مكان فاضي لها في أي غرفة.'), 'bad');
};
Room.move = () => { const s = Room.item(Room.sel); if (s) { Room.design = true; Room.ghost = { ...s, room: Room.sel.room }; G.ui.wheel(null); sync(); } };
Room.rotate = () => {
  if (!Room.ghost) { Room.move(); if (!Room.ghost) return; }
  const q = Room.ghost, [W, Dp] = D.ROOMS[q.room].size;
  if (q.wall) { q.wall = q.wall === 'L' ? 'R' : 'L'; q.pos = G.clamp(q.pos, 0, (q.wall === 'L' ? Dp : W) - D.FURN[q.id].size[0]); }
  else { q.r = (q.r + 1) % 4; const [w, d] = H.dims(q.id, q.r); q.x = G.clamp(q.x, 0, W - w); q.y = G.clamp(q.y, 0, Dp - d); }
  G.sfx('tap'); sync();
};
Room.confirm = () => {
  const g = Room.ghost; if (!g) return;
  const pos = g.wall ? { wall: g.wall, pos: g.pos } : { x: g.x, y: g.y, r: g.r };
  const i = G.S.home.store.findIndex((p) => p.u === g.u);
  if (!H.valid(g.room, g.id, pos, g.u)) { G.ui.toast(G.tr('It does not fit there.', 'ما يركب هنا.'), 'bad'); return; }
  if (i < 0) {
    /* moving a placed piece, possibly into another room */
    const from = Object.keys(G.S.home.rooms).find((r) => G.S.home.rooms[r].items.some((o) => o.u === g.u));
    const it = H.remove(from, g.u);
    G.S.home.rooms[g.room].items.push(Object.assign(it, pos)); G.sfx('place');
  } else H.place(g.room, g, pos);
  const [ox, oy] = origin(g.room);
  G.scene.world.burst(ox + (g.wall ? (g.wall === 'R' ? g.pos + 0.5 : 0) : g.x + 0.5), oy + (g.wall ? (g.wall === 'L' ? g.pos + 0.5 : 0) : g.y + 0.5), ['#ffe27a', '#ffffff', '#ffb3c6'], 14);
  Room.ghost = null; Room.sel = i >= 0 ? null : { room: g.room, u: g.u }; sync();
};
Room.cancel = () => { if (Room.ghost) Room.ghost = null; else Room.sel = null; sync(); };

/* move the ghost under the pointer, hopping between rooms */
Room.drag = (wx, wy) => {
  const g = Room.ghost; if (!g) return;
  if (g.wall) {
    let best = null;
    for (const room of Room.owned()) {
      const [ox, oy] = origin(room), [W, Dp] = D.ROOMS[room].size, size = D.FURN[g.id].size[0];
      for (const wall of ['R', 'L']) {
        const u = wall === 'R' ? wx / A.HW + oy - ox : ox - wx / A.HW - oy, len = wall === 'R' ? W : Dp;
        const z = ((ox + oy + u) * A.HH - wy) / A.ZH;
        if (u >= 0 && u <= len && z > -0.5 && z < 2.8 && (!best || ox + oy > best.depth)) best = { room, wall, pos: G.clamp(Math.round(u - size / 2), 0, len - size), depth: ox + oy };
      }
    }
    if (best) Object.assign(g, { room: best.room, wall: best.wall, pos: best.pos });
  } else {
    const [gx, gy] = A.unP(wx, wy), room = H.roomAt(Math.floor(gx), Math.floor(gy));
    if (room) g.room = room;
    const [ox, oy] = origin(g.room), [W, Dp] = D.ROOMS[g.room].size, [w, d] = H.dims(g.id, g.r);
    g.x = G.clamp(Math.round(gx - ox - w / 2), 0, W - w); g.y = G.clamp(Math.round(gy - oy - d / 2), 0, Dp - d);
  }
  sync();
};

/* ---------- using furniture ---------- */
function approach(room, it, fn, anim) {
  const [ox, oy] = origin(room), [w, d] = H.dims(it.id, it.r), x = ox + it.x, y = oy + it.y, spots = [];
  for (let i = x; i < x + w; i++) spots.push([i, y + d], [i, y - 1]);
  for (let j = y; j < y + d; j++) spots.push([x + w, j], [x - 1, j]);
  const front = [[0, 1], [1, 0], [0, -1], [-1, 0]][it.r];
  const score = ([a, b]) => Math.hypot(a - Hero.x, b - Hero.y) - ((a + 0.5 - (x + w / 2)) * front[0] + (b + 0.5 - (y + d / 2)) * front[1] > 0 ? 20 : 0);
  const World = G.scene.world;
  const free = spots.filter(([a, b]) => H.roomAt(a, b) === room && !World.blocked(a, b)).sort((a, b) => score(a) - score(b))[0];
  if (!free) return fn();
  Hero.task({ x: free[0] + 0.5, y: free[1] + 0.5, look: [x + w / 2, y + d / 2], fn, anim, dur: 0.9 }, true);
}
const once = (key, xp) => { if (G.S.daily[key]) return false; G.S.daily[key] = 1; G.sys.progress.xp(xp); return true; };
/* the label of the main thing a piece does, or null */
Room.verb = (id) => {
  const def = D.FURN[id];
  if (def.station) return ['🍳', ['Cook', 'اطبخ']];
  if (def.cat === 'seat') return ['🪑', ['Sit', 'اجلس']];
  return { sleep: ['😴', ['Sleep', 'نم']], wardrobe: ['👕', ['Change', 'غيّر لبسك']], bag: ['🎒', ['Open', 'افتح']], computer: ['💼', ['Business', 'المشاريع']], tv: ['📺', ['Watch', 'تابع']], game: ['🎮', ['Play', 'العب']], read: ['📖', ['Read', 'اقرأ']], bath: ['🫧', ['Wash', 'تروّش']] }[def.use] || null;
};
Room.use = (ref) => {
  const it = Room.item(ref); if (!it) return;
  const def = D.FURN[it.id], ui = G.ui, room = ref.room;
  if (def.station) return approach(room, it, () => ui.open('cook', def.station), 'cook');
  if (def.cat === 'seat') return approach(room, it, () => {
    const [w, d] = H.dims(it.id, it.r), [ox, oy] = origin(room), x = ox + it.x, y = oy + it.y;
    Hero.sit = true; Hero.seat = { x, y, w, d, u: it.u };
    Hero.x = x + w / 2 + (w > 1 ? -0.4 : 0); Hero.y = y + d / 2 + (d > 1 ? -0.4 : 0); Hero.back = it.r >= 2; Hero.flip = it.r % 2 === 0;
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
  if (def.use) return approach(room, it, uses[def.use], def.use === 'computer' ? 'type' : null);
  return approach(room, it, () => Hero.say(G.pick(['✨', '😊', '👍'])), 'pick');
};

/* floating menu for a placed piece */
Room.menu = (ref) => {
  const it = Room.item(ref); if (!it) return;
  Room.sel = ref;
  const [ox, oy] = origin(ref.room), [w, d] = it.wall ? [D.FURN[it.id].size[0], 0] : H.dims(it.id, it.r);
  const pos = it.wall ? (it.wall === 'R' ? P(ox + it.pos + w / 2, oy, 1.8) : P(ox, oy + it.pos + w / 2, 1.8)) : P(ox + it.x + w / 2, oy + it.y + d / 2, 1.6);
  const verb = Room.verb(it.id), tr = G.tr, close = () => { Room.sel = null; G.ui.wheel(null); };
  const b = [];
  if (verb) b.push([verb[0], G.N(verb[1]), () => { close(); Room.use(ref); }, 'go']);
  b.push(['✥', tr('Move', 'حرّك'), () => Room.move()]);
  b.push(['↻', tr('Turn', 'لف'), () => { G.ui.wheel(null); Room.rotate(); }]);
  b.push(['🎨', tr('Style', 'ستايل'), () => { H.restyle(ref.room, ref.u); Room.menu(ref); }]);
  if (it.q < 3) b.push(['⬆️', G.fmt(H.upCost(it)), () => { H.upgrade(ref.room, ref.u); Room.menu(ref); }]);
  b.push(['📦', tr('Store', 'خزّن'), () => { H.store(ref.room, ref.u); close(); sync(); }]);
  b.push(['💰', G.fmt(H.sellPrice(it)), () => { G.ui.confirm(tr('Sell this piece?', 'تبيع هالقطعة؟'), () => { H.sell(ref.room, ref.u); close(); sync(); }); }]);
  G.ui.wheel({ wx: pos[0], wy: pos[1], title: `${G.N(D.FURN[it.id].n)} ${'★'.repeat(it.q - 1)}`, buttons: b });
};
})();
