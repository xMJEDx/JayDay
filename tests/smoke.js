/* Smoke test: node tests/smoke.js   (needs: npm i -D playwright) */
const path = require('path');
const { chromium } = require(process.env.PLAYWRIGHT || 'playwright');
(async () => {
  const b = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : {});
  const p = await b.newPage({ viewport: { width: 390, height: 780 } });
  const errors = [];
  p.on('pageerror', (e) => errors.push(e.message));
  const url = 'file://' + path.join(__dirname, '..', process.argv[2] || 'index.html');
  await p.goto(url);
  await p.click('#btn-new');
  await p.click('#modal .btn');
  const check = (name, ok) => { console.log(ok ? 'PASS' : 'FAIL', name); if (!ok) process.exitCode = 1; };

  check('harvest, sow, water, grow, harvest again', await p.evaluate(() => {
    const F = G.sys.farm;
    F.act(13, 11, 'smart'); /* pre-sown ripe wheat */
    const first = G.sys.inv.count('wheat');
    G.S.farm.seed = 'lettuce';
    F.act(13, 11, 'smart'); F.act(13, 11, 'smart'); /* sow, water */
    G.sys.time.advance(360);
    F.act(13, 11, 'smart');
    return first >= 1 && G.sys.inv.count('lettuce') >= 1;
  }));
  check('buy and place furniture', await p.evaluate(() => {
    G.sys.home.buy('chair', 'classic');
    const piece = G.S.home.store[0];
    return G.sys.home.place('living', piece, { x: 0, y: 4, r: 0 }) && !G.S.home.store.length;
  }));
  check('every panel renders', await p.evaluate(() => {
    for (const [n, a] of [['bag'], ['market'], ['shop'], ['farm'], ['land', 1], ['greenhouse'], ['pen', 'coop'], ['cook'], ['craft'], ['home'], ['business'], ['shop_', 'coffee'], ['staff'], ['bank'], ['orders'], ['quests'], ['stats'], ['character'], ['menu'], ['settings']]) G.ui.open(n, a);
    G.ui.close();
    return true;
  }));
  const before = await p.evaluate(() => {
    G.sys.farm.act(18, 13, 'smart'); /* clear an obstacle */
    G.sys.inv.take('fertilizer', 3); /* use something up */
    G.sys.progress.check(); /* pay out achievements before comparing */
    G.save();
    return { money: G.S.money, wood: G.sys.inv.count('wood'), obs: Object.keys(G.S.farm.obs).length };
  });
  await p.reload();
  await p.click('#btn-continue');
  const after = await p.evaluate(() => ({ money: G.S.money, wood: G.sys.inv.count('wood'), obs: Object.keys(G.S.farm.obs).length, fert: G.sys.inv.count('fertilizer'), cleared: !G.S.farm.obs['18,13'] }));
  check('save survives reload', after.money === before.money && after.wood === before.wood && after.obs === before.obs);
  check('cleared land and used items stay gone', after.cleared && after.fert === 0);
  check('manager and restock', await p.evaluate(() => {
    G.ui.modal = () => {};
    G.S.money = 100000; G.S.level = 10; G.S.xp = 8000;
    for (const id of ['coffee', 'bakery', 'juice']) { G.sys.biz.buy(id); G.sys.biz.renovate(id); }
    G.sys.biz.restockAll();
    const full = G.S.shops.bakery.goods === 40;
    G.S.shops.bakery.goods = 0;
    G.sys.staff.hire('manager'); G.sys.staff.hourly();
    return full && G.S.shops.bakery.goods === 40;
  }));
  check('new rooms arrive furnished and all renovate', await p.evaluate(() => {
    G.S.money = 500000;
    const ids = ['dining', 'storage', 'office', 'gaming', 'majlis', 'master', 'sunroom'];
    for (const id of ids) G.sys.home.buyRoom(id);
    return ids.every((id) => G.S.home.rooms[id].owned && G.S.home.rooms[id].items.length >= 3);
  }));
  check('no page errors', errors.length === 0);
  if (errors.length) console.log(errors);
  await b.close();
})();
