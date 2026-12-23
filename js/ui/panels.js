/* Every sheet in the game. Each panel returns HTML; buttons call U.actions. */
(() => {
const D = G.data, U = G.ui, tr = G.tr, N = G.N, inv = G.sys.inv, btn = U.btn, coin = U.coin;
const P = U.panels, A = U.actions;
const card = (icon, title, sub, actions = '', cls = '') => `<div class="card ${cls}"><div class="ic">${icon}</div><div class="info"><b>${title}</b><small>${sub}</small></div><div class="acts">${actions}</div></div>`;
const stars = (q) => (q > 1 ? `<em class="q${q}">${'★'.repeat(q - 1)}</em>` : '');
const need = (lv) => `🔒 ${tr('Level', 'مستوى')} ${lv}`;
const empty = (t) => `<p class="empty">${t}</p>`;
const bar = (v) => `<i class="bar"><s style="width:${G.clamp(v * 100, 0, 100)}%"></s></i>`;
const itemName = (id) => `${D.ITEMS[id].icon} ${N(D.ITEMS[id].n)}`;
const clock = (m) => (m >= 60 ? `${Math.floor(m / 60)}${tr('h', 'س')} ${Math.round(m % 60) || ''}${m % 60 ? tr('m', 'د') : ''}` : `${Math.ceil(m)}${tr('m', 'د')}`);

/* ---------- inventory & market ---------- */
const GROUPS = [['all', ['All', 'الكل'], null], ['farm', ['Farm', 'المزرعة'], ['crop', 'fruit', 'animal']], ['food', ['Food', 'الأكل'], ['meal', 'bakery', 'dessert', 'coffee', 'juice']], ['mat', ['Materials', 'المواد'], ['supply', 'material', 'craft', 'equip']]];
P.bag = {
  title: ['Inventory', 'المخزون'],
  render() {
    const tabs = U.tabs('bag', GROUPS.map(([k, n]) => [k, N(n)]));
    const cats = GROUPS.find((g) => g[0] === U.tab.bag)[2];
    const rows = Object.entries(G.S.inv).filter(([k]) => !cats || cats.includes(D.ITEMS[inv.idOf(k)].cat))
      .map(([k, n]) => { const id = inv.idOf(k), it = D.ITEMS[id]; return card(it.icon, `${N(it.n)} ×${n} ${stars(inv.qOf(k))}`, `${coin(inv.price(k))} ${tr('each', 'للحبة')}${inv.boost(id) > 1 ? ' 🔥' : ''}`, btn(tr('Sell 1', 'بع 1'), 'sell', `${k}|1`, { cls: 'ghost' }) + btn(tr('All', 'الكل'), 'sell', `${k}|999`)); }).join('');
    return `<div class="summary"><span>📦 ${inv.used()} / ${inv.cap()}</span><span>${tr('Value', 'القيمة')} ${coin(inv.value())}</span>${G.S.bagLv < 5 ? btn(`⬆ ${tr('Space', 'وسّع')} ${G.fmt(G.sys.bank.bagCost())}`, 'bagUp', '', { cls: 'small' }) : ''}</div>${tabs}${rows || empty(tr('Nothing here yet. Harvest something!', 'ما فيه شي. روح احصد!'))}`;
  },
};
A.sell = (v) => { const [k, n] = v.split('|'); inv.sell(k, +n); };
A.bagUp = () => G.sys.bank.upgradeBag();
const supplies = () => Object.entries(D.ITEMS).filter(([, it]) => it.buy).map(([id, it]) => card(it.icon, N(it.n), `${coin(it.buy)} · ${tr('you have', 'عندك')} ${inv.count(id)}`, btn('+1', 'supply', `${id}|1`, { cls: 'ghost' }) + btn('+5', 'supply', `${id}|5`))).join('');
A.supply = (v) => { const [id, n] = v.split('|'); G.sys.bank.buySupply(id, +n); };
P.market = {
  title: ['Market stall', 'بسطة السوق'],
  render() {
    const t = U.tabs('market', [['sell', tr('Sell', 'بيع')], ['buy', tr('Supplies', 'مواد')]]);
    if (U.tab.market === 'buy') return t + supplies();
    const list = Object.entries(G.S.inv).filter(([k]) => !['supply', 'equip'].includes(D.ITEMS[inv.idOf(k)].cat));
    const total = list.reduce((a, [k, n]) => a + inv.price(k) * n, 0);
    return t + (list.length ? `<div class="summary"><span>${tr('Everything', 'الكل')}: ${coin(total)}</span></div>` : '') + (list.map(([k, n]) => card(D.ITEMS[inv.idOf(k)].icon, `${N(D.ITEMS[inv.idOf(k)].n)} ×${n} ${stars(inv.qOf(k))}`, coin(inv.price(k) * n), btn(tr('Sell', 'بع'), 'sell', `${k}|999`))).join('') || empty(tr('You have nothing to sell yet.', 'ما عندك شي للبيع.')));
  },
};

/* ---------- shopping ---------- */
P.shop = {
  title: ['Shopping', 'التسوق'],
  render() {
    const t = U.tabs('shop', [['furn', tr('Furniture', 'أثاث')], ['sup', tr('Supplies', 'مواد')], ['veh', tr('Vehicles', 'مركبات')]]);
    if (U.tab.shop === 'sup') return t + supplies();
    if (U.tab.shop === 'veh') return t + Object.entries(D.VEHICLES).map(([id, v]) => {
      const own = G.S.vehicles.includes(id), lock = !own && G.S.level < v.level;
      return card(v.icon, N(v.n), lock ? need(v.level) : `${tr('Speed', 'السرعة')} ×${v.speed}${own ? '' : ' · ' + coin(v.cost)}`, btn(own ? (G.S.vehicle === id ? tr('Riding ✓', 'راكبها ✓') : tr('Ride', 'اركب')) : tr('Buy', 'اشترِ'), 'vehicle', id, { off: lock }));
    }).join('');
    U.tab.fcat ||= 'seat'; U.tab.fstyle ||= 'classic';
    const style = U.tab.fstyle;
    const styles = Object.entries(D.STYLES).map(([k, s]) => `<button class="chip ${style === k ? 'on' : ''}" data-a="tab" data-v="fstyle|${k}">${N(s.n)}${G.S.level < s.level ? ' 🔒' + s.level : ''}</button>`).join('');
    const cats = Object.entries(D.FCATS).map(([k, n]) => `<button class="chip ${U.tab.fcat === k ? 'on' : ''}" data-a="tab" data-v="fcat|${k}">${N(n)}</button>`).join('');
    const items = Object.entries(D.FURN).filter(([, f]) => f.cat === U.tab.fcat).map(([id, f]) => {
      const lv = Math.max(f.level, D.STYLES[style].level), lock = G.S.level < lv, have = G.S.home.store.filter((p) => p.id === id).length;
      return `<div class="tile ${lock ? 'locked' : ''}"><img src="${U.thumb(id, style)}" alt=""><b>${N(f.n)}</b><small>${f.size[0]}×${f.size[1]}${have ? ` · 📦${have}` : ''}</small>${btn(lock ? need(lv) : `${G.fmt(G.sys.home.price(id, style))} 🪙`, 'buyF', `${id}|${style}`, { off: lock })}</div>`;
    }).join('');
    return `${t}<div class="chiprow">${styles}</div><div class="chiprow">${cats}</div><div class="grid">${items}</div><p class="empty">${tr('Bought pieces wait in storage. Enter the house and tap Design to place them.', 'القطع تنحفظ في المخزن. ادخل البيت واضغط «تأثيث» عشان ترتبها.')}</p>`;
  },
};
A.buyF = (v) => { const [id, s] = v.split('|'); if (G.sys.home.buy(id, s)) { U.toast(tr('Added to furniture storage 📦', 'انضافت لمخزن الأثاث 📦'), 'good'); U.designBar(); } };
A.vehicle = (v) => G.sys.bank.vehicle(v);

/* ---------- farm ---------- */
const F = G.sys.farm;
const seedGrid = (anySeason) => `<div class="grid">${Object.entries(D.CROPS).map(([id, c]) => {
  const lock = G.S.level < c.level, off = !anySeason && !c.seasons.includes(F.season());
  return `<button class="tile seed ${G.S.farm.seed === id ? 'on' : ''}" data-a="seed" data-v="${id}" ${lock || off ? 'disabled' : ''}><span>${D.ITEMS[id].icon}</span><b>${N(D.ITEMS[id].n)}</b><small>${lock ? need(c.level) : off ? tr('Out of season', 'مو موسمه') : `${F.seedCost(id)}→${D.ITEMS[id].price * c.yield} 🪙`}</small><small>${c.hours}${tr('h', 'س')}${c.regrow ? ' · ↻' : ''}</small></button>`;
}).join('')}</div>`;
P.farm = {
  title: ['Farm', 'المزرعة'],
  render() {
    const plots = Object.values(G.S.farm.plots), planted = plots.filter((p) => p.c);
    const t = U.tabs('farm', [['work', tr('Work', 'الشغل')], ['seeds', tr('Seeds', 'البذور')], ['land', tr('Land', 'الأرض')]]);
    if (U.tab.farm === 'seeds') return t + `<div class="summary">${btn(G.S.farm.premium ? tr('Premium seeds ON (2× price, better quality)', 'البذور الممتازة شغالة (ضعف السعر وجودة أعلى)') : tr('Use premium seeds', 'استخدم بذور ممتازة'), 'premium', '', { cls: 'small ' + (G.S.farm.premium ? '' : 'ghost'), off: G.S.level < 4 })}${G.S.level < 4 ? need(4) : ''}</div>` + seedGrid();
    if (U.tab.farm === 'land') return t + D.PARCELS.map((p, i) => {
      const own = G.S.farm.parcels.includes(i), lock = G.S.level < p.level;
      return card(own ? '🌾' : '🔒', `${tr('Field', 'أرض')} ${i + 1} · ${p.rect[2]}×${p.rect[3]}`, own ? tr('Yours', 'ملكك') : lock ? need(p.level) : coin(p.cost), own ? '' : btn(tr('Buy', 'اشترِ'), 'parcel', i, { off: lock }));
    }).join('');
    return t + `<div class="summary"><span>🌱 ${planted.length}</span><span>✅ ${planted.filter((p) => p.ready).length}</span><span>💧 ${planted.filter((p) => !p.w && !p.ready && !F.wet()).length}</span></div>
      <p class="hint">${tr('Your seed', 'بذرتك')}: <b>${itemName(G.S.farm.seed)}</b> (${F.seedCost(G.S.farm.seed)} 🪙)</p>
      <div class="bigbtns">${btn(`🌱 ${tr('Plant all', 'ازرع الكل')}`, 'bulk', 'plant')}${btn(`💧 ${tr('Water all', 'اسقِ الكل')}`, 'bulk', 'water')}${btn(`🧺 ${tr('Harvest all', 'احصد الكل')}`, 'bulk', 'harvest')}${btn(`⛏️ ${tr('Clear land', 'نظّف الأرض')}`, 'bulk', 'clear')}${btn(`🏡 ${tr('Greenhouse', 'البيت المحمي')}`, 'openPanel', 'greenhouse', { cls: 'ghost' })}${btn(`🚶 ${tr('Go to farm', 'روح للمزرعة')}`, 'gofarm', '', { cls: 'ghost' })}</div>`;
  },
};
A.seed = (v) => { G.S.farm.seed = v; U.tool = 'smart'; };
A.premium = () => { G.S.farm.premium = !G.S.farm.premium; };
A.parcel = (v) => F.buyParcel(+v);
const toWorld = () => { if (G.S.player.scene === 'room') U.leaveHouse(); };
A.bulk = (v) => { U.close(); toWorld(); G.scene.world.bulk(v); };
A.gofarm = () => { U.close(); toWorld(); G.scene.hero.task({ x: 10.5, y: 12.5 }, true); };
P.land = {
  title: ['New land', 'أرض جديدة'],
  render(i) {
    const p = D.PARCELS[i], own = G.S.farm.parcels.includes(+i), lock = G.S.level < p.level;
    return card('🗺️', `${p.rect[2]}×${p.rect[3]} ${tr('tiles', 'مربع')}`, own ? tr('Yours now! Clear it and plant.', 'صارت لك! نظفها وازرع.') : lock ? need(p.level) : coin(p.cost), own ? btn(tr('Done', 'تم'), 'close') : btn(tr('Buy', 'اشترِ'), 'parcel', i, { off: lock }));
  },
};
P.greenhouse = {
  title: ['Greenhouse', 'البيت المحمي'],
  render() {
    const g = G.S.farm.gh;
    if (!g.built) return card('🪴', N(['Greenhouse', 'البيت المحمي']), `${tr('12 beds, any season, no watering, 25% faster', '12 حوض، كل المواسم، بدون سقي، أسرع 25%')}<br>${G.S.level < 4 ? need(4) : coin(3000)}`, btn(tr('Build', 'ابنِ'), 'ghBuild', '', { off: G.S.level < 4 }));
    const slots = g.slots.map((p) => `<div class="slot ${p?.ready ? 'ready' : ''}">${p ? `<span>${D.ITEMS[p.c].icon}</span>${bar(p.p / p.hours)}` : '<span class="soil">＋</span>'}</div>`).join('');
    return `<div class="slots">${slots}</div><p class="hint">${tr('Seed', 'البذرة')}: <b>${itemName(G.S.farm.seed)}</b> · ${F.seedCost(G.S.farm.seed)} 🪙</p><div class="bigbtns">${btn(`🌱 ${tr('Plant empty beds', 'ازرع الأحواض الفاضية')}`, 'ghPlant')}${btn(`🧺 ${tr('Harvest', 'احصد')}`, 'ghHarvest')}</div>${seedGrid(true)}`;
  },
};
A.ghBuild = () => F.ghBuild(); A.ghPlant = () => F.ghPlant(); A.ghHarvest = () => F.ghHarvest();

P.pen = {
  title: (id) => D.PENS[id].n,
  render(id) {
    const pen = G.S.pens[id], def = D.PENS[id], S = G.S, cap = G.sys.pens.cap(id);
    if (!pen.lv) return card('🔨', N(def.n), S.level < def.level ? need(def.level) : coin(def.build), btn(tr('Build', 'ابنِ'), 'penBuild', id, { off: S.level < def.level }));
    const list = pen.animals.map((a) => { const d = D.ANIMALS[a.type]; return card(d.icon, N(d.n), `${'💚'.repeat(Math.ceil(a.happy / 2)) || '🤍'} · ${a.ready ? tr('ready to collect', 'جاهز للجمع') : a.type === 'bee' ? tr('making honey', 'يسوون عسل') : a.fed ? tr('fed, produces tomorrow', 'شبعان، ينتج بكرة') : tr('hungry', 'جوعان')}`, `<span class="big-ic">${a.ready ? D.ITEMS[d.product].icon : ''}</span>`); }).join('');
    const buy = Object.entries(D.ANIMALS).filter(([, a]) => a.home === id).map(([k, a]) => card(a.icon, `${tr('New', 'جديد')}: ${N(a.n)}`, `${coin(a.cost)} → ${itemName(a.product)}`, btn(tr('Buy', 'اشترِ'), 'animal', k, { off: pen.animals.length >= cap }))).join('');
    const up = pen.lv < 2 ? card('⬆️', tr('Expand', 'توسعة'), `${def.cap[1]} ${tr('places', 'أماكن')} · ${S.level < def.level + 2 ? need(def.level + 2) : coin(def.up)}`, btn(tr('Upgrade', 'طوّر'), 'penBuild', id, { off: S.level < def.level + 2 })) : '';
    return `<div class="summary"><span>${pen.animals.length}/${cap}</span><span>🌰 ${tr('Feed', 'علف')}: ${inv.count('feed')}</span></div><div class="bigbtns">${id !== 'apiary' ? btn(`🌰 ${tr('Feed all', 'علّف الكل')}`, 'feed', id) + btn(`🤲 ${tr('Pet all', 'دلّع الكل')}`, 'pet', id) : ''}${btn(`🧺 ${tr('Collect', 'اجمع')}`, 'collect', id)}${id !== 'apiary' ? btn(`${tr('Buy feed ×5', 'اشترِ علف ×5')} (50)`, 'supply', 'feed|5', { cls: 'ghost' }) : ''}</div>${list}${buy}${up}`;
  },
};
A.penBuild = (v) => G.sys.pens.build(v); A.animal = (v) => G.sys.pens.buy(v); A.feed = (v) => G.sys.pens.feed(v); A.pet = (v) => G.sys.pens.pet(v); A.collect = (v) => G.sys.pens.collect(v);

/* ---------- cooking & crafting ---------- */
const prod = G.sys.prod;
const cookView = (bench, station) => {
  const jobs = G.S.jobs.filter((j) => (j.st === 'bench') === bench);
  const done = jobs.filter((j) => j.left <= 0).length;
  const jl = jobs.map((j) => `<div class="job"><span>${D.ITEMS[j.out].icon}</span><div>${N(D.ITEMS[j.out].n)}${bar(1 - j.left / j.total)}</div><small>${j.left > 0 ? clock(j.left) : '✅'}</small></div>`).join('');
  const sts = Object.keys(D.STATIONS).filter((s) => s !== 'bench');
  U.tab.station = station || U.tab.station || 'all';
  const chips = bench ? '' : `<div class="chiprow">${['all', ...sts].map((s) => `<button class="chip ${U.tab.station === s ? 'on' : ''}" data-a="station" data-v="${s}">${s === 'all' ? tr('All', 'الكل') : `${N(D.STATIONS[s])} (${G.sys.home.stationCount(s)})`}</button>`).join('')}</div>`;
  const recipes = D.RECIPES.filter((r) => (r.station === 'bench') === bench && (bench || U.tab.station === 'all' || r.station === U.tab.station))
    .sort((a, b) => a.level - b.level)
    .map((r) => {
      const it = D.ITEMS[r.out], why = prod.why(r);
      const ing = Object.entries(r.need).map(([id, q]) => `<span class="ing ${inv.count(id) >= q ? 'ok' : 'no'}">${D.ITEMS[id].icon} ${inv.count(id)}/${q}</span>`).join('');
      return card(it.icon, `${N(it.n)}${r.qty > 1 ? ' ×' + r.qty : ''}`, `${ing}<br>⏱ ${clock(prod.mins(r))} · ${coin(it.price)}${bench ? '' : ' · ' + N(D.STATIONS[r.station])}`, why ? `<span class="why">${why}</span>` : btn(bench ? tr('Craft', 'اصنع') : tr('Cook', 'اطبخ'), 'make', r.out), G.S.level < r.level ? 'locked' : '');
    }).join('');
  return `${jl ? `<div class="jobs">${jl}${done ? btn(`🧺 ${tr('Collect', 'استلم')} (${done})`, 'take') : ''}</div>` : ''}${chips}${recipes}`;
};
P.cook = {
  title: ['Kitchen', 'المطبخ'], live: true,
  render(st) {
    if (st && U.cur.arg) { U.tab.station = st; U.cur.arg = null; }
    return `<div class="summary">${G.S.home.pro ? `<span>👨‍🍳 ${tr('Pro kitchen', 'مطبخ احترافي')}</span>` : btn(G.S.level < 5 ? `${tr('Pro kitchen', 'المطبخ الاحترافي')} ${need(5)}` : `⬆ ${tr('Pro kitchen', 'مطبخ احترافي')} 3,500`, 'pro', '', { cls: 'small', off: G.S.level < 5 })}${btn(tr('Buy ingredients', 'اشترِ مكونات'), 'openPanel', 'market', { cls: 'small ghost' })}</div>` + cookView(false);
  },
};
P.craft = { title: ['Workbench', 'طاولة النجارة'], live: true, render: () => cookView(true) };
A.station = (v) => { U.tab.station = v; };
A.make = (v) => prod.start(v); A.take = () => prod.collect(); A.pro = () => G.sys.home.proKitchen();

/* ---------- house ---------- */
P.home = {
  title: ['House design', 'تصميم البيت'],
  render() {
    const S = G.S, t = U.tabs('home', [['rooms', tr('Rooms', 'الغرف')], ['paint', tr('Walls & floor', 'جدران وأرض')], ['store', tr('Storage', 'المخزن')]]);
    const head = `<div class="summary"><span>🏠 ${tr('Comfort', 'الراحة')} ${G.sys.home.comfort()}</span><small>${tr('More comfort = daily bonus XP', 'راحة أكثر = خبرة يومية زيادة')}</small></div>${t}`;
    if (U.tab.home === 'paint') {
      const id = S.player.scene === 'room' ? S.player.room : (U.tab.proom ||= 'living'), rm = S.home.rooms[id];
      const pick = `<div class="chiprow">${Object.entries(D.ROOMS).filter(([k]) => S.home.rooms[k].owned).map(([k, r]) => `<button class="chip ${k === id ? 'on' : ''}" data-a="paintRoom" data-v="${k}">${N(r.n)}</button>`).join('')}</div>`;
      const sw = (list, kind) => `<div class="grid">${list.map((w, i) => `<button class="tile swatch ${rm[kind] === i ? 'on' : ''}" data-a="paint" data-v="${id}|${kind}|${i}"><span style="background:linear-gradient(135deg,${w.c} 50%,${w.c2} 50%)"></span><b>${N(w.n)}</b><small>${w.cost ? G.fmt(w.cost) + ' 🪙' : tr('Free', 'مجاني')}</small></button>`).join('')}</div>`;
      return head + pick + `<h3>${tr('Walls', 'الجدران')}</h3>${sw(D.WALLS, 'wall')}<h3>${tr('Floor', 'الأرضية')}</h3>${sw(D.FLOORS, 'floor')}`;
    }
    if (U.tab.home === 'store') return head + (S.home.store.map((p) => card(`<img src="${U.thumb(p.id, p.s)}" alt="">`, `${N(D.FURN[p.id].n)} ${stars(p.q)}`, N(D.STYLES[p.s].n), btn(`${tr('Sell', 'بع')} ${G.fmt(G.sys.home.sellPrice(p))}`, 'sellStored', p.u, { cls: 'ghost' }))).join('') || empty(tr('Storage is empty.', 'المخزن فاضي.'))) + btn(`🛒 ${tr('Furniture store', 'محل الأثاث')}`, 'openPanel', 'shop');
    return head + Object.entries(D.ROOMS).map(([id, r]) => {
      const rm = S.home.rooms[id], lock = !rm.owned && S.level < r.level;
      const sub = rm.owned ? (rm.reno ? tr('Ready', 'جاهزة') : tr('Old and worn', 'قديمة ومتهالكة')) + ` · ${rm.items.length} ${tr('pieces', 'قطع')}` : lock ? need(r.level) : coin(r.cost);
      const acts = !rm.owned ? btn(tr('Add room', 'أضفها'), 'addRoom', id, { off: lock }) : (rm.reno ? '' : btn(`🔨 ${G.fmt(r.cost)}`, 'reno', id)) + btn(tr('Enter', 'ادخل'), 'enter', id, { cls: 'ghost' });
      return card(rm.owned ? (rm.reno ? '🏠' : '🏚️') : '➕', N(r.n), sub, acts);
    }).join('') + card('👨‍🍳', tr('Professional kitchen', 'المطبخ الاحترافي'), S.home.pro ? tr('Installed: 40% faster, new recipes', 'تم: أسرع 40% ووصفات جديدة') : S.level < 5 ? need(5) : coin(3500), S.home.pro ? '' : btn(tr('Upgrade', 'طوّر'), 'pro', '', { off: S.level < 5 }));
  },
};
A.paintRoom = (v) => { U.tab.proom = v; if (G.S.player.scene === 'room') G.scene.room.enter(v); };
A.paint = (v) => { const [r, k, i] = v.split('|'); G.sys.home.paint(r, k, +i); };
A.addRoom = (v) => G.sys.home.buyRoom(v);
A.enter = (v) => U.enterHouse(v);
A.sellStored = (v) => G.sys.home.sell(null, +v);

/* ---------- businesses ---------- */
const biz = G.sys.biz;
P.business = {
  title: ['Business', 'المشاريع'],
  render() {
    const S = G.S, total = Object.values(S.shops).reduce((a, s) => a + s.rev, 0);
    return `<div class="summary"><span>${tr('Shops', 'المحلات')} ${Object.values(S.shops).filter((s) => s.owned).length}/10</span><span>${tr('Total sales', 'مجموع المبيعات')} ${coin(total)}</span></div>
      <div class="bigbtns">${btn(`👥 ${tr('Employees', 'الموظفين')}`, 'openPanel', 'staff', { cls: 'ghost' })}${btn(`📊 ${tr('Income reports', 'التقارير')}`, 'openPanel', 'bank', { cls: 'ghost' })}${Object.values(S.shops).some((s) => s.reno) ? btn(`🚚 ${tr('Restock all shops', 'عبّي كل المحلات')}`, 'restock') : ''}</div>`
      + Object.entries(D.SHOPS).map(([id, d]) => {
        const s = S.shops[id], lock = !s.owned && S.level < d.level;
        const sub = !s.owned ? (lock ? need(d.level) : coin(d.price)) : !s.reno ? tr('Needs renovation', 'يبي ترميم') : `${tr('Lv', 'م')} ${s.lv} · ⭐ ${Math.round(s.rep)} · ${biz.staffOn(id, 'cashier') ? tr('open', 'شغال') : tr('no cashier', 'بدون كاشير')}${biz.empty(id) ? ' · ⚠️ ' + tr('empty shelves', 'الرف فاضي') : ''}`;
        return card(d.icon, N(d.n), sub, btn(s.owned ? tr('Manage', 'إدارة') : tr('View', 'شوف'), 'openPanel', `shop_|${id}`, { cls: lock ? 'ghost' : '' }));
      }).join('');
  },
};
P.shop_ = {
  title: (id) => D.SHOPS[id].n, live: true,
  render(id) {
    const S = G.S, d = D.SHOPS[id], s = S.shops[id];
    const perDay = Math.round(biz.traffic(id));
    const info = `<div class="stats"><div><b>${perDay}</b><small>${tr('customers/day', 'زبون باليوم')}</small></div><div><b>⭐${Math.round(s.rep)}</b><small>${tr('reputation', 'السمعة')}</small></div><div><b>${G.fmt(d.upkeep)}</b><small>${tr('daily cost', 'تكلفة يومية')}</small></div><div><b>${G.fmt(s.rev)}</b><small>${tr('total sales', 'المبيعات')}</small></div></div>`;
    const go = btn(`🚶 ${tr('Visit', 'زُر المحل')}`, 'goShop', id, { cls: 'ghost' });
    if (!s.owned) return info + card(d.icon, tr('For sale', 'للبيع'), `${coin(d.price)} + ${tr('renovation', 'ترميم')} ${coin(d.renov)}${S.level < d.level ? '<br>' + need(d.level) : ''}`, btn(tr('Buy', 'اشترِ'), 'bizBuy', id, { off: S.level < d.level })) + go;
    if (!s.reno) return info + card('🔨', tr('Renovate to open', 'رمّم عشان تفتح'), coin(d.renov), btn(tr('Renovate', 'رمّم'), 'bizReno', id)) + go;
    const cash = biz.staffOn(id, 'cashier'), mgr = biz.staffOn(id, 'manager');
    const shelf = Object.entries(s.stock).map(([k, n]) => card(D.ITEMS[inv.idOf(k)].icon, `${N(D.ITEMS[inv.idOf(k)].n)} ×${n} ${stars(inv.qOf(k))}`, `${tr('sells at', 'ينباع بـ')} ${coin(biz.shelfPrice(k))}`, btn(tr('Take back', 'رجّع'), 'unstock', `${id}|${k}`, { cls: 'ghost' }))).join('');
    const addable = Object.entries(S.inv).filter(([k]) => biz.accepts(id, inv.idOf(k))).map(([k, n]) => card(D.ITEMS[inv.idOf(k)].icon, `${N(D.ITEMS[inv.idOf(k)].n)} ×${n} ${stars(inv.qOf(k))}`, `${tr('shop price', 'سعر المحل')} ${coin(biz.shelfPrice(k))}`, btn(tr('Stock all', 'اعرضها'), 'stock', `${id}|${k}`))).join('');
    const what = d.accepts.map((a) => (D.ITEMS[a] ? N(D.ITEMS[a].n) : N({ coffee: ['coffee', 'قهوة'], dessert: ['desserts', 'حلا'], bakery: ['baked goods', 'مخبوزات'], juice: ['juices', 'عصاير'], fruit: ['fruit', 'فواكه'], crop: ['crops', 'محاصيل'], animal: ['animal products', 'منتجات حيوانية'], craft: ['crafts', 'مصنوعات'], material: ['materials', 'مواد'], equip: ['equipment', 'معدات'], meal: ['meals', 'وجبات'] }[a]))).join(tr(', ', '، '));
    return info
      + `<p class="hint">${cash ? `✅ ${tr('Open daily 8–22 with', 'يبيع يومياً 8–22 مع')} ${N(cash.name)}` : `⚠️ ${tr('No cashier: it only sells while you work the counter.', 'بدون كاشير: ما يبيع إلا إذا وقفت بنفسك.')}`}${mgr ? ` · 👔 ${N(mgr.name)}` : ''}</p>
      <div class="bigbtns">${cash ? '' : btn(`🧍 ${tr('Work a 2h shift', 'اشتغل ساعتين')}`, 'shift', id)}${btn(`👥 ${tr('Employees', 'الموظفين')}`, 'openPanel', 'staff', { cls: 'ghost' })}${s.lv < 3 ? btn(`⬆ ${tr('Upgrade', 'طوّر')} ${G.fmt(biz.upCost(id))}`, 'bizUp', id) : ''}${go}</div>
      <h3>${tr('Supplier goods', 'بضاعة المورّد')} · ${s.goods}/${biz.goodsCap(id)}</h3>
      ${card('🚚', tr('Order goods', 'اطلب بضاعة'), `${coin(d.goods.cost)} → ${tr('sells for', 'تنباع بـ')} ${coin(d.goods.sell)}`, btn('+10', 'goods', `${id}|10`, { cls: 'ghost' }) + btn(tr('Fill', 'عبّي'), 'goods', `${id}|999`))}
      <h3>${tr('Your products on the shelf', 'منتجاتك على الرف')} · ${biz.stockCount(id)}/${60 * s.lv}</h3>
      <p class="hint">${tr('Sells 35% above market. Accepts', 'تنباع أغلى من السوق بـ35%. يقبل')}: ${what}</p>
      ${shelf}<h3>${tr('From your bag', 'من مخزنك')}</h3>${addable || empty(tr('Nothing suitable in your bag.', 'ما عندك شي يناسب هالمحل.'))}`;
  },
};
A.restock = () => biz.restockAll(); A.bizBuy = (v) => biz.buy(v); A.bizReno = (v) => biz.renovate(v); A.bizUp = (v) => biz.upgrade(v); A.shift = (v) => biz.shift(v);
A.goods = (v) => { const [id, n] = v.split('|'); biz.order(id, +n); };
A.stock = (v) => { const [id, k] = v.split('|'); biz.stock(id, k, 999); };
A.unstock = (v) => { const [id, k] = v.split('|'); biz.unstock(id, k); };
A.goShop = (v) => { U.close(); toWorld(); G.scene.world.goPlace('shop', v); };

const E = G.sys.staff;
P.staff = {
  title: ['Employees', 'الموظفين'],
  render() {
    const S = G.S;
    if (S.level < 5) return empty(`${need(5)}: ${tr('then you can hire help.', 'بعدها تقدر توظف.')}`);
    const mine = S.staff.map((e) => {
      const r = D.ROLES[e.role];
      let extra = '';
      if (r.shop) extra = `<br>📍 ${e.at ? N(D.SHOPS[e.at].n) : tr('not assigned', 'غير معين')}`;
      const acts = (r.shop ? btn(tr('Move', 'انقل'), 'reassign', e.id, { cls: 'ghost' }) : '') + (e.skill < 3 ? btn(`⬆ ${G.fmt(E.trainCost(e))}`, 'train', e.id) : '') + btn('✕', 'fire', e.id, { cls: 'ghost' });
      return card('🧑‍💼', `${N(e.name)} · ${N(r.n)}`, `${'⭐'.repeat(e.skill)} · ${coin(E.wage(e))}/${tr('day', 'يوم')}${extra}`, acts);
    }).join('');
    const chef = S.staff.some((e) => e.role === 'chef') ? `<h3>${tr('Chef’s recipe', 'وصفة الطباخ')}</h3><div class="chiprow">${D.RECIPES.filter((r) => r.station !== 'bench' && r.level <= S.level).map((r) => `<button class="chip ${S.chefRecipe === r.out ? 'on' : ''}" data-a="chef" data-v="${r.out}">${D.ITEMS[r.out].icon} ${N(D.ITEMS[r.out].n)}</button>`).join('')}</div>` : '';
    const hire = Object.entries(D.ROLES).map(([id, r]) => card('➕', N(r.n), `${N(r.d)}<br>${coin(r.wage)}/${tr('day', 'يوم')} · ${tr('sign-on', 'توقيع')} ${coin(r.wage * 2)}`, btn(tr('Hire', 'وظّف'), 'hire', id, { off: S.staff.length >= E.max() }))).join('');
    return `<div class="summary"><span>👥 ${S.staff.length}/${E.max()}</span></div>${mine}${chef}<h3>${tr('Hire', 'توظيف')}</h3>${hire}`;
  },
};
A.hire = (v) => E.hire(v); A.fire = (v) => U.confirm(tr('Let this employee go?', 'تستغني عن هالموظف؟'), () => { E.fire(+v); U.render(); });
A.train = (v) => E.train(+v); A.reassign = (v) => E.reassign(+v); A.chef = (v) => { G.S.chefRecipe = G.S.chefRecipe === v ? '' : v; };

P.bank = {
  title: ['Bank & reports', 'البنك والتقارير'],
  render() {
    const S = G.S, t = U.tabs('bank', [['bank', tr('Bank', 'البنك')], ['rep', tr('Reports', 'التقارير')]]);
    if (U.tab.bank === 'rep') return t + `<h3>${tr('Today so far', 'اليوم لين الحين')}</h3><div class="report">${U.reportRows(S.today)}</div>` + [...S.reports].reverse().map((r) => `<h3>${tr('Day', 'يوم')} ${r.day}</h3><div class="report">${U.reportRows(r)}</div>`).join('');
    return t + `<div class="stats"><div><b>${G.fmt(S.money)}</b><small>${tr('wallet', 'المحفظة')}</small></div><div><b>${G.fmt(S.bank)}</b><small>${tr('savings', 'التوفير')}</small></div><div><b>${G.fmt(inv.value())}</b><small>${tr('inventory value', 'قيمة المخزون')}</small></div></div>
      <p class="hint">${tr('Savings earn 0.5% interest every day.', 'التوفير يربح 0.5% كل يوم.')}</p>
      <h3>${tr('Deposit', 'إيداع')}</h3><div class="bigbtns">${btn('100', 'dep', 100)}${btn('1,000', 'dep', 1000)}${btn(tr('All', 'الكل'), 'dep', 1e12)}</div>
      <h3>${tr('Withdraw', 'سحب')}</h3><div class="bigbtns">${btn('100', 'wd', 100, { cls: 'ghost' })}${btn('1,000', 'wd', 1000, { cls: 'ghost' })}${btn(tr('All', 'الكل'), 'wd', 1e12, { cls: 'ghost' })}</div>`;
  },
};
A.dep = (v) => G.sys.bank.deposit(+v); A.wd = (v) => G.sys.bank.withdraw(+v);

/* ---------- orders, quests, collections ---------- */
P.orders = {
  title: ['Delivery orders', 'طلبات التوصيل'],
  render() {
    return (G.S.orders.map((o) => {
      const n = D.NPCS.find((x) => x.id === o.npc), ok = G.sys.orders.can(o);
      const items = Object.entries(o.items).map(([id, q]) => `<span class="ing ${inv.count(id) >= q ? 'ok' : 'no'}">${D.ITEMS[id].icon} ${N(D.ITEMS[id].n)} ${inv.count(id)}/${q}</span>`).join('');
      return card('📦', `${N(n.n)} · ${coin(o.reward)}`, `${items}<br>⏳ ${o.due - G.S.day === 0 ? tr('ends today', 'ينتهي اليوم') : `${o.due - G.S.day} ${tr('days left', 'يوم باقي')}`}`, btn(tr('Deliver', 'وصّل'), 'deliver', o.id, { off: !ok }));
    }).join('') || empty(tr('No orders today. Check tomorrow.', 'ما فيه طلبات اليوم. تعال بكرة.'))) + `<p class="hint">${tr('Deliver walks you to the customer. A bicycle makes it quicker.', 'زر «وصّل» يمشيك للزبون. الدراجة تسرّع المشوار.')}</p>`;
  },
};
A.deliver = (v) => {
  const o = G.S.orders.find((q) => q.id === +v); if (!o) return;
  U.close(); toWorld();
  const n = G.scene.world.npc(o.npc);
  n.talking = 30; n.path = [];
  G.scene.hero.task({ x: n.x + 0.9, y: n.y + 0.3, fn: () => G.scene.world.talk(n) }, true);
};
P.quests = {
  title: ['Tasks', 'المهام'],
  render() {
    const Q = G.sys.progress, t = U.tabs('quests', [['q', tr('Missions', 'المهام')], ['o', tr('Orders', 'الطلبات')], ['a', tr('Achievements', 'الإنجازات')]]);
    if (U.tab.quests === 'o') return t + P.orders.render();
    if (U.tab.quests === 'a') return t + D.ACH.map(([id, icon, stat, goal, en, ar]) => card(icon, tr(en, ar), G.S.ach[id] ? `✅ ${tr('Day', 'يوم')} ${G.S.ach[id]}` : `${Math.min(Q.val(stat), goal)}/${goal}${bar(Q.val(stat) / goal)}`, '', G.S.ach[id] ? '' : 'locked')).join('');
    const open = Q.open().sort((a, b) => Q.ready(b) - Q.ready(a));
    return t + open.map((q) => card(Q.ready(q) ? '🎁' : '📜', tr(q[6], q[7]), `${coin(q[4])} · ${q[5]} XP<br>${Math.min(Q.val(q[2]), q[3])}/${q[3]}${bar(Q.val(q[2]) / q[3])}`, Q.ready(q) ? btn(tr('Claim', 'استلم'), 'claim', q[0]) : '')).join('') + `<p class="hint">✅ ${Object.keys(G.S.done).length}/${D.QUESTS.length}</p>`;
  },
};
A.claim = (v) => G.sys.progress.claim(v);
P.stats = {
  title: ['Statistics & collections', 'الإحصائيات والمجموعات'],
  render() {
    const S = G.S, v = G.sys.progress.val;
    const t = U.tabs('stats', [['s', tr('Stats', 'أرقام')], ['c', tr('Collections', 'المجموعات')]]);
    if (U.tab.stats === 's') return t + [[['Days played', 'الأيام'], S.day], [['Coins earned', 'مجموع الدخل'], v('earned')], [['Seeds planted', 'بذور مزروعة'], v('planted')], [['Crops harvested', 'محاصيل محصودة'], v('harvested')], [['Dishes cooked', 'أطباق'], v('cooked')], [['Items crafted', 'مصنوعات'], v('crafted')], [['Orders delivered', 'طلبات موصلة'], v('delivered')], [['Furniture placed', 'أثاث مرتب'], v('placed')], [['Animals', 'حيوانات'], v('animals')], [['Employees hired', 'موظفين'], v('hired')], [['Businesses', 'محلات'], v('shops')], [['House comfort', 'راحة البيت'], G.sys.home.comfort()], [['Net worth (cash + bank + stock)', 'الثروة (كاش + بنك + مخزون)'], S.money + S.bank + inv.value()]].map(([n, x]) => `<div class="kv"><span>${N(n)}</span><b>${G.fmt(x)}</b></div>`).join('');
    const group = (title, keys, has, icon, name) => `<h3>${title} ${keys.filter(has).length}/${keys.length}</h3><div class="coll">${keys.map((k) => `<div class="${has(k) ? '' : 'no'}"><span>${icon(k)}</span><small>${has(k) ? name(k) : '؟'}</small></div>`).join('')}</div>`;
    const seen = (k) => !!S.seen[k], iName = (k) => N(D.ITEMS[k].n), iIcon = (k) => D.ITEMS[k].icon;
    return t + group(tr('Crops', 'المحاصيل'), Object.keys(D.CROPS), seen, iIcon, iName)
      + group(tr('Recipes made', 'الوصفات'), D.RECIPES.filter((r) => r.station !== 'bench').map((r) => r.out), seen, iIcon, iName)
      + group(tr('Animals', 'الحيوانات'), Object.keys(D.ANIMALS), (k) => Object.values(S.pens).some((p) => p.animals.some((a) => a.type === k)), (k) => D.ANIMALS[k].icon, (k) => N(D.ANIMALS[k].n))
      + group(tr('Furniture', 'الأثاث'), Object.keys(D.FURN), (k) => !!S.seen['f_' + k] || Object.values(S.home.rooms).some((r) => r.owned && r.items.some((i) => i.id === k)), (k) => `<img src="${U.thumb(k, 'classic')}" alt="">`, (k) => N(D.FURN[k].n));
  },
};

/* ---------- character, map, menu, settings ---------- */
const look = () => G.S.player.look;
P.character = {
  title: ['My character', 'شخصيتي'],
  render() {
    const A2 = G.art, l = look();
    const sw = (key, list) => `<div class="chiprow">${list.map((c, i) => { const val = key === 'skin' || key === 'hc' ? i : c; return `<button class="dot ${l[key] === val ? 'on' : ''}" style="background:${c}" data-a="look" data-v="${key}|${val}"></button>`; }).join('')}</div>`;
    const ch = (key, entries) => `<div class="chiprow">${entries.map(([val, n]) => `<button class="chip ${String(l[key]) === String(val) ? 'on' : ''}" data-a="look" data-v="${key}|${val}">${N(n)}</button>`).join('')}</div>`;
    return `<div class="preview"><canvas id="avatar" width="300" height="220"></canvas><input id="pname" maxlength="14" value="${G.S.player.name.replace(/[&<>"']/g, '')}" aria-label="name"></div>
      <h3>${tr('Skin', 'البشرة')}</h3>${sw('skin', A2.SKINS)}<h3>${tr('Hairstyle', 'القصة')}</h3>${ch('hair', A2.HAIRSTYLES.map((n, i) => [i, n]))}
      <h3>${tr('Hair color', 'لون الشعر')}</h3>${sw('hc', A2.HAIRS)}<h3>${tr('Outfit', 'اللبس')}</h3>${ch('outfit', Object.entries(A2.OUTFITS))}
      <h3>${tr('Top color', 'لون العلوي')}</h3>${sw('shirt', A2.SHIRTS)}<h3>${tr('Pants', 'البنطلون')}</h3>${sw('pants', A2.PANTS)}<h3>${tr('Accessory', 'الإكسسوار')}</h3>${ch('acc', Object.entries(A2.ACCS))}`;
  },
  after(body) {
    const c = body.querySelector('#avatar').getContext('2d');
    c.scale(3, 3); G.art.person(c, 30, 68, look(), { t: 1 }); G.art.person(c, 72, 68, look(), { t: 1, back: true });
    body.querySelector('#pname').onchange = (e) => { G.S.player.name = e.target.value.replace(/[<>&"']/g, '').trim() || 'MJ'; };
  },
};
A.look = (v) => { const [k, val] = v.split('|'); look()[k] = ['skin', 'hair', 'hc'].includes(k) ? +val : val; };

P.map = {
  title: ['Map', 'الخريطة'],
  render() {
    const places = [['house', '', '🏠', ['My house', 'بيتي']], ['stall', '', '🧺', ['Market', 'السوق']], ['warehouse', '', '📦', ['Warehouse', 'المستودع']], ['bench', '', '🪚', ['Workbench', 'النجارة']], ['gh', '', '🪴', ['Greenhouse', 'المحمية']], ['coop', '', '🐔', ['Coop', 'القن']], ['barn', '', '🐄', ['Barn', 'الحظيرة']], ['apiary', '', '🐝', ['Apiary', 'المنحل']], ['mail', '', '📮', ['Mailbox', 'البريد']],
      ...Object.entries(D.SHOPS).map(([id, d]) => ['shop', id, d.icon, d.n])];
    return `<canvas id="mini" width="520" height="400"></canvas><p class="hint">${tr('Pick a place to walk there.', 'اختر مكان وتمشي له.')}</p><div class="grid">${places.map(([k, id, i, n]) => `<button class="tile seed" data-a="travel" data-v="${k}|${id}"><span>${i}</span><b>${N(n)}</b></button>`).join('')}</div>`;
  },
  after(body) {
    const c = body.querySelector('#mini').getContext('2d'), W = G.scene.world, s = 10, m = W.mapInfo;
    for (let x = 0; x < W.W; x++) for (let y = 0; y < W.H; y++) {
      c.fillStyle = m.isRoad(x, y) ? '#77737a' : m.isPond(x, y) ? '#5fb0c9' : G.sys.farm.parcelAt(x, y) >= 0 ? (G.sys.farm.owned(x, y) ? '#a97c52' : '#7a9a55') : m.isPath(x, y) ? '#d8bd8c' : '#8cc463';
      c.fillRect(x * s, y * s, s, s);
    }
    const box = (x, y, w, h, col, label) => { c.fillStyle = col; c.fillRect(x * s, y * s, w * s, h * s); c.font = '18px system-ui'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#000'; c.fillText(label, (x + w / 2) * s, (y + h / 2) * s); };
    box(7, 15, 6, 4, '#c25b47', '🏠'); box(14, 15, 4, 3, '#a8dcd2', '🪴'); box(1, 14, 3, 3, '#b98d62', '📦'); box(20, 3, 3, 3, '#b5463a', '🐄'); box(20, 9, 3, 2, '#d98d55', '🐔');
    for (const [id, [x, y]] of Object.entries(W.SHOP_AT)) box(x, y, 4, 3, G.S.shops[id].reno ? D.SHOPS[id].color : '#b0a595', D.SHOPS[id].icon);
    const h = G.S.player.scene === 'room' ? [10, 19] : [G.scene.hero.x, G.scene.hero.y];
    c.fillStyle = '#ff2d55'; c.strokeStyle = '#fff'; c.lineWidth = 3; c.beginPath(); c.arc(h[0] * s, h[1] * s, 7, 0, 7); c.fill(); c.stroke();
  },
};
A.travel = (v) => { const [k, id] = v.split('|'); U.close(); toWorld(); G.scene.world.goPlace(k, id || undefined); };

P.menu = {
  title: ['Menu', 'القائمة'],
  render() {
    return `<div class="grid">${[['character', '🧔', ['My character', 'شخصيتي']], ['home', '🎨', ['House design', 'تصميم البيت']], ['cook', '🍳', ['Cooking', 'الطبخ']], ['craft', '🪚', ['Crafting', 'الصناعة']], ['orders', '📦', ['Orders', 'الطلبات']], ['staff', '👥', ['Employees', 'الموظفين']], ['bank', '🏦', ['Bank & reports', 'البنك']], ['stats', '📊', ['Stats', 'الإحصائيات']], ['map', '🗺️', ['Map', 'الخريطة']], ['settings', '⚙️', ['Settings', 'الإعدادات']]].map(([k, i, n]) => `<button class="tile seed" data-a="openPanel" data-v="${k}"><span>${i}</span><b>${N(n)}</b></button>`).join('')}</div>`;
  },
};
P.settings = {
  title: ['Settings', 'الإعدادات'],
  render() {
    const s = G.S.settings;
    return `<div class="bigbtns">${btn(G.lang === 'ar' ? 'English' : 'العربية', 'lang')}${btn(`${s.sound ? '🔊' : '🔇'} ${tr('Sound', 'الأصوات')}`, 'sound', '', { cls: s.sound ? '' : 'ghost' })}${btn(`🎵 ${tr('Music', 'الموسيقى')}`, 'music', '', { cls: s.music ? '' : 'ghost' })}${btn(`💾 ${tr('Save now', 'احفظ الحين')}`, 'saveNow')}</div>
      <h3>${tr('Backup', 'نسخة احتياطية')}</h3><p class="hint">${tr('The game saves by itself on this device. Export a code to move your estate elsewhere.', 'اللعبة تحفظ تلقائياً على هالجهاز. صدّر الكود لو تبي تنقل مزرعتك لجهاز ثاني.')}</p>
      <textarea id="savebox" rows="4" placeholder="${tr('Save code', 'كود الحفظ')}"></textarea><div class="bigbtns">${btn(tr('Export', 'تصدير'), 'export', '', { cls: 'ghost' })}${btn(tr('Load this code', 'حمّل الكود'), 'import', '', { cls: 'ghost' })}</div>
      <h3>${tr('How to play', 'طريقة اللعب')}</h3><p class="hint">${tr('Tap to walk and use things. Tap soil to plough, plant and water. Drag to look around, pinch or scroll to zoom. Keyboard: WASD or arrows to walk, E to use, Esc to close. Sleep in your bed to skip to morning.', 'اضغط عشان تمشي وتستخدم الأشياء. اضغط على التربة للحرث والزرع والسقي. اسحب عشان تطالع حولك، وكبّر بإصبعين أو عجلة الماوس. الكيبورد: WASD أو الأسهم للمشي، E للاستخدام، Esc للإغلاق. نم في سريرك عشان تنتقل للصبح.')}</p>
      <div class="bigbtns">${btn(tr('Start over', 'ابدأ من جديد'), 'reset', '', { cls: 'danger' })}</div>`;
  },
};
A.lang = () => G.setLang(G.lang === 'ar' ? 'en' : 'ar');
A.sound = () => { G.S.settings.sound = !G.S.settings.sound; };
A.music = () => { G.S.settings.music = !G.S.settings.music; G.music(G.S.settings.music); };
A.saveNow = () => U.toast(G.save() ? tr('Saved ✓', 'انحفظت ✓') : tr('This browser blocked saving. Export a code instead.', 'المتصفح منع الحفظ. صدّر الكود.'), 'good');
A.export = () => {
  const box = U.$('#savebox'); box.value = JSON.stringify(G.S); box.select();
  navigator.clipboard?.writeText(box.value).then(() => U.toast(tr('Copied ✓', 'انتسخ ✓'), 'good'), () => {});
  A.keep = box.value;
};
A.import = () => {
  const data = G.parseSave(U.$('#savebox').value.trim());
  if (!data) return U.toast(tr('That code is not a valid save.', 'الكود غير صالح.'), 'bad');
  U.confirm(tr('Replace your current game with this save?', 'تستبدل لعبتك الحالية بهالحفظ؟'), () => { G.start(data); G.save(); });
};
/* keep the exported text visible after the automatic re-render */
P.settings.after = (body) => { if (A.keep) { body.querySelector('#savebox').value = A.keep; A.keep = ''; } };
A.reset = () => U.confirm(tr('Erase everything and start a new game?', 'تمسح كل شي وتبدأ من جديد؟'), () => { G.storage.del(); G.start(G.newState()); G.save(); });
})();
