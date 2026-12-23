/* HUD, sheets, dialogs and toasts. Panels register themselves in panels.js. */
(() => {
const D = G.data, U = G.ui, $ = (s) => document.querySelector(s), tr = G.tr, N = G.N;
U.$ = $;
U.tool = 'smart';
U.panels = {}; U.actions = {}; U.tab = {};
U.cur = null;

U.toast = (msg, type = '') => {
  const box = $('#toasts'); if (!box) return;
  const last = box.lastElementChild;
  if (last && last.textContent === msg) return;
  const el = document.createElement('div');
  el.className = 'toast ' + type; el.textContent = msg; box.appendChild(el);
  while (box.children.length > 3) box.firstChild.remove();
  setTimeout(() => el.remove(), 2600);
};
U.dialog = (who, text) => {
  const d = $('#dialog'); d.innerHTML = '';
  const b = document.createElement('b'); b.textContent = who;
  const p = document.createElement('p'); p.textContent = text;
  d.append(b, p); d.hidden = false;
  clearTimeout(U.dlgT); U.dlgT = setTimeout(U.hideDialog, 6000);
};
U.hideDialog = () => { const d = $('#dialog'); if (d) d.hidden = true; };

/* ---------- modal boxes ---------- */
const modalQueue = [];
U.modal = (html, buttons) => { modalQueue.push({ html, buttons }); if (modalQueue.length === 1) showModal(); };
function showModal() {
  const m = $('#modal'), item = modalQueue[0];
  if (!item) { m.hidden = true; return; }
  m.hidden = false;
  const box = m.firstElementChild; box.innerHTML = item.html;
  const row = document.createElement('div'); row.className = 'row end';
  for (const [label, fn, cls] of item.buttons) {
    const b = document.createElement('button'); b.className = 'btn ' + (cls || ''); b.textContent = label;
    b.onclick = () => { modalQueue.shift(); showModal(); fn?.(); };
    row.appendChild(b);
  }
  box.appendChild(row);
}
U.confirm = (text, yes) => U.modal(`<p class="big">${text}</p>`, [[tr('Cancel', 'إلغاء'), null, 'ghost'], [tr('Yes', 'إيه'), yes]]);
U.levelUp = (lv) => {
  const news = [];
  for (const [id, c] of Object.entries(D.CROPS)) if (c.level === lv) news.push(D.ITEMS[id].icon + ' ' + N(D.ITEMS[id].n));
  for (const s of Object.values(D.SHOPS)) if (s.level === lv) news.push(s.icon + ' ' + N(s.n));
  for (const r of Object.values(D.ROOMS)) if (r.level === lv && !r.start) news.push('🚪 ' + N(r.n));
  for (const p of Object.values(D.PENS)) if (p.level === lv) news.push('🏡 ' + N(p.n));
  for (const v of Object.values(D.VEHICLES)) if (v.level === lv) news.push(v.icon + ' ' + N(v.n));
  if (lv === 4) news.push('🪴 ' + tr('Greenhouse', 'البيت المحمي'));
  if (lv === 5) news.push('🧑‍🍳 ' + tr('Employees and pro kitchen', 'الموظفين والمطبخ الاحترافي'));
  U.modal(`<div class="hero-num">⭐ ${lv}</div><h2>${tr('Level up!', 'ارتفع مستواك!')}</h2><div class="chips">${news.map((n) => `<span class="chip">${n}</span>`).join('')}</div>`, [[tr('Nice!', 'كفو!')]]);
};

const CATS = { crops: ['Crops', 'محاصيل'], animal: ['Animal products', 'منتجات حيوانية'], food: ['Food', 'أكل ومشروبات'], crafts: ['Crafts', 'مصنوعات'], shop: ['Shops', 'المحلات'], orders: ['Deliveries', 'توصيل'], quests: ['Rewards', 'مكافآت'], furniture: ['Furniture', 'أثاث'], interest: ['Bank interest', 'أرباح البنك'],
  seeds: ['Seeds & trees', 'بذور وأشجار'], land: ['Land', 'أراضي'], building: ['Buildings', 'مباني'], animals: ['Animals', 'حيوانات'], renovation: ['Renovation', 'ترميم'], business: ['Businesses', 'شراء محلات'], supplies: ['Supplies', 'بضاعة ومواد'], equipment: ['Equipment', 'معدات'], salaries: ['Salaries', 'رواتب'], upkeep: ['Running costs', 'تشغيل'], vehicles: ['Vehicles', 'مركبات'] };
U.catName = (k) => N(CATS[k] || [k, k]);
U.reportRows = (rep) => {
  const sum = (o) => Object.values(o).reduce((a, b) => a + b, 0);
  const rows = (o, sign, cls) => Object.entries(o).map(([k, v]) => `<div class="kv ${cls}"><span>${U.catName(k)}</span><b>${sign}${G.fmt(v)}</b></div>`).join('');
  const net = sum(rep.in) - sum(rep.out);
  return rows(rep.in, '+', 'pos') + rows(rep.out, '−', 'neg') + `<div class="kv total"><span>${tr('Profit / loss', 'الربح / الخسارة')}</span><b class="${net < 0 ? 'neg' : 'pos'}">${net < 0 ? '−' : '+'}${G.fmt(Math.abs(net))}</b></div>`;
};
U.dayReport = (rep) => {
  const S = G.S, e = D.EVENTS[S.event];
  const wx = { sun: '☀️', cloud: '⛅', rain: '🌧️', snow: '❄️' };
  U.modal(`<h2>${tr(`Day ${rep.day} is done`, `خلص اليوم ${rep.day}`)}</h2>${U.reportRows(rep)}
    <p>${tr('Today', 'اليوم')}: ${wx[S.weather]} · ${N(D.SEASONS[G.sys.farm.season()])}${S.weather === 'rain' ? ' · ' + tr('the rain waters your crops', 'المطر يسقي زرعك') : ''}</p>
    ${e ? `<div class="event"><b>🎉 ${N(e.n)}</b><br>${N(e.d)}. ${tr('A gift is in your bag.', 'وهدية في مخزنك.')}</div>` : ''}`, [[tr('Good morning', 'صباح الخير')]]);
};

/* ---------- sheet ---------- */
U.open = (name, arg) => {
  U.cur = { name, arg }; U.hideDialog();
  G.scene.hero.keys = {};
  $('#sheet').hidden = false; U.render(true);
};
U.close = () => { U.cur = null; $('#sheet').hidden = true; G.save(); };
U.render = (top) => {
  if (!U.cur) return;
  const p = U.panels[U.cur.name], body = $('#sheet-body'), y = top ? 0 : body.scrollTop;
  $('#sheet-title').textContent = N(typeof p.title === 'function' ? p.title(U.cur.arg) : p.title);
  body.innerHTML = p.render(U.cur.arg);
  p.after?.(body, U.cur.arg);
  body.scrollTop = y;
};
U.tabs = (panel, list) => {
  U.tab[panel] ||= list[0][0];
  if (!list.some((t) => t[0] === U.tab[panel])) U.tab[panel] = list[0][0];
  return `<div class="tabs">${list.map(([k, label]) => `<button class="tab ${U.tab[panel] === k ? 'on' : ''}" data-a="tab" data-v="${panel}|${k}">${label}</button>`).join('')}</div>`;
};
U.actions.tab = (v) => { const [p, k] = v.split('|'); U.tab[p] = k; };
U.btn = (label, a, v, opts = {}) => `<button class="btn ${opts.cls || ''}" data-a="${a}" data-v="${v ?? ''}" ${opts.off ? 'disabled' : ''}>${label}</button>`;
U.coin = (n) => `<span class="coin">${G.fmt(n)}</span>`;

/* ---------- navigation between scenes ---------- */
U.enterHouse = (roomId) => {
  const r = roomId || (G.S.home.rooms[G.S.player.room]?.owned ? G.S.player.room : 'living');
  if (G.S.player.scene === 'world') U.worldPos = [G.scene.hero.x, G.scene.hero.y];
  U.close(); G.scene.room.design = false; G.scene.room.enter(r); G.scene.resetView(); U.contextBar();
};
U.leaveHouse = () => {
  if (G.S.player.scene !== 'room') return;
  G.scene.room.toggle(false); G.scene.hero.stop();
  G.S.player.scene = 'world';
  [G.scene.hero.x, G.scene.hero.y] = [10.5, 19.8];
  G.scene.hero.back = false; G.scene.resetView(); U.contextBar();
};
U.sleep = () => {
  const fade = $('#fade'); fade.classList.add('on'); U.close();
  setTimeout(() => { G.sys.time.sleep(); fade.classList.remove('on'); G.scene.hero.stop(); G.scene.hero.say('🌞'); }, 700);
};
U.setTool = (t) => { U.tool = t; U.contextBar(); };

/* ---------- HUD ---------- */
let last = {};
const set = (sel, html) => { if (last[sel] !== html) { $(sel).innerHTML = html; last[sel] = html; } };
U.resetHud = () => { last = {}; };
U.hud = () => {
  const S = G.S, lv = S.level, a = D.XP[lv - 1], b = D.XP[lv] ?? a;
  set('#h-money', `🪙 <b>${G.fmt(S.money)}</b>`);
  set('#h-level', `<b>${tr('Lv', 'م')} ${lv}</b><i><s style="width:${b > a ? G.clamp((S.xp - a) / (b - a) * 100, 0, 100) : 100}%"></s></i>`);
  const h = Math.floor(S.min / 60), m = Math.floor(S.min % 60 / 10) * 10;
  const icon = { sun: S.min >= 18.5 * 60 ? '🌙' : '☀️', cloud: '⛅', rain: '🌧️', snow: '❄️' }[S.weather];
  set('#h-time', `${icon} <b>${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}</b><small>${tr('Day', 'يوم')} ${S.day} · ${N(D.SEASONS[G.sys.farm.season()])}</small>`);
  const qs = G.sys.progress.open(), q = qs.find((x) => G.sys.progress.ready(x)) || qs[0];
  set('#h-quest', q ? `<span>${G.sys.progress.ready(q) ? '🎁' : '📜'} ${tr(q[6], q[7])}</span><b>${Math.min(G.sys.progress.val(q[2]), q[3])}/${q[3]}</b>` : '🏆');
  const jobs = S.jobs.filter((j) => j.left <= 0).length, ready = qs.filter((x) => G.sys.progress.ready(x)).length;
  set('#n-badge', ready ? String(ready) : '');
  set('#c-badge', jobs ? String(jobs) : '');
  const room = S.player.scene === 'room', hero = G.scene.hero;
  const nearFarm = !room && hero.y < 14.5 && hero.x < 20.5;
  if (U.nearFarm !== nearFarm) { U.nearFarm = nearFarm; U.contextBar(); }
};

U.contextBar = () => {
  if (!G.S) return;
  const S = G.S, bar = $('#context'), room = S.player.scene === 'room';
  $('#f-home').textContent = room ? '🚪' : '🏠';
  if (room) {
    const cur = S.player.room;
    bar.innerHTML = `<div class="chiprow">${Object.entries(D.ROOMS).filter(([k]) => S.home.rooms[k].owned).map(([k, r]) => `<button class="chip ${k === cur ? 'on' : ''}" data-a="goRoom" data-v="${k}">${N(r.n)}</button>`).join('')}<button class="chip add" data-a="openPanel" data-v="home">＋</button></div>
      <div class="chiprow"><button class="chip ${G.scene.room.design ? 'on' : ''}" data-a="design">🛋️ ${G.scene.room.design ? tr('Done', 'تم') : tr('Design', 'تأثيث')}</button>
      <button class="chip" data-a="openPanel" data-v="home">🎨 ${tr('Walls & floor', 'الجدران والأرض')}</button>
      ${!S.home.rooms[cur].reno ? `<button class="chip warn" data-a="reno" data-v="${cur}">🔨 ${tr('Renovate', 'رمّم')} ${G.fmt(D.ROOMS[cur].cost)}</button>` : ''}</div>`;
    bar.hidden = false; U.designBar(); return;
  }
  $('#designbar').hidden = true;
  if (!U.nearFarm && U.tool === 'smart') { bar.hidden = true; return; }
  const seed = S.farm.seed;
  const tool = (k, label) => `<button class="tool ${U.tool === k ? 'on' : ''}" data-a="tool" data-v="${k}">${label}</button>`;
  bar.innerHTML = `<div class="chiprow tools">${tool('smart', `🖐️<small>${tr('Auto', 'تلقائي')}</small>`)}
    <button class="tool" data-a="openPanel" data-v="farm">${D.ITEMS[seed].icon}<small>${G.fmt(G.sys.farm.seedCost(seed))}🪙</small></button>
    ${tool('fert', `💩<small>${G.sys.inv.count('fertilizer')}</small>`)}${tool('sprinkler', `⛲<small>${G.sys.inv.count('sprinkler')}</small>`)}
    ${Object.entries(D.TREES).filter(([, t]) => S.level >= t.level).map(([k, t]) => tool('tree:' + k, `${D.ITEMS[k].icon}<small>${tr('tree', 'شجرة')} ${t.cost}</small>`)).join('')}
    ${tool('remove', `🗑️<small>${tr('Remove', 'إزالة')}</small>`)}</div>`;
  bar.hidden = false;
};

U.designBar = () => {
  const bar = $('#designbar'), R = G.scene.room;
  if (!G.S || G.S.player.scene !== 'room' || !R.design) { bar.hidden = true; return; }
  const sel = R.sel && G.S.home.rooms[G.S.player.room].items.find((i) => i.u === R.sel), g = R.ghost;
  let html;
  if (g) html = `<div class="hint">${N(D.FURN[g.id].n)} · ${tr('tap or drag to move', 'اضغط أو اسحب للتحريك')}</div><div class="chiprow">
      <button class="chip good" data-a="dPlace">✓ ${tr('Place', 'ثبّت')}</button><button class="chip" data-a="dRotate">↻ ${tr('Rotate', 'لف')}</button><button class="chip warn" data-a="dCancel">✕</button></div>`;
  else if (sel) html = `<div class="hint">${N(D.FURN[sel.id].n)} ${'★'.repeat(sel.q - 1)} · ${N(D.STYLES[sel.s].n)}</div><div class="chiprow">
      <button class="chip" data-a="dMove">✥ ${tr('Move', 'حرّك')}</button><button class="chip" data-a="dRotate">↻</button>
      <button class="chip" data-a="dStore">📦 ${tr('Store', 'خزّن')}</button><button class="chip" data-a="dStyle">🎨 ${tr('Style', 'ستايل')}</button>
      ${sel.q < 3 ? `<button class="chip" data-a="dUp">⬆ ${G.fmt(G.sys.home.upCost(sel))}</button>` : ''}
      <button class="chip warn" data-a="dSell">💰 ${G.fmt(G.sys.home.sellPrice(sel))}</button><button class="chip" data-a="dCancel">✕</button></div>`;
  else {
    const store = G.S.home.store;
    html = `<div class="hint">${tr('Tap furniture to select it, or place from storage', 'اضغط على قطعة لتحديدها، أو أضف من المخزن')}</div><div class="chiprow">
      <button class="chip good" data-a="openPanel" data-v="shop">🛒 ${tr('Buy furniture', 'اشترِ أثاث')}</button>
      ${store.map((p) => `<button class="piece" data-a="dPick" data-v="${p.u}"><img src="${U.thumb(p.id, p.s)}" alt=""><small>${N(D.FURN[p.id].n)}</small></button>`).join('')}</div>`;
  }
  bar.innerHTML = html; bar.hidden = false;
};

const thumbs = {};
U.thumb = (id, s) => {
  const def = D.FURN[id], key = id + s;
  if (thumbs[key]) return thumbs[key];
  if (def.layer === 'wall') {
    const cv = document.createElement('canvas'); cv.width = cv.height = 80; const c = cv.getContext('2d'), p = D.STYLES[s];
    c.fillStyle = p.wood;
    if (id === 'clock') { c.beginPath(); c.arc(40, 40, 28, 0, 7); c.fill(); c.fillStyle = '#fffaf0'; c.beginPath(); c.arc(40, 40, 21, 0, 7); c.fill(); c.strokeStyle = '#333'; c.lineWidth = 3; c.beginPath(); c.moveTo(40, 26); c.lineTo(40, 40); c.lineTo(50, 44); c.stroke(); }
    else if (id === 'door') { c.fillRect(22, 8, 36, 66); c.fillStyle = '#f4c542'; c.beginPath(); c.arc(49, 44, 3.5, 0, 7); c.fill(); }
    else if (id === 'shelf') { c.fillRect(8, 48, 64, 8); ['#d9808c', '#f0c34e', '#6fae52'].forEach((col, i) => { c.fillStyle = col; c.fillRect(16 + i * 18, 26, 13, 22); }); }
    else { c.fillRect(10, 14, 60, 52); c.fillStyle = '#a8ddf2'; c.fillRect(15, 19, 50, 42); c.fillStyle = id === 'painting' ? '#7a9a62' : p.wood; if (id === 'painting') { c.beginPath(); c.moveTo(15, 61); c.lineTo(34, 34); c.lineTo(65, 61); c.fill(); } else { c.fillRect(38, 19, 4, 42); c.fillRect(15, 38, 50, 4); c.fillStyle = p.fabric; c.fillRect(10, 14, 9, 52); c.fillRect(61, 14, 9, 52); } }
    return (thumbs[key] = cv.toDataURL());
  }
  return (thumbs[key] = G.art.furn(id, s, 0, 1).cv.toDataURL());
};

/* one click handler for every data-a button */
U.bind = () => {
  document.addEventListener('click', (e) => {
    const el = e.target.closest('[data-a]');
    if (!el || el.disabled) return;
    const fn = U.actions[el.dataset.a];
    if (!fn) return;
    G.sfx('tap');
    fn(el.dataset.v, el);
    G.sys.progress.check();
    U.render(); U.contextBar();
  });
  $('#sheet').addEventListener('pointerdown', (e) => { if (e.target.id === 'sheet') U.close(); });
};
Object.assign(U.actions, {
  close: () => U.close(),
  openPanel: (v) => { const [n, a] = v.split('|'); U.open(n, a); },
  tool: (v) => { U.tool = U.tool === v ? 'smart' : v; },
  goRoom: (v) => { U.close(); G.scene.room.enter(v); G.scene.resetView(); },
  design: () => G.scene.room.toggle(),
  reno: (v) => G.sys.home.renovate(v),
  dPlace: () => G.scene.room.confirm(), dRotate: () => G.scene.room.rotate(), dCancel: () => G.scene.room.cancel(),
  dMove: () => G.scene.room.move(), dPick: (v) => G.scene.room.pickStored(+v),
  dStore: () => { const R = G.scene.room; G.sys.home.store(G.S.player.room, R.sel); R.sel = null; },
  dStyle: () => G.sys.home.restyle(G.S.player.room, G.scene.room.sel),
  dUp: () => G.sys.home.upgrade(G.S.player.room, G.scene.room.sel),
  dSell: () => { const R = G.scene.room, u = R.sel; U.confirm(tr('Sell this piece?', 'تبيع هالقطعة؟'), () => { G.sys.home.sell(G.S.player.room, u); R.sel = null; U.designBar(); }); },
});
})();
