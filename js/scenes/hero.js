/* Shared walking: A* paths, keyboard steering and the task queue. */
(() => {
const A = G.art;
const Hero = (G.scene.hero = { x: 10.5, y: 20.4, path: [], queue: [], act: null, actT: 0, walk: 0, moving: false, flip: false, back: false, sit: false, emote: null, keys: {}, stick: null });

Hero.findPath = (sx, sy, tx, ty, W, H, blocked, pass = () => true) => {
  sx = Math.floor(sx); sy = Math.floor(sy); tx = G.clamp(Math.floor(tx), 0, W - 1); ty = G.clamp(Math.floor(ty), 0, H - 1);
  const id = (x, y) => y * W + x, start = id(sx, sy), goal = id(tx, ty);
  if (start === goal) return [];
  const open = [[0, start]], g = new Map([[start, 0]]), from = new Map();
  let best = start, bestH = Math.hypot(tx - sx, ty - sy);
  while (open.length) {
    let bi = 0; for (let i = 1; i < open.length; i++) if (open[i][0] < open[bi][0]) bi = i;
    const [, cur] = open.splice(bi, 1)[0];
    if (cur === goal) { best = goal; break; }
    const cx = cur % W, cy = (cur / W) | 0;
    for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) {
      if (!dx && !dy) continue;
      const nx = cx + dx, ny = cy + dy;
      if (nx < 0 || ny < 0 || nx >= W || ny >= H || blocked(nx, ny)) continue;
      if (dx && dy) { if (blocked(cx + dx, cy) || blocked(cx, cy + dy) || !pass(cx, cy, cx + dx, cy) || !pass(cx, cy, cx, cy + dy) || !pass(cx + dx, cy, nx, ny) || !pass(cx, cy + dy, nx, ny)) continue; }
      else if (!pass(cx, cy, nx, ny)) continue;
      const n = id(nx, ny), cost = g.get(cur) + (dx && dy ? 1.414 : 1);
      if (cost < (g.get(n) ?? 1e9)) {
        g.set(n, cost); from.set(n, cur);
        const h = Math.hypot(tx - nx, ty - ny);
        if (h < bestH) { bestH = h; best = n; }
        open.push([cost + h, n]);
      }
    }
  }
  const path = []; let c = best;
  while (c !== start && c !== undefined) { path.unshift([(c % W) + 0.5, ((c / W) | 0) + 0.5]); c = from.get(c); }
  return path;
};

/* queue a task: walk to (x,y), play an animation, then run fn */
Hero.task = (t, replace) => {
  if (replace) Hero.stop();
  if (t.key && (Hero.queue.some((q) => q.key === t.key) || Hero.cur?.key === t.key)) return;
  if (Hero.queue.length < 60) Hero.queue.push(t);
};
Hero.stop = () => { Hero.queue = []; Hero.cur = null; Hero.path = []; Hero.act = null; Hero.sit = false; };
Hero.say = (text) => { Hero.emote = { text, t: 2.2 }; };

Hero.face = (dx, dy) => {
  const sx = dx - dy, sy = dx + dy;
  if (Math.abs(sx) > 0.05) Hero.flip = sx < 0;
  Hero.back = sy < -0.05;
};

/* env = {W,H,blocked(x,y), speed, path(tx,ty)} */
Hero.update = (dt, env) => {
  if (Hero.emote && (Hero.emote.t -= dt) <= 0) Hero.emote = null;
  Hero.moving = false;
  const k = Hero.keys;
  let kx = (k.right ? 1 : 0) - (k.left ? 1 : 0), ky = (k.down ? 1 : 0) - (k.up ? 1 : 0);
  if (Hero.stick) { kx = Hero.stick[0]; ky = Hero.stick[1]; }
  if (kx || ky) {
    Hero.stop(); G.scene.follow = true;
    let gx = kx + 2 * ky, gy = 2 * ky - kx; const len = Math.hypot(gx, gy);
    gx /= len; gy /= len;
    const nx = Hero.x + gx * env.speed * dt, ny = Hero.y + gy * env.speed * dt;
    const free = (x, y) => {
      if (x < 0.2 || y < 0.2 || x > env.W - 0.2 || y > env.H - 0.2) return false;
      const ax = Math.floor(Hero.x), ay = Math.floor(Hero.y), bx = Math.floor(x), by = Math.floor(y);
      if (ax === bx && ay === by) return true;
      return !env.blocked(bx, by) && (!env.pass || env.pass(ax, ay, bx, by));
    };
    if (free(nx, Hero.y)) Hero.x = nx;
    if (free(Hero.x, ny)) Hero.y = ny;
    Hero.face(gx, gy); Hero.moving = true;
  } else {
    if (!Hero.cur && Hero.queue.length) {
      Hero.cur = Hero.queue.shift(); Hero.sit = false; Hero.act = null; Hero.actT = 0;
      Hero.path = env.path(Hero.cur.x, Hero.cur.y); G.scene.follow = !Hero.cur.farm;
    }
    if (Hero.path.length) {
      const [tx, ty] = Hero.path[0], dx = tx - Hero.x, dy = ty - Hero.y, d = Math.hypot(dx, dy), step = env.speed * dt;
      if (d <= step) { Hero.x = tx; Hero.y = ty; Hero.path.shift(); }
      else { Hero.x += (dx / d) * step; Hero.y += (dy / d) * step; }
      Hero.face(dx, dy); Hero.moving = true;
    } else if (Hero.cur) {
      const t = Hero.cur;
      if (!Hero.actT) { Hero.act = t.anim || null; if (t.look) Hero.face(t.look[0] - Hero.x, t.look[1] - Hero.y); }
      Hero.actT += dt;
      if (Hero.actT >= (t.anim ? t.dur || 0.55 : 0)) { Hero.cur = null; Hero.act = null; Hero.actT = 0; t.fn?.(); }
    }
  }
  Hero.walk += Hero.moving ? dt * env.speed * 3.1 : 0;
};

Hero.draw = (c, x, y, t) => {
  const S = G.S, v = S.vehicle && Hero.moving && !Hero.indoors ? S.vehicle : null;
  const look = S.player.look;
  if (v === 'car') A.vehicle(c, x, y, v, Hero.flip, t);
  else {
    if (v) A.vehicle(c, x, y, v, Hero.flip, t);
    A.person(c, x, y - (v ? 8 : 0), look, { flip: Hero.flip, back: Hero.back, walk: Hero.moving && !v ? Hero.walk : null, act: Hero.act, sit: Hero.sit, t });
  }
  if (Hero.emote) A.bubble(c, x, y - 72, Hero.emote.text);
};
A.bubble = (c, x, y, text) => {
  c.font = '700 12px ui-rounded, system-ui, sans-serif';
  const w = Math.max(28, c.measureText(text).width + 18);
  c.fillStyle = 'rgba(50,30,15,.22)'; c.beginPath(); c.roundRect(x - w / 2, y - 20, w, 23, 11); c.fill();
  c.fillStyle = '#fffaf0'; c.strokeStyle = '#8a5f3a'; c.lineWidth = 1.5;
  c.beginPath(); c.roundRect(x - w / 2, y - 23, w, 23, 11); c.fill(); c.stroke();
  c.beginPath(); c.moveTo(x - 4, y); c.lineTo(x, y + 6); c.lineTo(x + 4, y); c.fill();
  c.fillStyle = '#4a342a'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(text, x, y - 11);
};
})();
