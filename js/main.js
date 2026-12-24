/* Boot, camera, input, lighting, weather and the game loop. */
(() => {
const A = G.art, U = G.ui, D = G.data, World = G.scene.world, City = G.scene.city, Room = G.scene.room, Hero = G.scene.hero;
const canvas = document.getElementById('game'), c = canvas.getContext('2d');
const lightCv = document.createElement('canvas'), lc = lightCv.getContext('2d');
const cam = { x: 0, y: 0, z: 1 };
let cw = 0, ch = 0, dpr = 1, playing = false, last = 0, t = 0, saveT = 0, hudT = 0, liveT = 0, goal = null;
G.scene.cam = cam;

const inCity = () => G.S.player.scene === 'city';
const here = () => (inCity() ? City : World);
const ZMIN = 0.4, ZMAX = 2.4;

/* ---------- camera ---------- */
const fit = (tiles, min, max) => G.clamp(cw / (tiles * A.HW), min, max);
const look = (x, y, z, jump, lift = 0) => {
  const [wx, wy] = A.P(x, y);
  const zz = z ?? cam.z;
  goal = { x: wx, y: wy - lift / zz, z: zz };
  G.scene.follow = false;
  if (jump) { Object.assign(cam, goal); goal = null; }
};
G.scene.flyTo = (x, y) => look(x, y);
G.scene.focusHouse = (jump) => {
  if (inCity()) return;
  const b = Room.center();
  look(b.x, b.y, fit(b.x1 - b.x0 + (b.y1 - b.y0) + 0.3, 0.5, 1.5), jump, 18);
};
G.scene.focusRoom = (id) => {
  const [x, y] = Room.origin(id), [w, d] = D.ROOMS[id].size;
  look(x + w / 2, y + d / 2, fit(w + d + 1, 0.6, 1.6), false, 30);
};
G.scene.focusFarm = () => {
  if (inCity()) return;
  let x0 = 99, y0 = 99, x1 = 0, y1 = 0;
  for (const i of G.S.farm.parcels) { const [x, y, w, d] = D.PARCELS[i].rect; x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x + w); y1 = Math.max(y1, y + d); }
  look((x0 + x1) / 2, (y0 + y1) / 2, fit(x1 - x0 + (y1 - y0) + 1, 0.55, 1.3), false, -55);
};
G.scene.viewRoom = () => {
  const [gx, gy] = A.unP(cam.x, cam.y + 20);
  return G.sys.home.roomAt(Math.floor(gx), Math.floor(gy)) || (G.S.home.rooms[G.S.player.room]?.owned ? G.S.player.room : 'living');
};
G.scene.toScreen = (wx, wy) => [(wx - cam.x) * cam.z + cw / 2, (wy - cam.y) * cam.z + ch / 2];
const followHero = () => { const [x, y] = A.P(Hero.x, Hero.y); return [x, y - 30]; };

/* keep a tapped plot clear of the tray that opens under it */
G.scene.reveal = (x, y) => {
  const [wx, wy] = A.P(x, y), sy = (wy - cam.y) * cam.z + ch / 2, low = ch - 330;
  if (sy > low) goal = { x: cam.x, y: cam.y + (sy - low) / cam.z, z: cam.z };
  G.scene.follow = false;
};

/* ---------- scenes ---------- */
function setScene(scene) {
  World.setTool(null); U.wheel(null); U.hideDialog();
  Room.design = false; Room.ghost = Room.sel = null;
  Hero.stop(); Hero.sit = false; G.scene.fx.list = [];
  G.S.player.scene = scene;
  if (scene === 'city') {
    if (City.stamp !== City.stampNow()) City.build();
    City.reset(); [Hero.x, Hero.y] = City.entry;
    look(Hero.x - 1, Hero.y - 1, fit(14, 0.6, 1.3), true);
  } else {
    Hero.x = G.S.player.x; Hero.y = G.S.player.y;
    if (World.stamp !== World.stampNow()) World.build();
    G.scene.focusHouse(true);
  }
  U.resetHud(); U.hud(); U.tray();
}
function travel(scene, instant) {
  if (instant) return setScene(scene);
  const fade = document.getElementById('fade');
  fade.classList.add('on'); G.sfx('tap');
  setTimeout(() => { setScene(scene); fade.classList.remove('on'); }, 380);
}
G.scene.goCity = (instant) => travel('city', instant);
G.scene.goWorld = (instant) => travel('world', instant);

function resize() {
  dpr = Math.min(window.devicePixelRatio || 1, 2);
  cw = window.innerWidth; ch = window.innerHeight;
  canvas.width = lightCv.width = Math.round(cw * dpr); canvas.height = lightCv.height = Math.round(ch * dpr);
}

G.setLang = (lang, keep = true) => {
  G.lang = lang;
  if (keep && G.S) G.S.settings.lang = lang;
  document.documentElement.lang = lang; document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
  for (const el of document.querySelectorAll('[data-en]')) el.textContent = el.dataset[lang];
  A.clearSprites(); U.resetHud();
  if (G.S) { World.build(); City.build(); U.tray(); U.render(); }
};

G.start = (state) => {
  G.S = state;
  Hero.stop(); Hero.keys = {};
  U.close();
  World.tool = World.pending = null;
  if (!state.orders.length) G.sys.orders.refresh();
  G.setLang(state.settings.lang || (navigator.language?.startsWith('ar') ? 'ar' : 'en'), false);
  World.resetPeople();
  if (state.player.scene !== 'city') {
    state.player.scene = 'world';
    Hero.x = state.player.x; Hero.y = state.player.y;
    if (World.blocked(Math.floor(Hero.x), Math.floor(Hero.y))) { state.player.x = 15.5; state.player.y = 26.5; }
  }
  setScene(state.player.scene);
  G.music(playing && state.settings.music);
};

/* ---------- input ---------- */
const pointers = new Map();
let gesture = null;
const toWorld = (sx, sy) => [(sx - cw / 2) / cam.z + cam.x, (sy - ch / 2) / cam.z + cam.y];
const fieldUnder = (sx, sy) => { const f = World.fieldAt(...toWorld(sx, sy)); return f && G.sys.farm.owned(...f) ? f : null; };
function paintAlong(x0, y0, x1, y1) {
  const n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 8));
  for (let i = 0; i <= n; i++) { const f = fieldUnder(x0 + ((x1 - x0) * i) / n, y0 + ((y1 - y0) * i) / n); if (f) World.apply(...f); }
}
canvas.addEventListener('pointerdown', (e) => {
  if (!playing) return;
  try { canvas.setPointerCapture(e.pointerId); } catch {}
  pointers.set(e.pointerId, [e.clientX, e.clientY]);
  goal = null;
  if (pointers.size === 1) {
    gesture = { sx: e.clientX, sy: e.clientY, lx: e.clientX, ly: e.clientY, cx: cam.x, cy: cam.y, moved: false, ghost: !inCity() && !!Room.ghost };
    gesture.paint = !inCity() && !Room.design && !!World.tool && !!fieldUnder(e.clientX, e.clientY);
  } else if (pointers.size === 2) { const [a, b] = [...pointers.values()]; gesture = { pinch: Math.hypot(a[0] - b[0], a[1] - b[1]) || 1, z: cam.z, moved: true }; }
});
canvas.addEventListener('pointermove', (e) => {
  if (!gesture || !pointers.has(e.pointerId)) return;
  pointers.set(e.pointerId, [e.clientX, e.clientY]);
  if (gesture.pinch) {
    if (pointers.size < 2) return;
    const [a, b] = [...pointers.values()];
    cam.z = G.clamp(gesture.z * Math.hypot(a[0] - b[0], a[1] - b[1]) / gesture.pinch, ZMIN, ZMAX);
    return;
  }
  const dx = e.clientX - gesture.sx, dy = e.clientY - gesture.sy;
  if (!gesture.moved && Math.hypot(dx, dy) > 9) { gesture.moved = true; if (gesture.paint) { G.scene.follow = false; World.pending = null; } }
  if (!gesture.moved) return;
  if (gesture.ghost) Room.drag(...toWorld(e.clientX, e.clientY));
  else if (gesture.paint) { paintAlong(gesture.lx, gesture.ly, e.clientX, e.clientY); gesture.lx = e.clientX; gesture.ly = e.clientY; G.scene.follow = false; }
  else { G.scene.follow = false; U.wheel(null); cam.x = gesture.cx - dx / cam.z; cam.y = gesture.cy - dy / cam.z; clampCam(); }
});
const up = (e) => {
  if (!pointers.delete(e.pointerId) || !gesture) return;
  if (!gesture.moved && e.type === 'pointerup') { here().tap(...toWorld(e.clientX, e.clientY)); U.tray(); }
  if (!pointers.size) gesture = null;
};
canvas.addEventListener('pointerup', up);
canvas.addEventListener('pointercancel', up);
canvas.addEventListener('wheel', (e) => { e.preventDefault(); goal = null; cam.z = G.clamp(cam.z * (e.deltaY < 0 ? 1.1 : 0.9), ZMIN, ZMAX); }, { passive: false });
function clampCam() {
  const m = here(), [gx, gy] = A.unP(cam.x, cam.y), x = G.clamp(gx, 0, m.W), y = G.clamp(gy, 0, m.H);
  if (x !== gx || y !== gy) [cam.x, cam.y] = A.P(x, y);
}

const KEYS = { KeyW: 'up', ArrowUp: 'up', KeyS: 'down', ArrowDown: 'down', KeyA: 'left', ArrowLeft: 'left', KeyD: 'right', ArrowRight: 'right' };
window.addEventListener('keydown', (e) => {
  if (!playing || /INPUT|TEXTAREA/.test(e.target.tagName)) return;
  if (e.code === 'Escape') { if (U.cur) U.close(); else { Room.cancel(); U.wheel(null); World.setTool(null); } return; }
  if (U.cur || !document.getElementById('modal').hidden) return;
  if (KEYS[e.code]) { Hero.keys[KEYS[e.code]] = true; goal = null; e.preventDefault(); }
  else if (e.code === 'KeyE' || e.code === 'Space') { e.preventDefault(); Room.ghost ? Room.confirm() : here().action(); }
  else if (e.code === 'KeyR' && Room.ghost) Room.rotate();
  else if (e.code === 'KeyI') U.open('bag');
});
window.addEventListener('keyup', (e) => { if (KEYS[e.code]) Hero.keys[KEYS[e.code]] = false; });
window.addEventListener('blur', () => { Hero.keys = {}; });

/* ---------- lighting and weather (screen space) ---------- */
function darkness() {
  const h = G.S.min / 60;
  const a = h < 7 ? (7 - h) * 0.28 : h > 17.5 ? Math.min(0.52, (h - 17.5) * 0.2) : 0;
  return inCity() ? a : a * 0.8;
}
function lighting() {
  const a = darkness(), h = G.S.min / 60;
  if (h > 16.5 && h < 19) { c.fillStyle = `rgba(255,140,60,${0.12 * (1 - Math.abs(h - 17.7) / 1.3)})`; c.fillRect(0, 0, cw, ch); }
  if (a <= 0.01) return;
  const lights = here().lights().map(([x, y, r]) => [(x - cam.x) * cam.z + cw / 2, (y - cam.y) * cam.z + ch / 2, r * cam.z])
    .filter(([x, y, r]) => x > -r && x < cw + r && y > -r && y < ch + r);
  lc.setTransform(dpr, 0, 0, dpr, 0, 0); lc.globalCompositeOperation = 'source-over';
  lc.clearRect(0, 0, cw, ch); lc.fillStyle = `rgba(22,28,72,${a})`; lc.fillRect(0, 0, cw, ch);
  lc.globalCompositeOperation = 'destination-out';
  for (const [x, y, r] of lights) { const g = lc.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, 'rgba(0,0,0,.85)'); g.addColorStop(1, 'rgba(0,0,0,0)'); lc.fillStyle = g; lc.fillRect(x - r, y - r, r * 2, r * 2); }
  c.drawImage(lightCv, 0, 0, cw, ch);
  c.globalCompositeOperation = 'lighter';
  for (const [x, y, r] of lights) { const g = c.createRadialGradient(x, y, 0, x, y, r * 0.7); g.addColorStop(0, `rgba(255,170,70,${a * 0.22})`); g.addColorStop(1, 'rgba(255,170,70,0)'); c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); }
  c.globalCompositeOperation = 'source-over';
}
const flakes = Array.from({ length: 110 }, () => [Math.random(), Math.random(), Math.random()]);
function weather() {
  const w = G.S.weather, season = G.sys.farm.season();
  if (w !== 'sun') { c.fillStyle = w === 'rain' ? 'rgba(50,70,110,.16)' : 'rgba(120,130,150,.1)'; c.fillRect(0, 0, cw, ch); }
  if (w === 'rain') {
    c.strokeStyle = 'rgba(200,225,255,.65)'; c.lineWidth = 1.2; c.beginPath();
    for (const [a, b, s] of flakes) { const x = (a * cw + t * 90) % cw, y = (b * ch + t * (520 + s * 260)) % ch; c.moveTo(x, y); c.lineTo(x + 3, y + 12); }
    c.stroke();
  } else if (w === 'snow') {
    for (const [a, b, s] of flakes) A.ellipse(c, (a * cw + Math.sin(t + s * 9) * 18) % cw, (b * ch + t * (30 + s * 40)) % ch, 1.5 + s * 2, 1.5 + s * 2, 'rgba(255,255,255,.9)');
  } else if (season === 2) {
    for (const [a, b, s] of flakes.slice(0, 22)) A.ellipse(c, (a * cw + t * 25 + Math.sin(t * 2 + s * 9) * 24) % cw, (b * ch + t * (24 + s * 26)) % ch, 3.6, 2, ['#d98a34', '#c65f32', '#e8b84a'][Math.floor(s * 3)]);
  } else if (season === 0 && G.S.min < 17 * 60) {
    for (const [a, b, s] of flakes.slice(0, 7)) { const x = (a * cw + t * 14 + Math.sin(t + s * 9) * 40) % cw, y = b * ch + Math.sin(t * 1.7 + a * 9) * 30, f = Math.abs(Math.sin(t * 9 + s * 7)) * 3.5 + 1, col = ['#ffb3c6', '#ffe27a', '#b9d8ff'][Math.floor(s * 3)]; A.ellipse(c, x - f * 0.7, y, f, 3, col); A.ellipse(c, x + f * 0.7, y, f, 3, col); }
  }
}

/* ---------- loop ---------- */
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.05, (now - last) / 1000 || 0.016); last = now; t += dt;
  const modalOpen = !document.getElementById('modal').hidden;
  const sheetPause = U.cur && !U.panels[U.cur.name]?.live;
  if (playing && !modalOpen && !sheetPause && !Room.design) G.sys.time.advance(dt * 2);
  here().update(dt);

  if (!playing) {
    const b = Room.center(), [x, y] = A.P(b.x + Math.sin(t * 0.09) * 3, b.y - 6 + Math.cos(t * 0.07) * 6);
    cam.x = x; cam.y = y; cam.z = cw < 700 ? 0.62 : 1;
  } else if (G.scene.follow && Hero.moving && !gesture?.paint && !World.tool) {
    goal = null;
    const [x, y] = followHero(), k = Math.min(1, dt * 4);
    cam.x += (x - cam.x) * k; cam.y += (y - cam.y) * k;
  } else if (goal) {
    const k = Math.min(1, dt * 6);
    cam.x += (goal.x - cam.x) * k; cam.y += (goal.y - cam.y) * k; cam.z += (goal.z - cam.z) * k;
    if (Math.hypot(goal.x - cam.x, goal.y - cam.y) < 0.5 && Math.abs(goal.z - cam.z) < 0.003) goal = null;
  }

  c.setTransform(dpr, 0, 0, dpr, 0, 0);
  const g = c.createLinearGradient(0, 0, 0, ch);
  const cols = G.sys.farm.season() === 3 ? ['#cfe2ee', '#a9c4d6'] : ['#a9dcea', '#79bfd6'];
  g.addColorStop(0, cols[0]); g.addColorStop(1, cols[1]); c.fillStyle = g; c.fillRect(0, 0, cw, ch);
  c.save(); c.translate(cw / 2, ch / 2); c.scale(cam.z, cam.z); c.translate(-cam.x, -cam.y);
  const [x0, y0] = toWorld(0, 0), [x1, y1] = toWorld(cw, ch);
  here().draw(c, { x0, y0, x1, y1 }, t); here().drawMarker(c, dt);
  c.restore();
  weather(); lighting();
  U.placeWheel();

  if (!playing) return;
  if ((hudT -= dt) <= 0) { hudT = 0.25; U.hud(); G.sys.progress.check(); }
  if ((liveT -= dt) <= 0) { liveT = 1; if (U.cur && U.panels[U.cur.name].live) U.render(); else U.tray(); }
  if ((saveT -= dt) <= 0) { saveT = 10; G.save(); }
}

/* ---------- boot ---------- */
function boot() {
  const saved = G.load();
  U.bind();
  resize(); window.addEventListener('resize', resize);
  G.start(saved || G.newState());
  const title = document.getElementById('title'), cont = document.getElementById('btn-continue'), fresh = document.getElementById('btn-new');
  cont.hidden = !saved;
  const begin = () => {
    playing = true; title.hidden = true; document.body.classList.add('playing');
    setScene(G.S.player.scene);
    G.music(G.S.settings.music); G.sfx('harvest');
  };
  cont.onclick = begin;
  fresh.onclick = () => {
    const go = () => {
      const lang = G.lang; G.start(G.newState()); G.setLang(lang); G.save(); begin();
      U.modal(`<h2>${G.tr('Welcome home!', 'حيّاك في بيتك!')}</h2><p>${G.tr('This house and the farm behind it are yours, with 500 coins.', 'هالبيت والمزرعة اللي وراه صاروا لك، ومعك 500 ريال.')}</p><ol><li>${G.tr('Tap 🌾 to see your farm. Drag your finger over ripe crops to harvest them.', 'اضغط 🌾 عشان تشوف مزرعتك، واسحب إصبعك فوق المحصول الجاهز عشان تحصده.')}</li><li>${G.tr('Tap 🏠 to go back inside. Tap 🔨 to renovate a room.', 'اضغط 🏠 عشان ترجع للبيت، واضغط 🔨 عشان ترمم غرفة.')}</li><li>${G.tr('Sell your harvest at the market stall, then visit the city.', 'بع محصولك في بسطة السوق، وبعدين زُر المدينة.')}</li></ol>`, [[G.tr('Let’s start', 'يلا نبدأ')]]);
    };
    if (saved) U.confirm(G.tr('Start over? Your saved estate will be erased.', 'تبدأ من جديد؟ حفظك السابق بينمسح.'), go); else go();
  };
  document.getElementById('btn-lang').onclick = () => G.setLang(G.lang === 'ar' ? 'en' : 'ar');
  const persist = () => { if (playing) G.save(); };
  window.addEventListener('pagehide', persist);
  document.addEventListener('visibilitychange', () => document.hidden && persist());
  requestAnimationFrame(frame);
  G.debug = { begin, isPlaying: () => playing };
}
boot();
})();
