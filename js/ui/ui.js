/* HUD, sheets, dialogs and toasts. Panels register themselves in panels.js. */
(() => {
const D = G.data, U = G.ui, $ = (s) => document.querySelector(s), tr = G.tr, N = G.N;
U.$ = $;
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

/* ---------- going to bed ---------- */
U.sleep = () => {
  const fade = $('#fade'); fade.classList.add('on'); U.close();
  setTimeout(() => { G.sys.time.sleep(); fade.classList.remove('on'); G.scene.hero.stop(); G.scene.hero.say('🌞'); }, 700);
};

/* ---------- HUD ---------- */
let last = {};
const set = (sel, html) => { if (last[sel] !== html) { $(sel).innerHTML = html; last[sel] = html; } };
U.resetHud = () => { last = {}; };
U.hud = () => {
  const S = G.S, lv = S.level, a = D.XP[lv - 1], b = D.XP[lv] ?? a, city = S.player.scene === 'city';
  set('#h-money', `🪙 <b>${G.fmt(S.money)}</b>`);
  set('#h-level', `<b>⭐ ${lv}</b><i><s style="width:${b > a ? G.clamp((S.xp - a) / (b - a) * 100, 0, 100) : 100}%"></s></i>`);
  const h = Math.floor(S.min / 60), m = Math.floor(S.min % 60 / 10) * 10;
  const icon = { sun: S.min >= 18.5 * 60 ? '🌙' : '☀️', cloud: '⛅', rain: '🌧️', snow: '❄️' }[S.weather];
  set('#h-time', `${icon} <b>${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}</b><small>${tr('Day', 'يوم')} ${S.day} · ${N(D.SEASONS[G.sys.farm.season()])}</small>`);
  const qs = G.sys.progress.open(), q = qs.find((x) => G.sys.progress.ready(x)) || qs[0];
  set('#h-quest', q ? `<span>${G.sys.progress.ready(q) ? '🎁' : '🎯'} ${tr(q[6], q[7])}</span><b>${Math.min(G.sys.progress.val(q[2]), q[3])}/${q[3]}</b>` : '🏆');
  const jobs = S.jobs.filter((j) => j.left <= 0).length, ready = qs.filter((x) => G.sys.progress.ready(x)).length;
  set('#n-badge', ready ? String(ready) : '');
  set('#c-badge', jobs ? String(jobs) : '');
  set('#b-city', city ? `<span>🏡</span><b>${tr('Home', 'البيت')}</b>` : `<span>🏙️</span><b>${tr('City', 'المدينة')}</b>`);
  $('#views').hidden = city || G.scene.room.design || !!G.scene.world.tool;
  $('#b-decor').hidden = city;
  $('#b-decor').classList.toggle('on', G.scene.room.design);
};

/* ---------- the tray above the dock: farm tools or decorating ---------- */
const seedRow = () => {
  const F = G.sys.farm, S = G.S;
  return `<div class="chiprow seeds">${Object.entries(D.CROPS).sort((a, b) => a[1].level - b[1].level).map(([id, c]) => {
    const lock = S.level < c.level, off = !c.seasons.includes(F.season()), have = S.farm.premium ? 0 : F.seeds(id);
    const sub = lock ? `🔒${c.level}` : off ? tr('season', 'مو موسمه') : have ? `×${have}` : `${F.seedCost(id)}🪙`;
    return `<button class="seedbtn ${S.farm.seed === id ? 'on' : ''}" data-a="sow" data-v="${id}" ${lock || off ? 'disabled' : ''}><span>${D.ITEMS[id].icon}</span><b>${N(D.ITEMS[id].n)}</b><small>${sub}</small></button>`;
  }).join('')}<button class="seedbtn more" data-a="openPanel" data-v="farm|seeds"><span>➕</span><b>${tr('Buy', 'شراء')}</b><small>${tr('seeds', 'بذور')}</small></button></div>`;
};
const farmTray = () => {
  const S = G.S, tool = G.scene.world.tool;
  const b = (k, icon, label) => `<button class="tool ${tool === k ? 'on' : ''}" data-a="tool" data-v="${k}"><span>${icon}</span><small>${label}</small></button>`;
  const hints = { plant: ['Tap or drag over soil to sow', 'اضغط أو اسحب فوق التربة عشان تزرع'], water: ['Drag over crops to water', 'اسحب فوق الزرع عشان تسقي'], harvest: ['Drag over ripe crops to harvest', 'اسحب فوق المحصول عشان تحصد'], fert: ['Drag over growing crops', 'اسحب فوق الزرع اللي يكبر'], sprinkler: ['Tap an empty plot', 'اضغط على حوض فاضي'], remove: ['Drag to clear plots', 'اسحب عشان تشيل'] };
  const hint = hints[tool] || ['Tap a plot to plant a tree', 'اضغط على حوض عشان تغرس شجرة'];
  return `<div class="hint">${N(hint)}</div>${tool === 'plant' ? seedRow() : ''}<div class="chiprow tools">
    <button class="tool close" data-a="toolOff"><span>✓</span><small>${tr('Done', 'تم')}</small></button>
    ${b('plant', '🌱', tr('Sow', 'ازرع'))}${b('water', '💧', tr('Water', 'اسقِ'))}${b('harvest', '🧺', tr('Reap', 'احصد'))}${b('fert', '💩', `×${G.sys.inv.count('fertilizer')}`)}${b('sprinkler', '⛲', `×${G.sys.inv.count('sprinkler')}`)}
    ${Object.entries(D.TREES).filter(([, t]) => S.level >= t.level).map(([k, t]) => b('tree:' + k, D.ITEMS[k].icon, `${t.cost}🪙`)).join('')}
    ${b('remove', '🗑️', tr('Remove', 'إزالة'))}</div>`;
};
const designTray = () => {
  const R = G.scene.room;
  if (R.ghost) return `<div class="hint">${N(D.FURN[R.ghost.id].n)} · ${tr('drag it into place', 'اسحبها لمكانها')}</div><div class="chiprow center">
      <button class="chip good big" data-a="dPlace">✓ ${tr('Place', 'ثبّت')}</button><button class="chip big" data-a="dRotate">↻ ${tr('Turn', 'لف')}</button><button class="chip warn big" data-a="dCancel">✕</button></div>`;
  return `<div class="hint">${tr('Tap furniture to change it', 'اضغط على أي قطعة عشان تغيرها')}</div><div class="chiprow">
      <button class="piece shop" data-a="openPanel" data-v="shop"><span>🛒</span><small>${tr('Buy', 'اشترِ')}</small></button>
      <button class="piece shop" data-a="openPanel" data-v="home|paint"><span>🎨</span><small>${tr('Walls', 'الجدران')}</small></button>
      <button class="piece shop" data-a="openPanel" data-v="home|rooms"><span>🚪</span><small>${tr('Rooms', 'الغرف')}</small></button>
      ${G.S.home.store.map((p) => `<button class="piece" data-a="dPick" data-v="${p.u}"><img src="${U.thumb(p.id, p.s)}" alt=""><small>${N(D.FURN[p.id].n)}</small></button>`).join('')}
      <button class="piece shop done" data-a="design"><span>✓</span><small>${tr('Done', 'تم')}</small></button></div>`;
};
let trayHtml = '';
U.tray = () => {
  const el = $('#tray'); if (!G.S || !el) return;
  const city = G.S.player.scene === 'city';
  const html = city ? '' : G.scene.room.design ? designTray() : G.scene.world.tool ? farmTray() : '';
  if (html !== trayHtml) {
    const scroll = [...el.querySelectorAll('.chiprow')].map((r) => r.scrollLeft);
    el.innerHTML = trayHtml = html;
    el.querySelectorAll('.chiprow').forEach((r, i) => { r.scrollLeft = scroll[i] || 0; });
  }
  el.hidden = !html;
};

/* ---------- the little menu that floats over a piece of furniture ---------- */
let wheelAt = null;
U.wheel = (data) => {
  const el = $('#wheel'); if (!el) return;
  wheelAt = data;
  if (!data) { el.hidden = true; el.innerHTML = ''; return; }
  el.innerHTML = '';
  const title = document.createElement('b'); title.textContent = data.title;
  const row = document.createElement('div');
  for (const [icon, label, fn, cls] of data.buttons) {
    const b = document.createElement('button'); b.className = cls || '';
    b.innerHTML = `<span>${icon}</span><small></small>`; b.lastChild.textContent = label;
    b.onclick = () => { G.sfx('tap'); fn(); G.sys.progress.check(); U.tray(); };
    row.appendChild(b);
  }
  el.append(title, row); el.hidden = false; U.placeWheel();
};
U.placeWheel = () => {
  if (!wheelAt) return;
  const el = $('#wheel'), [x, y] = G.scene.toScreen(wheelAt.wx, wheelAt.wy), w = el.offsetWidth, h = el.offsetHeight;
  el.style.left = `${G.clamp(x - w / 2, 6, window.innerWidth - w - 6)}px`;
  el.style.top = `${G.clamp(y - h - 14, 70, window.innerHeight - h - 110)}px`;
};

/* harvested goods hop into the barn button */
U.fly = (icon, x, y, n = 1) => {
  const bag = $('#b-bag'); if (!bag || !bag.animate) return;
  const r = bag.getBoundingClientRect(), tx = r.left + r.width / 2, ty = r.top + r.height / 2;
  for (let i = 0; i < n; i++) {
    const el = document.createElement('i'); el.className = 'fly'; el.textContent = icon; document.body.appendChild(el);
    const mx = x + G.rand(-50, 50), my = y - G.rand(40, 90);
    el.animate([{ transform: `translate(${x}px,${y}px) scale(.5)` }, { transform: `translate(${mx}px,${my}px) scale(1.35)`, offset: 0.35 }, { transform: `translate(${tx}px,${ty}px) scale(.8)` }], { duration: 750 + i * 110, easing: 'ease-in-out', fill: 'both' })
      .onfinish = () => { el.remove(); bag.animate([{ transform: 'scale(1.18)' }, { transform: 'scale(1)' }], { duration: 220 }); };
  }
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
    U.render(); U.tray();
  });
  $('#sheet').addEventListener('pointerdown', (e) => { if (e.target.id === 'sheet') U.close(); });
};
Object.assign(U.actions, {
  close: () => U.close(),
  openPanel: (v) => { const [n, a] = v.split('|'); if (a && ['farm', 'home'].includes(n)) U.tab[n] = a; U.wheel(null); U.open(n, ['farm', 'home'].includes(n) ? undefined : a); },
  tool: (v) => { const W = G.scene.world; W.pending = null; W.setTool(W.tool === v ? null : v); },
  toolOff: () => G.scene.world.setTool(null),
  sow: (v) => G.scene.world.pickSeed(v),
  design: () => G.scene.room.toggle(),
  city: () => (G.S.player.scene === 'city' ? G.scene.goWorld() : G.scene.goCity()),
  view: (v) => (v === 'farm' ? G.scene.focusFarm() : G.scene.focusHouse()),
  reno: (v) => G.sys.home.renovate(v),
  dPlace: () => G.scene.room.confirm(), dRotate: () => G.scene.room.rotate(), dCancel: () => G.scene.room.cancel(),
  dPick: (v) => G.scene.room.pickStored(+v),
});
})();
