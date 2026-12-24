/* All game content lives here. Add a row to add content. */
(() => {
const D = G.data;
const item = (en, ar, icon, price, cat, extra = {}) => ({ n: [en, ar], icon, price, cat, ...extra });

D.SEASONS = [['Spring', 'الربيع'], ['Summer', 'الصيف'], ['Autumn', 'الخريف'], ['Winter', 'الشتاء']];
D.SEASON_DAYS = 7;
D.XP = [0, 80, 220, 480, 900, 1500, 2400, 3600, 5200, 7500];

/* hours = watered growth hours; regrow = hours to fruit again */
D.CROPS = {
  lettuce:    { seed: 10, hours: 5,  yield: 1, level: 1, seasons: [0, 1, 2, 3], color: '#8fce5a' },
  carrot:     { seed: 12, hours: 8,  yield: 1, level: 1, seasons: [0, 2, 3], color: '#f08a2c' },
  tomato:     { seed: 22, hours: 10, yield: 1, level: 1, seasons: [0, 1, 2], regrow: 7, color: '#e2463b' },
  potato:     { seed: 15, hours: 12, yield: 2, level: 1, seasons: [0, 2, 3], color: '#c99c63' },
  wheat:      { seed: 8,  hours: 9,  yield: 2, level: 1, seasons: [0, 1, 2, 3], color: '#e6bd4f' },
  strawberry: { seed: 45, hours: 16, yield: 2, level: 2, seasons: [0, 3], regrow: 10, color: '#ee3f62' },
  corn:       { seed: 28, hours: 16, yield: 2, level: 1, seasons: [0, 1, 2], regrow: 10, color: '#f5cf3d' },
  sunflower:  { seed: 22, hours: 14, yield: 1, level: 3, seasons: [0, 1], color: '#ffc928' },
  pumpkin:    { seed: 50, hours: 32, yield: 1, level: 3, seasons: [2, 3], color: '#ee8424' },
  watermelon: { seed: 60, hours: 36, yield: 1, level: 3, seasons: [0, 1], color: '#3f9b4f' },
  grape:      { seed: 90, hours: 40, yield: 3, level: 4, seasons: [1, 2], regrow: 14, color: '#8b55b8' },
};
D.TREES = {
  apple:  { n: ['Apple tree', 'شجرة تفاح'], cost: 250, days: 3, every: 2, yield: 3, level: 3, color: '#d8423a' },
  orange: { n: ['Orange tree', 'شجرة برتقال'], cost: 320, days: 3, every: 2, yield: 3, level: 4, color: '#f59a23' },
  date:   { n: ['Date palm', 'نخلة'], cost: 600, days: 5, every: 3, yield: 6, level: 5, color: '#a9641f' },
};

D.ITEMS = {
  lettuce: item('Lettuce', 'خس', '🥬', 24, 'crop'), carrot: item('Carrot', 'جزر', '🥕', 32, 'crop'),
  tomato: item('Tomato', 'طماطم', '🍅', 28, 'crop'), potato: item('Potato', 'بطاطس', '🥔', 22, 'crop'),
  wheat: item('Wheat', 'قمح', '🌾', 14, 'crop'), strawberry: item('Strawberry', 'فراولة', '🍓', 34, 'crop'),
  corn: item('Corn', 'ذرة', '🌽', 32, 'crop'), sunflower: item('Sunflower', 'دوار الشمس', '🌻', 52, 'crop'),
  pumpkin: item('Pumpkin', 'قرع', '🎃', 150, 'crop'), watermelon: item('Watermelon', 'حبحب', '🍉', 180, 'crop'),
  grape: item('Grapes', 'عنب', '🍇', 48, 'crop'),
  apple: item('Apple', 'تفاح', '🍎', 40, 'fruit'), orange: item('Orange', 'برتقال', '🍊', 46, 'fruit'),
  date: item('Dates', 'تمر', '🌴', 50, 'fruit'),

  egg: item('Egg', 'بيض', '🥚', 30, 'animal'), milk: item('Milk', 'حليب', '🥛', 65, 'animal'),
  wool: item('Wool', 'صوف', '🧶', 80, 'animal'), honey: item('Honey', 'عسل', '🍯', 70, 'animal'),

  sugar: item('Sugar', 'سكر', '🧂', 6, 'supply', { buy: 12 }),
  beans: item('Coffee beans', 'حبوب قهوة', '🫘', 10, 'supply', { buy: 20 }),
  patty: item('Beef patty', 'لحم برجر', '🥩', 16, 'supply', { buy: 32 }),
  feed: item('Animal feed', 'علف', '🌰', 5, 'supply', { buy: 10 }),

  wood: item('Wood', 'خشب', '🪵', 8, 'material'), stone: item('Stone', 'حجر', '🪨', 8, 'material'),
  fiber: item('Fiber', 'ألياف', '🌿', 4, 'material'),

  flour: item('Flour', 'دقيق', '🌫️', 34, 'craft'), cheese: item('Cheese', 'جبن', '🧀', 160, 'craft'),
  jam: item('Strawberry jam', 'مربى فراولة', '🫙', 150, 'craft'), yarn: item('Yarn', 'خيوط', '🧵', 195, 'craft'),
  sweater: item('Sweater', 'بلوفر', '🧥', 500, 'craft'), soap: item('Honey soap', 'صابون العسل', '🧼', 170, 'craft'),
  bouquet: item('Bouquet', 'باقة ورد', '💐', 210, 'craft'), stool: item('Handmade stool', 'كرسي خشبي', '🪑', 90, 'craft'),
  fertilizer: item('Fertilizer', 'سماد', '💩', 20, 'equip', { buy: 30 }),
  sprinkler: item('Sprinkler', 'رشاش ماء', '⛲', 80, 'equip', { buy: 220 }),

  salad: item('Garden salad', 'سلطة', '🥗', 140, 'meal'), fries: item('Fries', 'بطاطس مقلية', '🍟', 80, 'meal'),
  sandwich: item('Sandwich', 'ساندويتش', '🥪', 150, 'meal'), breakfast: item('Breakfast plate', 'فطور', '🍳', 180, 'meal'),
  burger: item('Burger', 'برجر', '🍔', 230, 'meal'), pasta: item('Tomato pasta', 'مكرونة', '🍝', 170, 'meal'),
  alfredo: item('Creamy pasta', 'مكرونة بالكريمة', '🍜', 420, 'meal'), pizza: item('Pizza', 'بيتزا', '🍕', 380, 'meal'),
  soup: item('Corn soup', 'شوربة ذرة', '🥣', 220, 'meal'),
  bread: item('Bread', 'خبز', '🍞', 70, 'bakery'), cookie: item('Cookies', 'كوكيز', '🍪', 140, 'bakery'),
  cake: item('Cake', 'كيكة', '🍰', 290, 'bakery'), scake: item('Strawberry cake', 'كيكة فراولة', '🎂', 440, 'bakery'),
  pie: item('Pumpkin pie', 'فطيرة قرع', '🥧', 420, 'bakery'), pancake: item('Honey pancakes', 'بان كيك بالعسل', '🥞', 370, 'bakery'),
  icecream: item('Ice cream', 'آيس كريم', '🍨', 240, 'dessert'), maamoul: item('Maamoul', 'معمول', '🥮', 210, 'dessert'),
  coffee: item('Coffee', 'قهوة', '☕', 38, 'coffee'), latte: item('Latte', 'لاتيه', '🧋', 130, 'coffee'),
  tjuice: item('Tomato juice', 'عصير طماطم', '🍹', 80, 'juice'), cjuice: item('Carrot juice', 'عصير جزر', '🥤', 90, 'juice'),
  wjuice: item('Melon juice', 'عصير حبحب', '🍧', 260, 'juice'), ojuice: item('Orange juice', 'عصير برتقال', '🧃', 125, 'juice'),
  gjuice: item('Grape juice', 'عصير عنب', '🍷', 130, 'juice'),
};
D.ITEMS.gjuice.icon = '🧉';

/* station: appliance that must be placed at home ('bench' is the outdoor workbench) */
const R = (out, station, mins, need, level = 1, extra = {}) => ({ out, station, mins, need, level, qty: 1, ...extra });
D.RECIPES = [
  R('salad', 'counter', 20, { lettuce: 2, tomato: 1, carrot: 1 }, 1),
  R('fries', 'stove', 30, { potato: 2 }, 1),
  R('coffee', 'coffee', 15, { beans: 1 }, 2),
  R('tjuice', 'juicer', 20, { tomato: 2 }, 2),
  R('cjuice', 'juicer', 20, { carrot: 2 }, 2),
  R('bread', 'oven', 45, { flour: 1 }, 3),
  R('sandwich', 'counter', 30, { bread: 1, lettuce: 1, tomato: 1 }, 3),
  R('pasta', 'stove', 45, { flour: 1, tomato: 2 }, 3),
  R('cookie', 'oven', 50, { flour: 1, egg: 1, sugar: 1 }, 3),
  R('breakfast', 'stove', 40, { egg: 2, potato: 1, tomato: 1 }, 3),
  R('cake', 'oven', 90, { flour: 2, egg: 2, sugar: 1, milk: 1 }, 4),
  R('burger', 'stove', 60, { patty: 1, bread: 1, lettuce: 1, tomato: 1 }, 4),
  R('ojuice', 'juicer', 25, { orange: 2 }, 4),
  R('gjuice', 'juicer', 25, { grape: 2 }, 4),
  R('wjuice', 'juicer', 30, { watermelon: 1, sugar: 1 }, 4),
  R('latte', 'coffee', 25, { beans: 1, milk: 1 }, 5),
  R('maamoul', 'oven', 70, { flour: 1, date: 2, sugar: 1 }, 5),
  R('pie', 'oven', 100, { pumpkin: 1, flour: 1, egg: 1, sugar: 1 }, 5),
  R('scake', 'oven', 110, { flour: 2, egg: 2, strawberry: 3, milk: 1 }, 6),
  R('icecream', 'juicer', 60, { milk: 2, sugar: 1, strawberry: 1 }, 6),
  R('soup', 'stove', 60, { corn: 3, milk: 1 }, 6),
  R('pizza', 'oven', 90, { flour: 2, tomato: 2, cheese: 1 }, 7, { pro: true }),
  R('pancake', 'stove', 60, { flour: 2, egg: 2, milk: 1, honey: 1 }, 7, { pro: true }),
  R('alfredo', 'stove', 75, { flour: 2, milk: 2, cheese: 1 }, 7, { pro: true }),
  /* crafting */
  R('flour', 'bench', 20, { wheat: 2 }, 2),
  R('feed', 'bench', 10, { wheat: 1 }, 2, { qty: 3 }),
  R('fertilizer', 'bench', 20, { fiber: 3 }, 1),
  R('stool', 'bench', 45, { wood: 6 }, 1),
  R('sprinkler', 'bench', 60, { stone: 6, wood: 3 }, 3),
  R('jam', 'bench', 50, { strawberry: 3, sugar: 1 }, 3),
  R('bouquet', 'bench', 30, { sunflower: 3, fiber: 1 }, 3),
  R('cheese', 'bench', 90, { milk: 2 }, 6),
  R('soap', 'bench', 60, { honey: 1, milk: 1 }, 6),
  R('yarn', 'bench', 60, { wool: 2 }, 6),
  R('sweater', 'bench', 120, { yarn: 2 }, 6),
];
D.STATIONS = {
  counter: ['Prep counter', 'طاولة التحضير'], stove: ['Stove', 'طباخ'], oven: ['Oven', 'فرن'],
  coffee: ['Coffee machine', 'مكينة القهوة'], juicer: ['Juicer', 'عصّارة'], bench: ['Workbench', 'طاولة النجارة'],
};

D.ANIMALS = {
  chicken: { n: ['Chicken', 'دجاجة'], icon: '🐔', cost: 150, product: 'egg', home: 'coop' },
  cow: { n: ['Cow', 'بقرة'], icon: '🐄', cost: 900, product: 'milk', home: 'barn' },
  sheep: { n: ['Sheep', 'خروف'], icon: '🐑', cost: 1100, product: 'wool', home: 'barn' },
  bee: { n: ['Bee hive', 'خلية نحل'], icon: '🐝', cost: 450, product: 'honey', home: 'apiary' },
};
D.PENS = {
  coop: { n: ['Chicken coop', 'قن الدجاج'], build: 600, level: 2, cap: [4, 8], up: 1200 },
  barn: { n: ['Barn', 'الحظيرة'], build: 2500, level: 6, cap: [3, 6], up: 4000 },
  apiary: { n: ['Apiary', 'المنحل'], build: 900, level: 4, cap: [3, 6], up: 1500 },
};

/* land parcels: [x, y, w, h] in property tiles, all behind the house */
D.PARCELS = [
  { rect: [13, 11, 6, 4], cost: 0, level: 1 },
  { rect: [20, 11, 6, 4], cost: 500, level: 2 },
  { rect: [13, 6, 6, 4], cost: 1200, level: 4 },
  { rect: [13, 1, 11, 4], cost: 2800, level: 6 },
  { rect: [20, 6, 6, 4], cost: 4500, level: 8 },
];

D.VEHICLES = {
  bike: { n: ['Bicycle', 'دراجة'], icon: '🚲', cost: 800, level: 3, speed: 1.45 },
  scooter: { n: ['Scooter', 'سكوتر'], icon: '🛵', cost: 3500, level: 6, speed: 1.9 },
  car: { n: ['Car', 'سيارة'], icon: '🚗', cost: 15000, level: 9, speed: 2.5 },
};

/* accepts: item categories or ids. goods: wholesale stock any shop can reorder. */
const B = (n, icon, price, renov, upkeep, traffic, level, accepts, goods, color) => ({ n, icon, price, renov, upkeep, traffic, level, accepts, goods, color });
D.SHOPS = {
  coffee: B(['Coffee shop', 'المقهى'], '☕', 2800, 1200, 60, 34, 5, ['coffee', 'dessert', 'bakery'], { cost: 5, sell: 16 }, '#a8714a'),
  juice: B(['Juice bar', 'محل العصير'], '🧃', 3800, 1500, 70, 34, 5, ['juice', 'fruit', 'dessert'], { cost: 6, sell: 17 }, '#f0a23c'),
  flower: B(['Flower shop', 'محل الورد'], '💐', 4500, 1800, 70, 28, 6, ['sunflower', 'bouquet'], { cost: 14, sell: 36 }, '#e2789c'),
  bakery: B(['Bakery', 'المخبز'], '🥐', 6000, 2500, 110, 40, 6, ['bakery', 'dessert'], { cost: 9, sell: 24 }, '#d9a05b'),
  grocery: B(['Grocery store', 'البقالة'], '🛒', 9000, 3500, 160, 46, 7, ['crop', 'fruit', 'animal', 'craft'], { cost: 14, sell: 30 }, '#6fa85a'),
  hardware: B(['Hardware store', 'محل العدد'], '🔨', 11000, 4000, 180, 30, 7, ['material', 'equip'], { cost: 34, sell: 76 }, '#7b8794'),
  restaurant: B(['Restaurant', 'المطعم'], '🍽️', 16000, 7000, 320, 44, 8, ['meal', 'dessert', 'juice', 'coffee'], { cost: 30, sell: 68 }, '#c2554b'),
  clothing: B(['Clothing store', 'محل الملابس'], '👕', 14000, 5500, 240, 32, 8, ['sweater', 'yarn'], { cost: 50, sell: 108 }, '#6c7fc4'),
  furniture: B(['Furniture store', 'محل الأثاث'], '🛋️', 22000, 8000, 350, 24, 9, ['stool'], { cost: 140, sell: 300 }, '#9b7a5c'),
  supermarket: B(['Supermarket', 'السوبرماركت'], '🏬', 45000, 15000, 700, 90, 9, ['crop', 'fruit', 'animal', 'craft', 'bakery', 'juice'], { cost: 18, sell: 38 }, '#3e9e9a'),
};
D.ROLES = {
  cashier: { n: ['Cashier', 'كاشير'], wage: 90, shop: true, d: ['Keeps a shop selling all day', 'يخلي المحل يبيع طول اليوم'] },
  manager: { n: ['Store manager', 'مدير محل'], wage: 180, shop: true, d: ['Restocks 3 shops per star, +25% customers at their own', 'يعبّي 3 محلات لكل نجمة، و +25% زباين لمحله'] },
  chef: { n: ['Chef', 'طباخ'], wage: 140, d: ['Cooks your chosen recipe at home', 'يطبخ الوصفة اللي تختارها في البيت'] },
  farmer: { n: ['Farm worker', 'مزارع'], wage: 110, d: ['Waters, harvests, replants, feeds animals', 'يسقي ويحصد ويزرع ويعلف الحيوانات'] },
  courier: { n: ['Delivery worker', 'مندوب توصيل'], wage: 100, d: ['Delivers orders you have stock for', 'يوصّل الطلبات المتوفرة عندك'] },
};

/* furniture: size in tiles [w,d]; layer 'rug' or 'wall' are special */
const F = (n, cat, price, size, level = 1, extra = {}) => ({ n, cat, price, size, level, ...extra });
D.FURN = {
  sofa: F(['Sofa', 'كنبة'], 'seat', 260, [2, 1]), armchair: F(['Armchair', 'كرسي مريح'], 'seat', 150, [1, 1]),
  chair: F(['Chair', 'كرسي'], 'seat', 60, [1, 1]), stoolf: F(['Stool', 'مقعد صغير'], 'seat', 35, [1, 1]),
  bed: F(['Single bed', 'سرير'], 'bed', 280, [2, 2], 1, { use: 'sleep' }), dbed: F(['King bed', 'سرير كبير'], 'bed', 1400, [3, 2], 6, { use: 'sleep' }),
  wardrobe: F(['Wardrobe', 'دولاب'], 'bed', 240, [2, 1], 1, { use: 'wardrobe' }), nightstand: F(['Nightstand', 'كومدينو'], 'bed', 70, [1, 1]),
  table: F(['Table', 'طاولة'], 'table', 110, [2, 1]), ctable: F(['Coffee table', 'طاولة قهوة'], 'table', 80, [1, 1]),
  dtable: F(['Dining table', 'طاولة طعام'], 'table', 420, [3, 2], 3),
  tv: F(['Television', 'تلفزيون'], 'tech', 320, [2, 1], 1, { use: 'tv' }), desk: F(['Desk', 'مكتب'], 'tech', 180, [2, 1]),
  computer: F(['Computer desk', 'مكتب كمبيوتر'], 'tech', 650, [2, 1], 3, { use: 'computer' }),
  console: F(['Gaming setup', 'جلسة قيمنق'], 'tech', 1200, [2, 1], 4, { use: 'game' }),
  arcade: F(['Arcade cabinet', 'جهاز أركيد'], 'tech', 900, [1, 1], 5, { use: 'game' }),
  counter: F(['Prep counter', 'طاولة تحضير'], 'kitchen', 120, [1, 1], 1, { station: 'counter' }),
  stove: F(['Stove', 'طباخ'], 'kitchen', 250, [1, 1], 1, { station: 'stove' }),
  oven: F(['Oven', 'فرن'], 'kitchen', 500, [1, 1], 2, { station: 'oven' }),
  coffeem: F(['Coffee machine', 'مكينة قهوة'], 'kitchen', 380, [1, 1], 2, { station: 'coffee' }),
  juicer: F(['Juicer', 'عصّارة'], 'kitchen', 300, [1, 1], 2, { station: 'juicer' }),
  fridge: F(['Fridge', 'ثلاجة'], 'kitchen', 350, [1, 1], 1, { use: 'bag' }), sink: F(['Sink', 'مغسلة'], 'kitchen', 130, [1, 1]),
  toilet: F(['Toilet', 'مرحاض'], 'bath', 90, [1, 1]), bathtub: F(['Bathtub', 'بانيو'], 'bath', 420, [2, 1], 1, { use: 'bath' }),
  basin: F(['Wash basin', 'مغسلة حمام'], 'bath', 110, [1, 1], 1, { use: 'bath' }),
  plant: F(['Potted plant', 'نبتة'], 'plant', 45, [1, 1]), bigplant: F(['Palm plant', 'نخلة زينة'], 'plant', 130, [1, 1], 2),
  floorlamp: F(['Floor lamp', 'أباجورة'], 'light', 95, [1, 1], 1, { light: true }),
  tablelamp: F(['Lantern', 'فانوس'], 'light', 70, [1, 1], 1, { light: true }),
  chandelier: F(['Crystal lamp', 'ثريا واقفة'], 'light', 1600, [1, 1], 9, { light: true, lux: true }),
  bookshelf: F(['Bookshelf', 'مكتبة'], 'decor', 190, [2, 1], 1, { use: 'read' }),
  box: F(['Storage crates', 'صناديق تخزين'], 'decor', 80, [1, 1], 1, { use: 'bag' }),
  fireplace: F(['Fireplace', 'مشب'], 'decor', 850, [2, 1], 4, { light: true }),
  dallah: F(['Arabic coffee corner', 'ركن القهوة العربية'], 'decor', 460, [1, 1], 2),
  majlis: F(['Floor majlis', 'جلسة عربية'], 'seat', 540, [3, 1], 2),
  aquarium: F(['Aquarium', 'حوض سمك'], 'decor', 780, [2, 1], 5, { light: true }),
  piano: F(['Grand piano', 'بيانو'], 'decor', 4200, [2, 2], 9, { lux: true }),
  statue: F(['Golden falcon', 'صقر ذهبي'], 'decor', 3000, [1, 1], 9, { lux: true }),
  rug: F(['Rug', 'سجادة'], 'rug', 90, [3, 2], 1, { layer: 'rug' }), bigrug: F(['Persian carpet', 'زولية فاخرة'], 'rug', 480, [4, 3], 4, { layer: 'rug' }),
  window: F(['Window', 'نافذة'], 'wall', 120, [2, 1], 1, { layer: 'wall' }), painting: F(['Painting', 'لوحة'], 'wall', 85, [1, 1], 1, { layer: 'wall' }),
  door: F(['Door', 'باب'], 'wall', 150, [1, 1], 1, { layer: 'wall' }), clock: F(['Wall clock', 'ساعة حائط'], 'wall', 65, [1, 1], 1, { layer: 'wall' }),
  shelf: F(['Wall shelf', 'رف'], 'wall', 75, [2, 1], 1, { layer: 'wall' }),
};
D.FCATS = {
  seat: ['Seating', 'جلسات'], bed: ['Bedroom', 'غرفة النوم'], table: ['Tables', 'طاولات'], tech: ['Tech', 'أجهزة'],
  kitchen: ['Kitchen', 'المطبخ'], bath: ['Bathroom', 'الحمام'], decor: ['Decor', 'ديكور'], plant: ['Plants', 'نباتات'],
  light: ['Lighting', 'إضاءة'], rug: ['Carpets', 'سجاد'], wall: ['Wall', 'الجدار'],
};
D.STYLES = {
  classic: { n: ['Rustic', 'ريفي'], level: 1, wood: '#a9734a', fabric: '#7f9e76', accent: '#e8d5b0', metal: '#8d8a86', mul: 1 },
  modern: { n: ['Modern', 'مودرن'], level: 2, wood: '#d8c3a5', fabric: '#4f6d8f', accent: '#f4f1ec', metal: '#b9c2ca', mul: 1.3 },
  blush: { n: ['Blossom', 'وردي'], level: 3, wood: '#c9906f', fabric: '#d9808c', accent: '#fbe6df', metal: '#c9a9a6', mul: 1.4 },
  luxury: { n: ['Luxury', 'فاخر'], level: 7, wood: '#5b3626', fabric: '#7b2f55', accent: '#e9c46a', metal: '#d4af37', mul: 2.5 },
};
D.WALLS = [
  { n: ['Cream paint', 'دهان كريمي'], c: '#efe0c4', c2: '#e6d3b0', p: 'plain', cost: 0 },
  { n: ['Sage paint', 'دهان زيتي'], c: '#b9ccaa', c2: '#aac09a', p: 'plain', cost: 120 },
  { n: ['Sky stripes', 'خطوط سماوية'], c: '#cfe0ea', c2: '#aecbdc', p: 'stripes', cost: 220 },
  { n: ['Rose dots', 'ورق منقط'], c: '#f3d5d0', c2: '#dfa8a6', p: 'dots', cost: 260 },
  { n: ['Red brick', 'طوب أحمر'], c: '#b8674f', c2: '#8f4a39', p: 'brick', cost: 450 },
  { n: ['Najdi pattern', 'نقش نجدي'], c: '#e8cfa3', c2: '#9c5a34', p: 'najd', cost: 600 },
  { n: ['Royal panels', 'ألواح ملكية'], c: '#2f4f5f', c2: '#d4af37', p: 'panel', cost: 1800 },
];
D.FLOORS = [
  { n: ['Oak planks', 'خشب بلوط'], c: '#c4915c', c2: '#b07d4b', p: 'plank', cost: 0 },
  { n: ['Walnut planks', 'خشب جوز'], c: '#8a5a3b', c2: '#774a30', p: 'plank', cost: 250 },
  { n: ['White tiles', 'بلاط أبيض'], c: '#ece8e1', c2: '#d6d0c6', p: 'tile', cost: 280 },
  { n: ['Terracotta', 'بلاط فخاري'], c: '#cf7f57', c2: '#bd6d47', p: 'tile', cost: 320 },
  { n: ['Soft carpet', 'موكيت'], c: '#9aa7c4', c2: '#8d9ab8', p: 'plain', cost: 380 },
  { n: ['Marble', 'رخام'], c: '#e9e6e2', c2: '#bfb8b0', p: 'marble', cost: 1600 },
];
/* one house: every room has a fixed place [x, y] on the floor plan and a size [w, d] */
const RM = (n, at, size, cost, level, start) => ({ n, at, size, cost, level, start: !!start });
D.ROOMS = {
  bedroom: RM(['Bedroom', 'غرفة النوم'], [0, 0], [5, 5], 300, 1, true),
  kitchen: RM(['Kitchen', 'المطبخ'], [5, 0], [5, 5], 450, 1, true),
  living: RM(['Living room', 'الصالة'], [0, 5], [6, 5], 350, 1, true),
  bathroom: RM(['Bathroom', 'الحمام'], [6, 5], [4, 5], 250, 1, true),
  dining: RM(['Dining room', 'غرفة الطعام'], [10, 0], [5, 5], 1200, 3),
  storage: RM(['Storage room', 'المستودع الداخلي'], [15, 0], [4, 5], 1000, 3),
  office: RM(['Office', 'المكتب'], [10, 5], [5, 5], 1800, 4),
  gaming: RM(['Gaming room', 'غرفة الألعاب'], [15, 5], [5, 5], 3000, 5),
  majlis: RM(['Majlis', 'المجلس'], [0, 10], [6, 5], 5000, 6),
  master: RM(['Master suite', 'الجناح الملكي'], [6, 10], [7, 5], 9000, 7),
  sunroom: RM(['Sunroom', 'الجلسة الزجاجية'], [13, 10], [5, 5], 7000, 8),
};

/* a newly built room arrives with a few basics so the house never shows bare floors: [id, x, y] or [id, wall, pos] */
D.STARTER = {
  dining: [['dtable', 1, 1], ['chair', 1, 3], ['chair', 3, 3], ['plant', 0, 0], ['window', 'R', 1]],
  storage: [['box', 0, 0], ['box', 1, 0], ['box', 3, 4], ['shelf', 'R', 1]],
  office: [['bookshelf', 0, 0], ['desk', 2, 1], ['chair', 2, 2], ['plant', 4, 0], ['clock', 'R', 1]],
  gaming: [['rug', 1, 1], ['console', 1, 0], ['arcade', 4, 0], ['armchair', 2, 3]],
  majlis: [['rug', 1, 1], ['majlis', 0, 0], ['majlis', 3, 0], ['ctable', 2, 2], ['dallah', 5, 4]],
  master: [['bigrug', 1, 1], ['dbed', 0, 0], ['nightstand', 3, 0], ['wardrobe', 5, 0], ['bigplant', 6, 4]],
  sunroom: [['rug', 1, 1], ['armchair', 1, 1], ['ctable', 2, 2], ['bigplant', 4, 0], ['plant', 0, 4]],
};

D.NPCS = [
  { id: 'abu', n: ['Abu Fahad', 'أبو فهد'], role: ['Neighbour', 'جارنا'], home: [27, 35], look: { skin: 1, hair: 0, hc: 0, shirt: '#f4f1ea', pants: '#f4f1ea', outfit: 'thobe', acc: 'shemagh' }, lines: [['Morning neighbour! That old house has good bones.', 'صباح الخير يا جار! هالبيت القديم أساسه زين.'], ['Water before you sleep and the crops will thank you.', 'اسقِ زرعك قبل لا تنام وبيشكرك.'], ['My father grew dates right here.', 'أبوي كان يزرع تمر في هالحارة.']] },
  { id: 'noura', n: ['Noura', 'نورة'], role: ['Florist', 'بائعة الورد'], home: [9, 10], city: true, look: { skin: 1, hair: 3, hc: 1, shirt: '#d9808c', pants: '#54465a', outfit: 'hoodie', acc: 'none' }, lines: [['Sunflowers sell beautifully in spring.', 'دوار الشمس يمشي بقوة في الربيع.'], ['A rainy day saves you all the watering!', 'يوم المطر يكفيك السقي!']] },
  { id: 'salem', n: ['Salem', 'سالم'], role: ['Farmer', 'مزارع'], home: [9, 26], look: { skin: 2, hair: 1, hc: 0, shirt: '#6f8f4e', pants: '#6b5437', outfit: 'tee', acc: 'cap' }, lines: [['Fertilizer means faster crops and better quality.', 'السماد يسرّع الزرع ويرفع جودته.'], ['Craft a sprinkler and forget the watering can.', 'سوّ رشاش وارتاح من السقي.'], ['Pet your animals daily. Happy animals give gold produce.', 'دلّع حيواناتك كل يوم، المبسوطة تعطيك إنتاج ذهبي.']] },
  { id: 'huda', n: ['Chef Huda', 'الشيف هدى'], role: ['Friend', 'صديقة'], home: [21, 10], city: true, look: { skin: 0, hair: 4, hc: 2, shirt: '#ffffff', pants: '#3f3f46', outfit: 'jacket', acc: 'glasses' }, lines: [['Better ingredients, better price. Always.', 'المكونات الأحسن تعني سعر أحسن، دايماً.'], ['A pro kitchen cooks much faster.', 'المطبخ الاحترافي أسرع بكثير.']] },
  { id: 'majed', n: ['Majed', 'ماجد'], role: ['Delivery rider', 'مندوب'], home: [13, 20], city: true, look: { skin: 2, hair: 2, hc: 0, shirt: '#e8913a', pants: '#2f3b52', outfit: 'jacket', acc: 'cap' }, lines: [['Check the orders board, people pay extra for delivery.', 'شيّك على الطلبات، الناس تدفع زيادة للتوصيل.'], ['A scooter would cut your trips in half.', 'السكوتر يقصّر عليك المشوار للنص.']] },
  { id: 'reem', n: ['Reem', 'ريم'], role: ['Customer', 'زبونة'], home: [7, 15], city: true, look: { skin: 1, hair: 3, hc: 3, shirt: '#7c6bb0', pants: '#35405a', outfit: 'tee', acc: 'headphones' }, lines: [['I would queue for good strawberry cake.', 'أوقف طابور عشان كيكة فراولة زينة.'], ['Your place is looking lovely!', 'ما شاء الله، مكانك صاير يفتح النفس!']] },
  { id: 'omar', n: ['Omar', 'عمر'], role: ['Shopkeeper', 'راعي الدكان'], home: [18, 20], city: true, look: { skin: 0, hair: 2, hc: 1, shirt: '#3e8f8a', pants: '#4a4036', outfit: 'tee', acc: 'glasses' }, lines: [['Reputation is everything: never let a shelf run empty.', 'السمعة أهم شي: لا تخلي الرف فاضي.'], ['A manager reorders goods for you.', 'المدير يطلب البضاعة بدالك.']] },
  { id: 'khalid', n: ['Khalid', 'خالد'], role: ['Old friend', 'خويّك القديم'], home: [18, 13], city: true, look: { skin: 2, hair: 0, hc: 0, shirt: '#2f3b52', pants: '#8a8f99', outfit: 'hoodie', acc: 'none' }, lines: [['From one tiny farm to an empire? I believe it.', 'من مزرعة صغيرة لإمبراطورية؟ أنا مصدقك.'], ['Do not forget to sleep, boss.', 'لا تنسى تنام يا معزّب.']] },
];

/* quests: [id, level, stat, goal, coins, xp, en, ar] */
D.QUESTS = [
  ['plant5', 1, 'planted', 5, 60, 25, 'Plant 5 seeds', 'ازرع 5 بذور'],
  ['water5', 1, 'watered', 5, 40, 20, 'Water 5 crops', 'اسقِ 5 نباتات'],
  ['harv5', 1, 'harvested', 5, 100, 40, 'Harvest 5 crops', 'احصد 5 محاصيل'],
  ['tom10', 1, 'h_tomato', 10, 300, 80, 'Harvest 10 tomatoes', 'احصد 10 طماطم'],
  ['liv', 1, 'reno_living', 1, 150, 60, 'Renovate the living room', 'رمّم الصالة'],
  ['clear8', 1, 'cleared', 8, 80, 30, 'Clear 8 obstacles', 'نظّف 8 عوائق'],
  ['furn3', 1, 'placed', 3, 100, 40, 'Place 3 pieces of furniture', 'رتّب 3 قطع أثاث'],
  ['talk5', 1, 'talked', 5, 80, 30, 'Chat with people 5 times', 'سولف مع الناس 5 مرات'],
  ['bed', 2, 'reno_bedroom', 1, 150, 60, 'Renovate the bedroom', 'رمّم غرفة النوم'],
  ['coop', 2, 'pen_coop', 1, 250, 90, 'Build a chicken coop', 'ابنِ قن دجاج'],
  ['land', 2, 'parcels', 1, 300, 90, 'Expand the farm', 'وسّع المزرعة'],
  ['meal5', 2, 'cooked', 5, 300, 110, 'Prepare 5 dishes or drinks', 'حضّر 5 أطباق أو مشروبات'],
  ['order1', 2, 'delivered', 1, 200, 70, 'Complete a delivery order', 'وصّل طلب'],
  ['e5k', 2, 'earned', 5000, 500, 160, 'Earn 5,000 coins in total', 'اكسب 5,000 ريال بالمجموع'],
  ['room', 3, 'rooms', 1, 500, 160, 'Add a new room to the house', 'أضف غرفة جديدة للبيت'],
  ['green', 4, 'greenhouse', 1, 600, 180, 'Build the greenhouse', 'ابنِ البيت المحمي'],
  ['coffee', 5, 'own_coffee', 1, 800, 250, 'Buy the coffee shop', 'اشترِ المقهى'],
  ['staff', 5, 'hired', 1, 400, 120, 'Hire your first employee', 'وظّف أول موظف'],
  ['bakery', 6, 'own_bakery', 1, 1200, 350, 'Buy the bakery', 'اشترِ المخبز'],
  ['anim6', 6, 'animals', 6, 800, 250, 'Keep 6 animals or hives', 'ربِّ 6 حيوانات أو خلايا'],
  ['grocery', 7, 'own_grocery', 1, 1500, 400, 'Buy the grocery store', 'اشترِ البقالة'],
  ['rest', 8, 'own_restaurant', 1, 3000, 600, 'Open the restaurant', 'افتح المطعم'],
  ['car', 9, 'veh_car', 1, 2000, 500, 'Buy a car', 'اشترِ سيارة'],
  ['empire', 10, 'shops', 10, 25000, 2000, 'Own all 10 businesses', 'امتلك المحلات العشرة كلها'],
];
/* achievements: [id, icon, stat, goal, en, ar] */
D.ACH = [
  ['first', '🌱', 'harvested', 1, 'First harvest', 'أول حصاد'], ['green', '🧑‍🌾', 'harvested', 200, 'Green thumb', 'يد خضراء'],
  ['chef', '👨‍🍳', 'cooked', 50, 'Home chef', 'شيف البيت'], ['rich', '💰', 'earned', 50000, 'Entrepreneur', 'رائد أعمال'],
  ['mogul', '👑', 'earned', 500000, 'Mogul', 'هامور'], ['deco', '🛋️', 'placed', 30, 'Decorator', 'مصمم ديكور'],
  ['mansion', '🏰', 'rooms', 7, 'Grand estate', 'القصر اكتمل'], ['boss', '💼', 'hired', 5, 'The boss', 'المعزّب'],
  ['tycoon', '🏙️', 'shops', 5, 'Tycoon', 'تاجر كبير'], ['social', '🤝', 'talked', 60, 'Good neighbour', 'راعي واجب'],
  ['rider', '📦', 'delivered', 20, 'Reliable delivery', 'توصيل مضمون'], ['zoo', '🐄', 'animals', 10, 'Full barn', 'حلال وفير'],
];
/* seasonal events happen on day 5 of each season */
D.EVENTS = [
  { n: ['Flower Fair', 'مهرجان الزهور'], d: ['Flowers and shops earn +40% today', 'الورد والمحلات +40% اليوم'], boost: ['sunflower', 'bouquet'], gift: { fertilizer: 5 } },
  { n: ['Summer Market', 'سوق الصيف'], d: ['Juices and fruit earn +40% today', 'العصاير والفواكه +40% اليوم'], boost: ['juice', 'fruit', 'watermelon'], gift: { sugar: 6 } },
  { n: ['Harvest Festival', 'مهرجان الحصاد'], d: ['Crops earn +40% today', 'المحاصيل +40% اليوم'], boost: ['crop'], gift: { sprinkler: 1 } },
  { n: ['Winter Lights', 'ليالي الشتاء'], d: ['Hot food and coffee earn +40% today', 'الأكل الحار والقهوة +40% اليوم'], boost: ['meal', 'coffee', 'bakery'], gift: { beans: 8 } },
];
})();
