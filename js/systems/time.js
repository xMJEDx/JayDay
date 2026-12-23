/* Clock, days, weather and seasonal events; plus XP, quests and achievements. */
(() => {
const D = G.data, T = (G.sys.time = {}), Q = (G.sys.progress = {});
const roll = (season) => {
  const r = Math.random();
  const [rain, cloud] = [[0.22, 0.2], [0.07, 0.13], [0.2, 0.3], [0.24, 0.3]][season];
  return r < rain ? (season === 3 && Math.random() < 0.3 ? 'snow' : 'rain') : r < rain + cloud ? 'cloud' : 'sun';
};
const simulate = (mins) => { G.sys.farm.tick(mins); G.sys.prod.tick(mins); };

T.advance = (mins) => {
  const S = G.S;
  while (mins > 0) {
    const toHour = 60 - (S.min % 60), step = Math.min(mins, toHour);
    simulate(step); S.min += step; mins -= step;
    if (S.min % 60 < 1e-6 || S.min % 60 > 59.999999) {
      S.min = Math.round(S.min);
      if (S.min >= 1440) { T.endDay(); return; }
      const h = S.min / 60;
      G.sys.staff.hourly();
      G.sys.biz.hourly(h);
    }
  }
};
T.sleep = () => {
  const day = G.S.day;
  while (G.S.day === day) T.advance(60 - (G.S.min % 60) || 60);
};

T.endDay = () => {
  const S = G.S;
  simulate(360); /* the night */
  const pay = (cat, amt) => {
    if (S.money < amt && S.money + S.bank >= amt) G.sys.bank.withdraw(amt - S.money);
    if (S.money < amt) return false;
    return G.spend(cat, amt, true);
  };
  for (const [id, s] of Object.entries(S.shops)) if (s.reno && !pay('upkeep', D.SHOPS[id].upkeep)) s.rep = Math.max(0, s.rep - 5);
  S.staff = S.staff.filter((e) => {
    if (pay('salaries', G.sys.staff.wage(e))) return true;
    G.ui.toast(G.tr(`${e.name[0]} left: you could not pay the salary.`, `${e.name[1]} ترك الشغل: ما قدرت تدفع الراتب.`), 'bad');
    return false;
  });
  const interest = Math.floor(S.bank * 0.005);
  if (interest) { S.bank += interest; G.ledger().in.interest = interest; }
  const report = { day: S.day, in: S.today.in, out: S.today.out };
  S.reports.push(report); if (S.reports.length > 14) S.reports.shift();
  S.today = { in: {}, out: {} };
  for (const s of Object.values(S.shops)) s.last = 0;

  S.day++; S.min = 6 * 60; S.daily = {};
  const season = G.sys.farm.season();
  S.weather = S.tomorrow; S.tomorrow = roll(season);
  S.event = (S.day - 1) % D.SEASON_DAYS === 4 ? season : -1;
  G.sys.farm.morning(); G.sys.pens.morning(); G.sys.orders.refresh();
  Q.xp(Math.min(60, Math.floor(G.sys.home.comfort() / 12)));
  if (S.event >= 0) for (const [id, n] of Object.entries(D.EVENTS[S.event].gift)) G.sys.inv.add(id, n);
  G.save();
  G.ui.dayReport?.(report);
};

/* ---------- progression ---------- */
Q.xp = (n) => {
  const S = G.S; S.xp += n;
  while (S.level < D.XP.length && S.xp >= D.XP[S.level]) { S.level++; G.sfx('level'); G.ui.levelUp?.(S.level); }
};
Q.val = (stat) => {
  const S = G.S;
  if (stat === 'parcels') return S.farm.parcels.length - 1;
  if (stat === 'animals') return Object.values(S.pens).reduce((a, p) => a + p.animals.length, 0);
  return S.stats[stat] || 0;
};
/* quests open a level early so players can choose their own path */
Q.open = () => D.QUESTS.filter((q) => q[1] <= G.S.level + 1 && !G.S.done[q[0]]);
Q.ready = (q) => Q.val(q[2]) >= q[3];
Q.claim = (id) => {
  const q = D.QUESTS.find((x) => x[0] === id);
  if (!q || G.S.done[id] || !Q.ready(q)) return;
  G.S.done[id] = 1; G.earn('quests', q[4]); Q.xp(q[5]); G.sfx('coin');
};
Q.check = () => {
  for (const [id, icon, stat, goal, en, ar] of D.ACH) if (!G.S.ach[id] && Q.val(stat) >= goal) {
    G.S.ach[id] = G.S.day; G.earn('quests', 150); G.ui.toast(`${icon} ${G.tr('Achievement', 'إنجاز')}: ${G.tr(en, ar)} (+150)`, 'good'); G.sfx('level');
  }
  for (const q of Q.open()) if (Q.ready(q) && !G.S.told[q[0]] && document.getElementById('modal')?.hidden !== false) { G.S.told[q[0]] = 1; G.ui.toast(`📜 ${G.tr('Quest ready to claim', 'مهمة جاهزة للاستلام')}: ${G.tr(q[6], q[7])}`, 'good'); }
};
})();
