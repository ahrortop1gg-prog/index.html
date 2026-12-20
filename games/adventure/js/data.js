'use strict';
/* ===== Земли Легенд — данные и чистая логика (без DOM, проверяется в Node) ===== */
const WR = 250, VR = 36, MOVE_R = WR - 22, WL = -1.2;
const LAKE = { x: 50, z: 40, r: 17 };
// миры: главный круг и новые земли за вратами
const WORLDS = [
  { id: 'main', n: 'Земли Легенд', cx: 0, cz: 0, R: WR },
  { id: 'sakura', n: 'Долина сакуры', cx: -1000, cz: 0, R: 175, b: 5, lv: [18, 27] },
  { id: 'dark', n: 'Тёмное царство', cx: -1700, cz: 0, R: 175, b: 6, lv: [26, 35] },
  { id: 'marsh', n: 'Светящиеся топи', cx: -2400, cz: 0, R: 175, b: 7, lv: [34, 43] },
  { id: 'sky', n: 'Небесные острова', cx: -3100, cz: 0, R: 175, b: 8, lv: [42, 51] },
  { id: 'dream', n: 'Царство тёмных снов', cx: -3800, cz: 0, R: 175, b: 9, lv: [54, 64] },
  { id: 'astral', n: 'Звёздный предел', cx: -4500, cz: 0, R: 175, b: 10, lv: [70, 82] },
  { id: 'clock', n: 'Заводной город', cx: -5200, cz: 0, R: 175, b: 11, lv: [112, 122] },
  { id: 'sea', n: 'Затонувшее царство', cx: -5900, cz: 0, R: 175, b: 12, lv: [126, 136] }
];
function worldAt(x, z) { return x > -500 ? WORLDS[0] : WORLDS[clamp(Math.round((-x - 1000) / 700) + 1, 1, WORLDS.length - 1)]; }
const VILLAGES = [
  { id: 'home', n: 'Тихая Гавань', x: 0, z: 0, r: VR },
  { id: 'forest', n: 'Лесной приют', x: -128, z: 6, r: 13, b: 1 },
  { id: 'oasis', n: 'Оазис Заиры', x: 128, z: -8, r: 13, b: 2 },
  { id: 'north', n: 'Северный стан', x: -6, z: -128, r: 13, b: 3 },
  { id: 'forge', n: 'Пепельная кузня', x: 8, z: 128, r: 13, b: 4 },
  { id: 'hanami', n: 'Ханами', x: -1000, z: 0, r: 14, b: 5 },
  { id: 'bastion', n: 'Последний оплот', x: -1700, z: 0, r: 14, b: 6 },
  { id: 'glow', n: 'Грибная слобода', x: -2400, z: 0, r: 14, b: 7 },
  { id: 'aerie', n: 'Облачная гавань', x: -3100, z: 0, r: 14, b: 8 },
  { id: 'dreamcamp', n: 'Привал сновидцев', x: -3800, z: 0, r: 14, b: 9 },
  { id: 'beacon', n: 'Маяк Вечности', x: -4500, z: 0, r: 14, b: 10 },
  { id: 'cogtown', n: 'Медный квартал', x: -5200, z: 0, r: 14, b: 11 },
  { id: 'pearl', n: 'Жемчужная гавань', x: -5900, z: 0, r: 14, b: 12 }
];
const VIL = {}; VILLAGES.forEach(v => { VIL[v.id] = v; });
// особые места с боссами
const LANDMARKS = [
  { id: 'glade', n: 'Слизневая лощина', x: -48, z: 50, r: 15, boss: 'slimeking', l: 4, mk: 'slime', ml: 3 },
  { id: 'camp', n: 'Лагерь разбойников', x: -176, z: -70, r: 17, boss: 'ataman', l: 10, mk: 'bandit', ml: 9 },
  { id: 'pyramid', n: 'Пирамида Забытого царя', x: 186, z: 42, r: 18, boss: 'pharaoh', l: 14, mk: 'skel', ml: 12 },
  { id: 'citadel', n: 'Ледяная цитадель', x: 78, z: -176, r: 17, boss: 'witch', l: 16, mk: 'icewolf', ml: 14 },
  { id: 'altar', n: 'Чёрный алтарь', x: -78, z: 176, r: 17, boss: 'archdemon', l: 18, mk: 'imp', ml: 16 },
  { id: 'rift', n: 'Разлом Бездны', x: 150, z: 150, r: 20, boss: 'voidlord', l: 23, mk: 'demon', ml: 17 },
  { id: 'titan', n: 'Гнездо Титана', x: 150, z: -150, r: 18, boss: 'titan', l: 28, mk: 'yeti', ml: 19, leg: 1 },
  { id: 'hydra', n: 'Логово Гидры', x: -150, z: -150, r: 18, boss: 'hydra', l: 34, mk: 'bear', ml: 21, leg: 1 },
  { id: 'lich', n: 'Трон Короля-лича', x: -150, z: 150, r: 18, boss: 'lichking', l: 40, mk: 'knightd', ml: 24, leg: 1 },
  { id: 'shrine', n: 'Храм девятихвостой лисы', x: -1000 - 96, z: -62, r: 17, boss: 'ninetails', l: 22, mk: 'kitsune', ml: 20 },
  { id: 'grove', n: 'Бамбуковая роща они', x: -1000 + 104, z: -48, r: 17, boss: 'onilord', l: 25, mk: 'oni', ml: 22 },
  { id: 'pagoda', n: 'Замок сёгуна', x: -1000 + 6, z: -122, r: 19, boss: 'shogun', l: 28, mk: 'samurai', ml: 25 },
  { id: 'crypt', n: 'Костяной погост', x: -1700 + 100, z: -58, r: 18, boss: 'bonedragon', l: 30, mk: 'ghoul', ml: 28 },
  { id: 'swamp', n: 'Кровавое болото', x: -1700 - 102, z: -50, r: 17, boss: 'vampq', l: 33, mk: 'bat', ml: 31 },
  { id: 'castle', n: 'Чёрный замок', x: -1700 - 4, z: -124, r: 20, boss: 'darkking', l: 36, mk: 'knightd', ml: 34 },
  { id: 'sporepit', n: 'Споровая яма', x: -2400 + 100, z: -58, r: 17, boss: 'sporequeen', l: 38, mk: 'sporeling', ml: 36, gen: 1 },
  { id: 'serpent', n: 'Логово болотного змея', x: -2400 - 102, z: -50, r: 18, boss: 'swampwyrm', l: 41, mk: 'marshhound', ml: 39, gen: 1 },
  { id: 'elder', n: 'Роща древнего гриба', x: -2400 + 4, z: -122, r: 18, boss: 'elderfungus', l: 44, mk: 'fungor', ml: 42, gen: 1 },
  { id: 'aviary', n: 'Гнездо птицы Рух', x: -3100 - 100, z: -56, r: 18, boss: 'roc', l: 46, mk: 'griffin', ml: 44, gen: 1 },
  { id: 'stormspire', n: 'Шпиль бурь', x: -3100 + 102, z: -50, r: 17, boss: 'stormlord', l: 49, mk: 'windsp', ml: 47, gen: 1 },
  { id: 'sanctum', n: 'Небесное святилище', x: -3100 + 4, z: -118, r: 21, boss: 'seraph', l: 52, mk: 'skyknight', ml: 50, gen: 1 },
  { id: 'nightthrone', n: 'Трон кошмаров', x: -3800 + 2, z: -116, r: 23, boss: 'nightlord', l: 90, mk: 'mirror', ml: 64, gen: 1 },
  { id: 'observ', n: 'Обсерватория звездочёта', x: -4500 + 112, z: 12, r: 19, boss: 'astromancer', l: 84, mk: 'astralkn', ml: 80, gen: 1 },
  { id: 'crater', n: 'Кратер кометы', x: -4500 - 110, z: 24, r: 19, boss: 'cometbeast', l: 88, mk: 'cometling', ml: 82, gen: 1 },
  { id: 'eclipse', n: 'Чёрное солнце', x: -4500 - 6, z: 118, r: 20, boss: 'eclipse', l: 92, mk: 'voidwalker', ml: 82, mn: 5, gen: 1 },
  { id: 'worldend', n: 'Край миров', x: -4500 + 4, z: -116, r: 24, boss: 'worldeater', l: 110, mk: 'starmaw', ml: 84, mn: 6, gen: 1 },
  { id: 'workshop', n: 'Мастерская Часовщика', x: -5200 + 112, z: 12, r: 19, boss: 'clockmaker', l: 124, mk: 'clocksol', ml: 120, gen: 1 },
  { id: 'boiler', n: 'Великая котельная', x: -5200 - 110, z: 24, r: 19, boss: 'steamcol', l: 126, mk: 'steamgolem', ml: 122, gen: 1 },
  { id: 'gearthrone', n: 'Трон шестерёнок', x: -5200 - 6, z: 118, r: 20, boss: 'gearqueen', l: 128, mk: 'drone', ml: 122, mn: 5, gen: 1 },
  { id: 'coremech', n: 'Сердце механизма', x: -5200 + 4, z: -116, r: 24, boss: 'greatmech', l: 138, mk: 'mechhound', ml: 124, mn: 6, gen: 1 },
  { id: 'krakenpit', n: 'Логово кракена', x: -5900 + 112, z: 12, r: 19, boss: 'kraken', l: 138, mk: 'crabk', ml: 134, gen: 1 },
  { id: 'sirenreef', n: 'Поющий риф', x: -5900 - 110, z: 24, r: 19, boss: 'sirenqueen', l: 140, mk: 'siren', ml: 136, mn: 5, gen: 1 },
  { id: 'seathrone', n: 'Дворец Морского царя', x: -5900 - 6, z: 118, r: 20, boss: 'seaking', l: 142, mk: 'shark', ml: 136, mn: 5, gen: 1 },
  { id: 'abyss', n: 'Бездна Левиафана', x: -5900 + 4, z: -116, r: 24, boss: 'leviathan', l: 160, mk: 'deepone', ml: 138, mn: 6, gen: 1 },
  { id: 'hellgate', n: 'Врата преисподней', x: 77, z: 119, r: 17, boss: 'cerberus', l: 31, mk: 'hound', ml: 29, gen: 1, leg: 1 },
  { id: 'wtower', n: 'Башня колдуна', x: -1814, z: 85, r: 20, boss: 'warlock', l: 44, mk: 'acolyte', ml: 40, mn: 7, gen: 1, leg: 1 },
  { id: 'coven', n: 'Ведьмин шабаш', x: -2283, z: 80, r: 18, boss: 'witchq', l: 45, mk: 'myconid', ml: 43, mn: 5, gen: 1, leg: 1 },
  { id: 'gorgon', n: 'Храм Горгоны', x: -3205, z: 96, r: 18, boss: 'gorgon', l: 50, mk: 'stonesn', ml: 48, gen: 1, leg: 1 }
];
// врата между мирами: lv — с какого уровня героя открыты
const GATES = [
  { id: 'g_sak', n: 'Восточные врата: Долина сакуры', x: 190, z: -80, to: { x: -1000, z: 35.5 }, lv: 15, w: 5 },
  { id: 'g_sak2', n: 'Врата домой: Земли Легенд', x: -1000, z: 30, to: { x: 190, z: -74.5 }, lv: 0, w: 0, back: 5 },
  { id: 'g_drk', n: 'Южные врата: Тёмное царство', x: 78, z: 192, to: { x: -1700, z: 35.5 }, lv: 25, w: 6 },
  { id: 'g_drk2', n: 'Врата домой: Земли Легенд', x: -1700, z: 30, to: { x: 78, z: 197.5 }, lv: 0, w: 0, back: 6 },
  { id: 'g_mar', n: 'Врата в Светящиеся топи', x: -1700, z: 126, to: { x: -2400, z: 35.5 }, lv: 32, w: 7 },
  { id: 'g_mar2', n: 'Врата назад: Тёмное царство', x: -2400, z: 30, to: { x: -1700, z: 131.5 }, lv: 0, w: 0, back: 7 },
  { id: 'g_sky', n: 'Врата на Небесные острова', x: -2400, z: 126, to: { x: -3100, z: 35.5 }, lv: 40, w: 8 },
  { id: 'g_sky2', n: 'Врата назад: Светящиеся топи', x: -3100, z: 30, to: { x: -2400, z: 131.5 }, lv: 0, w: 0, back: 8 },
  { id: 'g_drm', n: 'Врата тёмных снов', x: -3100 + 4, z: -118 - 15, to: { x: -3800, z: 35.5 }, lv: 0, w: 9, key: 1 },
  { id: 'g_drm2', n: 'Врата назад: Небесные острова', x: -3800, z: 30, to: { x: -3100 + 4, z: -118 - 9.5 }, lv: 0, w: 0, back: 9 },
  { id: 'g_ast', n: 'Звёздный портал', x: -3798 + 36, z: -112, to: { x: -4500, z: 35.5 }, lv: 0, w: 10, need: 'nightlord' },
  { id: 'g_ast2', n: 'Портал назад: Царство тёмных снов', x: -4500, z: 30, to: { x: -3798 + 36, z: -112 + 5.5 }, lv: 0, w: 0, back: 10 },
  { id: 'g_clk', n: 'Медные врата', x: -4496 + 38, z: -110, to: { x: -5200, z: 35.5 }, lv: 0, w: 11, need: 'worldeater' },
  { id: 'g_clk2', n: 'Врата назад: Звёздный предел', x: -5200, z: 30, to: { x: -4496 + 38, z: -110 + 5.5 }, lv: 0, w: 0, back: 11 },
  { id: 'g_sea', n: 'Шлюз в глубину', x: -5196 + 38, z: -110, to: { x: -5900, z: 35.5 }, lv: 0, w: 12, need: 'greatmech' },
  { id: 'g_sea2', n: 'Шлюз назад: Заводной город', x: -5900, z: 30, to: { x: -5196 + 38, z: -110 + 5.5 }, lv: 0, w: 0, back: 12 }
];
// каким путём идти из мира в мир: ближайшие врата по цепочке
function gateToward(Wa, Wb) {
  if (Wa === Wb) return null; const seen = new Set([Wa]), q = [[Wa, null]];
  while (q.length) { const [W, first] = q.shift(); for (const g of GATES) { if (worldAt(g.x, g.z) !== W) continue; const T2 = worldAt(g.to.x, g.to.z); if (seen.has(T2)) continue; const f = first || g; if (T2 === Wb) return f; seen.add(T2); q.push([T2, f]); } }
  return null;
}
const LMK = {}; LANDMARKS.forEach(v => { LMK[v.id] = v; });
function landmarkAt(x, z, m) { for (const v of LANDMARKS) if (Math.hypot(x - v.x, z - v.z) < v.r + (m || 0)) return v; return null; }
function villageAt(x, z, m) { for (const v of VILLAGES) if (Math.hypot(x - v.x, z - v.z) < v.r + (m || 0)) return v; return null; }
function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
function lerp(a, b, t) { return a + (b - a) * t; }
function sstep(a, b, x) { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }
function mkRng(seed) { let s = seed >>> 0; return () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
function hash2(x, z) { let h = (Math.imul(x | 0, 374761393) + Math.imul(z | 0, 668265263)) >>> 0; h = Math.imul(h ^ (h >>> 13), 1274126177) >>> 0; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }
function vnoise(x, z) {
  const xi = Math.floor(x), zi = Math.floor(z), fx = x - xi, fz = z - zi;
  const u = fx * fx * (3 - 2 * fx), v = fz * fz * (3 - 2 * fz);
  return lerp(lerp(hash2(xi, zi), hash2(xi + 1, zi), u), lerp(hash2(xi, zi + 1), hash2(xi + 1, zi + 1), u), v);
}
function angDiff(a, b) { let d = (a - b) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return d; }

/* ---------- биомы: 0 луга, 1 лес (запад), 2 пустыня (восток), 3 снега (север), 4 пепел (юг) ---------- */
const BIOMES = [
  { n: 'Тихие луга', col: [0.31, 0.54, 0.21], mobs: ['slime', 'boar', 'hornet', 'slimep'] },
  { n: 'Шепчущий лес', col: [0.17, 0.38, 0.17], mobs: ['wolf', 'spider', 'bandit', 'bear', 'wisp'] },
  { n: 'Золотые пески', col: [0.68, 0.56, 0.34], mobs: ['scorp', 'skel', 'sandsp', 'mummy', 'beetle'] },
  { n: 'Ледяные пики', col: [0.68, 0.74, 0.82], mobs: ['icewolf', 'yeti', 'frostsp', 'frostling', 'leopard'] },
  { n: 'Пепельные земли', col: [0.24, 0.20, 0.22], mobs: ['imp', 'lavag', 'demon', 'cultist', 'hound', 'knightd'] },
  { n: 'Долина сакуры', col: [0.42, 0.56, 0.30], mobs: ['kitsune', 'oni', 'samurai', 'yurei', 'kappa'] },
  { n: 'Тёмное царство', col: [0.33, 0.27, 0.44], mobs: ['ghoul', 'gargoyle', 'shade', 'wraithd', 'knightd', 'bat'] },
  { n: 'Светящиеся топи', col: [0.16, 0.36, 0.36], mobs: ['sporeling', 'fungor', 'firefly', 'marshhound', 'myconid'] },
  { n: 'Небесные острова', col: [0.30, 0.50, 0.66], mobs: ['harpy', 'cloudgolem', 'windsp', 'griffin', 'skyknight'] },
  { n: 'Царство тёмных снов', col: [0.30, 0.14, 0.24], mobs: ['nightmare', 'dreameater', 'phantom', 'mirror', 'horror'] },
  { n: 'Звёздный предел', col: [0.16, 0.14, 0.22], mobs: ['starhound', 'voidwalker', 'cometling', 'astralkn', 'starmaw'] },
  { n: 'Заводной город', col: [0.42, 0.30, 0.18], mobs: ['clocksol', 'gearbug', 'steamgolem', 'drone', 'mechhound'] },
  { n: 'Затонувшее царство', col: [0.10, 0.30, 0.36], mobs: ['crabk', 'siren', 'jelly', 'shark', 'deepone'] }
];
const SECT = [0, Math.PI, 0, -Math.PI / 2, Math.PI / 2];
function biomeW(x, z) {
  if (x < -500) { const w = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]; w[worldAt(x, z).b] = 1; return w; }
  const d = Math.hypot(x, z);
  const out = sstep(60, 92, d + (vnoise(x * 0.02 + 3, z * 0.02 + 7) - 0.5) * 30);
  const a = Math.atan2(z, x) + (vnoise(x * 0.012 + 11, z * 0.012 + 5) - 0.5) * 0.9;
  const w = [1 - out, 0, 0, 0, 0]; let s = 0;
  for (let i = 1; i < 5; i++) { const c = Math.max(0, Math.cos(a - SECT[i])); w[i] = c * c * c * c * c * c; s += w[i]; }
  for (let i = 1; i < 5; i++) w[i] = s > 0 ? w[i] / s * out : 0;
  return w;
}
function biomeAt(x, z) { if (x > 400) return 0; if (x < -500) return worldAt(x, z).b; const w = biomeW(x, z); let b = 0; for (let i = 1; i < 5; i++) if (w[i] > w[b]) b = i; return b; }
function terrainH(x, z) {
  if (x > 400) return 0;
  let h = terrainH0(x, z);
  for (let i = 1; i < VILLAGES.length; i++) { const v = VILLAGES[i], d = Math.hypot(x - v.x, z - v.z); if (d < v.r + 12) { if (v.h == null) v.h = terrainH0(v.x, v.z); h = lerp(h, v.h, sstep(v.r + 12, v.r, d)); } }
  for (let i = 0; i < GATES.length; i++) { const v = GATES[i], d = Math.hypot(x - v.x, z - v.z); if (d < 16) { if (v.h == null) v.h = Math.max(terrainH0(v.x, v.z), -0.4); h = lerp(h, v.h, sstep(16, 7, d)); } }
  for (let i = 0; i < LANDMARKS.length; i++) { const v = LANDMARKS[i], d = Math.hypot(x - v.x, z - v.z); if (d < v.r + 10) { if (v.h == null) v.h = Math.max(terrainH0(v.x, v.z), -0.6); h = lerp(h, v.h, sstep(v.r + 10, v.r - 2, d)); } }
  return h;
}
function terrainHW(x, z) {
  const W = worldAt(x, z), lx = x - W.cx, lz = z - W.cz, d = Math.hypot(lx, lz), k = [0, 0, 0, 0, 0, 0.8, 1.25, 0.7, 1.5, 1.3, 1.1, 0.6, 1.2][W.b];
  let h = (Math.sin(lx * 0.05 + 2.1) * Math.cos(lz * 0.044 - 0.4) * 2.2 + Math.sin(lx * 0.1 + lz * 0.08 + W.b) * 0.9 + (vnoise(x * 0.06 + 31, z * 0.06 + 17) - 0.5) * 2.4) * k;
  h *= sstep(14, 46, d); h *= 1 - 0.85 * sstep(9, 3, Math.abs(lx)) * sstep(48, 34, Math.abs(lz));
  if (d > W.R - 30) { const t = (d - (W.R - 30)) / 30; h += t * t * 40; }
  return h;
}
function terrainH0(x, z) {
  if (x < -500) return terrainHW(x, z);
  const d = Math.hypot(x, z);
  let h = Math.sin(x * 0.043 + 1.3) * Math.cos(z * 0.039 - 0.7) * 2.4 + Math.sin(x * 0.09 + z * 0.07) * 1.0 + (vnoise(x * 0.06, z * 0.06) - 0.5) * 2.6;
  h *= sstep(VR - 2, VR + 28, d);
  const ld = Math.hypot(x - LAKE.x, z - LAKE.z);
  h -= 4.6 * Math.exp(-(ld * ld) / (2 * LAKE.r * LAKE.r * 0.33));
  if (d > WR - 30) { const t = (d - (WR - 30)) / 30; h += t * t * 40; }
  return h;
}
function isWater(x, z, m) { return Math.hypot(x - LAKE.x, z - LAKE.z) < LAKE.r * 1.9 && terrainH(x, z) < WL + (m || 0); }
function lvlAt(x, z) { if (x < -500) { const W = worldAt(x, z); return W.lv[0] + Math.round(clamp(Math.hypot(x - W.cx, z - W.cz) / (W.R - 30), 0, 1) * (W.lv[1] - W.lv[0])); } return clamp(1 + Math.floor((Math.hypot(x, z) - 48) / 12), 1, 16); }

/* ---------- монстры ---------- */
// b: модель; hp/dmg/xp/g: множители; spd скорость; rg дальность атаки; ar радиус агрессии; cd пауза между атаками
const MOBS = {
  slime: { n: 'Слизень', b: 'blob', hp: 0.8, dmg: 0.7, spd: 2.8, rg: 1.6, ar: 9, cd: 1.6, s: 1, c1: 0x74d660, c2: 0x3f9a3a },
  boar: { n: 'Кабан', b: 'quad', hp: 1.1, dmg: 1.0, spd: 4.6, rg: 1.9, ar: 10, cd: 1.5, s: 1, c1: 0x8a5a3a, c2: 0x5e3a22 },
  hornet: { n: 'Шершень', b: 'float', hp: 0.7, dmg: 0.9, spd: 5.2, rg: 1.7, ar: 11, cd: 1.2, s: 0.8, c1: 0xf2c230, c2: 0x2a2018 },
  wolf: { n: 'Лесной волк', b: 'quad', hp: 1.0, dmg: 1.1, spd: 5.6, rg: 1.9, ar: 13, cd: 1.3, s: 1.05, c1: 0x7d8792, c2: 0x4a525c },
  spider: { n: 'Паук-охотник', b: 'bug', hp: 0.9, dmg: 1.0, spd: 5.0, rg: 1.8, ar: 11, cd: 1.2, s: 1, c1: 0x35303c, c2: 0xb0273a },
  bandit: { n: 'Гоблин-разбойник', b: 'human', hp: 1.2, dmg: 1.15, spd: 4.8, rg: 2.1, ar: 12, cd: 1.4, s: 0.95, c1: 0x6fa04a, c2: 0x5a3f2a, look: 'bandit' },
  scorp: { n: 'Скорпион', b: 'bug', hp: 1.2, dmg: 1.2, spd: 4.6, rg: 2.0, ar: 11, cd: 1.5, s: 1.2, c1: 0xc9973f, c2: 0x7a4a1c, tail: 1 },
  skel: { n: 'Скелет', b: 'human', hp: 1.0, dmg: 1.2, spd: 4.4, rg: 2.2, ar: 12, cd: 1.4, s: 1, c1: 0xe9e4d2, c2: 0x8a8272, look: 'skel' },
  sandsp: { n: 'Дух песков', b: 'float', hp: 0.8, dmg: 1.0, spd: 3.8, rg: 11, ar: 14, cd: 2.2, s: 1.1, c1: 0xe8c878, c2: 0xa87a30, ranged: 1 },
  icewolf: { n: 'Ледяной волк', b: 'quad', hp: 1.1, dmg: 1.2, spd: 5.8, rg: 1.9, ar: 13, cd: 1.3, s: 1.1, c1: 0xdcecf8, c2: 0x7fb4dc },
  yeti: { n: 'Йети', b: 'brute', hp: 1.9, dmg: 1.5, spd: 4.0, rg: 2.6, ar: 11, cd: 1.9, s: 1.25, c1: 0xf3f6fa, c2: 0x8fb6d6 },
  frostsp: { n: 'Морозный дух', b: 'float', hp: 0.8, dmg: 1.1, spd: 3.8, rg: 11, ar: 14, cd: 2.2, s: 1.1, c1: 0x9fe0ff, c2: 0x3f8fd8, ranged: 1 },
  imp: { n: 'Бес', b: 'float', hp: 0.85, dmg: 1.2, spd: 4.4, rg: 11, ar: 14, cd: 2.0, s: 1, c1: 0xe8452c, c2: 0x5a1010, ranged: 1 },
  lavag: { n: 'Лавовый голем', b: 'brute', hp: 2.2, dmg: 1.6, spd: 3.6, rg: 2.7, ar: 11, cd: 2.0, s: 1.3, c1: 0x2c2426, c2: 0xff6a1a, glow: 1 },
  demon: { n: 'Демон', b: 'human', hp: 1.4, dmg: 1.4, spd: 5.0, rg: 2.3, ar: 13, cd: 1.3, s: 1.15, c1: 0xb0202a, c2: 0x2a1014, look: 'demon' },
  slimep: { n: 'Ядовитый слизень', b: 'blob', hp: 1.0, dmg: 0.9, spd: 3.2, rg: 1.7, ar: 10, cd: 1.5, s: 1.15, c1: 0xa85ad6, c2: 0x5a2a8a },
  bear: { n: 'Бурый медведь', b: 'quad', hp: 1.9, dmg: 1.4, spd: 4.6, rg: 2.3, ar: 12, cd: 1.7, s: 1.55, c1: 0x6a4a30, c2: 0x3e2a1a },
  wisp: { n: 'Блуждающий огонёк', b: 'float', hp: 0.7, dmg: 1.0, spd: 4.2, rg: 11, ar: 14, cd: 2.0, s: 0.9, c1: 0xbfffd0, c2: 0x3ad08a, ranged: 1 },
  mummy: { n: 'Мумия', b: 'human', hp: 1.5, dmg: 1.25, spd: 3.8, rg: 2.2, ar: 12, cd: 1.6, s: 1.05, c1: 0xd8c8a0, c2: 0x8a7a5a, look: 'mummy' },
  beetle: { n: 'Золотой скарабей', b: 'bug', hp: 1.4, dmg: 1.1, spd: 4.4, rg: 1.9, ar: 11, cd: 1.4, s: 1.1, c1: 0xd8a830, c2: 0x3a2a10 },
  frostling: { n: 'Ледяной слизень', b: 'blob', hp: 1.1, dmg: 1.1, spd: 3.4, rg: 1.8, ar: 10, cd: 1.5, s: 1.1, c1: 0xbfe8ff, c2: 0x5aa8e0 },
  leopard: { n: 'Снежный барс', b: 'quad', hp: 1.0, dmg: 1.35, spd: 6.4, rg: 2.0, ar: 14, cd: 1.1, s: 1.15, c1: 0xf0f0f0, c2: 0x9aa4b0 },
  cultist: { n: 'Культист Бездны', b: 'human', hp: 1.0, dmg: 1.3, spd: 4.2, rg: 11, ar: 14, cd: 2.0, s: 1.0, c1: 0x2a1a3a, c2: 0xb04aff, look: 'cultist', ranged: 1 },
  hound: { n: 'Адская гончая', b: 'quad', hp: 1.2, dmg: 1.4, spd: 6.2, rg: 2.0, ar: 14, cd: 1.2, s: 1.2, c1: 0x5a1a14, c2: 0xff6a1a },
  knightd: { n: 'Чёрный рыцарь', b: 'human', hp: 2.4, dmg: 1.6, spd: 4.4, rg: 2.4, ar: 13, cd: 1.5, s: 1.2, c1: 0x2a2a36, c2: 0x8a1420, look: 'knightd' },
  kitsune: { n: 'Кицунэ', b: 'quad', hp: 1.1, dmg: 1.3, spd: 6.4, rg: 2.0, ar: 14, cd: 1.1, s: 1.1, c1: 0xe8782a, c2: 0xf4ead8 },
  oni: { n: 'Они', b: 'brute', hp: 2.2, dmg: 1.6, spd: 4.0, rg: 2.7, ar: 12, cd: 1.9, s: 1.3, c1: 0xb0302a, c2: 0x3a1a1a },
  samurai: { n: 'Самурай-призрак', b: 'human', hp: 1.6, dmg: 1.5, spd: 5.0, rg: 2.4, ar: 13, cd: 1.3, s: 1.1, c1: 0x8a1c1c, c2: 0xd8b040, look: 'samurai' },
  yurei: { n: 'Юрэй', b: 'float', hp: 0.9, dmg: 1.2, spd: 4.0, rg: 11, ar: 14, cd: 2.0, s: 1.1, c1: 0xf4f4ff, c2: 0xffb0d8, ranged: 1 },
  kappa: { n: 'Каппа', b: 'blob', hp: 1.3, dmg: 1.1, spd: 3.6, rg: 1.8, ar: 10, cd: 1.5, s: 1.15, c1: 0x4aa88a, c2: 0x1a5a4a },
  ghoul: { n: 'Упырь', b: 'human', hp: 1.5, dmg: 1.5, spd: 5.2, rg: 2.2, ar: 13, cd: 1.3, s: 1.05, c1: 0x8aa890, c2: 0x3a3a34, look: 'ghoul' },
  gargoyle: { n: 'Горгулья', b: 'brute', hp: 2.4, dmg: 1.7, spd: 4.2, rg: 2.8, ar: 12, cd: 1.9, s: 1.35, c1: 0x4a4658, c2: 0xb04aff, glow: 1 },
  shade: { n: 'Тень', b: 'blob', hp: 1.2, dmg: 1.3, spd: 4.0, rg: 1.8, ar: 11, cd: 1.4, s: 1.1, c1: 0x2a1a3a, c2: 0x0a0612 },
  wraithd: { n: 'Призрак ночи', b: 'float', hp: 1.0, dmg: 1.4, spd: 4.2, rg: 11, ar: 15, cd: 1.9, s: 1.15, c1: 0x6a5a9a, c2: 0xb04aff, ranged: 1 },
  bat: { n: 'Кровавый нетопырь', b: 'float', hp: 0.8, dmg: 1.2, spd: 6.4, rg: 1.8, ar: 14, cd: 1.0, s: 0.85, c1: 0x5a1020, c2: 0x1a0a10 },
  sporeling: { n: 'Споровик', b: 'blob', hp: 1.3, dmg: 1.3, spd: 3.8, rg: 1.8, ar: 11, cd: 1.4, s: 1.1, c1: 0x4ad0c0, c2: 0x1a6a6a },
  fungor: { n: 'Грибной голем', b: 'brute', hp: 2.5, dmg: 1.7, spd: 4.0, rg: 2.8, ar: 12, cd: 1.9, s: 1.35, c1: 0x6a4a8a, c2: 0x7dffb0, glow: 1 },
  firefly: { n: 'Болотный огонёк', b: 'float', hp: 0.9, dmg: 1.3, spd: 4.6, rg: 11, ar: 15, cd: 1.8, s: 0.9, c1: 0xd8ff8a, c2: 0x4ad0a0, ranged: 1 },
  marshhound: { n: 'Топяная гончая', b: 'quad', hp: 1.3, dmg: 1.5, spd: 6.4, rg: 2.0, ar: 14, cd: 1.1, s: 1.2, c1: 0x2a6a5a, c2: 0x7dffb0 },
  myconid: { n: 'Миконид-шаман', b: 'human', hp: 1.3, dmg: 1.5, spd: 4.2, rg: 11, ar: 15, cd: 1.8, s: 1.0, c1: 0x7ac8a0, c2: 0x8a4ab0, look: 'myco', ranged: 1 },
  harpy: { n: 'Гарпия', b: 'human', hp: 1.3, dmg: 1.6, spd: 6.0, rg: 2.3, ar: 15, cd: 1.1, s: 1.0, c1: 0xf4ead8, c2: 0xd8b040, look: 'harpy' },
  cloudgolem: { n: 'Облачный голем', b: 'brute', hp: 2.6, dmg: 1.8, spd: 4.0, rg: 2.8, ar: 12, cd: 1.9, s: 1.4, c1: 0xf4f8ff, c2: 0xffd24a, glow: 1 },
  windsp: { n: 'Дух ветра', b: 'float', hp: 1.0, dmg: 1.5, spd: 4.8, rg: 12, ar: 16, cd: 1.7, s: 1.1, c1: 0xdff4ff, c2: 0x8fd0ff, ranged: 1 },
  griffin: { n: 'Грифон', b: 'quad', hp: 1.6, dmg: 1.6, spd: 6.6, rg: 2.2, ar: 15, cd: 1.2, s: 1.4, c1: 0xd8a830, c2: 0xf4ead8 },
  skyknight: { n: 'Небесный страж', b: 'human', hp: 2.4, dmg: 1.8, spd: 5.0, rg: 2.5, ar: 14, cd: 1.4, s: 1.2, c1: 0xf4f0e0, c2: 0xd8b040, look: 'skyknight' },
  nightmare: { n: 'Кошмар', b: 'quad', hp: 1.8, dmg: 1.9, spd: 7.0, rg: 2.2, ar: 16, cd: 1.0, s: 1.4, c1: 0x14101c, c2: 0xff2a6a },
  dreameater: { n: 'Пожиратель снов', b: 'brute', hp: 3.0, dmg: 2.1, spd: 4.4, rg: 3.0, ar: 13, cd: 1.7, s: 1.5, c1: 0x2a1030, c2: 0xff2a6a, glow: 1 },
  phantom: { n: 'Фантом', b: 'float', hp: 1.3, dmg: 1.8, spd: 5.0, rg: 12, ar: 17, cd: 1.5, s: 1.2, c1: 0x5a2a6a, c2: 0xff2a6a, ranged: 1 },
  mirror: { n: 'Зеркальный двойник', b: 'human', hp: 2.6, dmg: 2.0, spd: 5.6, rg: 2.5, ar: 15, cd: 1.2, s: 1.15, c1: 0x14141c, c2: 0xff2a6a, look: 'mirror' },
  horror: { n: 'Ползучий ужас', b: 'bug', hp: 1.9, dmg: 1.8, spd: 5.6, rg: 2.1, ar: 14, cd: 1.1, s: 1.4, c1: 0x1a0a14, c2: 0xff2a6a, tail: 1 },
  // боссы
  starhound: { n: 'Звёздная гончая', b: 'quad', hp: 1.9, dmg: 2.0, spd: 7.2, rg: 2.2, ar: 16, cd: 1.0, s: 1.4, c1: 0x8aa8ff, c2: 0xffffff, glow: 1 },
  voidwalker: { n: 'Странник пустоты', b: 'human', hp: 2.8, dmg: 2.1, spd: 5.6, rg: 2.6, ar: 15, cd: 1.2, s: 1.2, c1: 0x0e0e2a, c2: 0xb08aff, look: 'voidwalker' },
  cometling: { n: 'Осколок кометы', b: 'float', hp: 1.4, dmg: 1.9, spd: 5.2, rg: 12, ar: 17, cd: 1.5, s: 1.2, c1: 0x4ad0ff, c2: 0xffffff, ranged: 1 },
  astralkn: { n: 'Звёздный рыцарь', b: 'human', hp: 3.0, dmg: 2.2, spd: 5.4, rg: 2.7, ar: 15, cd: 1.3, s: 1.25, c1: 0x2a2a6a, c2: 0xffe08a, look: 'astralkn' },
  starmaw: { n: 'Звёздная пасть', b: 'brute', hp: 3.4, dmg: 2.3, spd: 4.4, rg: 3.0, ar: 13, cd: 1.7, s: 1.6, c1: 0x8a5ae0, c2: 0x6af0ff, glow: 1 },
  astromancer: { n: 'Звездочёт Орион', b: 'human', look: 'astromancer', hp: 60, dmg: 3.8, spd: 5.2, rg: 12, ar: 22, cd: 1.2, s: 2.1, c1: 0x1a1a5a, c2: 0xffe08a, boss: 1, xp: 100, g: 60, sp: 'arcane', ranged: 1 },
  cometbeast: { n: 'Кометный зверь', b: 'quad', hp: 70, dmg: 4.0, spd: 6.4, rg: 3.8, ar: 22, cd: 1.1, s: 3.2, c1: 0x4ac8ff, c2: 0xffffff, boss: 1, xp: 110, g: 60, sp: 'tri', glow: 1 },
  eclipse: { n: 'Затмение', b: 'float', hp: 80, dmg: 4.2, spd: 4.6, rg: 13, ar: 23, cd: 1.2, s: 3.4, c1: 0x2a2018, c2: 0xffb040, boss: 1, xp: 120, g: 60, sp: 'void', ranged: 1 },
  worldeater: { n: 'Пожиратель миров', b: 'dragon', hp: 1200, dmg: 3.6, spd: 5.6, rg: 5.2, ar: 26, cd: 1.0, s: 3.8, c1: 0x7a4ae0, c2: 0xffe08a, boss: 1, xp: 300, g: 30, sp: 'worlds', leg: 1, xl: 10 },
  clocksol: { n: 'Заводной солдат', b: 'human', hp: 3.0, dmg: 2.2, spd: 5.4, rg: 2.6, ar: 15, cd: 1.2, s: 1.2, c1: 0xb87a30, c2: 0xffd24a, look: 'clocksol' },
  gearbug: { n: 'Шестерёнчатый жук', b: 'bug', hp: 2.0, dmg: 1.9, spd: 6.0, rg: 2.1, ar: 14, cd: 1.0, s: 1.4, c1: 0xc88a3a, c2: 0x4ad0ff },
  steamgolem: { n: 'Паровой голем', b: 'brute', hp: 3.6, dmg: 2.4, spd: 4.2, rg: 3.0, ar: 13, cd: 1.8, s: 1.7, c1: 0x9a6a3a, c2: 0xff8a2a, glow: 1 },
  drone: { n: 'Дрон-наблюдатель', b: 'float', hp: 1.5, dmg: 2.0, spd: 5.4, rg: 12, ar: 17, cd: 1.4, s: 1.1, c1: 0xd8b040, c2: 0xff3a2a, ranged: 1 },
  mechhound: { n: 'Механический пёс', b: 'quad', hp: 2.1, dmg: 2.1, spd: 7.2, rg: 2.2, ar: 16, cd: 1.0, s: 1.4, c1: 0xa87838, c2: 0xff3a2a, glow: 1 },
  clockmaker: { n: 'Часовщик', b: 'human', look: 'clockmaker', hp: 140, dmg: 3.0, spd: 5.2, rg: 12, ar: 22, cd: 1.2, s: 2.1, c1: 0x5a3a1a, c2: 0xffd24a, boss: 1, xp: 100, g: 4, sp: 'arcane', ranged: 1 },
  steamcol: { n: 'Паровой колосс', b: 'brute', hp: 180, dmg: 3.2, spd: 4.6, rg: 4.4, ar: 22, cd: 1.5, s: 3.6, c1: 0x8a5a2a, c2: 0xff6a1a, boss: 1, xp: 110, g: 4, sp: 'nova', glow: 1 },
  gearqueen: { n: 'Королева шестерёнок', b: 'human', look: 'gearqueen', hp: 170, dmg: 3.1, spd: 5.4, rg: 12, ar: 23, cd: 1.2, s: 2.2, c1: 0xd8a830, c2: 0x4ad0ff, boss: 1, xp: 120, g: 4, sp: 'hex', ranged: 1 },
  greatmech: { n: 'Великий механизм', b: 'brute', hp: 800, dmg: 3.2, spd: 4.8, rg: 5.0, ar: 26, cd: 1.1, s: 4.6, c1: 0xb8862a, c2: 0x4ad0ff, boss: 1, xp: 260, g: 2.5, sp: 'worlds', leg: 1, xl: 6, glow: 1 },
  crabk: { n: 'Краб-латник', b: 'bug', hp: 3.0, dmg: 2.2, spd: 5.0, rg: 2.2, ar: 14, cd: 1.2, s: 1.6, c1: 0xe0562a, c2: 0xffd8b0 },
  siren: { n: 'Сирена', b: 'human', hp: 2.4, dmg: 2.2, spd: 5.6, rg: 11, ar: 16, cd: 1.4, s: 1.15, c1: 0x2aa8a0, c2: 0xff8fd8, look: 'siren', ranged: 1 },
  jelly: { n: 'Жгучая медуза', b: 'float', hp: 1.7, dmg: 2.1, spd: 4.6, rg: 11, ar: 16, cd: 1.5, s: 1.3, c1: 0xff8fd8, c2: 0x8ad8ff, ranged: 1 },
  shark: { n: 'Акула-страж', b: 'quad', hp: 2.6, dmg: 2.4, spd: 7.4, rg: 2.3, ar: 17, cd: 1.0, s: 1.6, c1: 0x6a8aa0, c2: 0xf4f8ff },
  deepone: { n: 'Глубинник', b: 'brute', hp: 3.8, dmg: 2.5, spd: 4.4, rg: 3.0, ar: 13, cd: 1.7, s: 1.7, c1: 0x1a4a5a, c2: 0x7dffb0, glow: 1 },
  kraken: { n: 'Кракен', b: 'blob', hp: 200, dmg: 3.2, spd: 4.2, rg: 5.0, ar: 23, cd: 1.3, s: 4.2, c1: 0x8a2a6a, c2: 0xff8fd8, boss: 1, xp: 120, g: 4, sp: 'tri' },
  sirenqueen: { n: 'Королева сирен', b: 'human', look: 'sirenqueen', hp: 190, dmg: 3.1, spd: 5.4, rg: 12, ar: 23, cd: 1.2, s: 2.2, c1: 0x2aa8a0, c2: 0xff8fd8, boss: 1, xp: 125, g: 4, sp: 'hex', ranged: 1 },
  seaking: { n: 'Морской царь', b: 'human', look: 'seaking', hp: 220, dmg: 3.3, spd: 5.4, rg: 4.2, ar: 23, cd: 1.2, s: 2.6, c1: 0x1a6a8a, c2: 0xffd24a, boss: 1, xp: 130, g: 4, sp: 'rain' },
  leviathan: { n: 'Левиафан', b: 'dragon', hp: 1800, dmg: 3.2, spd: 5.6, rg: 5.4, ar: 27, cd: 1.0, s: 4.2, c1: 0x1a8a9a, c2: 0x7dffb0, boss: 1, xp: 300, g: 1.2, sp: 'worlds', leg: 1, xl: 10 },
  acolyte: { n: 'Приспешник колдуна', b: 'human', hp: 1.5, dmg: 1.6, spd: 4.4, rg: 11, ar: 16, cd: 1.8, s: 1.05, c1: 0x1a2a4a, c2: 0x4ad0ff, look: 'acolyte', ranged: 1 },
  stonesn: { n: 'Каменный лев', b: 'quad', hp: 1.6, dmg: 1.7, spd: 5.6, rg: 2.0, ar: 14, cd: 1.2, s: 1.1, c1: 0x7a8a6a, c2: 0x4a5a3a },
  cerberus: { n: 'Цербер', b: 'quad', hp: 40, dmg: 3.6, spd: 6.0, rg: 3.6, ar: 20, cd: 1.1, s: 3.0, c1: 0x2a1414, c2: 0xff5a1a, boss: 1, xp: 60, g: 30, sp: 'tri', leg: 1, heads: 3, glow: 1 },
  gorgon: { n: 'Медуза Горгона', b: 'human', look: 'gorgon', hp: 46, dmg: 3.6, spd: 5.0, rg: 12, ar: 21, cd: 1.3, s: 2.0, c1: 0x3a7a4a, c2: 0xd8ff5a, boss: 1, xp: 90, g: 120, sp: 'gaze', ranged: 1, leg: 1 },
  witchq: { n: 'Королева ведьм', b: 'human', look: 'witchq', hp: 44, dmg: 3.5, spd: 5.0, rg: 12, ar: 21, cd: 1.3, s: 2.0, c1: 0x3a1a4a, c2: 0x7be06a, boss: 1, xp: 85, g: 115, sp: 'hex', ranged: 1, leg: 1 },
  warlock: { n: 'Колдун', b: 'human', look: 'warlock', hp: 90, dmg: 4.0, spd: 5.2, rg: 12, ar: 23, cd: 1.1, s: 2.2, c1: 0x101a3a, c2: 0x4ad0ff, boss: 1, xp: 120, g: 50, sp: 'arcane', ranged: 1, leg: 1 },
  sporequeen: { n: 'Королева спор', b: 'blob', hp: 20, dmg: 3.0, spd: 3.6, rg: 3.4, ar: 17, cd: 1.6, s: 3.0, c1: 0x4ad0c0, c2: 0x8a4ab0, boss: 1, xp: 40, g: 55, crown: 1, sp: 'nova' },
  swampwyrm: { n: 'Болотный змей', b: 'dragon', hp: 24, dmg: 3.2, spd: 5.0, rg: 4.6, ar: 20, cd: 1.5, s: 2.9, c1: 0x1a6a5a, c2: 0xd8ff8a, boss: 1, xp: 46, g: 62, sp: 'void' },
  elderfungus: { n: 'Древний грибной страж', b: 'brute', hp: 26, dmg: 3.3, spd: 3.8, rg: 4.2, ar: 18, cd: 1.8, s: 3.0, c1: 0x5a3a7a, c2: 0x7dffb0, boss: 1, xp: 52, g: 70, glow: 1, sp: 'rain' },
  roc: { n: 'Птица Рух', b: 'dragon', hp: 26, dmg: 3.4, spd: 5.4, rg: 4.8, ar: 21, cd: 1.5, s: 3.0, c1: 0xd8a830, c2: 0xfff0b8, boss: 1, xp: 58, g: 78, sp: 'rain' },
  stormlord: { n: 'Повелитель бурь', b: 'human', look: 'stormlord', hp: 26, dmg: 3.5, spd: 5.2, rg: 13, ar: 21, cd: 1.3, s: 2.0, c1: 0x3a5ad8, c2: 0x9fe8ff, boss: 1, xp: 64, g: 86, sp: 'volley', ranged: 1 },
  seraph: { n: 'Серафим-привратник', b: 'human', look: 'seraph', hp: 32, dmg: 3.7, spd: 5.4, rg: 3.8, ar: 21, cd: 1.2, s: 2.3, c1: 0xf4f0e0, c2: 0xffd24a, boss: 1, xp: 80, g: 110, sp: 'void' },
  nightlord: { n: 'Повелитель кошмаров', b: 'human', look: 'nightlord', hp: 600, dmg: 2.2, spd: 5.8, rg: 4.4, ar: 24, cd: 1.0, s: 3.2, c1: 0x14101c, c2: 0xff2a6a, boss: 1, xp: 300, g: 40, sp: 'void', leg: 1, xl: 10 },
  ninetails: { n: 'Девятихвостая лиса', b: 'quad', hp: 14, dmg: 2.4, spd: 6.0, rg: 3.2, ar: 18, cd: 1.4, s: 2.7, c1: 0xf4ead8, c2: 0xe8782a, boss: 1, xp: 22, g: 30, sp: 'volley' },
  onilord: { n: 'Владыка они', b: 'brute', hp: 18, dmg: 2.7, spd: 4.0, rg: 4.0, ar: 17, cd: 1.9, s: 2.7, c1: 0xb0202a, c2: 0xffb02a, boss: 1, xp: 26, g: 34, glow: 1, sp: 'nova' },
  shogun: { n: 'Сёгун-призрак', b: 'human', look: 'shogun', hp: 20, dmg: 2.9, spd: 5.2, rg: 3.2, ar: 18, cd: 1.3, s: 1.9, c1: 0x1a1a22, c2: 0xc0392b, boss: 1, xp: 32, g: 42, sp: 'rain' },
  bonedragon: { n: 'Костяной дракон', b: 'dragon', hp: 22, dmg: 3.0, spd: 4.8, rg: 4.6, ar: 20, cd: 1.6, s: 2.9, c1: 0xe9e4d2, c2: 0x7be06a, boss: 1, xp: 38, g: 50, sp: 'void' },
  vampq: { n: 'Королева вампиров', b: 'human', look: 'vampq', hp: 22, dmg: 3.1, spd: 5.4, rg: 12, ar: 19, cd: 1.4, s: 1.8, c1: 0x5a0a1a, c2: 0xff3a55, boss: 1, xp: 44, g: 58, sp: 'volley', ranged: 1 },
  darkking: { n: 'Тёмный король', b: 'human', look: 'darkking', hp: 30, dmg: 3.5, spd: 5.0, rg: 3.6, ar: 20, cd: 1.3, s: 2.4, c1: 0x14141c, c2: 0xb04aff, boss: 1, xp: 70, g: 95, sp: 'void' },
  titan: { n: 'Титан', b: 'brute', hp: 26, dmg: 3.0, spd: 3.8, rg: 4.2, ar: 18, cd: 1.9, s: 3.2, c1: 0x8a6a3a, c2: 0xffb02a, boss: 1, xp: 30, g: 40, glow: 1, sp: 'nova', leg: 1 },
  hydra: { n: 'Гидра', b: 'dragon', hp: 30, dmg: 3.2, spd: 4.6, rg: 4.6, ar: 20, cd: 1.6, s: 3.2, c1: 0x1a6a5a, c2: 0x7dffb0, boss: 1, xp: 40, g: 55, sp: 'void', leg: 1 },
  lichking: { n: 'Король-лич', b: 'human', look: 'lich', hp: 34, dmg: 3.4, spd: 4.6, rg: 12, ar: 20, cd: 1.5, s: 2.1, c1: 0x3a2a5a, c2: 0x7be06a, boss: 1, xp: 55, g: 75, sp: 'void', ranged: 1, leg: 1 },
  ent: { n: 'Древний страж леса', b: 'brute', hp: 14, dmg: 2.2, spd: 3.6, rg: 3.6, ar: 16, cd: 2.0, s: 2.3, c1: 0x4a6a2c, c2: 0x6a4a2a, boss: 1, xp: 12, g: 14 },
  scorpking: { n: 'Царь скорпионов', b: 'bug', hp: 14, dmg: 2.3, spd: 4.4, rg: 3.6, ar: 16, cd: 1.8, s: 2.6, c1: 0xd0a030, c2: 0x6a2a10, tail: 1, boss: 1, xp: 12, g: 14 },
  icegiant: { n: 'Ледяной великан', b: 'brute', hp: 16, dmg: 2.4, spd: 3.4, rg: 3.8, ar: 16, cd: 2.1, s: 2.5, c1: 0xbfe6ff, c2: 0x4f9fe0, boss: 1, xp: 14, g: 16, glow: 1 },
  slimeking: { n: 'Король слизней', b: 'blob', hp: 7, dmg: 1.6, spd: 3.2, rg: 2.9, ar: 14, cd: 1.8, s: 2.6, c1: 0x4fd04a, c2: 0x2f8a2a, boss: 1, xp: 6, g: 8, crown: 1, sp: 'nova' },
  ataman: { n: 'Атаман Кривой Клык', b: 'human', look: 'ataman', hp: 8, dmg: 1.9, spd: 5.0, rg: 2.9, ar: 15, cd: 1.5, s: 1.6, c1: 0x6fa04a, c2: 0x5a3f2a, boss: 1, xp: 7, g: 9 },
  pharaoh: { n: 'Фараон-лич', b: 'human', look: 'pharaoh', hp: 9, dmg: 2.0, spd: 4.4, rg: 3.1, ar: 15, cd: 1.7, s: 1.7, c1: 0xe9e4d2, c2: 0xffd24a, boss: 1, xp: 8, g: 10, sp: 'volley' },
  witch: { n: 'Морозная ведьма', b: 'human', look: 'witch', hp: 8, dmg: 2.0, spd: 4.2, rg: 12, ar: 16, cd: 1.8, s: 2.0, c1: 0xbfe8ff, c2: 0x3f6fd8, ranged: 1, boss: 1, xp: 9, g: 11, sp: 'volley' },
  archdemon: { n: 'Архидемон Мор', b: 'human', look: 'demon', hp: 11, dmg: 2.3, spd: 5.0, rg: 3.3, ar: 16, cd: 1.5, s: 1.9, c1: 0xb0202a, c2: 0x2a1014, boss: 1, xp: 11, g: 13, sp: 'rain' },
  voidlord: { n: 'Владыка Бездны', b: 'dragon', sp: 'void', hp: 19, dmg: 3.0, spd: 4.8, rg: 4.6, ar: 20, cd: 1.7, s: 3.0, c1: 0x2a1440, c2: 0xc04aff, boss: 1, xp: 30, g: 40 },
  dragon: { n: 'Пепельный дракон', b: 'dragon', hp: 20, dmg: 2.6, spd: 4.6, rg: 4.2, ar: 18, cd: 1.9, s: 2.4, c1: 0x7a1c1c, c2: 0xffa030, boss: 1, xp: 18, g: 20 }
};
const BOSSES = [{ k: 'ent', x: -204, z: 12, l: 13 }, { k: 'scorpking', x: 204, z: -14, l: 15 }, { k: 'icegiant', x: -12, z: -204, l: 17 }, { k: 'dragon', x: 14, z: 204, l: 19 }];
// после 16 уровня рост мягче: он подогнан под то, как растут сила и золото героя
function mobHp(k, l) { return Math.round(34 * Math.pow(1.2, Math.min(l, 16) - 1) * Math.pow(1.15, clamp(l - 16, 0, 74)) * Math.pow(1.125, Math.max(0, l - 90)) * MOBS[k].hp); }
// после 90 уровня урон и здоровье монстров растут медленнее — в темпе героя, иначе обычный монстр убивал бы с одного удара
function mobDmg(k, l) { return 7 * Math.pow(1.15, Math.min(l, 16) - 1) * Math.pow(1.065, clamp(l - 16, 0, 74)) * Math.pow(1.024, Math.max(0, l - 90)) * MOBS[k].dmg; }
// опыт за босса ограничен: один босс даёт не больше 2–3 уровней (финальный — 10)
function mobXp(k, l) { const K = MOBS[k], x = Math.round(10 * Math.pow(l, 1.5) * (K.xp || 1) * (0.8 + K.hp * 0.25)); return K.boss ? Math.min(x, Math.round(xpNeed(l) * (K.xl || (K.leg ? 3 : 2)))) : x; }
function mobGold(k, l) { return Math.round(4 * Math.pow(l, 1.25) * Math.pow(1.25, Math.max(0, l - 16)) * (MOBS[k].g || 1) * (0.8 + MOBS[k].hp * 0.25)); }

let _mobs = null;
function genMobs() {
  if (_mobs) return _mobs;
  const r = mkRng(20261219), camps = [], mobs = [];
  for (const b of BOSSES) { mobs.push({ id: mobs.length, k: b.k, l: b.l, hx: b.x, hz: b.z, boss: 1 }); camps.push({ x: b.x, z: b.z, r: 34 }); }
  for (const v of VILLAGES) if (v.b) camps.push({ x: v.x, z: v.z, r: 36 });
  for (const v of LANDMARKS) { mobs.push({ id: mobs.length, k: v.boss, l: v.l, hx: v.x, hz: v.z - 2, boss: 1 }); camps.push({ x: v.x, z: v.z, r: Math.max(32, (v.r || 16) + 22) }); { const mn = v.mn || 4; for (let i = 0; i < mn; i++) { const a = i * 6.283 / mn + 0.8, rr = mn > 4 ? 8.5 : 7; mobs.push({ id: mobs.length, k: v.mk, l: v.ml, hx: v.x + Math.cos(a) * rr, hz: v.z + Math.sin(a) * rr }); } } }
  // стартовые лагеря у деревни: 1-й и 2–3-й уровни
  const start = (n, d0, kinds, lv) => { for (let i = 0; i < n; i++) {
    const a = i / n * 6.283 + d0 * 0.11, d = d0 + (i % 2) * 5, x = Math.cos(a) * d, z = Math.sin(a) * d;
    if (isWater(x, z, 0.8) || landmarkAt(x, z, 9)) continue;
    camps.push({ x, z, r: 16 });
    for (let j = 0; j < 4; j++) { const aa = r() * 6.283, dd = 1.5 + r() * 5; mobs.push({ id: mobs.length, k: kinds[(i + (j === 3 ? 1 : 0)) % kinds.length], l: lv + (j === 3 ? 1 : 0), hx: x + Math.cos(aa) * dd, hz: z + Math.sin(aa) * dd }); }
  } };
  start(8, 53, ['slime'], 1); start(10, 72, ['boar', 'slime', 'hornet'], 2);
  for (const g of GATES) camps.push({ x: g.x, z: g.z, r: 26 });
  for (const W of WORLDS) { if (!W.b) continue; const c2 = camps.filter(c => worldAt(c.x, c.z) === W); let n = 0;
    for (let tries = 0; tries < 4000 && n < 26; tries++) {
      const a = r() * 6.283, dd0 = 40 + Math.sqrt(r()) * (W.R - 76), x = W.cx + Math.cos(a) * dd0, z = W.cz + Math.sin(a) * dd0;
      if (c2.some(c => Math.hypot(c.x - x, c.z - z) < (c.r || 23))) continue; c2.push({ x, z }); n++;
      const tb = BIOMES[W.b].mobs, lv = lvlAt(x, z), kind = tb[Math.floor(r() * tb.length)], cnt = 3 + Math.floor(r() * 3);
      for (let i = 0; i < cnt; i++) { const aa = r() * 6.283, dd = 1.5 + r() * 5.5, k2 = i === cnt - 1 && r() < 0.5 ? tb[Math.floor(r() * tb.length)] : kind; mobs.push({ id: mobs.length, k: k2, l: lv + (r() < 0.25 ? 1 : 0), hx: x + Math.cos(aa) * dd, hz: z + Math.sin(aa) * dd }); }
    } }
  let mainN = 0;
  for (let tries = 0; tries < 9000 && mainN < 56; tries++) {
    const a = r() * Math.PI * 2, d = 86 + Math.sqrt(r()) * (MOVE_R - 94);
    const x = Math.cos(a) * d, z = Math.sin(a) * d;
    if (isWater(x, z, 0.8)) continue;
    if (camps.some(c => Math.hypot(c.x - x, c.z - z) < (c.r || 24))) continue;
    camps.push({ x, z, r: 24 }); mainN++;
    const bi = biomeAt(x, z), tb = BIOMES[bi].mobs, lv = lvlAt(x, z), kind = tb[Math.floor(r() * tb.length)], n = 3 + Math.floor(r() * 3);
    for (let i = 0; i < n; i++) {
      const aa = r() * 6.283, dd = 1.5 + r() * 5.5;
      mobs.push({ id: mobs.length, k: (i === n - 1 && r() < 0.5) ? tb[Math.floor(r() * tb.length)] : kind, l: clamp(lv + (r() < 0.25 ? 1 : 0), 1, 17), hx: x + Math.cos(aa) * dd, hz: z + Math.sin(aa) * dd });
    }
  }
  return (_mobs = mobs);
}

/* ---------- деревня ---------- */
const NPCS = [
  { id: 'smith', n: 'Кузнец Борин', role: 'Оружие и броня', x: -9, z: -5, rot: 0.9, look: 'smith' },
  { id: 'alch', n: 'Алхимик Лия', role: 'Зелья', x: 9, z: -5, rot: -0.9, look: 'alch' },
  { id: 'mentor', n: 'Наставник Орсо', role: 'Способности и тренировки', x: 0, z: 10.5, rot: Math.PI, look: 'mentor' },
  { id: 'guard', n: 'Страж Рен', role: 'Задания', x: 0, z: -12, rot: 0, look: 'guard' },
  { id: 'trade', n: 'Торговец Заир', role: 'Скупка трофеев', x: 11.5, z: 5, rot: -1.9, look: 'trade' },
  { id: 'beast', n: 'Зверолов Мира', role: 'Питомцы', x: -11.5, z: 5, rot: 1.9, look: 'beast' },
  { id: 'mage', n: 'Чародейка Ивэн', role: 'Руны', x: -6.5, z: -10.8, rot: 0.5, look: 'mage' },
  { id: 'way', n: 'Путевой камень', x: 6.5, z: -10.8, way: 1 }
];
const OHOUSES = [];
VILLAGES.forEach(v => { if (!v.b) return;
  NPCS.push({ id: 'trade', n: ['', 'Торговка Ива', 'Купец Заир-младший', 'Меховщик Тур', 'Скупщик Кром', 'Торговец Кэндзи', 'Скупщик Морт', 'Торговка Плесея', 'Купец Зефир', 'Скупщик снов', 'Звёздный меняла', 'Старьёвщик Винт', 'Ловец жемчуга'][v.b], role: 'Скупка трофеев', x: v.x + 3.6, z: v.z - 1.6, rot: -0.9, look: 'trade' });
  NPCS.push({ id: 'smith', n: ['', 'Кузнец Лан', 'Кузнец Фарух', 'Кузнец Ульф', 'Кузнец Грым', 'Мастер клинков Хаято', 'Кузнец Вальд', 'Кузнец Мох', 'Кузнец Аэрон', 'Кузнец Морфей', 'Кузнец Сириус', 'Механик Гайка', 'Кузнец Коралл'][v.b], role: 'Оружие и броня', x: v.x - 3.6, z: v.z - 1.6, rot: 0.9, look: 'smith' });
  NPCS.push({ id: 'way', n: 'Путевой камень', x: v.x, z: v.z - 5, way: 1 });
  [0.5, 2.64, 4.3].forEach((a, i) => OHOUSES.push({ x: v.x + Math.cos(a) * 8.6, z: v.z + Math.sin(a) * 8.6, rot: -a + Math.PI / 2 + Math.PI, w: 4.2, d: 3.6, h: 2.3, c: i, b: v.b }));
});
const HOUSES = [];
(function () {
  const r = mkRng(77);
  for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2 + 0.35; if (Math.abs(Math.cos(a)) < 0.18 || Math.abs(Math.sin(a)) < 0.18) continue; HOUSES.push({ x: Math.cos(a) * 17.5, z: Math.sin(a) * 17.5, rot: -a + Math.PI / 2 + Math.PI, w: 5 + r() * 1.5, d: 4.4 + r(), h: 2.6 + r() * 0.8, c: Math.floor(r() * 4), t: 'home' }); }
  const sp = [[0.785, 'tavern', 9.5, 7, 3.6], [2.356, 'tailor', 7.6, 6, 3.2]];
  for (const s of sp) HOUSES.push({ x: Math.cos(s[0]) * 27.5, z: Math.sin(s[0]) * 27.5, rot: -s[0] + Math.PI / 2 + Math.PI, w: s[2], d: s[3], h: s[4], c: s[1] === 'tavern' ? 0 : 1, t: s[1] });
  for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2 + 0.2; if (Math.abs(Math.cos(a)) < 0.17 || Math.abs(Math.sin(a)) < 0.17 || sp.some(s => Math.abs(Math.atan2(Math.sin(a - s[0]), Math.cos(a - s[0]))) < 0.36)) continue; HOUSES.push({ x: Math.cos(a) * 29.5, z: Math.sin(a) * 29.5, rot: -a + Math.PI / 2 + Math.PI, w: 4.8 + r() * 1.4, d: 4.2 + r(), h: 2.5 + r() * 0.8, c: Math.floor(r() * 4), t: 'home' }); }
})();
OHOUSES.forEach((h, i) => { h.t = i % 3 === 0 ? 'tavern' : 'home'; });

/* ---------- помещения: в дома можно заходить ---------- */
const ROOMS = [], RSIZE = { tavern: [14, 10], tailor: [11, 8], home: [9, 7] };
const TAVERN_N = ['«Золотой карась»', '«Под старым дубом»', '«Оазис»', '«Тёплый очаг»', '«Наковальня»', '«Цветущая ветвь»', '«Последняя свеча»', '«Светлячок»', '«Седьмое небо»', '«Колыбельная»', '«Млечный путь»', '«Ржавый чайник»', '«Тихая заводь»'];
const RES_N = ['Бабушка Агата', 'Рыбак Томас', 'Пекарь Ганс', 'Ткачиха Мила', 'Старик Освальд', 'Охотник Берн', 'Травница Зоя', 'Плотник Яр', 'Пастушка Лина', 'Гончар Фома', 'Вдова Эльза', 'Дед Мирон', 'Садовница Ада', 'Шахтёр Грог', 'Музыкант Лель', 'Сказитель Нестор', 'Швея Рута', 'Бортник Кузьма', 'Знахарка Вера', 'Кожевник Бром'];
const GOSSIP = [
  'Говорят, Король слизней живёт в лощине к юго-западу от деревни. Корона у него настоящая, золотая!',
  'Если проголодаешься в дороге — бери с собой еду из таверны. На пустой желудок рука слабеет.',
  'Мой дед видел Титана на северо-востоке. Сказал, что тот выше любой башни. Туда без друзей не суйся.',
  'В ателье шьют наряды на любой вкус. Дорого, зато все оборачиваются.',
  'Сундуки по миру снова наполняются. Я сам проверял: подождал немного — и опять золото.',
  'С боссов иногда падают волшебные артефакты. Возьмёшь такой в руки — и удары становятся особенными.',
  'Гидра на северо-западе отращивает головы быстрее, чем их рубят. Бей её вместе с питомцем.',
  'Погибнешь — потеряешь всё золото. Так что трать его у кузнеца, пока оно при тебе.',
  'На юго-западе стоит трон Короля-лича. Оттуда ещё никто не вернулся с золотом. Да и вообще не вернулся.',
  'Путевые камни переносят между деревнями. Главное — один раз дойти до каждой пешком.',
  'Зверолов Мира отдаёт Лунного волка только тем, кто победил сорок сильных монстров.',
  'В каждой земле своя кухня. В Оазисе шашлык такой, что урон сам растёт!',
  'Чародейка Ивэн учит рунам. Руна возврата не раз спасала меня от волков.',
  'Говорят, Клинок Бездны достаётся тому, кто одолеет самого Владыку.',
  'В Пепельных землях на юге, по дороге к Южным вратам, три головы стерегут Врата преисподней. Это Цербер. Одну голову отвлечёшь — две другие укусят.',
  'В Тёмном царстве стоит Башня колдуна. Он держит при себе семерых приспешников, а в башне прячет гримуар. Кто прочтёт его, выучит ещё одно заклинание.',
  'На Небесных островах есть Храм Горгоны. Не стой в её жёлтом круге: посмотришь Медузе в глаза — окаменеешь.',
  'В Светящихся топях Королева ведьм варит зелья. Попадёшь под её порчу — на несколько секунд забудешь все заклинания.'
];
function doorOf(h) { return { x: h.x + Math.sin(h.rot) * (h.d / 2 + 1.1), z: h.z + Math.cos(h.rot) * (h.d / 2 + 1.1) }; }
(function () {
  const add = (h, vi, vb) => {
    const t = h.t || 'home', sz = RSIZE[t], id = ROOMS.length, dr = doorOf(h), R = { id, t, vi, vb, x: 600 + id * 44, z: 600, w: sz[0], d: sz[1], ex: { x: dr.x + Math.sin(h.rot) * 1.2, z: dr.z + Math.cos(h.rot) * 1.2 } };
    R.n = t === 'tavern' ? 'Таверна ' + TAVERN_N[vb] : t === 'tailor' ? 'Ателье «Золотая игла»' : 'Дом: ' + RES_N[id % RES_N.length]; ROOMS.push(R);
    const ic = t === 'tavern' ? '🍖' : t === 'tailor' ? '👕' : '🚪';
    NPCS.push({ id: 'door', n: t === 'home' ? 'Дом' : R.n, x: dr.x, z: dr.z, door: 1, room: id, ic, shop: t !== 'home' });
    NPCS.push({ id: 'door', n: 'Выход', x: R.x, z: R.z + R.d / 2 - 0.9, door: 1, room: id, out: 1, ic: '🚪' });
    const bz = R.z - R.d / 2;
    if (t === 'tavern') { NPCS.push({ id: 'tavern', n: 'Трактирщик ' + ['Бруно', 'Ольха', 'Саид', 'Хельга', 'Горн', 'Юки', 'Эдгар', 'Гифа', 'Аура', 'Сомн', 'Астра', 'Поршень', 'Нерей'][vb], role: 'Еда', x: R.x, z: bz + 1.5, rot: 0, look: 'cook', room: id }); NPCS.push({ id: 'talk', n: RES_N[(id + 7) % RES_N.length], role: 'Посетитель', x: R.x - 4.2, z: R.z + 0.6, rot: 1.2, look: 'v' + (id % 8), room: id, g: id }); NPCS.push({ id: 'talk', n: RES_N[(id + 11) % RES_N.length], role: 'Посетитель', x: R.x + 4.4, z: R.z + 1.8, rot: -1.5, look: 'v' + ((id + 3) % 8), room: id, g: id + 5 }); }
    else if (t === 'tailor') NPCS.push({ id: 'tailor', n: 'Портниха Агнес', role: 'Одежда', x: R.x - 1.2, z: bz + 1.5, rot: 0, look: 'tailor', room: id });
    else NPCS.push({ id: 'talk', n: RES_N[id % RES_N.length], role: 'Житель', x: R.x + 1.6, z: bz + 2.2, rot: -0.3, look: 'v' + (id % 8), room: id, g: id });
  };
  HOUSES.forEach(h => add(h, 0, 0));
  OHOUSES.forEach(h => { const vi = VILLAGES.findIndex(v => v.b === h.b); add(h, vi, h.b); });
})();
(function () {
  const L = LANDMARKS.find(l => l.id === 'wtower'), id = ROOMS.length, R = { id, t: 'tower', vi: -1, vb: 6, x: 600 + id * 44, z: 600, w: 11, d: 9, n: 'Башня колдуна', ex: { x: L.x, z: L.z - 5.2 } }; ROOMS.push(R);
  NPCS.push({ id: 'door', n: 'Башня колдуна', x: L.x, z: L.z - 7, door: 1, room: id, ic: '🗝️', shop: 1, lock: 'wk' });
  NPCS.push({ id: 'door', n: 'Выход', x: R.x, z: R.z + R.d / 2 - 0.9, door: 1, room: id, out: 1, ic: '🚪' });
  NPCS.push({ id: 'grim', n: 'Гримуар колдуна', x: R.x, z: R.z - R.d / 2 + 2.6, room: id, spot: 1, ic: '📖' });
  NPCS.push({ id: 'wspell', n: 'Дух колдуна', role: 'Заклинания', x: R.x + 3.3, z: R.z - 0.4, rot: -0.7, look: 'wspirit', room: id });
})();
GATES.forEach((g, i) => NPCS.push({ id: 'gate', n: g.n, x: g.x, z: g.z + 1.6, gate: i }));
function roomAt(x, z) { if (x < 400) return null; const i = Math.round((x - 600) / 44); const R = ROOMS[i]; return R && Math.abs(z - R.z) < R.d / 2 + 3 && Math.abs(x - R.x) < R.w / 2 + 3 ? R : null; }
// мебель: [вид, x, z, радиус столкновения, поворот]
function roomFurn(R) {
  const w = R.w, dd = R.d, b = -dd / 2, F = [];
  if (R.t === 'tavern') { F.push(['counter', 0, b + 2.7, 0, 0], ['shelf', 0, b + 0.45, 0, 0], ['fire', -w / 2 + 0.7, -0.5, 1.0, Math.PI / 2], ['barrel', w / 2 - 1.0, b + 1.2, 0.7, 0], ['barrel', w / 2 - 1.1, b + 2.5, 0.7, 0], ['barrel', w / 2 - 2.3, b + 1.0, 0.7, 0]); for (const p of [[-4.2, 2.2], [0, 2.6], [4.4, 3.2], [-3.4, -0.6 + 0.2], [3.6, 0.2]]) F.push(['table', p[0], p[1], 0.95, 0]); F.push(['rug', 0, 1.4, 0, 0]); for (let i = -2; i <= 2; i++) F.push(['cnt', i * 1.4, b + 2.7, 0.85, 0]); }
  else if (R.t === 'tailor') { F.push(['counter', -1.2, b + 2.7, 0, 0], ['cloth', w / 2 - 0.6, -1.2, 0.8, -Math.PI / 2], ['mirror', -w / 2 + 0.35, 0.4, 0, Math.PI / 2], ['manq', 2.2, b + 1.3, 0.55, 0], ['manq', 3.7, b + 1.3, 0.55, 0], ['manq', -4.3, b + 1.3, 0.55, 0], ['rug', 0, 1.2, 0, 0]); for (let i = -2; i <= 0; i++) F.push(['cnt', -1.2 + i * 1.3 + 1.3, b + 2.7, 0.8, 0]); }
  else if (R.t === 'tower') { F.push(['shelf', 0, b + 0.45, 0, 0], ['ped', 0, b + 1.6, 0.8, 0], ['bookc', -w / 2 + 0.6, -0.6, 0.9, Math.PI / 2], ['bookc', w / 2 - 0.6, -0.6, 0.9, -Math.PI / 2], ['globe', -3.4, 1.8, 0.7, 0], ['cauld', 3.4, 1.8, 0.8, 0], ['rug', 0, 1.2, 0, 0]); }
  else { F.push(['bed', -w / 2 + 1.5, b + 1.7, 1.3, 0], ['table', 1.2, 1.0, 0.95, 0], ['ward', w / 2 - 0.7, b + 1.4, 0.9, -Math.PI / 2], ['fire', -w / 2 + 0.7, 1.4, 1.0, Math.PI / 2], ['shelf2', 1.5, b + 0.4, 0, 0], ['rug', -0.6, 0.8, 0, 0]); }
  return F;
}

/* ---------- еда и сытость ---------- */
const FOODS = {
  bread: { n: 'Свежий хлеб', ic: '🍞', p: 12, sat: 25, bag: 1, d: 'Сытость +25' },
  jerky: { n: 'Вяленое мясо', ic: '🥓', p: 30, sat: 40, bag: 1, d: 'Сытость +40' },
  pie: { n: 'Пирог с ягодами', ic: '🥧', p: 70, sat: 60, heal: 0.3, bag: 1, d: 'Сытость +60, лечит 30% здоровья' },
  soup: { n: 'Похлёбка дня', ic: '🍲', p: 25, sat: 45, heal: 0.25, d: 'Сытость +45, лечит 25% здоровья' },
  roast: { n: 'Жаркое из кабана', ic: '🍖', p: 90, sat: 80, buff: ['atk', 0.1, 600], d: 'Сытость +80 и +10% к урону на 10 минут' },
  fish: { n: 'Запечённая рыба', ic: '🐟', p: 85, sat: 70, buff: ['xp', 0.15, 600], d: 'Сытость +70 и +15% опыта на 10 минут' },
  stew: { n: 'Рагу стража', ic: '🥘', p: 95, sat: 80, buff: ['def', 0.08, 600], d: 'Сытость +80 и +8% к защите на 10 минут' },
  honey: { n: 'Медовые лепёшки', ic: '🥞', p: 80, sat: 60, buff: ['gold', 0.15, 600], d: 'Сытость +60 и +15% золота на 10 минут' },
  feast: { n: 'Пир героя', ic: '🍗', p: 450, sat: 100, heal: 1, buff: ['all', 0.1, 900], d: 'Полная сытость, полное здоровье и +10% ко всему на 15 минут' },
  mush: { n: 'Лесной грибной суп', ic: '🍄', p: 110, sat: 70, buff: ['regen', 0.02, 600], d: 'Сытость +70 и быстрое восстановление здоровья на 10 минут', vb: 1 },
  kebab: { n: 'Шашлык пустыни', ic: '🍢', p: 130, sat: 80, buff: ['atk', 0.15, 600], d: 'Сытость +80 и +15% к урону на 10 минут', vb: 2 },
  broth: { n: 'Горячий бульон севера', ic: '🫕', p: 130, sat: 80, buff: ['def', 0.12, 600], d: 'Сытость +80 и +12% к защите на 10 минут', vb: 3 },
  ramen: { n: 'Рамэн долины', ic: '🍜', p: 420, sat: 90, buff: ['atk', 0.2, 600], d: 'Сытость +90 и +20% к урону на 10 минут', vb: 5 },
  nightpie: { n: 'Пирог полуночи', ic: '🥮', p: 520, sat: 90, buff: ['all', 0.15, 600], d: 'Сытость +90 и +15% ко всему на 10 минут', vb: 6 },
  glowsoup: { n: 'Светящийся суп', ic: '🥣', p: 620, sat: 90, buff: ['regen', 0.03, 600], d: 'Сытость +90 и быстрое восстановление здоровья на 10 минут', vb: 7 },
  ambrosia: { n: 'Амброзия', ic: '🍯', p: 760, sat: 100, heal: 1, buff: ['all', 0.2, 600], d: 'Полная сытость и здоровье, +20% ко всему на 10 минут', vb: 8 },
  oilcake: { n: 'Медовая шестерёнка', ic: '🥮', p: 2200, sat: 90, buff: ['def', 0.3, 600], d: 'Сытость +90 и +30% к защите на 10 минут', vb: 11 },
  pearlsoup: { n: 'Жемчужная уха', ic: '🍜', p: 3200, sat: 100, buff: ['atk', 0.4, 600], d: 'Сытость +100 и +40% к урону на 10 минут', vb: 12 },
  starnectar: { n: 'Звёздный нектар', ic: '🍷', p: 1400, sat: 90, buff: ['atk', 0.35, 600], d: 'Сытость +90 и +35% к урону на 10 минут', vb: 10 },
  dreamtea: { n: 'Чай сновидцев', ic: '🍵', p: 900, sat: 80, buff: ['atk', 0.3, 600], d: 'Сытость +80 и +30% к урону на 10 минут', vb: 9 },
  chili: { n: 'Огненный перец', ic: '🌶️', p: 150, sat: 60, buff: ['spd', 0.12, 600], d: 'Сытость +60 и +12% к скорости на 10 минут', vb: 4 }
};
function foodPrice(id, lv) { return nice(FOODS[id].p * (1 + (lv - 1) * 0.22)); }

/* ---------- одежда ---------- */
const OUTFITS = {
  road: { n: 'Дорожный костюм', ic: '🧥', p: 300, L: { body: 0x7a5a3a, acc: 0xc9a03a } },
  fest: { n: 'Праздничный наряд', ic: '🎉', p: 900, L: { body: 0xc0392b, acc: 0xffd24a } },
  hunter: { n: 'Наряд охотника', ic: '🏹', p: 1200, L: { body: 0x2f6a3a, acc: 0x8a5a2a, scarf: 0x6a4a2a } },
  barb: { n: 'Наряд варвара', ic: '🪓', p: 1500, L: { body: 0x6a3a2a, acc: 0x9a9aa8, bare: 1 } },
  noble: { n: 'Камзол аристократа', ic: '🎩', p: 2800, L: { body: 0x6a2a8a, acc: 0xffd24a, cape: 0x3a1a5a } },
  star: { n: 'Мантия звездочёта', ic: '🌙', p: 3500, L: { body: 0x1e2a6a, acc: 0xbfe8ff, robe: 1 } },
  white: { n: 'Белые одежды', ic: '🕊️', p: 4000, L: { body: 0xf0ead8, acc: 0xd8b040, robe: 1 } },
  steel: { n: 'Стальные латы', ic: '🛡️', p: 7000, L: { body: 0x9aa0a8, acc: 0xc0392b, metal: 1, cape: 0xc0392b } },
  dark: { n: 'Доспех тёмного рыцаря', ic: '⚫', p: 18000, L: { body: 0x2a2a36, acc: 0x8a1420, metal: 1, cape: 0x1a1a22 } },
  gold: { n: 'Золотые латы', ic: '🌟', p: 60000, L: { body: 0xe0b040, acc: 0xffffff, metal: 1, cape: 0xf4f4f8 } }
};
const HATS = {
  hood: { n: 'Капюшон', ic: '🧢', p: 600, L: { hood: 1 } },
  tricorn: { n: 'Треуголка', ic: '🏴‍☠️', p: 1200, L: { hat: 'tricorn' } },
  wizard: { n: 'Шляпа волшебника', ic: '🧙', p: 1800, L: { hat: 'wizard' } },
  feathers: { n: 'Убор из перьев', ic: '🪶', p: 2200, L: { hat: 'feathers' } },
  horned: { n: 'Рогатый шлем', ic: '🐂', p: 3000, L: { hat: 'horned' } },
  helmet: { n: 'Рыцарский шлем', ic: '⛑️', p: 4000, L: { hat: 'helmet' } },
  crown: { n: 'Корона', ic: '👑', p: 100000, L: { hat: 'crown' } }
};

/* ---------- магические артефакты: оружие с особым свойством ---------- */
const ARTS = {
  a_slime: { n: 'Жезл слизи', ic: '🟢', w: 'wand', col: 0x4fd04a, dmg: 0.06, slow: [0.7, 2], d: 'Удары замедляют врага. +6% к урону', from: 'slimeking' },
  a_fang: { n: 'Клык атамана', ic: '🗡️', w: 'dagger', col: 0xc0392b, dmg: 0.1, dot: [0.25, 3], d: 'Удары вызывают кровотечение. +10% к урону', from: 'ataman' },
  a_leaf: { n: 'Посох древнего леса', ic: '🌿', w: 'staff', col: 0x7be06a, dmg: 0.1, leech: 0.05, d: 'Каждый удар лечит тебя. +10% к урону', from: 'ent' },
  a_sun: { n: 'Скипетр фараона', ic: '☀️', w: 'staff', col: 0xffd24a, dmg: 0.14, dot: [0.35, 3], d: 'Удары поджигают врага. +14% к урону', from: 'pharaoh' },
  a_sting: { n: 'Жало царя скорпионов', ic: '🦂', w: 'spear', col: 0xd0a030, dmg: 0.16, dot: [0.45, 4], d: 'Удары отравляют врага. +16% к урону', from: 'scorpking' },
  a_frost: { n: 'Ледяной клинок', ic: '❄️', w: 'sword', col: 0x9fe0ff, dmg: 0.18, slow: [0.55, 2.5], d: 'Удары сильно замедляют врага. +18% к урону', from: 'witch' },
  a_giant: { n: 'Молот великана', ic: '🔨', w: 'hammer', col: 0xbfe6ff, dmg: 0.22, stunN: 4, d: 'Каждый четвёртый удар оглушает. +22% к урону', from: 'icegiant' },
  a_mor: { n: 'Коса Мора', ic: '🩸', w: 'scythe', col: 0xb0202a, dmg: 0.25, leech: 0.08, d: 'Удары крадут жизнь. +25% к урону', from: 'archdemon' },
  a_drake: { n: 'Драконий меч', ic: '🔥', w: 'sword', col: 0xff6a1a, dmg: 0.3, dot: [0.6, 4], d: 'Удары сильно поджигают врага. +30% к урону', from: 'dragon' },
  a_void: { n: 'Клинок Бездны', ic: '🌌', w: 'katana', col: 0xb04aff, dmg: 0.4, leech: 0.05, slow: [0.7, 2], d: 'Крадёт жизнь и замедляет. +40% к урону', from: 'voidlord' },
  a_titan: { n: 'Кулак Титана', ic: '🌋', w: 'hammer', col: 0xffb02a, dmg: 0.55, stunN: 3, d: 'Каждый третий удар оглушает. +55% к урону', from: 'titan' },
  a_hydra: { n: 'Зуб Гидры', ic: '🐍', w: 'spear', col: 0x7dffb0, dmg: 0.65, dot: [0.8, 4], leech: 0.04, d: 'Сильный яд и кража жизни. +65% к урону', from: 'hydra' },
  a_fox: { n: 'Веер девятихвостой', ic: '🦊', w: 'wand', col: 0xffb0d8, dmg: 0.9, slow: [0.6, 2], dot: [0.6, 4], d: 'Лисий огонь жжёт и замедляет. +90% к урону', from: 'ninetails' },
  a_oni: { n: 'Дубина они', ic: '👹', w: 'hammer', col: 0xb0202a, dmg: 1.0, stunN: 3, d: 'Каждый третий удар оглушает. +100% к урону', from: 'onilord' },
  a_shogun: { n: 'Катана сёгуна', ic: '⛩️', w: 'katana', col: 0xe8f0ff, dmg: 1.2, leech: 0.06, dot: [0.7, 4], d: 'Кровотечение и кража жизни. +120% к урону', from: 'shogun' },
  a_bone: { n: 'Костяной посох', ic: '🦴', w: 'staff', col: 0x7be06a, dmg: 1.4, dot: [1.0, 5], slow: [0.6, 2], d: 'Могильный яд и холод. +140% к урону', from: 'bonedragon' },
  a_blood: { n: 'Коса королевы', ic: '🩸', w: 'scythe', col: 0xff3a55, dmg: 1.6, leech: 0.12, d: 'Сильно крадёт жизнь. +160% к урону', from: 'vampq' },
  a_king: { n: 'Меч Тёмного короля', ic: '⚔️', w: 'sword', col: 0xb04aff, dmg: 2.0, leech: 0.08, slow: [0.6, 2], stunN: 5, d: 'Крадёт жизнь, замедляет, каждый пятый удар оглушает. +200% к урону', from: 'darkking' },
  a_spore: { n: 'Споровый жезл', ic: '🍄', w: 'wand', col: 0x4ad0c0, dmg: 2.3, dot: [1.0, 5], slow: [0.6, 2], d: 'Ядовитые споры и замедление. +230% к урону', from: 'sporequeen' },
  a_wyrm: { n: 'Клык змея', ic: '🐍', w: 'spear', col: 0xd8ff8a, dmg: 2.6, dot: [1.2, 5], leech: 0.05, d: 'Сильный яд и кража жизни. +260% к урону', from: 'swampwyrm' },
  a_elder: { n: 'Посох древнего гриба', ic: '🌱', w: 'staff', col: 0x7dffb0, dmg: 2.9, leech: 0.12, d: 'Сильно крадёт жизнь. +290% к урону', from: 'elderfungus' },
  a_roc: { n: 'Перо птицы Рух', ic: '🪶', w: 'dagger', col: 0xffd24a, dmg: 3.2, stunN: 4, dot: [0.8, 4], d: 'Режет до крови, каждый четвёртый удар оглушает. +320% к урону', from: 'roc' },
  a_storm: { n: 'Молот бури', ic: '🌩️', w: 'hammer', col: 0x9fe8ff, dmg: 3.6, stunN: 3, slow: [0.5, 2], d: 'Каждый третий удар оглушает, враги замедлены. +360% к урону', from: 'stormlord' },
  a_seraph: { n: 'Клинок серафима', ic: '😇', w: 'sword', col: 0xfff0b8, dmg: 4.2, leech: 0.1, stunN: 5, d: 'Крадёт жизнь и оглушает. +420% к урону', from: 'seraph' },
  a_cerb: { n: 'Клык Цербера', ic: '🐕', w: 'dagger', col: 0xff5a1a, dmg: 0.9, dot: [0.9, 4], leech: 0.05, d: 'Поджигает и крадёт жизнь. +90% к урону', from: 'cerberus' },
  a_witchq: { n: 'Посох Королевы ведьм', ic: '🧙', w: 'staff', col: 0x7be06a, dmg: 3.9, dot: [1.2, 5], slow: [0.6, 2.5], d: 'Травит и замедляет. +390% к урону', from: 'witchq' },
  a_gorgon: { n: 'Лук Горгоны', ic: '🐍', w: 'bow', col: 0xd8ff5a, dmg: 4.4, stunN: 3, d: 'Каждый третий удар превращает врага в камень. +440% к урону', from: 'gorgon' },
  a_astro: { n: 'Посох звездочёта', ic: '🔭', w: 'staff', col: 0xffe08a, dmg: 6.6, stunN: 4, slow: [0.5, 3], d: 'Замедляет и оглушает каждым четвёртым ударом. +660% к урону', from: 'astromancer' },
  a_comet: { n: 'Коготь кометы', ic: '☄️', w: 'dagger', col: 0x4ad0ff, dmg: 7.2, dot: [1.6, 5], d: 'Жжёт звёздным огнём. +720% к урону', from: 'cometbeast' },
  a_eclipse: { n: 'Клинок затмения', ic: '🌘', w: 'sword', col: 0xffb040, dmg: 7.8, leech: 0.18, dot: [1.2, 4], d: 'Крадёт жизнь и жжёт. +780% к урону', from: 'eclipse' },
  a_world: { n: 'Сердце миров', ic: '🌌', w: 'staff', col: 0xb08aff, dmg: 10, leech: 0.2, slow: [0.6, 3], dot: [2, 5], stunN: 3, d: 'Сильнейшее оружие во всех мирах. +1000% к урону', from: 'worldeater' },
  a_clock: { n: 'Стрелка времени', ic: '🕰️', w: 'dagger', col: 0xffd24a, dmg: 11, stunN: 3, d: 'Каждый третий удар останавливает врага. +1100% к урону', from: 'clockmaker' },
  a_steam: { n: 'Паровой молот', ic: '🔨', w: 'hammer', col: 0xff6a1a, dmg: 12, dot: [1.8, 5], stunN: 4, d: 'Жжёт паром и оглушает. +1200% к урону', from: 'steamcol' },
  a_gear: { n: 'Скипетр шестерёнок', ic: '⚙️', w: 'staff', col: 0x4ad0ff, dmg: 13, slow: [0.6, 3], leech: 0.15, d: 'Замедляет и крадёт жизнь. +1300% к урону', from: 'gearqueen' },
  a_mech: { n: 'Сердце механизма', ic: '🔩', w: 'sword', col: 0x4ad0ff, dmg: 15, leech: 0.2, dot: [2, 5], stunN: 3, d: 'Клинок из сердца машины. +1500% к урону', from: 'greatmech' },
  a_kraken: { n: 'Щупальце кракена', ic: '🐙', w: 'scythe', col: 0xff8fd8, dmg: 16, slow: [0.6, 4], dot: [2, 5], d: 'Замедляет и травит чернилами. +1600% к урону', from: 'kraken' },
  a_siren: { n: 'Арфа сирены', ic: '🎐', w: 'bow', col: 0x7dffe0, dmg: 17, stunN: 3, leech: 0.15, d: 'Очаровывает каждым третьим выстрелом. +1700% к урону', from: 'sirenqueen' },
  a_trident: { n: 'Трезубец Морского царя', ic: '🔱', w: 'spear', col: 0xffd24a, dmg: 18, dot: [2.2, 5], slow: [0.5, 3], d: 'Бьёт молнией и волной. +1800% к урону', from: 'seaking' },
  a_levi: { n: 'Чешуя Левиафана', ic: '🐉', w: 'sword', col: 0x7dffb0, dmg: 24, leech: 0.25, slow: [0.6, 3], dot: [3, 5], stunN: 3, d: 'Сильнейшее оружие из всех. +2400% к урону', from: 'leviathan' },
  a_night: { n: 'Коса кошмаров', ic: '🌑', w: 'scythe', col: 0xff2a6a, dmg: 6.0, leech: 0.15, slow: [0.5, 3], dot: [1.5, 5], stunN: 4, d: 'Сильнейшее оружие: всё сразу. +600% к урону', from: 'nightlord' },
  a_lich: { n: 'Посох Короля-лича', ic: '💀', w: 'staff', col: 0x7be06a, dmg: 0.8, leech: 0.1, slow: [0.6, 2], d: 'Крадёт много жизни и замедляет. +80% к урону', from: 'lichking' }
};
const ART_OF = {}; Object.keys(ARTS).forEach(k => { ART_OF[ARTS[k].from] = k; });
function parseFit(c) { const a = String(c || '').split('|'); return { o: OUTFITS[a[0]] ? a[0] : null, h: HATS[a[1]] ? a[1] : null, a: ARTS[a[2]] ? a[2] : null, k: a[3] === '1' }; }
function kwActive(s) { return !!(s.kw && s.kw.a > Date.now()); }
function fitCode(s) { return ((s.fit && s.fit.o) || '') + '|' + ((s.fit && s.fit.h) || '') + '|' + (s.art || '') + '|' + (kwActive(s) ? '1' : ''); }
function lookFor(cls, f) {
  const B = HERO[cls].look; if (!f || (!f.o && !f.h && !f.a && !f.k)) return B; const L = Object.assign({}, B), O = OUTFITS[f.o], Hh = HATS[f.h];
  if (O && !B.rocky && !B.nude) { for (const k of ['metal', 'robe', 'bare', 'cape', 'scarf', 'collar', 'leafy']) delete L[k]; Object.assign(L, O.L); }
  if (Hh && !B.rocky) { for (const k of ['hat', 'hood', 'mohawk', 'mask']) delete L[k]; if (Hh.L.hood) L.hood = L.body; else Object.assign(L, Hh.L); }
  if (f.a && ARTS[f.a]) { L.weapon = ARTS[f.a].w; L.wcol = ARTS[f.a].col; }
  if (f.k && KWAMI[cls]) { const c = KWAMI[cls].col; L.neon = c; L.eyes = c; if (!B.rocky && !B.nude) { L.body = 0x14141c; L.acc = ((c >> 16 & 255) * 0.5 | 0) << 16 | ((c >> 8 & 255) * 0.5 | 0) << 8 | ((c & 255) * 0.5 | 0); } if (L.cape) L.cape = 0x14141c; if (L.hood) L.hood = 0x14141c; if (L.wcol == null) L.wcol = c; }
  return L;
}

const VCOL = [{ x: 0, z: 0, r: 2.7 }].concat(HOUSES.map(h => ({ x: h.x, z: h.z, r: Math.max(h.w, h.d) * 0.56 })), [{ x: -11.5, z: -6.5, r: 1.3 }, { x: 11.5, z: -6.5, r: 1.3 }]);

/* ---------- декорации мира (деревья, камни…) ---------- */
let _props = null;
function genProps() {
  if (_props) return _props;
  const P = { gear: [], coral: [], gshroom: [], column: [], cloud: [], thorn: [], orb: [], sakura: [], bamboo: [], lantern: [], grave: [], oak: [], pine: [], cactus: [], palm: [], snowpine: [], dead: [], rock: [], crystal: [], bush: [], flower: [], shroom: [], grass: [], lava: [] };
  const col = new Map();
  const addCol = (x, z, r) => { const k = (Math.floor(x / 8) + 64) * 128 + (Math.floor(z / 8) + 64); let a = col.get(k); if (!a) col.set(k, a = []); a.push(x, z, r); };
  const C = 4.6, N = Math.ceil(WR / C);
  for (let i = -N; i <= N; i++) for (let j = -N; j <= N; j++) {
    const h1 = hash2(i * 3 + 1, j * 3 + 2), h2 = hash2(i * 5 + 7, j * 5 + 3), h3 = hash2(i * 7 + 11, j * 7 + 5), h4 = hash2(i * 11 + 2, j * 13 + 9);
    const x = (i + h1) * C, z = (j + h2) * C, d = Math.hypot(x, z);
    if (d < VR + 3 || d > WR - 6 || villageAt(x, z, 2) || landmarkAt(x, z, -1) || (d > 180 && GATES.some(g => Math.hypot(g.x - x, g.z - z) < 9))) continue;
    const th = terrainH(x, z); if (isWater(x, z, 0.35)) continue;
    if (d < 70 && (Math.abs(x) < 2.6 || Math.abs(z) < 2.6)) continue;
    const b = biomeAt(x, z), s = 0.8 + h4 * 0.6, o = { x, z, y: th, s, r: h4 * 6.283 };
    let t = null, cr = 0;
    if (b === 0) { if (h3 < 0.07) { t = 'oak'; cr = 0.55; } else if (h3 < 0.10) { t = 'bush'; } else if (h3 < 0.125) { t = 'rock'; cr = 0.7; } else if (h3 < 0.36) t = 'flower'; else if (h3 < 0.75) t = 'grass'; }
    else if (b === 1) { if (h3 < 0.30) { t = h4 < 0.55 ? 'pine' : 'oak'; cr = 0.55; } else if (h3 < 0.38) t = 'bush'; else if (h3 < 0.46) t = 'shroom'; else if (h3 < 0.50) { t = 'rock'; cr = 0.7; } else if (h3 < 0.8) t = 'grass'; }
    else if (b === 2) { if (h3 < 0.05) { t = 'cactus'; cr = 0.45; } else if (h3 < 0.075) { t = 'palm'; cr = 0.4; } else if (h3 < 0.14) { t = 'rock'; cr = 0.7; } else if (h3 < 0.17) t = 'dead'; }
    else if (b === 3) { if (h3 < 0.14) { t = 'snowpine'; cr = 0.55; } else if (h3 < 0.20) { t = 'rock'; cr = 0.7; } else if (h3 < 0.235) { t = 'crystal'; cr = 0.5; } }
    else { if (h3 < 0.07) { t = 'dead'; cr = 0.35; } else if (h3 < 0.16) { t = 'rock'; cr = 0.7; } else if (h3 < 0.185) t = 'lava'; else if (h3 < 0.20) { t = 'crystal'; cr = 0.5; } }
    if (!t) continue;
    P[t].push(o); if (cr) addCol(x, z, cr * s);
  }
  // новые миры
  for (const W of WORLDS) { if (!W.b) continue; const N2 = Math.ceil(W.R / C);
    for (let i = -N2; i <= N2; i++) for (let j = -N2; j <= N2; j++) {
      const h1 = hash2(i * 3 + 1 + W.b * 50, j * 3 + 2), h2 = hash2(i * 5 + 7, j * 5 + 3 + W.b * 50), h3 = hash2(i * 7 + 11 + W.b * 20, j * 7 + 5), h4 = hash2(i * 11 + 2, j * 13 + 9 + W.b * 20);
      const x = W.cx + (i + h1) * C, z = W.cz + (j + h2) * C, dd = Math.hypot(x - W.cx, z - W.cz);
      if (dd > W.R - 6 || villageAt(x, z, 4) || landmarkAt(x, z, -1) || GATES.some(g => Math.hypot(g.x - x, g.z - z) < 9)) continue;
      if (Math.abs(x - W.cx) < 2.8 && z - W.cz > 0 && z - W.cz < 34) continue;
      const s = 0.8 + h4 * 0.6, o = { x, z, y: terrainH(x, z), s, r: h4 * 6.283 }; let t = null, cr = 0;
      if (W.b === 5) { if (h3 < 0.13) { t = 'sakura'; cr = 0.55; } else if (h3 < 0.19) { t = 'bamboo'; cr = 0.4; } else if (h3 < 0.205) { t = 'lantern'; cr = 0.4; } else if (h3 < 0.24) { t = 'rock'; cr = 0.7; } else if (h3 < 0.28) t = 'bush'; else if (h3 < 0.55) t = 'flower'; else if (h3 < 0.8) t = 'grass'; }
      else if (W.b === 6) { if (h3 < 0.12) { t = 'dead'; cr = 0.35; } else if (h3 < 0.17) { t = 'grave'; cr = 0.45; } else if (h3 < 0.24) { t = 'rock'; cr = 0.7; } else if (h3 < 0.275) { t = 'crystal'; cr = 0.5; } else if (h3 < 0.31) t = 'shroom'; }
      else if (W.b === 7) { if (h3 < 0.14) { t = 'gshroom'; cr = 0.5; } else if (h3 < 0.2) { t = 'dead'; cr = 0.35; } else if (h3 < 0.26) { t = 'rock'; cr = 0.7; } else if (h3 < 0.36) t = 'shroom'; else if (h3 < 0.44) t = 'orb'; else if (h3 < 0.7) t = 'grass'; }
      else if (W.b === 8) { if (h3 < 0.07) { t = 'column'; cr = 0.5; } else if (h3 < 0.2) t = 'cloud'; else if (h3 < 0.25) { t = 'rock'; cr = 0.7; } else if (h3 < 0.29) { t = 'crystal'; cr = 0.5; } else if (h3 < 0.45) t = 'flower'; }
      else if (W.b === 11) { if (h3 < 0.1) { t = 'gear'; cr = 0.5; } else if (h3 < 0.15) { t = 'column'; cr = 0.5; } else if (h3 < 0.2) { t = 'lantern'; cr = 0.4; } else if (h3 < 0.27) { t = 'rock'; cr = 0.7; } }
      else if (W.b === 12) { if (h3 < 0.15) { t = 'coral'; cr = 0.5; } else if (h3 < 0.21) { t = 'rock'; cr = 0.7; } else if (h3 < 0.3) t = 'orb'; else if (h3 < 0.38) t = 'shroom'; else if (h3 < 0.6) t = 'grass'; }
      else if (W.b === 10) { if (h3 < 0.1) { t = 'crystal'; cr = 0.5; } else if (h3 < 0.15) { t = 'column'; cr = 0.5; } else if (h3 < 0.21) { t = 'rock'; cr = 0.7; } else if (h3 < 0.31) t = 'orb'; else if (h3 < 0.36) t = 'cloud'; }
      else { if (h3 < 0.14) { t = 'thorn'; cr = 0.5; } else if (h3 < 0.21) { t = 'dead'; cr = 0.35; } else if (h3 < 0.27) { t = 'rock'; cr = 0.7; } else if (h3 < 0.31) { t = 'crystal'; cr = 0.5; } else if (h3 < 0.37) t = 'orb'; }
      if (!t) continue; P[t].push(o); if (cr) addCol(x, z, cr * s);
    } }
  for (const g of GATES) for (const sx of [-1, 1]) addCol(g.x + sx * 3.2, g.z, 0.8);
  for (const c of VCOL) addCol(c.x, c.z, c.r);
  for (const h of OHOUSES) addCol(h.x, h.z, 2.5);
  for (const n of NPCS) if (n.way) addCol(n.x, n.z, 0.7);
  for (const v of VILLAGES) if (v.b) addCol(v.x, v.z, 0.9);
  addCol(LMK.pyramid.x, LMK.pyramid.z - 24, 9.5);
  return (_props = { P, col });
}
// выталкивание из препятствий; rad — радиус существа
function collideWorld(o, rad) {
  const { col } = genProps(), cx = Math.floor(o.x / 8), cz = Math.floor(o.z / 8);
  for (let i = cx - 1; i <= cx + 1; i++) for (let j = cz - 1; j <= cz + 1; j++) {
    const a = col.get((i + 64) * 128 + (j + 64)); if (!a) continue;
    for (let k = 0; k < a.length; k += 3) {
      const dx = o.x - a[k], dz = o.z - a[k + 1], mn = a[k + 2] + rad, d2 = dx * dx + dz * dz;
      if (d2 < mn * mn && d2 > 1e-6) { const d = Math.sqrt(d2); o.x = a[k] + dx / d * mn; o.z = a[k + 1] + dz / d * mn; }
    }
  }
  if (o.x > 400) { const R = roomAt(o.x, o.z); if (R) { o.x = clamp(o.x, R.x - R.w / 2 + rad, R.x + R.w / 2 - rad); o.z = clamp(o.z, R.z - R.d / 2 + rad, R.z + R.d / 2 - rad + 0.4); } return; }
  if (o.x < -500) { const W = worldAt(o.x, o.z), lx = o.x - W.cx, lz = o.z - W.cz, dw = Math.hypot(lx, lz), mr = W.R - 22; if (dw > mr) { o.x = W.cx + lx * mr / dw; o.z = W.cz + lz * mr / dw; } return; }
  const d = Math.hypot(o.x, o.z); if (d > MOVE_R) { o.x *= MOVE_R / d; o.z *= MOVE_R / d; }
}

/* ---------- стихии (цвета эффектов) ---------- */
const EL = { phys: 0xffffff, fire: 0xff7a2a, ice: 0x8fdcff, holy: 0xffe98a, nature: 0x7be06a, dark: 0xb06aff, poison: 0x9be03a, blood: 0xff3a55, arcane: 0x6aa8ff, earth: 0xc9a06a, shadow: 0x8a8aa8 };

/* ---------- герои ---------- */
// способности: t=melee|proj|aoe|dash|buff. m — множитель урона, cd — перезарядка, mp — мана, u — цена открытия
const HEROES = [
  { id: 'knight', n: 'Рыцарь', ic: '🛡️', role: 'Защитник', d: 'Крепкая броня, меч и щит. Держит удар и оглушает врагов.', hp: 150, mp: 60, atk: 1.0, def: 0.25, spd: 6.2,
    basic: { t: 'melee', rg: 2.7, arc: 1.0, m: 1, cd: 0.5, el: 'phys' },
    ab: [{ n: 'Удар щитом', ic: '🛡️', d: 'Оглушает врага и отбрасывает его.', t: 'melee', rg: 2.9, arc: 0.9, m: 1.6, cd: 6, mp: 12, el: 'holy', stun: 1.2, kb: 7, u: 0 },
      { n: 'Вихрь клинка', ic: '🌀', d: 'Круговой удар по всем вокруг.', t: 'aoe', at: 'self', rad: 4.2, m: 2.2, cd: 9, mp: 20, el: 'phys', u: 150 },
      { n: 'Несокрушимый', ic: '✨', d: 'Защита +50% и лечение.', t: 'buff', dur: 6, def: 0.5, heal: 0.15, cd: 18, mp: 25, el: 'holy', u: 600 }],
    look: { skin: 0xf0c8a0, body: 0x8f9bb0, acc: 0x2e5bd6, hair: 0x5a3a20, hat: 'helmet', weapon: 'sword', shield: 1, cape: 0x2e5bd6, metal: 1 } },
  { id: 'goblin', n: 'Гоблин', ic: '🗡️', role: 'Плут', d: 'Маленький, быстрый и коварный. Яд, бомбы и невидимость.', hp: 95, mp: 70, atk: 1.05, def: 0.05, spd: 7.6,
    basic: { t: 'melee', rg: 2.3, arc: 1.0, m: 0.8, cd: 0.36, el: 'phys' },
    ab: [{ n: 'Ядовитый клинок', ic: '☠️', d: 'Удар, отравляющий врага.', t: 'melee', rg: 2.5, arc: 1.0, m: 1.4, cd: 5, mp: 10, el: 'poison', dot: [0.5, 4], u: 0 },
      { n: 'Бомба', ic: '💣', d: 'Бросает бомбу, которая взрывается.', t: 'proj', sp: 15, rg: 12, rad: 0.8, expl: 3.6, m: 2.4, cd: 8, mp: 18, el: 'fire', u: 150 },
      { n: 'Тень', ic: '👤', d: 'Становится невидимым и ускоряется.', t: 'buff', dur: 4, inv: 1, spd: 0.5, cd: 16, mp: 20, el: 'shadow', u: 600 }],
    look: { skin: 0x7fb84a, body: 0x6a4a2a, acc: 0xc9a03a, hair: 0x2a2a1a, h: 0.8, head: 1.15, ears: 'goblin', weapon: 'dagger', nose: 1 } },
  { id: 'fairy', n: 'Фея', ic: '🧚', role: 'Целитель', d: 'Летает над землёй, лечит друзей и бьёт светом.', hp: 80, mp: 130, atk: 0.95, def: 0, spd: 7.0,
    basic: { t: 'proj', sp: 22, rg: 13, rad: 0.6, m: 0.9, cd: 0.5, el: 'holy' },
    ab: [{ n: 'Звёздная пыль', ic: '🌟', d: 'Веер из пяти искр.', t: 'proj', cnt: 5, spr: 0.8, sp: 20, rg: 11, rad: 0.6, m: 0.8, cd: 5, mp: 16, el: 'holy', u: 0 },
      { n: 'Исцеление', ic: '💚', d: 'Лечит себя и союзников рядом.', t: 'buff', dur: 1, heal: 0.3, rad: 8, cd: 12, mp: 30, el: 'nature', u: 150 },
      { n: 'Сияние', ic: '☀️', d: 'Вспышка света: урон и оглушение вокруг.', t: 'aoe', at: 'self', rad: 6, m: 2.6, stun: 0.8, cd: 14, mp: 34, el: 'holy', u: 600 }],
    look: { skin: 0xffe0cc, body: 0xff8fc8, acc: 0xfff0a0, hair: 0xffd86a, h: 0.82, head: 1.1, wings: 'fairy', weapon: 'wand', hover: 0.7, ears: 'elf', longhair: 1, fem: 1, iris: 0x3a8ad8 } },
  { id: 'mage', n: 'Маг', ic: '🔮', role: 'Стихии', d: 'Огонь, лёд и телепорт. Хрупкий, но очень сильный.', hp: 85, mp: 140, atk: 1.1, def: 0, spd: 6.6,
    basic: { t: 'proj', sp: 22, rg: 14, rad: 0.6, m: 1, cd: 0.55, el: 'arcane' },
    ab: [{ n: 'Огненный шар', ic: '🔥', d: 'Взрывается и поджигает.', t: 'proj', sp: 19, rg: 14, rad: 0.8, expl: 3.2, m: 2.2, dot: [0.3, 3], cd: 5, mp: 18, el: 'fire', u: 0 },
      { n: 'Ледяная нова', ic: '❄️', d: 'Замедляет всех вокруг.', t: 'aoe', at: 'self', rad: 5.6, m: 1.5, slow: [0.4, 4], cd: 10, mp: 24, el: 'ice', u: 150 },
      { n: 'Телепорт', ic: '🌀', d: 'Мгновенно переносится вперёд.', t: 'dash', dist: 11, blink: 1, cd: 8, mp: 16, el: 'arcane', u: 600 }],
    look: { skin: 0xf0c8a0, body: 0x4a3aa8, acc: 0xffd24a, hair: 0xe8e8f0, hat: 'wizard', weapon: 'staff', beard: 0xe8e8f0, robe: 1 } },
  { id: 'archer', n: 'Эльфийка-лучница', ic: '🏹', role: 'Стрелок', d: 'Бьёт издалека. Залпы, пронзающие стрелы и дождь стрел.', hp: 95, mp: 90, atk: 1.05, def: 0.05, spd: 7.2,
    basic: { t: 'proj', sp: 30, rg: 16, rad: 0.5, m: 1, cd: 0.55, el: 'nature', arrow: 1 },
    ab: [{ n: 'Залп', ic: '🎯', d: 'Три стрелы веером.', t: 'proj', cnt: 3, spr: 0.36, sp: 30, rg: 16, rad: 0.5, m: 1.1, cd: 4, mp: 12, el: 'nature', arrow: 1, u: 0 },
      { n: 'Пронзающая стрела', ic: '➶', d: 'Пробивает всех на пути.', t: 'proj', sp: 36, rg: 20, rad: 0.7, pierce: 1, m: 2.6, cd: 8, mp: 20, el: 'holy', arrow: 1, u: 150 },
      { n: 'Дождь стрел', ic: '🌧️', d: 'Град стрел по площади.', t: 'aoe', at: 'ahead', dist: 9, rad: 4.6, delay: 0.6, m: 2.8, cd: 12, mp: 28, el: 'nature', u: 600 }],
    look: { skin: 0xf6d6b8, body: 0x2f8a4a, acc: 0x8a5a2a, hair: 0xf0d890, ears: 'elf', weapon: 'bow', hood: 0x2f6a3a, longhair: 1, fem: 1, iris: 0x2f8a4a } },
  { id: 'orc', n: 'Орк-берсерк', ic: '🪓', role: 'Боец', d: 'Огромный топор и ярость. Чем дольше бой, тем страшнее.', hp: 165, mp: 50, atk: 1.15, def: 0.1, spd: 6.0,
    basic: { t: 'melee', rg: 2.9, arc: 1.1, m: 1.25, cd: 0.62, el: 'phys' },
    ab: [{ n: 'Рассекающий удар', ic: '🪓', d: 'Широкий удар с отбрасыванием.', t: 'melee', rg: 3.3, arc: 1.5, m: 2.0, kb: 6, cd: 5, mp: 10, el: 'blood', u: 0 },
      { n: 'Боевой клич', ic: '📣', d: 'Урон +40% и скорость на 8 секунд.', t: 'buff', dur: 8, atk: 0.4, spd: 0.15, cd: 18, mp: 15, el: 'blood', u: 150 },
      { n: 'Прыжок ярости', ic: '💥', d: 'Прыгает и оглушает всех в месте удара.', t: 'dash', dist: 8, land: 4.2, m: 2.6, stun: 0.8, cd: 11, mp: 18, el: 'earth', u: 600 }],
    look: { skin: 0x5f9a4a, body: 0x6a3a2a, acc: 0x9a9aa8, hair: 0x1a1a1a, h: 1.12, w: 1.25, tusks: 1, weapon: 'axe', mohawk: 0xc0392b, bare: 1 } },
  { id: 'necro', n: 'Некромант', ic: '💀', role: 'Тёмная магия', d: 'Крадёт жизнь врагов и проклинает их.', hp: 90, mp: 130, atk: 1.05, def: 0, spd: 6.6,
    basic: { t: 'proj', sp: 20, rg: 13, rad: 0.6, m: 1, cd: 0.55, el: 'dark' },
    ab: [{ n: 'Костяное копьё', ic: '🦴', d: 'Пронзает врагов насквозь.', t: 'proj', sp: 26, rg: 16, rad: 0.7, pierce: 1, m: 1.9, cd: 4.5, mp: 14, el: 'dark', u: 0 },
      { n: 'Похищение жизни', ic: '🩸', d: 'Урон по площади лечит некроманта.', t: 'aoe', at: 'ahead', dist: 5, rad: 3.6, m: 1.6, leech: 0.6, cd: 9, mp: 22, el: 'blood', u: 150 },
      { n: 'Проклятие', ic: '☠️', d: 'Замедляет и медленно убивает.', t: 'aoe', at: 'ahead', dist: 7, rad: 5, m: 0.5, dot: [0.7, 6], slow: [0.6, 6], cd: 14, mp: 30, el: 'dark', u: 600 }],
    look: { skin: 0xc8d0c0, body: 0x2a2433, acc: 0x7be06a, hair: 0x101014, hood: 0x1c1826, weapon: 'scythe', robe: 1 } },
  { id: 'druid', n: 'Друид', ic: '🌿', role: 'Сила природы', d: 'Корни держат врагов, дождь лечит друзей.', hp: 115, mp: 110, atk: 0.95, def: 0.1, spd: 6.6,
    basic: { t: 'proj', sp: 20, rg: 12, rad: 0.6, m: 1, cd: 0.55, el: 'nature' },
    ab: [{ n: 'Корни', ic: '🌱', d: 'Опутывает врагов на 2 секунды.', t: 'aoe', at: 'ahead', dist: 6, rad: 3.6, m: 1.2, stun: 2, cd: 8, mp: 16, el: 'nature', u: 0 },
      { n: 'Целебный дождь', ic: '💧', d: 'Лечит всех рядом и восстанавливает здоровье.', t: 'buff', dur: 6, heal: 0.2, regen: 0.04, rad: 8, cd: 15, mp: 28, el: 'nature', u: 150 },
      { n: 'Шипы', ic: '🌵', d: 'Шипы из земли вокруг.', t: 'aoe', at: 'self', rad: 5.2, m: 2.4, dot: [0.3, 3], cd: 10, mp: 24, el: 'nature', u: 600 }],
    look: { skin: 0xd8b890, body: 0x5a7a3a, acc: 0x8a6a3a, hair: 0x6a4a2a, antlers: 1, weapon: 'staff', beard: 0x6a4a2a, robe: 1, leafy: 1 } },
  { id: 'ninja', n: 'Ниндзя', ic: '🥷', role: 'Убийца', d: 'Молниеносные удары, сюрикены и теневой рывок.', hp: 90, mp: 80, atk: 1.1, def: 0.05, spd: 7.8,
    basic: { t: 'melee', rg: 2.4, arc: 1.0, m: 0.85, cd: 0.34, el: 'phys' },
    ab: [{ n: 'Сюрикены', ic: '✴️', d: 'Три сюрикена веером.', t: 'proj', cnt: 3, spr: 0.5, sp: 28, rg: 13, rad: 0.5, m: 0.9, cd: 3.5, mp: 10, el: 'shadow', u: 0 },
      { n: 'Теневой рывок', ic: '💨', d: 'Проносится сквозь врагов, раня их.', t: 'dash', dist: 8.5, m: 2.0, cd: 6, mp: 14, el: 'shadow', u: 150 },
      { n: 'Дымовая завеса', ic: '🌫️', d: 'Невидимость и урон +30%.', t: 'buff', dur: 4, inv: 1, atk: 0.3, cd: 15, mp: 20, el: 'shadow', u: 600 }],
    look: { skin: 0xe8c0a0, body: 0x1e2230, acc: 0xc0392b, hair: 0x101014, mask: 0x1e2230, weapon: 'katana', scarf: 0xc0392b } },
  { id: 'dwarf', n: 'Гном', ic: '🔨', role: 'Кузнец войны', d: 'Низкий, широкий и упрямый. Молот решает всё.', hp: 150, mp: 60, atk: 1.05, def: 0.2, spd: 5.8,
    basic: { t: 'melee', rg: 2.5, arc: 1.0, m: 1.15, cd: 0.58, el: 'phys' },
    ab: [{ n: 'Бросок молота', ic: '🔨', d: 'Летящий молот оглушает.', t: 'proj', sp: 21, rg: 11, rad: 0.8, m: 1.8, stun: 0.8, cd: 5, mp: 12, el: 'earth', u: 0 },
      { n: 'Землетрясение', ic: '🌋', d: 'Удар по земле замедляет всех вокруг.', t: 'aoe', at: 'self', rad: 5.6, m: 2.0, slow: [0.5, 3], cd: 10, mp: 20, el: 'earth', u: 150 },
      { n: 'Каменная кожа', ic: '🪨', d: 'Защита +60% и восстановление.', t: 'buff', dur: 7, def: 0.6, regen: 0.03, cd: 18, mp: 22, el: 'earth', u: 600 }],
    look: { skin: 0xe8b890, body: 0x8a4a2a, acc: 0xc9a03a, hair: 0xc0652a, h: 0.74, w: 1.3, head: 1.1, hat: 'horned', weapon: 'hammer', beard: 0xc0652a, bigbeard: 1 } },
  { id: 'imp', n: 'Огненный бес', ic: '😈', role: 'Пламя', d: 'Дышит огнём и роняет метеоры.', hp: 100, mp: 100, atk: 1.1, def: 0.05, spd: 7.2,
    basic: { t: 'proj', sp: 22, rg: 12, rad: 0.6, m: 0.95, cd: 0.5, el: 'fire' },
    ab: [{ n: 'Пламя', ic: '🔥', d: 'Струя огня перед собой.', t: 'melee', rg: 5.2, arc: 0.6, m: 1.7, dot: [0.4, 3], cd: 4.5, mp: 12, el: 'fire', cone: 1, u: 0 },
      { n: 'Огненный рывок', ic: '☄️', d: 'Пролетает вперёд, поджигая врагов.', t: 'dash', dist: 8, m: 1.8, dot: [0.3, 3], cd: 7, mp: 14, el: 'fire', u: 150 },
      { n: 'Метеор', ic: '🌠', d: 'Огромный метеор с неба.', t: 'aoe', at: 'ahead', dist: 8, rad: 5, delay: 0.9, m: 3.6, cd: 15, mp: 34, el: 'fire', meteor: 1, u: 600 }],
    look: { skin: 0xd8452c, body: 0x7a1c1c, acc: 0xffb02a, hair: 0x2a0a0a, h: 0.85, head: 1.1, horns: 0x2a1014, wings: 'bat', tail: 1, weapon: 'none', hover: 0.35, ears: 'goblin', bare: 1, eyes: 0xffd24a } },
  { id: 'frost', n: 'Ледяная дева', ic: '❄️', role: 'Мороз', d: 'Замораживает врагов и вызывает метель.', hp: 90, mp: 130, atk: 1.0, def: 0, spd: 6.8,
    basic: { t: 'proj', sp: 22, rg: 13, rad: 0.6, m: 0.95, cd: 0.52, el: 'ice' },
    ab: [{ n: 'Ледяные шипы', ic: '🧊', d: 'Три замедляющих осколка.', t: 'proj', cnt: 3, spr: 0.3, sp: 24, rg: 13, rad: 0.6, m: 1.0, slow: [0.6, 2], cd: 4, mp: 14, el: 'ice', u: 0 },
      { n: 'Заморозка', ic: '🥶', d: 'Замораживает врагов на 2 секунды.', t: 'aoe', at: 'ahead', dist: 6, rad: 3.6, m: 1.2, stun: 2, cd: 10, mp: 22, el: 'ice', u: 150 },
      { n: 'Метель', ic: '🌨️', d: 'Буря вокруг: урон и сильное замедление.', t: 'aoe', at: 'self', rad: 7, m: 2.2, slow: [0.4, 4], cd: 14, mp: 32, el: 'ice', u: 600 }],
    look: { skin: 0xdff0ff, body: 0x6ab8f0, acc: 0xffffff, hair: 0xf4fbff, hat: 'crown', weapon: 'wand', robe: 1, longhair: 1, fem: 1, iris: 0x4ab8ff } },
  { id: 'vamp', n: 'Вампир', ic: '🦇', role: 'Кровопийца', d: 'Каждый удар лечит. Летучие мыши и туман.', hp: 110, mp: 90, atk: 1.05, def: 0.05, spd: 7.0,
    basic: { t: 'melee', rg: 2.4, arc: 1.0, m: 0.95, cd: 0.45, el: 'blood', leech: 0.15 },
    ab: [{ n: 'Укус', ic: '🧛', d: 'Сильный удар, лечит на 80% урона.', t: 'melee', rg: 2.6, arc: 0.9, m: 1.8, leech: 0.8, cd: 5, mp: 12, el: 'blood', u: 0 },
      { n: 'Стая мышей', ic: '🦇', d: 'Пять летучих мышей, крадущих жизнь.', t: 'proj', cnt: 5, spr: 1.0, sp: 18, rg: 11, rad: 0.6, m: 0.7, leech: 0.3, cd: 7, mp: 18, el: 'dark', u: 150 },
      { n: 'Туман', ic: '🌫️', d: 'Невидимость, скорость и лечение.', t: 'buff', dur: 3.5, inv: 1, spd: 0.4, regen: 0.06, cd: 16, mp: 22, el: 'dark', u: 600 }],
    look: { skin: 0xe8e0e8, body: 0x1a1420, acc: 0xb0202a, hair: 0x101014, cape: 0x8a1420, weapon: 'none', collar: 1, slick: 1 } },
  { id: 'dragon', n: 'Дракончик', ic: '🐲', role: 'Огнедышащий', d: 'Маленький дракон с большим характером.', hp: 130, mp: 90, atk: 1.1, def: 0.1, spd: 6.6,
    basic: { t: 'melee', rg: 2.5, arc: 1.0, m: 1.05, cd: 0.5, el: 'phys' },
    ab: [{ n: 'Огненное дыхание', ic: '🔥', d: 'Конус огня, поджигает.', t: 'melee', rg: 6, arc: 0.55, m: 2.0, dot: [0.4, 3], cd: 5, mp: 14, el: 'fire', cone: 1, u: 0 },
      { n: 'Удар хвостом', ic: '🌀', d: 'Отбрасывает всех вокруг.', t: 'aoe', at: 'self', rad: 4.2, m: 1.8, kb: 9, cd: 7, mp: 14, el: 'earth', u: 150 },
      { n: 'Драконий рёв', ic: '🗯️', d: 'Урон +35% и защита +20%.', t: 'buff', dur: 8, atk: 0.35, def: 0.2, cd: 18, mp: 20, el: 'fire', u: 600 }],
    look: { skin: 0x3fae6a, body: 0x3fae6a, acc: 0xf2e08a, hair: 0x2a7a4a, h: 0.9, head: 1.15, snout: 1, horns: 0xf2e08a, wings: 'dragon', tail: 2, weapon: 'none', belly: 0xf2e08a, nude: 1 } },
  { id: 'cat', n: 'Кот-воин', ic: '🐱', role: 'Ловкач', d: 'Самый быстрый герой. Когти, прыжки и девять жизней.', hp: 100, mp: 80, atk: 1.05, def: 0.05, spd: 8.0,
    basic: { t: 'melee', rg: 2.3, arc: 1.1, m: 0.8, cd: 0.33, el: 'phys' },
    ab: [{ n: 'Когти', ic: '🐾', d: 'Широкий удар, вызывает кровотечение.', t: 'melee', rg: 2.6, arc: 1.3, m: 1.5, dot: [0.4, 4], cd: 4, mp: 10, el: 'blood', u: 0 },
      { n: 'Прыжок', ic: '🐈', d: 'Прыгает на врагов.', t: 'dash', dist: 9, land: 3.2, m: 2.0, cd: 6, mp: 12, el: 'phys', u: 150 },
      { n: 'Девять жизней', ic: '💖', d: 'Лечение 35% и защита.', t: 'buff', dur: 5, heal: 0.35, def: 0.3, cd: 20, mp: 24, el: 'holy', u: 600 }],
    look: { skin: 0xf0a850, body: 0x3a6ab0, acc: 0xffffff, hair: 0xf0a850, h: 0.88, head: 1.15, ears: 'cat', tail: 3, weapon: 'none', whiskers: 1, belly: 0xfff0d8 } },
  { id: 'golem', n: 'Каменный голем', ic: '🗿', role: 'Гора', d: 'Медленный, но почти неубиваемый. Бросает валуны.', hp: 195, mp: 40, atk: 1.0, def: 0.3, spd: 5.3,
    basic: { t: 'melee', rg: 2.8, arc: 1.0, m: 1.5, cd: 0.8, el: 'earth' },
    ab: [{ n: 'Удар кулаком', ic: '👊', d: 'Отбрасывает и оглушает.', t: 'melee', rg: 3.0, arc: 0.9, m: 2.2, kb: 9, stun: 0.6, cd: 5, mp: 8, el: 'earth', u: 0 },
      { n: 'Бросок валуна', ic: '🪨', d: 'Валун взрывается осколками.', t: 'proj', sp: 16, rg: 12, rad: 1.0, expl: 3.6, m: 2.4, cd: 8, mp: 12, el: 'earth', u: 150 },
      { n: 'Землетряс', ic: '🌋', d: 'Мощный удар по земле: оглушает всех вокруг.', t: 'aoe', at: 'self', rad: 6.6, m: 2.6, stun: 1, cd: 14, mp: 18, el: 'earth', u: 600 }],
    look: { skin: 0x8a8a92, body: 0x74747c, acc: 0x7be06a, hair: 0x5a5a62, h: 1.15, w: 1.45, head: 0.85, rocky: 1, weapon: 'none', eyes: 0x7be06a } }
  ,{ id: 'valk', n: 'Валькирия', ic: '🪽', role: 'Небесная воительница', d: 'Копьё с длинным ударом, крылья и благословение для друзей.', hp: 125, mp: 90, atk: 1.08, def: 0.15, spd: 6.9,
    basic: { t: 'melee', rg: 3.4, arc: 0.6, m: 1.1, cd: 0.52, el: 'holy' },
    ab: [{ n: 'Бросок копья', ic: '🔱', d: 'Копьё пронзает врагов насквозь.', t: 'proj', sp: 32, rg: 17, rad: 0.7, pierce: 1, m: 2.0, cd: 5, mp: 12, el: 'holy', arrow: 1, u: 0 },
      { n: 'Крылья бури', ic: '🌪️', d: 'Взлетает и обрушивается на врагов.', t: 'dash', dist: 9, land: 4, m: 2.3, kb: 6, cd: 9, mp: 18, el: 'holy', u: 150 },
      { n: 'Благословение', ic: '🙏', d: 'Лечит всех рядом и даёт урон +25%.', t: 'buff', dur: 8, heal: 0.22, atk: 0.25, rad: 8, cd: 18, mp: 28, el: 'holy', u: 600 }],
    look: { skin: 0xf6d6b8, body: 0xd8dce8, acc: 0xffd24a, hair: 0xffe08a, metal: 1, hat: 'helmet', wings: 'dragon', wingc: 0xffffff, weapon: 'spear', cape: 0xf4f4f8, fem: 1, iris: 0x3a8ad8 } },
  { id: 'pirate', n: 'Пират', ic: '🏴‍☠️', role: 'Морской разбойник', d: 'Пистоль, картечь и бочка с порохом.', hp: 110, mp: 80, atk: 1.1, def: 0.08, spd: 6.9,
    basic: { t: 'proj', sp: 34, rg: 13, rad: 0.5, m: 1.25, cd: 0.7, el: 'fire' },
    ab: [{ n: 'Картечь', ic: '💥', d: 'Пять пуль веером в упор.', t: 'proj', cnt: 5, spr: 0.7, sp: 30, rg: 8, rad: 0.5, m: 0.9, cd: 4.5, mp: 12, el: 'fire', u: 0 },
      { n: 'Бочка пороха', ic: '🛢️', d: 'Катит бочку — она взрывается.', t: 'aoe', at: 'ahead', dist: 8, rad: 4.6, delay: 0.8, m: 3.0, cd: 10, mp: 20, el: 'fire', u: 150 },
      { n: 'Глоток рома', ic: '🍺', d: 'Лечение 25% и скорость.', t: 'buff', dur: 6, heal: 0.25, spd: 0.3, cd: 16, mp: 18, el: 'nature', u: 600 }],
    look: { skin: 0xe0b088, body: 0x8a1c2a, acc: 0xffd24a, hair: 0x2a1a10, hat: 'tricorn', weapon: 'pistol', beard: 0x2a1a10, cape: 0x1a1a22 } },
  { id: 'shaman', n: 'Шаман', ic: '🪶', role: 'Повелитель грозы', d: 'Молнии, тотем жизни и гроза по всем вокруг.', hp: 100, mp: 135, atk: 1.05, def: 0.05, spd: 6.7,
    basic: { t: 'proj', sp: 26, rg: 13, rad: 0.6, m: 1, cd: 0.55, el: 'arcane' },
    ab: [{ n: 'Молния', ic: '⚡', d: 'Пробивает врагов и оглушает.', t: 'proj', sp: 42, rg: 16, rad: 0.7, pierce: 1, m: 1.7, stun: 0.7, cd: 5, mp: 15, el: 'arcane', u: 0 },
      { n: 'Тотем жизни', ic: '🗿', d: 'Лечит и восстанавливает всех рядом.', t: 'buff', dur: 7, heal: 0.18, regen: 0.05, rad: 8, cd: 15, mp: 28, el: 'nature', u: 150 },
      { n: 'Гроза', ic: '⛈️', d: 'Удары молний по всем вокруг.', t: 'aoe', at: 'self', rad: 7, m: 2.8, stun: 0.6, cd: 14, mp: 34, el: 'arcane', u: 600 }],
    look: { skin: 0xb8784a, body: 0x7a4a2a, acc: 0x4ad0c0, hair: 0x1a1410, hat: 'feathers', weapon: 'staff', robe: 1, longhair: 1 } },
  { id: 'monk', n: 'Монах', ic: '🥋', role: 'Мастер кулака', d: 'Бьёт голыми руками быстрее всех и лечится медитацией.', hp: 120, mp: 90, atk: 1.05, def: 0.12, spd: 7.5,
    basic: { t: 'melee', rg: 2.3, arc: 1.0, m: 0.75, cd: 0.3, el: 'phys' },
    ab: [{ n: 'Удар ладонью', ic: '🖐️', d: 'Отбрасывает и оглушает.', t: 'melee', rg: 2.6, arc: 0.9, m: 1.8, kb: 9, stun: 1, cd: 5, mp: 10, el: 'holy', u: 0 },
      { n: 'Вихрь ног', ic: '🦵', d: 'Круговой удар по всем вокруг.', t: 'aoe', at: 'self', rad: 4, m: 2.2, cd: 7, mp: 16, el: 'phys', u: 150 },
      { n: 'Медитация', ic: '🧘', d: 'Лечение, защита и восстановление.', t: 'buff', dur: 6, heal: 0.2, def: 0.35, regen: 0.05, cd: 18, mp: 20, el: 'holy', u: 600 }],
    look: { skin: 0xe8b888, body: 0xe07a1a, acc: 0x8a2a1a, hair: 0x1a1410, bald: 1, weapon: 'none', robe: 1 } }
  ,{ id: 'samurai', n: 'Самурай', ic: '⚔️', role: 'Мастер меча', d: 'Быстрая катана, рывки сквозь врагов и стойка воина.', hp: 120, mp: 80, atk: 1.1, def: 0.12, spd: 7.0,
    basic: { t: 'melee', rg: 2.7, arc: 1.0, m: 1.0, cd: 0.42, el: 'phys' },
    ab: [{ n: 'Иайдо', ic: '🗡️', d: 'Молниеносный широкий взмах, вызывает кровотечение.', t: 'melee', rg: 3.4, arc: 1.3, m: 2.2, dot: [0.4, 3], cd: 5, mp: 12, el: 'phys', u: 0 },
      { n: 'Рывок клинка', ic: '💨', d: 'Проносится сквозь врагов, раня их.', t: 'dash', dist: 9, m: 2.4, cd: 7, mp: 14, el: 'phys', u: 150 },
      { n: 'Путь воина', ic: '🎌', d: 'Урон +35% и защита +20% на 8 секунд.', t: 'buff', dur: 8, atk: 0.35, def: 0.2, cd: 18, mp: 18, el: 'holy', u: 600 }],
    look: { skin: 0xf0c8a0, body: 0x8a1a1a, acc: 0xd8b040, hair: 0x101014, metal: 1, hat: 'helmet', weapon: 'katana', cape: 0x1a1a22 } }
  ,{ id: 'witch', n: 'Ведьма', ic: '🧙‍♀️', role: 'Проклятия', d: 'Травит и замедляет врагов, а от беды улетает на метле.', hp: 85, mp: 135, atk: 1.05, def: 0, spd: 6.8,
    basic: { t: 'proj', sp: 22, rg: 14, rad: 0.6, m: 1.0, cd: 0.6, el: 'poison' },
    ab: [{ n: 'Порча', ic: '☠️', d: 'Сгусток яда взрывается и долго травит.', t: 'proj', sp: 20, rg: 14, rad: 0.7, expl: 3, m: 1.6, dot: [0.5, 5], cd: 5, mp: 16, el: 'poison', u: 0 },
      { n: 'Кипящий котёл', ic: '🍲', d: 'Зелье впереди: урон и замедление.', t: 'aoe', at: 'ahead', dist: 8, rad: 4.8, delay: 0.6, m: 2.4, slow: [0.5, 4], cd: 10, mp: 22, el: 'poison', u: 150 },
      { n: 'Полёт на метле', ic: '🧹', d: 'Мгновенно переносится далеко вперёд.', t: 'dash', dist: 12, blink: 1, cd: 9, mp: 16, el: 'dark', u: 600 }],
    look: { skin: 0xc8e0b0, body: 0x3a1a4a, acc: 0x7be06a, hair: 0x2a1a3a, hat: 'wizard', weapon: 'staff', robe: 1, longhair: 1, fem: 1, hover: 0.3, iris: 0x7be06a } }
  ,{ id: 'robot', n: 'Робот-страж', ic: '🤖', role: 'Лазеры', d: 'Крепкий корпус, лазеры и ракеты. Закрывается силовым полем.', hp: 140, mp: 90, atk: 1.05, def: 0.2, spd: 6.2,
    basic: { t: 'proj', sp: 40, rg: 14, rad: 0.45, m: 1.05, cd: 0.55, el: 'arcane' },
    ab: [{ n: 'Лазерный залп', ic: '🔫', d: 'Три луча пробивают врагов насквозь.', t: 'proj', cnt: 3, spr: 0.3, sp: 40, rg: 16, rad: 0.5, pierce: 1, m: 1.2, cd: 5, mp: 14, el: 'arcane', u: 0 },
      { n: 'Ракета', ic: '🚀', d: 'Ракета падает впереди и оглушает.', t: 'aoe', at: 'ahead', dist: 9, rad: 4.6, delay: 0.7, m: 3.0, stun: 0.8, meteor: 1, cd: 10, mp: 20, el: 'fire', u: 150 },
      { n: 'Силовое поле', ic: '🔵', d: 'Защита +55% и ремонт на 6 секунд.', t: 'buff', dur: 6, def: 0.55, regen: 0.04, cd: 18, mp: 20, el: 'arcane', u: 600 }],
    look: { skin: 0x9aa8b8, body: 0x5a6a7a, acc: 0x4ad0ff, hair: 0x3a4450, metal: 1, hat: 'helmet', weapon: 'pistol', eyes: 0x4ad0ff, bald: 1, w: 1.15 } }
  ,{ id: 'angel', n: 'Ангел', ic: '😇', role: 'Свет и исцеление', d: 'Лечит всех рядом и карает врагов светом с небес.', hp: 100, mp: 130, atk: 1.0, def: 0.08, spd: 7.0,
    basic: { t: 'proj', sp: 28, rg: 14, rad: 0.55, m: 1.0, cd: 0.55, el: 'holy' },
    ab: [{ n: 'Луч света', ic: '🌤️', d: 'Луч пробивает всех на пути.', t: 'proj', sp: 34, rg: 18, rad: 0.7, pierce: 1, m: 2.0, cd: 5, mp: 14, el: 'holy', u: 0 },
      { n: 'Исцеление', ic: '💗', d: 'Лечит тебя и друзей рядом на 30%.', t: 'buff', dur: 1, heal: 0.3, rad: 9, cd: 14, mp: 26, el: 'holy', u: 150 },
      { n: 'Небесная кара', ic: '⚡', d: 'Столб света впереди оглушает врагов.', t: 'aoe', at: 'ahead', dist: 9, rad: 4.8, delay: 0.7, m: 2.8, stun: 1, meteor: 1, cd: 12, mp: 26, el: 'holy', u: 600 }],
    look: { skin: 0xf8e0c8, body: 0xf4f0e0, acc: 0xffd24a, hair: 0xffe9a0, robe: 1, longhair: 1, wings: 'dragon', wingc: 0xffffff, weapon: 'wand', hover: 0.6, iris: 0x4aa8ff } }
  ,{ id: 'hunter', n: 'Охотник на демонов', ic: '🎯', role: 'Меткий стрелок', d: 'Два пистолета, капканы и кувырок из-под удара.', hp: 100, mp: 85, atk: 1.1, def: 0.05, spd: 7.3,
    basic: { t: 'proj', sp: 36, rg: 15, rad: 0.45, m: 1.1, cd: 0.6, el: 'shadow' },
    ab: [{ n: 'Двойной выстрел', ic: '🔫', d: 'Две серебряные пули разом.', t: 'proj', cnt: 2, spr: 0.15, sp: 36, rg: 16, rad: 0.5, m: 1.5, cd: 4, mp: 12, el: 'shadow', u: 0 },
      { n: 'Капкан', ic: '🪤', d: 'Капкан впереди оглушает врагов на 2 секунды.', t: 'aoe', at: 'ahead', dist: 6, rad: 3.8, delay: 0.4, m: 1.8, stun: 2, cd: 10, mp: 18, el: 'phys', u: 150 },
      { n: 'Кувырок', ic: '🤸', d: 'Мгновенно уходит от удара.', t: 'dash', dist: 8, blink: 1, cd: 6, mp: 12, el: 'shadow', u: 600 }],
    look: { skin: 0xe8c8a8, body: 0x2a2a30, acc: 0xc0c0c8, hair: 0x8a8a92, hood: 0x1e1e24, weapon: 'pistol', cape: 0x1a1a1e, scarf: 0x8a1420 } }
  ,{ id: 'wolf', n: 'Оборотень', ic: '🐺', role: 'Зверь', d: 'Быстрые когти лечат его самого. Воет — и становится сильнее.', hp: 135, mp: 70, atk: 1.12, def: 0.08, spd: 7.8,
    basic: { t: 'melee', rg: 2.4, arc: 1.1, m: 0.9, cd: 0.36, el: 'phys', leech: 0.08 },
    ab: [{ n: 'Рваная рана', ic: '🩸', d: 'Широкий удар когтями, вызывает кровотечение.', t: 'melee', rg: 2.7, arc: 1.2, m: 1.8, dot: [0.5, 4], cd: 4.5, mp: 10, el: 'blood', u: 0 },
      { n: 'Бросок', ic: '🐾', d: 'Прыгает на врагов и оглушает их.', t: 'dash', dist: 9, land: 3.4, m: 2.2, stun: 0.6, cd: 7, mp: 14, el: 'phys', u: 150 },
      { n: 'Вой', ic: '🌕', d: 'Урон +40%, скорость и лечение на 8 секунд.', t: 'buff', dur: 8, atk: 0.4, spd: 0.3, regen: 0.03, cd: 18, mp: 18, el: 'dark', u: 600 }],
    look: { skin: 0x7a7a86, body: 0x4a3a30, acc: 0xd8d8e0, hair: 0x5a5a66, h: 1.05, w: 1.15, head: 1.1, ears: 'cat', tail: 3, weapon: 'none', belly: 0xb8b8c4, bare: 1, eyes: 0xffd24a } }
  ,{ id: 'alch', n: 'Алхимик', ic: '⚗️', role: 'Зелья и взрывы', d: 'Кидает колбы с кислотой и огнём, а друзей поит эликсиром.', hp: 95, mp: 125, atk: 1.05, def: 0.03, spd: 6.8,
    basic: { t: 'proj', sp: 20, rg: 12, rad: 0.6, expl: 2.2, m: 0.95, cd: 0.7, el: 'poison' },
    ab: [{ n: 'Кислота', ic: '🧪', d: 'Колба взрывается и разъедает врагов.', t: 'proj', sp: 20, rg: 13, rad: 0.7, expl: 3.2, m: 1.7, dot: [0.5, 4], cd: 5, mp: 14, el: 'poison', u: 0 },
      { n: 'Гремучая смесь', ic: '💥', d: 'Большой взрыв впереди, поджигает.', t: 'aoe', at: 'ahead', dist: 8, rad: 5, delay: 0.6, m: 3.0, dot: [0.3, 3], cd: 10, mp: 22, el: 'fire', u: 150 },
      { n: 'Эликсир', ic: '🍶', d: 'Лечит всех рядом на 30% и даёт урон +20%.', t: 'buff', dur: 8, heal: 0.3, regen: 0.05, atk: 0.2, rad: 7, cd: 18, mp: 26, el: 'nature', u: 600 }],
    look: { skin: 0xe0c098, body: 0x6a4a8a, acc: 0x7be06a, hair: 0xd8d8e0, h: 0.85, head: 1.12, bald: 1, beard: 0xd8d8e0, robe: 1, weapon: 'wand', nose: 1 } }
  ,{ id: 'lizard', n: 'Ящер-копейщик', ic: '🦎', role: 'Ядовитое копьё', d: 'Длинное копьё с ядом, удар хвостом и крепкая чешуя.', hp: 125, mp: 80, atk: 1.08, def: 0.12, spd: 7.0,
    basic: { t: 'melee', rg: 3.3, arc: 0.6, m: 1.05, cd: 0.5, el: 'phys' },
    ab: [{ n: 'Ядовитый укол', ic: '🐍', d: 'Дальний укол копьём, отравляет.', t: 'melee', rg: 3.6, arc: 0.5, m: 1.9, dot: [0.6, 5], cd: 4.5, mp: 10, el: 'poison', u: 0 },
      { n: 'Удар хвостом', ic: '🌀', d: 'Отбрасывает и замедляет всех вокруг.', t: 'aoe', at: 'self', rad: 4.2, m: 1.9, kb: 8, slow: [0.4, 3], cd: 7, mp: 14, el: 'earth', u: 150 },
      { n: 'Чешуя', ic: '🛡️', d: 'Защита +45% и лечение на 7 секунд.', t: 'buff', dur: 7, def: 0.45, regen: 0.04, cd: 18, mp: 18, el: 'nature', u: 600 }],
    look: { skin: 0x4a9a5a, body: 0x4a9a5a, acc: 0xd8a830, hair: 0x2a6a3a, snout: 1, tail: 2, weapon: 'spear', belly: 0xd8d890, nude: 1, eyes: 0xffd24a } }
  ,{ id: 'bard', n: 'Бард', ic: '🎵', role: 'Музыка и поддержка', d: 'Усыпляет врагов песней, а друзей лечит и ведёт в бой.', hp: 95, mp: 125, atk: 0.98, def: 0.03, spd: 7.2,
    basic: { t: 'proj', sp: 26, rg: 14, rad: 0.55, m: 0.95, cd: 0.5, el: 'arcane' },
    ab: [{ n: 'Громкая нота', ic: '🎶', d: 'Три звонкие ноты веером.', t: 'proj', cnt: 3, spr: 0.5, sp: 26, rg: 13, rad: 0.6, m: 1.0, cd: 4, mp: 12, el: 'arcane', u: 0 },
      { n: 'Колыбельная', ic: '😴', d: 'Усыпляет всех врагов вокруг на 2 секунды.', t: 'aoe', at: 'self', rad: 5.5, m: 1.0, stun: 2, cd: 12, mp: 22, el: 'arcane', u: 150 },
      { n: 'Боевой марш', ic: '🥁', d: 'Тебе и друзьям рядом: урон +30%, скорость и лечение.', t: 'buff', dur: 10, atk: 0.3, spd: 0.25, heal: 0.15, rad: 10, cd: 20, mp: 26, el: 'holy', u: 600 }],
    look: { skin: 0xf0c8a0, body: 0x8a2a5a, acc: 0xffd24a, hair: 0x8a4a1a, hat: 'tricorn', weapon: 'wand', cape: 0x2a5a8a, slick: 1 } }
  ,{ id: 'viking', n: 'Викинг', ic: '🪓', role: 'Северный воин', d: 'Топор, щит и ледяная ярость. Очень живучий.', hp: 160, mp: 55, atk: 1.12, def: 0.18, spd: 6.1,
    basic: { t: 'melee', rg: 2.8, arc: 1.1, m: 1.15, cd: 0.58, el: 'phys' },
    ab: [{ n: 'Бросок топора', ic: '🪓', d: 'Топор летит во врага и замедляет его.', t: 'proj', sp: 26, rg: 12, rad: 0.7, m: 2.0, slow: [0.4, 3], cd: 5, mp: 10, el: 'phys', u: 0 },
      { n: 'Стена щитов', ic: '🛡️', d: 'Защита +50% на 6 секунд.', t: 'buff', dur: 6, def: 0.5, cd: 16, mp: 14, el: 'holy', u: 150 },
      { n: 'Ярость севера', ic: '❄️', d: 'Ледяной удар по всем вокруг: оглушает и отбрасывает.', t: 'aoe', at: 'self', rad: 5, m: 2.6, stun: 1, kb: 6, cd: 12, mp: 18, el: 'ice', u: 600 }],
    look: { skin: 0xf0c8a0, body: 0x6a4a2a, acc: 0x9a9aa8, hair: 0xd89a3a, hat: 'horned', weapon: 'axe', shield: 1, beard: 0xd89a3a, bigbeard: 1, h: 1.08, w: 1.2, cape: 0x5a3a2a } }
  ,{ id: 'phoenix', n: 'Феникс', ic: '🔥', role: 'Огонь и возрождение', d: 'Жжёт врагов огненными перьями и возрождается из пепла.', hp: 95, mp: 125, atk: 1.1, def: 0.03, spd: 7.3,
    basic: { t: 'proj', sp: 26, rg: 14, rad: 0.6, m: 1.0, dot: [0.15, 2], cd: 0.55, el: 'fire' },
    ab: [{ n: 'Огненные перья', ic: '🪶', d: 'Три пера веером, поджигают.', t: 'proj', cnt: 3, spr: 0.4, sp: 28, rg: 14, rad: 0.55, m: 1.0, dot: [0.3, 3], cd: 4, mp: 12, el: 'fire', u: 0 },
      { n: 'Пылающий след', ic: '☄️', d: 'Проносится сквозь врагов огненной кометой.', t: 'dash', dist: 10, m: 2.2, cd: 7, mp: 16, el: 'fire', u: 150 },
      { n: 'Возрождение', ic: '🐣', d: 'Лечение 40%, защита и восстановление.', t: 'buff', dur: 6, heal: 0.4, regen: 0.06, def: 0.2, cd: 22, mp: 28, el: 'fire', u: 600 }],
    look: { skin: 0xff8a2a, body: 0xff8a2a, acc: 0xffe04a, hair: 0xd8401a, h: 0.95, wings: 'dragon', wingc: 0xffb02a, tail: 2, weapon: 'none', hover: 0.6, mohawk: 0xffe04a, belly: 0xffe04a, nude: 1, eyes: 0xffe04a } }
  ,{ id: 'skel', n: 'Скелет-рыцарь', ic: '☠️', role: 'Нежить', d: 'Костяные копья, леденящий крик — и он никак не умирает.', hp: 120, mp: 85, atk: 1.08, def: 0.15, spd: 6.6,
    basic: { t: 'melee', rg: 2.7, arc: 1.0, m: 1.05, cd: 0.5, el: 'dark' },
    ab: [{ n: 'Костяное копьё', ic: '🦴', d: 'Копьё пробивает всех на пути.', t: 'proj', sp: 30, rg: 15, rad: 0.6, pierce: 1, m: 1.8, cd: 5, mp: 12, el: 'dark', u: 0 },
      { n: 'Леденящий крик', ic: '😱', d: 'Замедляет и пугает всех вокруг.', t: 'aoe', at: 'self', rad: 5, m: 1.6, slow: [0.5, 4], stun: 0.6, cd: 9, mp: 16, el: 'dark', u: 150 },
      { n: 'Не умру', ic: '💀', d: 'Защита +50% и лечение на 6 секунд.', t: 'buff', dur: 6, def: 0.5, heal: 0.2, regen: 0.04, cd: 20, mp: 20, el: 'dark', u: 600 }],
    look: { skin: 0xe8e4d8, body: 0x3a3a44, acc: 0x7be06a, hair: 0xe8e4d8, skull: 1, bald: 1, metal: 1, weapon: 'sword', shield: 1, eyes: 0x7be06a, cape: 0x2a1a3a } }
];
const HERO = {}; HEROES.forEach(h => { HERO[h.id] = h; });
/* ---------- суперспособности героев: долгая перезарядка, половина маны ---------- */
// гримуар из Башни колдуна: ещё одна способность, одна на всех героев
const GRIM = { n: 'Чёрная звезда', ic: '📖', d: 'Тайная магия колдуна: звезда падает на врагов, оглушает и жжёт их.', t: 'aoe', at: 'ahead', dist: 9, rad: 7, delay: 0.7, m: 7, stun: 2, dot: [0.5, 4], cd: 24, mp: 45, el: 'arcane', meteor: 1, grim: 1 };
const ULTS = {
  samurai: { n: 'Тысяча клинков', ic: '⚔️', d: 'Огромный взмах катаной перед собой, рассекает всех.', t: 'melee', rg: 9, arc: 1.6, m: 9.5, dot: [0.6, 4], el: 'phys' },
  witch: { n: 'Шабаш', ic: '🌿', d: 'Ядовитый туман вокруг: травит и сильно замедляет.', t: 'aoe', at: 'self', rad: 9, m: 6, dot: [0.7, 6], slow: [0.6, 5], el: 'poison' },
  robot: { n: 'Орбитальный удар', ic: '🛰️', d: 'Луч с орбиты выжигает землю впереди и оглушает.', t: 'aoe', at: 'ahead', dist: 10, rad: 8, delay: 1.0, meteor: 1, m: 10.5, stun: 2, el: 'arcane' },
  angel: { n: 'Крылья спасения', ic: '🕊️', d: 'Полностью лечит тебя и друзей рядом, даёт защиту и силу.', t: 'buff', dur: 10, heal: 1, def: 0.5, atk: 0.4, rad: 12, el: 'holy' },
  hunter: { n: 'Серебряная буря', ic: '🎯', d: 'Двенадцать пробивающих пуль веером.', t: 'proj', cnt: 12, spr: 1.2, sp: 36, rg: 24, rad: 0.6, pierce: 1, m: 2.6, el: 'holy' },
  wolf: { n: 'Полнолуние', ic: '🌕', d: 'Почти вдвое больше урона, скорость и лечение.', t: 'buff', dur: 12, atk: 0.9, spd: 0.5, heal: 0.4, regen: 0.04, el: 'dark' },
  alch: { n: 'Философский камень', ic: '💎', d: 'Огромный взрыв вокруг: жжёт и оглушает.', t: 'aoe', at: 'self', rad: 9, m: 7.5, dot: [0.8, 6], stun: 1.5, el: 'fire' },
  lizard: { n: 'Гнев болот', ic: '🐊', d: 'Струя яда далеко вперёд: травит и замедляет.', t: 'melee', rg: 10, arc: 0.5, cone: 1, m: 9, dot: [0.8, 6], slow: [0.5, 4], el: 'poison' },
  bard: { n: 'Симфония', ic: '🎼', d: 'Лечит всех рядом и надолго даёт силу и скорость.', t: 'buff', dur: 14, heal: 0.6, atk: 0.6, spd: 0.4, regen: 0.04, rad: 14, el: 'holy' },
  viking: { n: 'Рагнарёк', ic: '🌨️', d: 'Ледяной взрыв вокруг: оглушает и замораживает.', t: 'aoe', at: 'self', rad: 9, m: 7, stun: 2.5, slow: [0.6, 5], el: 'ice' },
  phoenix: { n: 'Сверхновая', ic: '🌞', d: 'Вспышка пламени вокруг: жжёт и отбрасывает.', t: 'aoe', at: 'self', rad: 10, m: 8, dot: [0.8, 6], kb: 6, el: 'fire' },
  skel: { n: 'Армия костей', ic: '🦴', d: 'Двенадцать костяных копий во все стороны.', t: 'proj', cnt: 12, spr: 6.0, sp: 24, rg: 14, rad: 0.7, pierce: 1, m: 3, el: 'dark' },
  knight: { n: 'Гнев паладина', ic: '⚜️', d: 'Столб света оглушает и сокрушает всех вокруг.', t: 'aoe', at: 'self', rad: 8.5, m: 6.5, stun: 2.5, kb: 6, el: 'holy' },
  goblin: { n: 'Тысяча порезов', ic: '🌪️', d: 'Вихрь отравленных клинков вокруг себя.', t: 'aoe', at: 'self', rad: 6.5, m: 6, dot: [0.5, 5], el: 'poison' },
  fairy: { n: 'Благословение фей', ic: '🌟', d: 'Полностью лечит тебя и союзников рядом и ускоряет.', t: 'buff', dur: 12, heal: 1, regen: 0.06, spd: 0.3, atk: 0.3, rad: 12, el: 'holy' },
  mage: { n: 'Армагеддон', ic: '☄️', d: 'Огромный метеор падает впереди и поджигает всё.', t: 'aoe', at: 'ahead', dist: 11, rad: 9, delay: 1.1, meteor: 1, m: 10, dot: [0.5, 4], el: 'fire' },
  archer: { n: 'Ливень стрел', ic: '🎯', d: 'Пятнадцать стрел веером.', t: 'proj', cnt: 15, spr: 1.5, sp: 30, rg: 26, rad: 0.6, m: 2.4, arrow: 1, el: 'nature' },
  orc: { n: 'Кровавая ярость', ic: '💢', d: 'Урон вдвое выше, быстрее бегаешь, раны затягиваются.', t: 'buff', dur: 12, atk: 1.0, spd: 0.3, heal: 0.3, regen: 0.03, el: 'blood' },
  necro: { n: 'Жатва душ', ic: '☠️', d: 'Вытягивает жизнь из всех врагов вокруг.', t: 'aoe', at: 'self', rad: 9, m: 6, leech: 0.5, slow: [0.6, 3], el: 'dark' },
  druid: { n: 'Гнев природы', ic: '🌳', d: 'Корни хватают всех вокруг, а тебя лечит лес.', t: 'aoe', at: 'self', rad: 9.5, m: 5.5, stun: 3.5, leech: 0.25, el: 'nature' },
  ninja: { n: 'Танец теней', ic: '🌑', d: 'Мгновенный рывок и взрыв клинков в точке приземления.', t: 'dash', dist: 12, blink: 1, land: 6.5, m: 8.5, stun: 1.2, el: 'shadow' },
  dwarf: { n: 'Землетрясение', ic: '🌋', d: 'Удар молота сотрясает землю и оглушает всех.', t: 'aoe', at: 'self', rad: 10, m: 6.5, stun: 3, el: 'earth' },
  imp: { n: 'Огненный шторм', ic: '🔥', d: 'Четырнадцать огненных шаров во все стороны.', t: 'proj', cnt: 14, spr: 5.8, sp: 22, rg: 20, rad: 0.8, m: 2.8, dot: [0.4, 4], expl: 2.2, el: 'fire' },
  frost: { n: 'Вечная мерзлота', ic: '🧊', d: 'Замораживает всех врагов вокруг.', t: 'aoe', at: 'self', rad: 10, m: 5, stun: 4.5, el: 'ice' },
  vamp: { n: 'Кровавый пир', ic: '🩸', d: 'Выпивает кровь всех врагов рядом и лечится.', t: 'aoe', at: 'self', rad: 8, m: 6.5, leech: 0.8, el: 'blood' },
  dragon: { n: 'Дыхание дракона', ic: '🐉', d: 'Широкая струя пламени далеко вперёд.', t: 'melee', rg: 12, arc: 0.75, cone: 1, m: 8.5, dot: [0.6, 5], el: 'fire' },
  cat: { n: 'Девять жизней', ic: '🐾', d: 'Полное здоровье, скорость и сила.', t: 'buff', dur: 10, heal: 1, spd: 0.5, atk: 0.6, el: 'nature' },
  golem: { n: 'Лавина', ic: '🪨', d: 'Камни разлетаются вокруг, оглушая и отбрасывая.', t: 'aoe', at: 'self', rad: 9.5, m: 7.5, stun: 2.5, kb: 9, el: 'earth' },
  valk: { n: 'Копьё небес', ic: '⚡', d: 'Небесное копьё бьёт впереди и оглушает.', t: 'aoe', at: 'ahead', dist: 10, rad: 7.5, delay: 0.9, meteor: 1, m: 10, stun: 2.5, el: 'holy' },
  pirate: { n: 'Залп всех орудий', ic: '💣', d: 'Девять ядер подряд, каждое взрывается.', t: 'proj', cnt: 9, spr: 1.1, sp: 26, rg: 24, rad: 0.8, m: 3.4, expl: 3, el: 'fire' },
  shaman: { n: 'Буря духов', ic: '🌩️', d: 'Гроза бьёт всех вокруг и замедляет.', t: 'aoe', at: 'self', rad: 10.5, m: 6.5, slow: [0.45, 5], dot: [0.4, 4], el: 'arcane' },
  monk: { n: 'Удар тысячи ладоней', ic: '🙏', d: 'Сокрушительный удар перед собой.', t: 'melee', rg: 5.5, arc: 1.2, m: 11, stun: 2.5, kb: 8, el: 'holy' }
};
HEROES.forEach(h => { h.ult = Object.assign({ cd: 75, mpP: 0.5, mp: 0, ult: 1 }, ULTS[h.id]); });
const ULT_LV = 5;
/* ---------- квами: маленький дух героя, с 25 уровня превращает в усиленный облик ---------- */
const KW_LV = 25, KW_DUR = 600, KW_CD = 300;
const KWAMI = {
  samurai: { n: 'Клинок', col: 0xff4a4a, f: 'horn' }, witch: { n: 'Жабка', col: 0x7be06a, f: 'ear' }, robot: { n: 'Болтик', col: 0x4ad0ff, f: 'star' }, angel: { n: 'Нимбик', col: 0xffe08a, f: 'wing' },
  hunter: { n: 'Патрон', col: 0xc8c8ff, f: 'ear' }, wolf: { n: 'Клык', col: 0xb8c8ff, f: 'ear' }, alch: { n: 'Колбочка', col: 0xb06aff, f: 'flame' }, lizard: { n: 'Хвостик', col: 0x5ae07a, f: 'horn' },
  bard: { n: 'Нотка', col: 0xff8fd8, f: 'star' }, viking: { n: 'Рожок', col: 0x8fdcff, f: 'horn' }, phoenix: { n: 'Огонёк', col: 0xffa02a, f: 'flame' }, skel: { n: 'Черепок', col: 0x7be06a, f: 'ice' },
  knight: { n: 'Щитик', col: 0x4aa8ff, f: 'star' }, goblin: { n: 'Шмыг', col: 0x9be03a, f: 'ear' }, fairy: { n: 'Искорка', col: 0xff8fd8, f: 'wing' }, mage: { n: 'Архи', col: 0x8a6aff, f: 'flame' },
  archer: { n: 'Листик', col: 0x5ae07a, f: 'leaf' }, orc: { n: 'Громик', col: 0xff4a3a, f: 'horn' }, necro: { n: 'Косточка', col: 0x7be06a, f: 'flame' }, druid: { n: 'Желудь', col: 0x8ad04a, f: 'leaf' },
  ninja: { n: 'Тень', col: 0xb06aff, f: 'ear' }, dwarf: { n: 'Молоток', col: 0xffa02a, f: 'horn' }, imp: { n: 'Уголёк', col: 0xff6a1a, f: 'flame' }, frost: { n: 'Льдинка', col: 0x8fdcff, f: 'ice' },
  vamp: { n: 'Клычок', col: 0xff3a55, f: 'wing' }, dragon: { n: 'Чешуйка', col: 0x3fe08a, f: 'horn' }, cat: { n: 'Мурчик', col: 0xffb04a, f: 'ear' }, golem: { n: 'Камушек', col: 0x7be06a, f: 'ice' },
  valk: { n: 'Пёрышко', col: 0xffe06a, f: 'wing' }, pirate: { n: 'Якорёк', col: 0x4ad0ff, f: 'star' }, shaman: { n: 'Тотемчик', col: 0x4ad0c0, f: 'leaf' }, monk: { n: 'Дзынь', col: 0xffd24a, f: 'star' }
};
// усиленная версия способности в облике квами
function kwAb(ab) {
  const a = Object.assign({}, ab, { kw: 1 });
  if (a.rad) a.rad *= 1.3; if (a.t === 'melee') { a.rg *= 1.3; a.arc = Math.min(3.2, (a.arc || 1) + 0.35); } if (a.land) a.land *= 1.3; if (a.dist && a.t === 'dash') a.dist *= 1.2; if (a.expl) a.expl *= 1.3;
  if (a.t === 'proj') { a.cnt = (a.cnt || 1) + 2; a.spr = Math.max(a.spr || 0, 0.5); a.rg *= 1.2; }
  if (a.stun) a.stun += 0.5; if (a.dur) a.dur *= 1.3;
  return a;
}

/* ---------- трофеи, питомцы, руны, сундуки ---------- */
const ITEMS = {
  goo: { n: 'Слизь', ic: '🟢', v: 6 }, tusk: { n: 'Клык кабана', ic: '🦷', v: 10 }, sting: { n: 'Жало шершня', ic: '🐝', v: 12 },
  pelt: { n: 'Волчья шкура', ic: '🐺', v: 28 }, silk: { n: 'Паучий шёлк', ic: '🕸️', v: 30 }, ring: { n: 'Краденое кольцо', ic: '💍', v: 40 },
  venom: { n: 'Яд скорпиона', ic: '☠️', v: 45 }, bone: { n: 'Древняя кость', ic: '🦴', v: 42 }, glass: { n: 'Песочные часы', ic: '⏳', v: 60 },
  fang: { n: 'Ледяной клык', ic: '🧊', v: 60 }, fur: { n: 'Мех йети', ic: '🧤', v: 85 }, frost: { n: 'Морозный кристалл', ic: '❄️', v: 80 },
  ember: { n: 'Уголёк беса', ic: '🔥', v: 85 }, core: { n: 'Лавовое ядро', ic: '🌋', v: 130 }, horn: { n: 'Рог демона', ic: '😈', v: 120 },
  heart: { n: 'Сердце леса', ic: '💚', v: 1500 }, crown: { n: 'Корона песков', ic: '👑', v: 1600 }, shard: { n: 'Осколок вечной зимы', ic: '💎', v: 1800 }, scale: { n: 'Драконья чешуя', ic: '🐉', v: 2500 },
  spore: { n: 'Светящаяся спора', ic: '🍄', v: 560 }, feather: { n: 'Небесное перо', ic: '🪶', v: 760 }, ddust: { n: 'Пыль снов', ic: '✨', v: 1300 }, sdust: { n: 'Звёздная пыль', ic: '🌟', v: 3200 }, cog: { n: 'Золотая шестерёнка', ic: '⚙️', v: 9000 }, pearl: { n: 'Чёрная жемчужина', ic: '🫧', v: 16000 }, wheart: { n: 'Осколок сердца миров', ic: '🌌', v: 400000 },
  qspore: { n: 'Корона королевы спор', ic: '👑', v: 9000 }, wfang: { n: 'Клык болотного змея', ic: '🐍', v: 11000 }, ecap: { n: 'Шляпка древнего гриба', ic: '🍄', v: 13000 }, rocegg: { n: 'Яйцо птицы Рух', ic: '🥚', v: 17000 }, seye: { n: 'Око бури', ic: '🌩️', v: 20000 }, halo: { n: 'Нимб серафима', ic: '😇', v: 26000 }, ncrown: { n: 'Корона кошмаров', ic: '👑', v: 150000 },
  foxfur: { n: 'Мех кицунэ', ic: '🦊', v: 220 }, jade: { n: 'Нефрит', ic: '💚', v: 260 }, ebony: { n: 'Чёрная кость', ic: '🦴', v: 380 }, soul: { n: 'Тёмная душа', ic: '👻', v: 430 },
  foxtail: { n: 'Хвост девятихвостой', ic: '🦊', v: 2600 }, onihorn: { n: 'Рог владыки они', ic: '👹', v: 3200 }, shohelm: { n: 'Шлем сёгуна', ic: '⛩️', v: 4800 }, dskull: { n: 'Череп дракона', ic: '💀', v: 7000 }, bruby: { n: 'Кровавый рубин', ic: '♦️', v: 8500 }, dcrown: { n: 'Корона тьмы', ic: '👑', v: 16000 },
  kgoo: { n: 'Королевская слизь', ic: '👑', v: 300 }, kring: { n: 'Перстень атамана', ic: '💍', v: 500 }, mask: { n: 'Золотая маска фараона', ic: '🎭', v: 900 }, orb: { n: 'Ледяная сфера', ic: '🔮', v: 1100 }, sigil: { n: 'Печать Мора', ic: '🩸', v: 1400 }, voidheart: { n: 'Сердце Бездны', ic: '🖤', v: 6000 },
  coin: { n: 'Древняя монета', ic: '🪙', v: 100 }, map: { n: 'Старая карта', ic: '🗺️', v: 220 }, idol: { n: 'Золотой идол', ic: '🗿', v: 650 }
};
const DROPS = { clocksol: 'cog', gearbug: 'cog', steamgolem: 'cog', drone: 'cog', mechhound: 'cog', clockmaker: 'cog', steamcol: 'cog', gearqueen: 'cog', greatmech: 'cog', crabk: 'pearl', siren: 'pearl', jelly: 'pearl', shark: 'pearl', deepone: 'pearl', kraken: 'pearl', sirenqueen: 'pearl', seaking: 'pearl', leviathan: 'pearl', starhound: 'sdust', voidwalker: 'sdust', cometling: 'sdust', astralkn: 'sdust', starmaw: 'sdust', astromancer: 'sdust', cometbeast: 'sdust', eclipse: 'sdust', worldeater: 'wheart', sporeling: 'spore', fungor: 'spore', firefly: 'spore', marshhound: 'spore', myconid: 'spore', harpy: 'feather', cloudgolem: 'feather', windsp: 'feather', griffin: 'feather', skyknight: 'feather', nightmare: 'ddust', dreameater: 'ddust', phantom: 'ddust', mirror: 'ddust', horror: 'ddust', sporequeen: 'qspore', swampwyrm: 'wfang', elderfungus: 'ecap', roc: 'rocegg', stormlord: 'seye', seraph: 'halo', nightlord: 'ncrown', kitsune: 'foxfur', oni: 'jade', samurai: 'jade', yurei: 'foxfur', kappa: 'jade', ghoul: 'ebony', gargoyle: 'soul', shade: 'soul', wraithd: 'soul', bat: 'ebony', ninetails: 'foxtail', onilord: 'onihorn', shogun: 'shohelm', bonedragon: 'dskull', vampq: 'bruby', darkking: 'dcrown', slimep: 'goo', bear: 'pelt', wisp: 'silk', mummy: 'bone', beetle: 'venom', frostling: 'frost', leopard: 'fang', cultist: 'ember', hound: 'horn', knightd: 'core', titan: 'idol', hydra: 'scale', lichking: 'voidheart', slime: 'goo', boar: 'tusk', hornet: 'sting', wolf: 'pelt', spider: 'silk', bandit: 'ring', scorp: 'venom', skel: 'bone', sandsp: 'glass', icewolf: 'fang', yeti: 'fur', frostsp: 'frost', imp: 'ember', lavag: 'core', demon: 'horn', ent: 'heart', scorpking: 'crown', icegiant: 'shard', dragon: 'scale', slimeking: 'kgoo', ataman: 'kring', pharaoh: 'mask', witch: 'orb', archdemon: 'sigil', voidlord: 'voidheart' };
Object.keys(DROPS).forEach(k => { MOBS[k].drop = DROPS[k]; });
const PETS = {
  wolf: { n: 'Волчонок', ic: '🐺', base: 'wolf', s: 0.5, price: 400, d: 'Урон героя', bonus: 'atk', v: 0.05 },
  fox: { n: 'Лисёнок', ic: '🦊', base: 'wolf', s: 0.45, c1: 0xe8782a, c2: 0xf4ead8, price: 500, d: 'Золото с монстров', bonus: 'gold', v: 0.08 },
  bug: { n: 'Светлячок', ic: '✨', base: 'hornet', s: 0.6, c1: 0xd8ff6a, c2: 0x3a4a10, price: 600, d: 'Опыт с монстров', bonus: 'xp', v: 0.08 },
  boar: { n: 'Кабанчик', ic: '🐗', base: 'boar', s: 0.5, price: 700, d: 'Защита', bonus: 'def', v: 0.025 },
  slime: { n: 'Слизнячок', ic: '🫧', base: 'slime', s: 0.55, c1: 0x6ad8e8, c2: 0x2a8aa0, price: 800, d: 'Восстановление здоровья в секунду', bonus: 'regen', v: 0.006 },
  spirit: { n: 'Дух воды', ic: '💧', base: 'frostsp', s: 0.5, price: 1200, d: 'Запас маны', bonus: 'mp', v: 0.08 },
  imp: { n: 'Бесёнок', ic: '😈', base: 'imp', s: 0.55, price: 2500, d: 'Сила его огненных атак', bonus: 'bite', v: 0.25 },
  dragon: { n: 'Дракончик', ic: '🐲', base: 'dragon', s: 0.3, c1: 0x3fae6a, c2: 0xf2e08a, price: 6000, d: 'Урон героя, сам больно кусает', bonus: 'atk', v: 0.07, bite: 1.8 },
  moon: { n: 'Лунный волк', ic: '🌙', base: 'icewolf', s: 0.55, c1: 0xeaf4ff, c2: 0x8fb0ff, price: 0, quest: 1, d: 'Золото и опыт с монстров', bonus: 'both', v: 0.07 }
};
Object.assign(PETS, {
  cub: { n: 'Медвежонок', ic: '🐻', base: 'bear', s: 0.36, price: 3000, d: 'Защита', bonus: 'def', v: 0.03 },
  batty: { n: 'Летучая мышка', ic: '🦇', base: 'bat', s: 0.6, price: 3500, d: 'Урон героя', bonus: 'atk', v: 0.06 },
  ghosty: { n: 'Привиденьице', ic: '👻', base: 'yurei', s: 0.5, price: 7000, d: 'Опыт с монстров', bonus: 'xp', v: 0.1 },
  golemy: { n: 'Големчик', ic: '🪨', base: 'lavag', s: 0.32, price: 8000, d: 'Защита', bonus: 'def', v: 0.035 },
  kits: { n: 'Малыш-кицунэ', ic: '🦊', base: 'kitsune', s: 0.45, price: 9000, d: 'Золото и опыт с монстров', bonus: 'both', v: 0.08 },
  sporey: { n: 'Споровичок', ic: '🍄', base: 'sporeling', s: 0.5, price: 15000, d: 'Восстановление здоровья в секунду', bonus: 'regen', v: 0.008 },
  griff: { n: 'Грифончик', ic: '🦅', base: 'griffin', s: 0.4, price: 30000, d: 'Урон героя, сам больно клюётся', bonus: 'atk', v: 0.09, bite: 2.2 },
  nighty: { n: 'Кошмарик', ic: '🌑', base: 'nightmare', s: 0.42, price: 80000, d: 'Урон героя, сам больно кусает', bonus: 'atk', v: 0.11, bite: 2.6 }
});
const PETSUP = {
  cub: { n: 'Медвежий рёв', ic: '🐻', d: 'Оглушает врагов вокруг на 3 секунды.', t: 'aoe', at: 'self', rad: 8, m: 3, stun: 3, el: 'earth' },
  batty: { n: 'Стая мышей', ic: '🦇', d: 'Ранит врагов вокруг и лечит тебя.', t: 'aoe', at: 'self', rad: 8, m: 4.5, leech: 0.6, el: 'blood' },
  ghosty: { n: 'Исчезновение', ic: '👻', d: 'Ты невидим и быстр 8 секунд.', t: 'buff', dur: 8, spd: 0.6, inv: 1, el: 'shadow' },
  golemy: { n: 'Каменная кожа', ic: '🪨', d: 'Защита +60% на 10 секунд.', t: 'buff', dur: 10, def: 0.6, el: 'earth' },
  kits: { n: 'Лисий огонь', ic: '🦊', d: 'Синее пламя жжёт врагов вокруг.', t: 'aoe', at: 'self', rad: 9, m: 6.5, dot: [0.6, 5], el: 'arcane' },
  sporey: { n: 'Целебные споры', ic: '🍄', d: 'Лечит 80% здоровья тебе и союзникам рядом.', t: 'buff', dur: 10, heal: 0.8, regen: 0.06, rad: 12, el: 'nature' },
  griff: { n: 'Пике', ic: '🦅', d: 'Грифончик обрушивается на врагов вокруг.', t: 'aoe', at: 'self', rad: 9.5, m: 9, stun: 2, el: 'holy' },
  nighty: { n: 'Дурной сон', ic: '🌑', d: 'Враги вокруг замирают от ужаса на 4 секунды.', t: 'aoe', at: 'self', rad: 11, m: 10, stun: 4, el: 'dark' },
  wolf: { n: 'Вой стаи', ic: '🐺', d: 'Твой урон +50% на 12 секунд.', t: 'buff', dur: 12, atk: 0.5, el: 'phys' },
  fox: { n: 'Лисья хитрость', ic: '🦊', d: 'Ты невидим и очень быстр 7 секунд.', t: 'buff', dur: 7, spd: 0.6, inv: 1, el: 'shadow' },
  bug: { n: 'Сияние', ic: '✨', d: 'Вспышка оглушает врагов вокруг.', t: 'aoe', at: 'self', rad: 8, m: 2.5, stun: 3.5, el: 'holy' },
  boar: { n: 'Таран', ic: '🐗', d: 'Кабанчик сносит врагов вокруг, защита +40%.', t: 'aoe', at: 'self', rad: 6.5, m: 4.5, stun: 2, kb: 9, el: 'earth' },
  slime: { n: 'Липкая лужа', ic: '🫧', d: 'Враги вокруг сильно замедлены, ты лечишься.', t: 'aoe', at: 'self', rad: 8, m: 3, slow: [0.35, 6], leech: 0.5, el: 'nature' },
  spirit: { n: 'Живая вода', ic: '💧', d: 'Лечит 60% здоровья и ускоряет восстановление.', t: 'buff', dur: 10, heal: 0.6, regen: 0.05, rad: 10, el: 'ice' },
  imp: { n: 'Огненный дождь', ic: '🔥', d: 'Пламя обрушивается на врагов вокруг.', t: 'aoe', at: 'self', rad: 8, m: 6, dot: [0.5, 4], el: 'fire' },
  dragon: { n: 'Драконье пламя', ic: '🐲', d: 'Огромный взрыв пламени вокруг.', t: 'aoe', at: 'self', rad: 9.5, m: 8, dot: [0.6, 5], el: 'fire' },
  moon: { n: 'Лунное затмение', ic: '🌙', d: 'Враги вокруг оглушены на 4 секунды и ранены.', t: 'aoe', at: 'self', rad: 10.5, m: 5.5, stun: 4, leech: 0.3, el: 'arcane' }
};
Object.keys(PETSUP).forEach(k => { PETS[k].sup = Object.assign({ cd: 80, mp: 0, pet: 1 }, PETSUP[k]); });
const PETQ = 40;
function petUpPrice(k, l) { return nice(Math.max(400, PETS[k].price || 2000) * 0.6 * Math.pow(1.5, l - 1)); }
function petBonusText(k, l) { const P = PETS[k], v = P.v * l * 100; return P.d + ': +' + (v < 10 ? v.toFixed(1).replace('.0', '') : Math.round(v)) + '%'; }
const RUNES = {
  meteor: { n: 'Огненный дождь', ic: '☄️', d: 'Метеор падает на врагов впереди.', t: 'aoe', at: 'ahead', dist: 9, rad: 5.5, delay: 0.8, m: 3.2, cd: 16, mp: 30, el: 'fire', meteor: 1, u: 800 },
  frost: { n: 'Ледяная тюрьма', ic: '🧊', d: 'Замораживает врагов на 2,5 секунды.', t: 'aoe', at: 'ahead', dist: 7, rad: 4.5, m: 1.2, stun: 2.5, cd: 16, mp: 26, el: 'ice', u: 700 },
  chain: { n: 'Цепная молния', ic: '⚡', d: 'Пять молний пробивают врагов насквозь.', t: 'proj', cnt: 5, spr: 0.9, sp: 40, rg: 15, rad: 0.7, pierce: 1, m: 1.3, cd: 12, mp: 26, el: 'arcane', u: 700 },
  light: { n: 'Исцеляющий свет', ic: '🌟', d: 'Лечит тебя и друзей рядом на 30%.', t: 'buff', dur: 1, heal: 0.3, rad: 9, cd: 20, mp: 30, el: 'holy', u: 600 },
  ward: { n: 'Щит маны', ic: '🔰', d: 'Защита +55% на 6 секунд.', t: 'buff', dur: 6, def: 0.55, cd: 20, mp: 24, el: 'arcane', u: 600 },
  recall: { n: 'Возврат', ic: '🌀', d: 'Мгновенно переносит в твою деревню.', t: 'recall', cd: 90, mp: 20, el: 'arcane', u: 500 },
  // заклинания Духа колдуна (tw): продаются только в его башне
  star: { n: 'Чёрная звезда', ic: '🌠', d: 'Звезда падает на врагов, оглушает и жжёт их.', t: 'aoe', at: 'ahead', dist: 9, rad: 7, delay: 0.7, m: 4.4, stun: 2, dot: [0.5, 4], cd: 22, mp: 45, el: 'arcane', meteor: 1, u: 3000000, tw: 1 },
  quake: { n: 'Землетрясение', ic: '🌋', d: 'Земля вокруг тебя раскалывается: урон, оглушение и замедление.', t: 'aoe', at: 'self', rad: 8.5, m: 3.6, stun: 1.5, slow: [0.5, 4], cd: 18, mp: 36, el: 'earth', u: 2500000, tw: 1 },
  drain: { n: 'Похищение жизни', ic: '🩸', d: 'Три луча пробивают врагов и возвращают тебе половину урона здоровьем.', t: 'proj', cnt: 3, spr: 0.5, sp: 28, rg: 15, rad: 0.8, pierce: 1, m: 2.4, leech: 0.5, cd: 12, mp: 30, el: 'blood', u: 2500000, tw: 1 },
  blizz: { n: 'Ледяная буря', ic: '🌨️', d: 'Буря впереди: урон, заморозка на секунду и сильное замедление.', t: 'aoe', at: 'ahead', dist: 8, rad: 7, delay: 0.5, m: 3.0, stun: 1, slow: [0.6, 5], cd: 18, mp: 38, el: 'ice', u: 2500000, tw: 1 },
  fury: { n: 'Ярость колдуна', ic: '💢', d: 'На 10 секунд: урон +60%, скорость +30%.', t: 'buff', dur: 10, atk: 0.6, spd: 0.3, cd: 30, mp: 40, el: 'dark', u: 3000000, tw: 1 },
  aegis: { n: 'Звёздный щит', ic: '💠', d: 'На 8 секунд: защита +60% и лечение 25%.', t: 'buff', dur: 8, def: 0.6, heal: 0.25, cd: 28, mp: 36, el: 'holy', u: 2500000, tw: 1 }
};
function runeUp(id, l) { const R = RUNES[id]; return R.tw ? nice(R.u * 0.3 * Math.pow(1.5, l - 1)) : abPrice(2, l); }
let _chests = null;
function genChests() {
  if (_chests) return _chests; const r = mkRng(4242), a = [];
  for (let t = 0; t < 4000 && a.length < 30; t++) { const an = r() * 6.283, d = 46 + Math.sqrt(r()) * (MOVE_R - 56), x = Math.cos(an) * d, z = Math.sin(an) * d; if (isWater(x, z, 1) || villageAt(x, z, 12) || a.some(c => Math.hypot(c.x - x, c.z - z) < 34)) continue; a.push({ id: a.length, x, z, l: lvlAt(x, z), b: biomeAt(x, z) }); }
  for (const W of WORLDS) { if (!W.b) continue; let n = 0; for (let t = 0; t < 2000 && n < 8; t++) { const an = r() * 6.283, dd = 34 + Math.sqrt(r()) * (W.R - 70), x = W.cx + Math.cos(an) * dd, z = W.cz + Math.sin(an) * dd; if (villageAt(x, z, 12) || landmarkAt(x, z, 2) || a.some(c => Math.hypot(c.x - x, c.z - z) < 30)) continue; a.push({ id: a.length, x, z, l: lvlAt(x, z), b: W.b }); n++; } }
  return (_chests = a);
}

/* ---------- сюжет: путь героя ---------- */
// t: talk (поговорить), kill (убить k × n), boss (победить k), visit (дойти до деревни v)
const STORY = [
  { ch: 'Пролог', t: 'talk', o: 'Поговори со Стражем Реном в Тихой Гавани', say: ['Страж Рен', 'Ты вовремя, путник. Земля дрожит по ночам, а монстры лезут из каждой норы. Старики говорят: проснулся Владыка Бездны.', 'Сердце мира когда-то раскололи на четыре осколка, чтобы запереть его. Теперь осколки у чудовищ в четырёх землях. Вернёшь их — закроем Разлом навсегда.', 'Но сначала докажи, что умеешь держать оружие. На лугах расплодились слизни — начни с них.'] },
  { ch: 'Глава 1. Тихие луга', t: 'kill', k: 'slime', n: 5, o: 'Убей 5 слизней на лугах' },
  { ch: 'Глава 1. Тихие луга', t: 'boss', k: 'slimeking', o: 'Победи Короля слизней в Слизневой лощине', done: 'Король слизней лопнул, а в его слизи блеснула карта: тропа ведёт на запад, в Шепчущий лес.' },
  { ch: 'Глава 2. Шепчущий лес', t: 'visit', v: 'forest', o: 'Дойди до деревни «Лесной приют» на западе' },
  { ch: 'Глава 2. Шепчущий лес', t: 'boss', k: 'ataman', o: 'Разгроми лагерь разбойников и победи Атамана', done: 'У атамана нашлось письмо: разбойникам платил кто-то из Пепельных земель, чтобы никто не дошёл до Древнего стража.' },
  { ch: 'Глава 2. Шепчущий лес', t: 'boss', k: 'ent', o: 'Победи Древнего стража леса на западном краю', done: 'Первый осколок Сердца мира у тебя! Он тёплый и тихо поёт. Следующий — в Золотых песках на востоке.' },
  { ch: 'Глава 3. Золотые пески', t: 'visit', v: 'oasis', o: 'Дойди до Оазиса Заиры на востоке' },
  { ch: 'Глава 3. Золотые пески', t: 'boss', k: 'pharaoh', o: 'Победи Фараона-лича у Пирамиды Забытого царя', done: 'Фараон рассыпался в прах. На стене пирамиды высечено: «Царь скорпионов хранит то, что сияет».' },
  { ch: 'Глава 3. Золотые пески', t: 'boss', k: 'scorpking', o: 'Победи Царя скорпионов на восточном краю', done: 'Второй осколок твой. Два осколка тянутся друг к другу и указывают на север — к Ледяным пикам.' },
  { ch: 'Глава 4. Ледяные пики', t: 'visit', v: 'north', o: 'Дойди до Северного стана' },
  { ch: 'Глава 4. Ледяные пики', t: 'boss', k: 'witch', o: 'Победи Морозную ведьму в Ледяной цитадели', done: 'Ведьма растаяла с криком: «Великан не отдаст осколок!» Значит, третий — у Ледяного великана.' },
  { ch: 'Глава 4. Ледяные пики', t: 'boss', k: 'icegiant', o: 'Победи Ледяного великана на северном краю', done: 'Третий осколок! Остался последний — в Пепельных землях на юге, у дракона.' },
  { ch: 'Глава 5. Пепельные земли', t: 'visit', v: 'forge', o: 'Дойди до Пепельной кузни на юге' },
  { ch: 'Глава 5. Пепельные земли', t: 'boss', k: 'archdemon', o: 'Победи Архидемона Мора у Чёрного алтаря', done: 'Мор был правой рукой Владыки. Без него дракон остался один.' },
  { ch: 'Глава 5. Пепельные земли', t: 'boss', k: 'dragon', o: 'Победи Пепельного дракона на южном краю', done: 'Все четыре осколка собраны! Они срослись в Сердце мира. Вернись к Стражу Рену.' },
  { ch: 'Глава 6. Разлом', t: 'talk', o: 'Вернись к Стражу Рену в Тихую Гавань', say: ['Страж Рен', 'Ты сделал это… Сердце мира снова целое. Но Владыка уже почти вышел из Разлома — на юго-востоке, между песками и пеплом.', 'Запереть его больше нельзя. Остаётся одно: войти в Разлом и победить его. Собери друзей — в одиночку туда идут только безумцы.'] },
  { ch: 'Глава 6. Разлом', t: 'boss', k: 'voidlord', o: 'Победи Владыку Бездны в Разломе на юго-востоке', done: 'Владыка Бездны повержен! Но когда он пал, на краях мира распахнулись древние врата. Вернись к Стражу Рену — он что-то знает.' },
  { ch: 'Глава 7. Врата миров', t: 'talk', o: 'Поговори со Стражем Реном о вратах', say: ['Страж Рен', 'Ты победил Владыку, но его тьма не исчезла — она утекла сквозь врата в другие миры. На востоке, за Золотыми песками, открылись врата в Долину сакуры.', 'Там вечно цветут деревья, но духи сошли с ума: лисы-оборотни, они и призрачные самураи служат Сёгуну, которого отравила Бездна.', 'А на юге, в Пепельных землях, чернеют врата в Тёмное царство. Туда — только после сакуры. Иди на восток, герой.'] },
  { ch: 'Глава 7. Врата миров', t: 'visit', v: 'hanami', o: 'Пройди через Восточные врата и дойди до деревни Ханами', done: 'Ханами — последняя мирная деревня долины. Жители шепчут: в храме на северо-западе поселилась девятихвостая лиса.' },
  { ch: 'Глава 8. Долина сакуры', t: 'kill', k: 'kitsune', n: 8, o: 'Убей 8 кицунэ в Долине сакуры' },
  { ch: 'Глава 8. Долина сакуры', t: 'boss', k: 'ninetails', o: 'Победи Девятихвостую лису в её храме', done: 'Лиса обернулась девушкой и поклонилась: «Сёгун держал мою жемчужину. Его стерегут они в бамбуковой роще на востоке».' },
  { ch: 'Глава 8. Долина сакуры', t: 'boss', k: 'onilord', o: 'Победи Владыку они в Бамбуковой роще', done: 'Дорога к замку свободна. Замок сёгуна стоит на севере долины, за красными воротами.' },
  { ch: 'Глава 8. Долина сакуры', t: 'boss', k: 'shogun', o: 'Победи Сёгуна-призрака в его замке', done: 'Сёгун снял маску: «Благодарю, воин. Тьма пришла из Тёмного царства. Там правит тот, кто создал самого Владыку Бездны». Сакура снова цветёт спокойно.' },
  { ch: 'Глава 9. Тёмное царство', t: 'visit', v: 'bastion', o: 'Пройди через Южные врата и дойди до деревни Последний оплот', done: 'В Последнем оплоте горят последние свечи этого мира. Здесь никогда не восходит солнце.' },
  { ch: 'Глава 9. Тёмное царство', t: 'kill', k: 'ghoul', n: 8, o: 'Убей 8 упырей в Тёмном царстве' },
  { ch: 'Глава 9. Тёмное царство', t: 'boss', k: 'bonedragon', o: 'Победи Костяного дракона на погосте', done: 'Кости дракона рассыпались, и над погостом впервые за сто лет стало тихо. На западе, в Кровавом болоте, пирует Королева вампиров.' },
  { ch: 'Глава 9. Тёмное царство', t: 'boss', k: 'vampq', o: 'Победи Королеву вампиров в Кровавом болоте', done: 'Перед гибелью королева прошептала: «Он ждёт тебя в Чёрном замке. Он всегда ждал». Замок — на севере.' },
  { ch: 'Глава 9. Тёмное царство', t: 'boss', k: 'darkking', o: 'Победи Тёмного короля в Чёрном замке', done: 'Тёмный король пал, и в его царстве впервые забрезжил рассвет. Но на юге его царства остались врата — они ведут ещё дальше, в Светящиеся топи.' },
  { ch: 'Глава 10. Светящиеся топи', t: 'visit', v: 'glow', o: 'Пройди через врата на юге Тёмного царства и дойди до Грибной слободы', done: 'Здесь светится всё: грибы, вода и даже туман. Жители просят избавить их от Королевы спор — она на востоке.' },
  { ch: 'Глава 10. Светящиеся топи', t: 'boss', k: 'sporequeen', o: 'Победи Королеву спор в Споровой яме', done: 'Споры осели. Теперь слышно, как на западе шипит Болотный змей.' },
  { ch: 'Глава 10. Светящиеся топи', t: 'boss', k: 'swampwyrm', o: 'Победи Болотного змея в его логове', done: 'Змей уполз в трясину навсегда. Остался Древний грибной страж на севере топей.' },
  { ch: 'Глава 10. Светящиеся топи', t: 'boss', k: 'elderfungus', o: 'Победи Древнего грибного стража в его роще', done: 'Страж рассыпался светящейся пылью и открыл дорогу к вратам на юге топей. Они ведут вверх — на Небесные острова.' },
  { ch: 'Глава 11. Небесные острова', t: 'visit', v: 'aerie', o: 'Пройди через врата на юге топей и дойди до Облачной гавани', done: 'Ты выше облаков. Здесь живут те, кто стережёт последние врата — Врата тёмных снов.' },
  { ch: 'Глава 11. Небесные острова', t: 'boss', k: 'roc', o: 'Победи птицу Рух в её гнезде', done: 'Птица Рух улетела за горизонт. Буря на востоке усилилась — это злится её хозяин.' },
  { ch: 'Глава 11. Небесные острова', t: 'boss', k: 'stormlord', o: 'Победи Повелителя бурь в Шпиле бурь', done: 'Небо прояснилось. На севере островов сияет святилище: там Серафим хранит ключ от самых страшных врат.' },
  { ch: 'Глава 11. Небесные острова', t: 'boss', k: 'seraph', key: 1, o: 'Победи Серафима-привратника в Небесном святилище', done: 'Серафим склонил голову: «Ты победил всех. Возьми Ключ снов». Врата тёмных снов стоят прямо здесь, в святилище. За ними — тот, кто насылает кошмары на все миры.' },
  { ch: 'Глава 12. Царство тёмных снов', t: 'visit', v: 'dreamcamp', o: 'Открой Врата тёмных снов в Небесном святилище и дойди до Привала сновидцев', done: 'Это место снится всем, кому страшно. Повелитель кошмаров ждёт на севере. Сильнее него нет никого — собери друзей, еду и лучшие артефакты.' },
  { ch: 'Глава 12. Царство тёмных снов', t: 'boss', k: 'nightlord', o: 'Победи Повелителя кошмаров на Троне кошмаров', done: 'Повелитель кошмаров развеялся, как дурной сон на рассвете. Но рядом с его троном проснулся портал, и из него тянет холодом звёзд. Кошмары были только тенью того, кто идёт следом.' },
  { ch: 'Глава 13. Звёздный предел', t: 'visit', v: 'beacon', o: 'Войди в Звёздный портал у Трона кошмаров и дойди до Маяка Вечности', done: 'Смотритель маяка рад живому гостю. Здесь кончаются все миры. Звёзды гаснут одна за другой: их ест Пожиратель миров. Сначала разгони звёздных гончих вокруг маяка.' },
  { ch: 'Глава 13. Звёздный предел', t: 'kill', k: 'starhound', n: 10, o: 'Убей 10 звёздных гончих у Маяка Вечности', done: 'Стая отступила. Смотритель говорит: Пожирателю служат трое. Первый — звездочёт Орион, он сидит в обсерватории на востоке и указывает хозяину, какую звезду съесть следующей.' },
  { ch: 'Глава 13. Звёздный предел', t: 'boss', k: 'astromancer', o: 'Победи звездочёта Ориона в обсерватории на востоке', done: 'Телескоп Ориона погас. Без него Пожиратель слеп. На западе упала комета, и в её кратере поселился зверь — второй слуга.' },
  { ch: 'Глава 14. Слуги Пожирателя', t: 'kill', k: 'cometling', n: 8, o: 'Разбей 8 осколков кометы на западе Звёздного предела', done: 'Осколки остыли. Теперь зверь остался в кратере один.' },
  { ch: 'Глава 14. Слуги Пожирателя', t: 'boss', k: 'cometbeast', o: 'Победи Кометного зверя в кратере на западе', done: 'Зверь рассыпался звёздной пылью. Третий слуга — Затмение. Он висит на юге и закрывает собой свет маяка.' },
  { ch: 'Глава 14. Слуги Пожирателя', t: 'boss', k: 'eclipse', o: 'Победи Затмение у Чёрного солнца на юге', done: 'Свет вернулся. Маяк снова виден из всех миров. Остался сам Пожиратель: он ждёт на севере, на Краю миров. Сильнее него нет никого и нигде.' },
  { ch: 'Глава 15. Край миров', t: 'boss', k: 'worldeater', o: 'Победи Пожирателя миров на Краю миров', done: 'Пожиратель миров распался на тысячи звёзд. Но среди звёздной пыли лежит медная шестерёнка. Пожиратель не родился — его кто-то собрал. Рядом с Краем миров открылись Медные врата.' },
  { ch: 'Глава 16. Заводной город', t: 'visit', v: 'cogtown', o: 'Пройди через Медные врата у Края миров и дойди до Медного квартала', done: 'Здесь всё тикает: дома, деревья, даже птицы. Жители шепчут, что город строит чудовищ для чужих миров. Заводные солдаты никого не выпускают за стену.' },
  { ch: 'Глава 16. Заводной город', t: 'kill', k: 'clocksol', n: 8, o: 'Сломай 8 заводных солдат вокруг Медного квартала', done: 'Патрули остановились. Механик Гайка говорит: солдат заводит Часовщик. Его мастерская на востоке.' },
  { ch: 'Глава 16. Заводной город', t: 'kill', k: 'gearbug', n: 8, o: 'Раздави 8 шестерёнчатых жуков — они чинят солдат', done: 'Чинить солдат больше некому. Пора к Часовщику.' },
  { ch: 'Глава 16. Заводной город', t: 'boss', k: 'clockmaker', o: 'Победи Часовщика в его мастерской на востоке', done: 'Часы Часовщика остановились. В его чертежах — Пожиратель миров и ещё одна машина, куда больше. Пар для неё дают котлы на западе.' },
  { ch: 'Глава 17. Пар и медь', t: 'kill', k: 'steamgolem', n: 6, o: 'Разбей 6 паровых големов у котельной на западе', done: 'Давление падает. Остался страж котлов — Паровой колосс.' },
  { ch: 'Глава 17. Пар и медь', t: 'boss', k: 'steamcol', o: 'Победи Парового колосса в Великой котельной', done: 'Котлы остыли. За всем следит Королева шестерёнок: её дроны видят каждый шаг. Её трон на юге.' },
  { ch: 'Глава 17. Пар и медь', t: 'kill', k: 'drone', n: 8, o: 'Сбей 8 дронов-наблюдателей', done: 'Королева ослепла. Теперь она тебя не увидит, пока ты не войдёшь в тронный зал.' },
  { ch: 'Глава 17. Пар и медь', t: 'boss', k: 'gearqueen', o: 'Победи Королеву шестерёнок на её троне на юге', done: 'Королева рассыпалась на винтики. Но город всё ещё тикает: на севере бьётся Сердце механизма. Это и есть та самая большая машина.' },
  { ch: 'Глава 18. Великий механизм', t: 'boss', k: 'greatmech', o: 'Победи Великий механизм в Сердце механизма на севере', done: 'Механизм замер. Внутри него не пружина, а чёрная жемчужина — и она пахнет морем. Машину заводил кто-то из глубины. За Сердцем механизма открылся шлюз.' },
  { ch: 'Глава 19. Затонувшее царство', t: 'visit', v: 'pearl', o: 'Спустись через Шлюз в глубину и дойди до Жемчужной гавани', done: 'Гавань накрыта пузырём воздуха. Ловцы жемчуга рассказывают: на дне спит Левиафан, и всё, что ему снится, становится чудовищем. Его сон стерегут трое.' },
  { ch: 'Глава 19. Затонувшее царство', t: 'kill', k: 'crabk', n: 10, o: 'Победи 10 крабов-латников у Жемчужной гавани', done: 'Крабы отступили. Первый страж — Кракен, он живёт в яме на востоке.' },
  { ch: 'Глава 19. Затонувшее царство', t: 'kill', k: 'shark', n: 6, o: 'Отгони 6 акул-стражей', done: 'Путь к логову свободен.' },
  { ch: 'Глава 19. Затонувшее царство', t: 'boss', k: 'kraken', o: 'Победи Кракена в его логове на востоке', done: 'Кракен ушёл на дно. На западе поёт Королева сирен: её песня не даёт Левиафану проснуться и не даёт ему уснуть крепче.' },
  { ch: 'Глава 20. Песня глубин', t: 'kill', k: 'jelly', n: 8, o: 'Убей 8 жгучих медуз у Поющего рифа', done: 'Риф потемнел. Королева сирен осталась без света.' },
  { ch: 'Глава 20. Песня глубин', t: 'boss', k: 'sirenqueen', o: 'Победи Королеву сирен на Поющем рифе на западе', done: 'Песня смолкла. Третий страж — Морской царь. Его дворец на юге.' },
  { ch: 'Глава 20. Песня глубин', t: 'boss', k: 'seaking', o: 'Победи Морского царя в его дворце на юге', done: 'Морской царь сложил трезубец. Перед тем как уйти, он сказал: Левиафана нельзя разбудить, его можно только победить во сне. Бездна на севере.' },
  { ch: 'Глава 21. Левиафан', t: 'boss', k: 'leviathan', o: 'Победи Левиафана в его бездне на севере', done: 'Левиафан перестал видеть сны — и чудовища перестали рождаться. Все девять миров свободны. Тебя запомнят навсегда: ты прошёл путь от слизней на лугу до владыки глубин!' }
];
function storyReward(i) { return { gold: nice(60 * Math.pow(i + 1, 1.45)), xp: Math.round(40 * Math.pow(i + 1, 2.1)) }; }

/* ---------- снаряжение и формулы (без потолка) ---------- */
const MATS = ['Ученический', 'Медный', 'Железный', 'Стальной', 'Серебряный', 'Золотой', 'Мифриловый', 'Адамантовый', 'Рунный', 'Драконий', 'Звёздный', 'Лунный', 'Солнечный', 'Эфирный', 'Небесный', 'Вечный'];
const TIERCOL = [0x9a8a70, 0xc8803a, 0xa8b0b8, 0xd8e0e8, 0xeef4ff, 0xffd24a, 0x7fe0e0, 0x8a6aff, 0x4ad0ff, 0xff5a3a, 0xbfe0ff, 0xdcd0ff, 0xffe06a, 0x7affd8, 0xa0c8ff, 0xff8af0];
const WNAME = { sword: 'меч', dagger: 'кинжал', wand: 'жезл', staff: 'посох', bow: 'лук', axe: 'топор', scythe: 'коса', katana: 'клинок', hammer: 'молот', spear: 'копьё', pistol: 'пистоль', none: 'амулет силы' };
function matName(t) { return t < MATS.length ? MATS[t] : 'Вечный +' + (t - MATS.length + 1); }
function tierCol(t) { return TIERCOL[t % TIERCOL.length]; }
function weaponName(cls, t) { return matName(t) + ' ' + (WNAME[HERO[cls].look.weapon] || 'амулет силы'); }
function armorName(t) { return matName(t) + ' доспех'; }
function wDmg(t) { return 10 * Math.pow(1.22, t); }
function nice(v) { if (v < 100) return Math.round(v / 5) * 5; const p = Math.pow(10, Math.floor(Math.log10(v)) - 1); return Math.round(v / p) * p; }
function wPrice(t) { return nice(50 * Math.pow(1.6, t - 1)); }      // цена покупки уровня t
function aPrice(t) { return nice(40 * Math.pow(1.6, t - 1)); }
function statPrice(l) { return nice(30 * Math.pow(1.35, l)); }
function abPrice(idx, l) { return nice(80 * (1 + idx * 0.5) * Math.pow(1.5, l - 1)); }  // улучшение с уровня l до l+1
function potPrice(lv) { return 12 + lv * 4; }
function xpNeed(l) { return Math.round(60 * Math.pow(l, 2.1)); }
function maxHp(s) { return Math.round(HERO[s.cls].hp * (1 + 0.11 * (s.lv - 1)) * (1 + 0.05 * s.st[1]) * (1 + 0.12 * s.at)); }
function maxMp(s) { return Math.round(HERO[s.cls].mp * (1 + 0.05 * (s.lv - 1)) * (1 + 0.05 * s.st[2])); }
function power(s) { return wDmg(s.wt) * HERO[s.cls].atk * (1 + 0.05 * (s.lv - 1)) * (1 + 0.04 * s.st[0]); }
function defense(s) { return Math.min(0.75, HERO[s.cls].def + 0.02 * s.at); }
function abMult(l) { return 1 + 0.12 * (Math.max(1, l) - 1); }
function newSave(cls) { return { v: 2, cls, lv: 1, xp: 0, gold: 30, wt: 0, at: 0, pot: 3, ab: [1, 0, 0], st: [0, 0, 0], kills: 0, pk: 0, q: null, rev: 0, pvp: 1, inv: {}, pet: null, rune: null, runes: {}, vis: ['home'], home: 'home', ch: {}, pq: { have: 0, done: 0 }, story: 0, sk: 0, food: 80, fb: null, arts: {}, art: null, ward: [], fit: { o: null, h: null }, bag: {}, kw: { a: 0, c: 0, h: 0, u: 0 }, key: 0 }; }
function fixSave(s) {
  if (!s || typeof s !== 'object' || !HERO[s.cls]) return null;
  const d = newSave(s.cls), num = (v, a) => (typeof v === 'number' && isFinite(v) && v >= 0) ? Math.floor(v) : a;
  d.lv = Math.max(1, num(s.lv, 1)); d.xp = num(s.xp, 0); d.gold = num(s.gold, 0); d.wt = num(s.wt, 0); d.at = num(s.at, 0); d.pot = Math.min(20, num(s.pot, 0));
  d.ab = [0, 1, 2].map(i => num(s.ab && s.ab[i], i === 0 ? 1 : 0)); if (d.ab[0] < 1) d.ab[0] = 1;
  d.st = [0, 1, 2].map(i => num(s.st && s.st[i], 0)); d.kills = num(s.kills, 0); d.pk = num(s.pk, 0); d.rev = num(s.rev, 0); d.pvp = s.pvp ? 1 : 0;
  if (s.inv && typeof s.inv === 'object') for (const k in s.inv) if (ITEMS[k] && num(s.inv[k], 0) > 0) d.inv[k] = Math.min(9999, num(s.inv[k], 0));
  if (s.pet && PETS[s.pet.k]) d.pet = { k: s.pet.k, l: Math.max(1, num(s.pet.l, 1)) };
  if (s.runes && typeof s.runes === 'object') for (const k in s.runes) if (RUNES[k] && num(s.runes[k], 0) > 0) d.runes[k] = num(s.runes[k], 1);
  if (s.rune && d.runes[s.rune]) d.rune = s.rune;
  d.rune2 = null; if (s.grim) { if (s.rune2 && d.runes[s.rune2] && s.rune2 !== d.rune) d.rune2 = s.rune2; else if (s.rune2 === undefined) { d.runes.star = d.runes.star || 1; if (d.rune !== 'star') d.rune2 = 'star'; } }
  if (Array.isArray(s.vis)) d.vis = VILLAGES.map(v => v.id).filter(id => id === 'home' || s.vis.indexOf(id) >= 0);
  if (VIL[s.home] && d.vis.indexOf(s.home) >= 0) d.home = s.home;
  if (s.ch && typeof s.ch === 'object') for (const k in s.ch) if (+k >= 0 && +k < 40 && num(s.ch[k], 0) > 0) d.ch[k] = num(s.ch[k], 0);
  d.story = Math.min(STORY.length, num(s.story, 0)); d.sk = num(s.sk, 0);
  d.food = clamp(num(s.food, 70), 0, 100); d.fb = s.fb && typeof s.fb === 'object' && s.fb.k ? { k: String(s.fb.k), v: num(s.fb.v, 0), u: num(s.fb.u, 0) } : null;
  d.arts = {}; if (s.arts) for (const k in s.arts) if (ARTS[k]) d.arts[k] = 1; d.art = ARTS[s.art] && d.arts[s.art] ? s.art : null;
  d.ward = Array.isArray(s.ward) ? s.ward.filter(k => OUTFITS[k] || HATS[k]) : []; d.fit = { o: s.fit && OUTFITS[s.fit.o] && d.ward.indexOf(s.fit.o) >= 0 ? s.fit.o : null, h: s.fit && HATS[s.fit.h] && d.ward.indexOf(s.fit.h) >= 0 ? s.fit.h : null };
  d.kw = { a: num(s.kw && s.kw.a, 0), c: num(s.kw && s.kw.c, 0), h: s.kw && s.kw.h ? 1 : 0, u: s.kw && s.kw.u ? 1 : 0 }; d.key = s.key ? 1 : 0; d.wk = s.wk ? 1 : 0; d.grim = s.grim ? 1 : 0;
  d.bag = {}; if (s.bag) for (const k in s.bag) if (FOODS[k] && s.bag[k] > 0) d.bag[k] = Math.min(99, Math.floor(s.bag[k]));
  if (s.pq) d.pq = { have: Math.min(PETQ, num(s.pq.have, 0)), done: s.pq.done ? 1 : 0 };
  if (s.q && MOBS[s.q.k]) d.q = { k: s.q.k, need: num(s.q.need, 5), have: num(s.q.have, 0), gold: num(s.q.gold, 0), xp: num(s.q.xp, 0) };
  return d;
}
function newQuest(lv, rnd) {
  const pool = []; for (let b = 0; b < 5; b++) { const need = [1, 5, 5, 8, 10][b]; if (lv >= need - 1) pool.push(...BIOMES[b].mobs); }
  const k = pool[Math.floor(rnd() * pool.length)], need = 4 + Math.floor(rnd() * 4);
  const ml = Math.max(1, Math.min(16, lv));
  return { k, need, have: 0, gold: nice(mobGold(k, ml) * need * 1.5 + 20), xp: Math.round(mobXp(k, ml) * need * 0.8 + 20) };
}

if (typeof module !== 'undefined') module.exports = { GRIM, runeUp, KWAMI, kwAb, kwActive, gateToward, WORLDS, worldAt, GATES, ROOMS, roomAt, roomFurn, FOODS, foodPrice, OUTFITS, HATS, ARTS, ART_OF, parseFit, fitCode, lookFor, doorOf, LANDMARKS, STORY, storyReward, VILLAGES, villageAt, ITEMS, PETS, RUNES, genChests, NPCS, OHOUSES, isWater, LAKE, WR, VR, MOVE_R, WL, BIOMES, MOBS, HEROES, HERO, NPCS, HOUSES, terrainH, biomeW, biomeAt, lvlAt, genMobs, genProps, collideWorld, mobHp, mobDmg, mobXp, mobGold, wDmg, wPrice, aPrice, statPrice, abPrice, xpNeed, maxHp, maxMp, power, defense, newSave, fixSave, newQuest, weaponName, armorName, matName };
