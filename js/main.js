/* Boot, camera, input, lighting, weather and the game loop. */
(() => {
const A = G.art, U = G.ui, World = G.scene.world, Room = G.scene.room, Hero = G.scene.hero;
const canvas = document.getElementById('game'), c = canvas.getContext('2d');
const lightCv = document.createElement('canvas'), lc = lightCv.getContext('2d');
const cam = { x: 0, y: 0, z: 1 };
let cw = 0, ch = 0, dpr = 1, playing = false, last = 0, t = 0, saveT = 0, hudT = 0, liveT = 0;
G.scene.cam = cam;

const inRoom = () => G.S.player.scene === 'room';
const roomZoom = () => {
  const n = G.data.ROOMS[G.S.player.room].size;
  return G.clamp(Math.min(cw / (n * 64 + 6), (ch - 250) / (n * 32 + 130)), 0.45, 2.2);
};
G.scene.resetView = () => {
  G.scene.follow = true;
  cam.z = inRoom() ? roomZoom() : cw < 700 ? 0.95 : 1.35;
  const [x, y] = inRoom() ? Room.center() : A.P(Hero.x, Hero.y);
  cam.x = x; cam.y = y - (inRoom() ? 6 : 20);
};
function resize() {
  dpr = Math.min(window.devicePixelRatio || 1, 2);
  cw = window.innerWidth; ch = window.innerHeight;
  canvas.width = lightCv.width = Math.round(cw * dpr); canvas.height = lightCv.height = Math.round(ch * dpr);
  if (G.S) G.scene.resetView();
}

G.setLang = (lang, keep = true) => {
  G.lang = lang;
  if (keep && G.S) G.S.settings.lang = lang;
  document.documentElement.lang = lang; document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
  for (const el of document.querySelectorAll('[data-en]')) el.textContent = el.dataset[lang];
  A.clearSprites(); U.resetHud();
  if (G.S) { World.build(); U.contextBar(); U.render(); }
};

G.start = (state) => {
  G.S = state;
  Hero.stop(); Hero.x = state.player.x; Hero.y = state.player.y; Hero.keys = {};
  Room.design = false; Room.ghost = Room.sel = null;
  U.close(); U.tool = 'smart'; U.nearFarm = null;
  if (!state.orders.length) G.sys.orders.refresh();
  G.setLang(state.settings.lang || (navigator.language?.startsWith('ar') ? 'ar' : 'en'), false);
  World.resetPeople();
  if (inRoom()) Room.enter(state.player.room);
  else if (World.blocked(Math.floor(Hero.x), Math.floor(Hero.y))) { Hero.x = 10.5; Hero.y = 20.4; }
  G.scene.resetView(); U.contextBar();
  G.music(playing && state.settings.music);
};

/* ---------- input ---------- */
const pointers = new Map();
let gesture = null;
const toWorld = (sx, sy) => [(sx - cw / 2) / cam.z + cam.x, (sy - ch / 2) / cam.z + cam.y];
canvas.addEventListener('pointerdown', (e) => {
  if (!playing) return;
  try { canvas.setPointerCapture(e.pointerId); } catch {}
  pointers.set(e.pointerId, [e.clientX, e.clientY]);
  if (pointers.size === 1) gesture = { sx: e.clientX, sy: e.clientY, cx: cam.x, cy: cam.y, moved: false, ghost: inRoom() && !!Room.ghost };
  else if (pointers.size === 2) { const [a, b] = [...pointers.values()]; gesture = { pinch: Math.hypot(a[0] - b[0], a[1] - b[1]) || 1, z: cam.z, moved: true }; }
});
canvas.addEventListener('pointermove', (e) => {
  if (!gesture || !pointers.has(e.pointerId)) return;
  pointers.set(e.pointerId, [e.clientX, e.clientY]);
  if (gesture.pinch) {
    if (pointers.size < 2) return;
    const [a, b] = [...pointers.values()];
    cam.z = G.clamp(gesture.z * Math.hypot(a[0] - b[0], a[1] - b[1]) / gesture.pinch, 0.45, 2.6);
    return;
  }
  const dx = e.clientX - gesture.sx, dy = e.clientY - gesture.sy;
  if (Math.hypot(dx, dy) > 9) gesture.moved = true;
  if (!gesture.moved) return;
  if (gesture.ghost) Room.drag(...toWorld(e.clientX, e.clientY));
  else { G.scene.follow = false; cam.x = gesture.cx - dx / cam.z; cam.y = gesture.cy - dy / cam.z; }
});
const up = (e) => {
  if (!pointers.delete(e.pointerId) || !gesture) return;
  if (!gesture.moved && e.type === 'pointerup') {
    const [wx, wy] = toWorld(e.clientX, e.clientY);
    inRoom() ? Room.tap(wx, wy) : World.tap(wx, wy);
  }
  if (!pointers.size) gesture = null;
};
canvas.addEventListener('pointerup', up);
canvas.addEventListener('pointercancel', up);
canvas.addEventListener('wheel', (e) => { e.preventDefault(); cam.z = G.clamp(cam.z * (e.deltaY < 0 ? 1.1 : 0.9), 0.45, 2.6); }, { passive: false });

const KEYS = { KeyW: 'up', ArrowUp: 'up', KeyS: 'down', ArrowDown: 'down', KeyA: 'left', ArrowLeft: 'left', KeyD: 'right', ArrowRight: 'right' };
window.addEventListener('keydown', (e) => {
  if (!playing || /INPUT|TEXTAREA/.test(e.target.tagName)) return;
  if (e.code === 'Escape') { U.cur ? U.close() : inRoom() && Room.cancel(); return; }
  if (U.cur || !document.getElementById('modal').hidden) return;
  if (KEYS[e.code]) { Hero.keys[KEYS[e.code]] = true; e.preventDefault(); }
  else if (e.code === 'KeyE' || e.code === 'Space') { e.preventDefault(); inRoom() ? (Room.design ? Room.confirm() : Room.action()) : World.action(); }
  else if (e.code === 'KeyR' && inRoom() && Room.design) Room.rotate();
  else if (e.code === 'KeyI') U.open('bag');
  else if (e.code === 'KeyM') U.open('map');
});
window.addEventListener('keyup', (e) => { if (KEYS[e.code]) Hero.keys[KEYS[e.code]] = false; });
window.addEventListener('blur', () => { Hero.keys = {}; });

/* ---------- lighting and weather (screen space) ---------- */
function darkness() {
  const h = G.S.min / 60;
  let a = h < 7 ? (7 - h) * 0.28 : h > 17.5 ? Math.min(0.56, (h - 17.5) * 0.22) : 0;
  if (inRoom()) a *= 0.6;
  return a;
}
function lighting() {
  const a = darkness(), h = G.S.min / 60;
  if (h > 16.5 && h < 19 && !inRoom()) { c.fillStyle = `rgba(255,140,60,${0.13 * (1 - Math.abs(h - 17.7) / 1.3)})`; c.fillRect(0, 0, cw, ch); }
  if (a <= 0.01) return;
  const lights = (inRoom() ? Room.lights() : World.lights()).map(([x, y, r]) => [(x - cam.x) * cam.z + cw / 2, (y - cam.y) * cam.z + ch / 2, r * cam.z])
    .filter(([x, y, r]) => x > -r && x < cw + r && y > -r && y < ch + r);
  lc.setTransform(dpr, 0, 0, dpr, 0, 0); lc.globalCompositeOperation = 'source-over';
  lc.clearRect(0, 0, cw, ch); lc.fillStyle = `rgba(22,28,72,${a})`; lc.fillRect(0, 0, cw, ch);
  lc.globalCompositeOperation = 'destination-out';
  for (const [x, y, r] of lights) { const g = lc.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, 'rgba(0,0,0,.85)'); g.addColorStop(1, 'rgba(0,0,0,0)'); lc.fillStyle = g; lc.fillRect(x - r, y - r, r * 2, r * 2); }
  c.drawImage(lightCv, 0, 0, cw, ch);
  c.globalCompositeOperation = 'lighter';
  for (const [x, y, r] of lights) { const g = c.createRadialGradient(x, y, 0, x, y, r * 0.7); g.addColorStop(0, `rgba(255,170,70,${a * 0.28})`); g.addColorStop(1, 'rgba(255,170,70,0)'); c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); }
  c.globalCompositeOperation = 'source-over';
}
const flakes = Array.from({ length: 110 }, () => [Math.random(), Math.random(), Math.random()]);
function weather() {
  if (inRoom()) return;
  const w = G.S.weather, season = G.sys.farm.season();
  if (w !== 'sun') { c.fillStyle = w === 'rain' ? 'rgba(50,70,110,.18)' : 'rgba(120,130,150,.12)'; c.fillRect(0, 0, cw, ch); }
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
  if (playing && !modalOpen && !sheetPause && !(inRoom() && Room.design)) G.sys.time.advance(dt * 2);
  if (inRoom()) Room.update(dt); else World.update(dt);

  if (!playing) { const [x, y] = A.P(12 + Math.sin(t * 0.08) * 7, 15 + Math.cos(t * 0.06) * 4); cam.x = x; cam.y = y; cam.z = cw < 700 ? 0.8 : 1.15; }
  else if (G.scene.follow && !(inRoom() && Room.design)) {
    let [x, y] = inRoom() ? Room.center() : A.P(Hero.x, Hero.y);
    y -= inRoom() ? 6 : 20;
    const k = Math.min(1, dt * 6); cam.x += (x - cam.x) * k; cam.y += (y - cam.y) * k;
  }

  c.setTransform(dpr, 0, 0, dpr, 0, 0);
  const g = c.createLinearGradient(0, 0, 0, ch);
  const cols = inRoom() ? ['#4b3529', '#2f211b'] : G.sys.farm.season() === 3 ? ['#cfe2ee', '#a9c4d6'] : ['#a9dcea', '#79bfd6'];
  g.addColorStop(0, cols[0]); g.addColorStop(1, cols[1]); c.fillStyle = g; c.fillRect(0, 0, cw, ch);
  c.save(); c.translate(cw / 2, ch / 2); c.scale(cam.z, cam.z); c.translate(-cam.x, -cam.y);
  if (inRoom()) Room.draw(c, null, t);
  else {
    const [x0, y0] = toWorld(0, 0), [x1, y1] = toWorld(cw, ch);
    World.draw(c, { x0, y0, x1, y1 }, t); World.drawMarker(c, dt);
  }
  c.restore();
  weather(); lighting();

  if (!playing) return;
  if ((hudT -= dt) <= 0) { hudT = 0.25; U.hud(); G.sys.progress.check(); }
  if ((liveT -= dt) <= 0) { liveT = 1; if (U.cur && U.panels[U.cur.name].live) U.render(); else if (Room.design) U.designBar(); }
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
    Hero.x = G.S.player.x; Hero.y = G.S.player.y;
    if (inRoom()) Room.enter(G.S.player.room);
    G.scene.resetView(); G.music(G.S.settings.music); G.sfx('harvest');
  };
  cont.onclick = begin;
  fresh.onclick = () => {
    const go = () => {
      const lang = G.lang; G.start(G.newState()); G.setLang(lang); G.save(); begin();
      U.modal(`<h2>${G.tr('Welcome home!', 'حيّاك في بيتك!')}</h2><p>${G.tr('This old house and a little patch of land are yours, with 500 coins.', 'هالبيت القديم وقطعة الأرض الصغيرة صاروا لك، ومعك 500 ريال.')}</p><ol><li>${G.tr('Walk up the path to your field. Tap soil to sow and water it.', 'امشِ فوق لمزرعتك. اضغط على التربة عشان تزرع وتسقي.')}</li><li>${G.tr('Sell your harvest at the market stall.', 'بع محصولك في بسطة السوق.')}</li><li>${G.tr('Enter the house to renovate and furnish it.', 'ادخل البيت ورممه وأثثه.')}</li></ol>`, [[G.tr('Let’s start', 'يلا نبدأ')]]);
    };
    if (saved) U.confirm(G.tr('Start over? Your saved estate will be erased.', 'تبدأ من جديد؟ حفظك السابق بينمسح.'), go); else go();
  };
  document.getElementById('btn-lang').onclick = () => G.setLang(G.lang === 'ar' ? 'en' : 'ar');
  document.getElementById('f-home').onclick = () => {
    if (inRoom()) return U.leaveHouse();
    U.enterHouse();
  };
  const persist = () => { if (playing) G.save(); };
  window.addEventListener('pagehide', persist);
  document.addEventListener('visibilitychange', () => document.hidden && persist());
  requestAnimationFrame(frame);
  G.debug = { begin, isPlaying: () => playing };
}
boot();
})();
