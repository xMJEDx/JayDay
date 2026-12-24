/* Core: namespace, helpers, i18n, money ledger, save/load, audio */
(() => {
const G = (window.G = { sys: {}, art: {}, scene: {}, ui: {}, data: {}, lang: 'en' });

G.tr = (en, ar) => (G.lang === 'ar' ? ar : en);
G.N = (pair) => (Array.isArray(pair) ? pair[G.lang === 'ar' ? 1 : 0] : pair);
G.clamp = (v, a, b) => Math.max(a, Math.min(b, v));
G.fmt = (n) => Math.round(n).toLocaleString('en-US');
G.rand = (a, b) => a + Math.random() * (b - a);
G.randi = (a, b) => Math.floor(G.rand(a, b + 1));
G.pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
G.seeded = (seed) => () => (seed = (seed * 16807) % 2147483647) / 2147483647;

/* ---------- save ---------- */
const KEY = 'mde.save.v1';
G.storage = {
  get() { try { return localStorage.getItem(KEY); } catch { return null; } },
  set(v) { try { localStorage.setItem(KEY, v); return true; } catch { return false; } },
  del() { try { localStorage.removeItem(KEY); } catch {} },
};

G.save = () => {
  if (!G.S) return false;
  G.S.savedAt = Date.now();
  return G.storage.set(JSON.stringify(G.S));
};

/* Deep-merge a loaded save over a fresh state so new fields always exist. */
const DICTS = new Set(['inv', 'obs', 'plots', 'stats', 'done', 'ach', 'seen', 'told', 'daily', 'friends', 'stock', 'today', 'seeds']);
const merge = (base, over) => {
  if (Array.isArray(base) || base === null || typeof base !== 'object') return over === undefined ? base : over;
  const out = { ...base };
  for (const k in over) out[k] = k in base && !DICTS.has(k) ? merge(base[k], over[k]) : over[k];
  return out;
};
G.parseSave = (text) => {
  try {
    if (/<|\\u003c/i.test(text)) return null; /* saves never contain markup */
    const d = JSON.parse(text);
    if (!d || d.v !== 1 || typeof d.money !== 'number' || !d.farm || !d.home) return null;
    return G.migrate(merge(G.newState(), d), d);
  } catch { return null; }
};
G.load = () => { const t = G.storage.get(); return t ? G.parseSave(t) : null; };

/* bring a save made on the old map onto the one-house layout */
G.migrate = (S, raw) => {
  const D = G.data;
  if (raw.layout !== 2) {
    const OLD = [[8, 8, 5, 4], [13, 8, 6, 4], [2, 8, 6, 4], [8, 3, 11, 4], [2, 3, 6, 4]];
    const move = (dict) => {
      const out = {};
      for (const [k, v] of Object.entries(dict || {})) {
        const [x, y] = k.split(',').map(Number);
        const i = OLD.findIndex(([px, py, w, h]) => x >= px && x < px + w && y >= py && y < py + h);
        if (i >= 0) out[`${x - OLD[i][0] + D.PARCELS[i].rect[0]},${y - OLD[i][1] + D.PARCELS[i].rect[1]}`] = v;
      }
      return out;
    };
    S.farm.plots = move(raw.farm.plots); S.farm.obs = move(raw.farm.obs);
    S.player.x = 15.5; S.player.y = 26.5; S.layout = 2;
  }
  if (S.player.scene !== 'city') S.player.scene = 'world';
  G.sys.home.sanitize(S);
  return S;
};

/* ---------- money ledger: every coin goes through here ---------- */
G.ledger = () => (G.S.today ||= { in: {}, out: {} });
G.earn = (cat, amt) => {
  amt = Math.round(amt); if (amt <= 0) return;
  G.S.money += amt;
  G.ledger().in[cat] = (G.ledger().in[cat] || 0) + amt;
  G.S.stats.earned += amt;
};
G.spend = (cat, amt, force) => {
  amt = Math.round(amt);
  if (!force && G.S.money < amt) {
    G.ui.toast?.(G.tr('Not enough coins', 'الفلوس ما تكفي'), 'bad'); G.sfx('bad'); return false;
  }
  G.S.money -= amt;
  G.ledger().out[cat] = (G.ledger().out[cat] || 0) + amt;
  return true;
};
G.stat = (k, n = 1) => { G.S.stats[k] = (G.S.stats[k] || 0) + n; };

/* ---------- audio (synthesised, no files) ---------- */
let ac = null, musicTimer = null, step = 0;
const ctx = () => {
  try {
    ac ||= new (window.AudioContext || window.webkitAudioContext)();
    if (ac.state === 'suspended') ac.resume();
  } catch {}
  return ac;
};
const tone = (f, dur, type, vol, when = 0) => {
  const a = ctx(); if (!a) return;
  const o = a.createOscillator(), g = a.createGain(), t = a.currentTime + when;
  o.type = type; o.frequency.value = f;
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + 0.02);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(a.destination); o.start(t); o.stop(t + dur + 0.05);
};
const SFX = {
  tap: [[520, .08]], coin: [[880, .09], [1320, .14, .07]], bad: [[180, .18]],
  dig: [[140, .12]], water: [[600, .06], [500, .08, .05], [420, .1, .1]],
  plant: [[330, .1], [440, .12, .06]], harvest: [[523, .09], [659, .09, .07], [784, .16, .14]],
  level: [[523, .15], [659, .15, .12], [784, .15, .24], [1047, .35, .36]],
  place: [[260, .09], [390, .12, .05]],
};
G.sfx = (name) => {
  if (!G.S?.settings.sound) return;
  (SFX[name] || SFX.tap).forEach(([f, d, w]) => tone(f, d, name === 'dig' || name === 'bad' ? 'triangle' : 'sine', 0.09, w || 0));
};
const MELODY = [392, 0, 494, 587, 0, 494, 440, 0, 392, 0, 330, 392, 440, 0, 0, 0,
  349, 0, 440, 523, 0, 440, 392, 0, 330, 0, 294, 330, 392, 0, 0, 0];
G.music = (on) => {
  clearInterval(musicTimer); musicTimer = null;
  if (!on) return;
  musicTimer = setInterval(() => {
    if (document.hidden) return;
    const f = MELODY[step % MELODY.length];
    if (f) tone(f, 0.9, 'sine', 0.025);
    if (step % 8 === 0) tone(step % 32 < 16 ? 196 : 174.6, 2.6, 'triangle', 0.02);
    step++;
  }, 340);
};
})();
