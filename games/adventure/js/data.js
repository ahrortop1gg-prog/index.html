'use strict';
/* ===== Земли Легенд — данные и чистая логика (без DOM, проверяется в Node) ===== */
const WR = 250, VR = 24, MOVE_R = WR - 22, WL = -1.2;
const LAKE = { x: 50, z: 40, r: 17 };
const VILLAGES = [
  { id: 'home', n: 'Тихая Гавань', x: 0, z: 0, r: VR },
  { id: 'forest', n: 'Лесной приют', x: -128, z: 6, r: 13, b: 1 },
  { id: 'oasis', n: 'Оазис Заиры', x: 128, z: -8, r: 13, b: 2 },
  { id: 'north', n: 'Северный стан', x: -6, z: -128, r: 13, b: 3 },
  { id: 'forge', n: 'Пепельная кузня', x: 8, z: 128, r: 13, b: 4 }
];
const VIL = {}; VILLAGES.forEach(v => { VIL[v.id] = v; });
// особые места с боссами
const LANDMARKS = [
  { id: 'glade', n: 'Слизневая лощина', x: -48, z: 50, r: 15, boss: 'slimeking', l: 4, mk: 'slime', ml: 3 },
  { id: 'camp', n: 'Лагерь разбойников', x: -176, z: -70, r: 17, boss: 'ataman', l: 10, mk: 'bandit', ml: 9 },
  { id: 'pyramid', n: 'Пирамида Забытого царя', x: 186, z: 42, r: 18, boss: 'pharaoh', l: 14, mk: 'skel', ml: 12 },
  { id: 'citadel', n: 'Ледяная цитадель', x: 78, z: -176, r: 17, boss: 'witch', l: 16, mk: 'icewolf', ml: 14 },
  { id: 'altar', n: 'Чёрный алтарь', x: -78, z: 176, r: 17, boss: 'archdemon', l: 18, mk: 'imp', ml: 16 },
  { id: 'rift', n: 'Разлом Бездны', x: 150, z: 150, r: 20, boss: 'voidlord', l: 23, mk: 'demon', ml: 17 }
];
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
  { n: 'Тихие луга', col: [0.31, 0.54, 0.21], mobs: ['slime', 'boar', 'hornet'] },
  { n: 'Шепчущий лес', col: [0.17, 0.38, 0.17], mobs: ['wolf', 'spider', 'bandit'] },
  { n: 'Золотые пески', col: [0.68, 0.56, 0.34], mobs: ['scorp', 'skel', 'sandsp'] },
  { n: 'Ледяные пики', col: [0.68, 0.74, 0.82], mobs: ['icewolf', 'yeti', 'frostsp'] },
  { n: 'Пепельные земли', col: [0.24, 0.20, 0.22], mobs: ['imp', 'lavag', 'demon'] }
];
const SECT = [0, Math.PI, 0, -Math.PI / 2, Math.PI / 2];
function biomeW(x, z) {
  const d = Math.hypot(x, z);
  const out = sstep(60, 92, d + (vnoise(x * 0.02 + 3, z * 0.02 + 7) - 0.5) * 30);
  const a = Math.atan2(z, x) + (vnoise(x * 0.012 + 11, z * 0.012 + 5) - 0.5) * 0.9;
  const w = [1 - out, 0, 0, 0, 0]; let s = 0;
  for (let i = 1; i < 5; i++) { const c = Math.max(0, Math.cos(a - SECT[i])); w[i] = c * c * c * c * c * c; s += w[i]; }
  for (let i = 1; i < 5; i++) w[i] = s > 0 ? w[i] / s * out : 0;
  return w;
}
function biomeAt(x, z) { const w = biomeW(x, z); let b = 0; for (let i = 1; i < 5; i++) if (w[i] > w[b]) b = i; return b; }
function terrainH(x, z) {
  let h = terrainH0(x, z);
  for (let i = 1; i < VILLAGES.length; i++) { const v = VILLAGES[i], d = Math.hypot(x - v.x, z - v.z); if (d < v.r + 12) { if (v.h == null) v.h = terrainH0(v.x, v.z); h = lerp(h, v.h, sstep(v.r + 12, v.r, d)); } }
  for (let i = 0; i < LANDMARKS.length; i++) { const v = LANDMARKS[i], d = Math.hypot(x - v.x, z - v.z); if (d < v.r + 10) { if (v.h == null) v.h = Math.max(terrainH0(v.x, v.z), -0.6); h = lerp(h, v.h, sstep(v.r + 10, v.r - 2, d)); } }
  return h;
}
function terrainH0(x, z) {
  const d = Math.hypot(x, z);
  let h = Math.sin(x * 0.043 + 1.3) * Math.cos(z * 0.039 - 0.7) * 2.4 + Math.sin(x * 0.09 + z * 0.07) * 1.0 + (vnoise(x * 0.06, z * 0.06) - 0.5) * 2.6;
  h *= sstep(VR - 2, VR + 28, d);
  const ld = Math.hypot(x - LAKE.x, z - LAKE.z);
  h -= 4.6 * Math.exp(-(ld * ld) / (2 * LAKE.r * LAKE.r * 0.33));
  if (d > WR - 30) { const t = (d - (WR - 30)) / 30; h += t * t * 40; }
  return h;
}
function isWater(x, z, m) { return Math.hypot(x - LAKE.x, z - LAKE.z) < LAKE.r * 1.9 && terrainH(x, z) < WL + (m || 0); }
function lvlAt(x, z) { return clamp(1 + Math.floor((Math.hypot(x, z) - 38) / 12.5), 1, 16); }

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
  // боссы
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
function mobHp(k, l) { return Math.round(34 * Math.pow(1.2, l - 1) * MOBS[k].hp); }
function mobDmg(k, l) { return 7 * Math.pow(1.15, l - 1) * MOBS[k].dmg; }
function mobXp(k, l) { return Math.round(10 * Math.pow(l, 1.5) * (MOBS[k].xp || 1) * (0.8 + MOBS[k].hp * 0.25)); }
function mobGold(k, l) { return Math.round(4 * Math.pow(l, 1.25) * (MOBS[k].g || 1) * (0.8 + MOBS[k].hp * 0.25)); }

let _mobs = null;
function genMobs() {
  if (_mobs) return _mobs;
  const r = mkRng(20261219), camps = [], mobs = [];
  for (const b of BOSSES) { mobs.push({ id: mobs.length, k: b.k, l: b.l, hx: b.x, hz: b.z, boss: 1 }); camps.push({ x: b.x, z: b.z, r: 34 }); }
  for (const v of VILLAGES) if (v.b) camps.push({ x: v.x, z: v.z, r: 36 });
  for (const v of LANDMARKS) { mobs.push({ id: mobs.length, k: v.boss, l: v.l, hx: v.x, hz: v.z - 2, boss: 1 }); camps.push({ x: v.x, z: v.z, r: 32 }); for (let i = 0; i < 4; i++) { const a = i * 1.57 + 0.8; mobs.push({ id: mobs.length, k: v.mk, l: v.ml, hx: v.x + Math.cos(a) * 7, hz: v.z + Math.sin(a) * 7 }); } }
  // стартовые лагеря у деревни: 1-й и 2–3-й уровни
  const start = (n, d0, kinds, lv) => { for (let i = 0; i < n; i++) {
    const a = i / n * 6.283 + d0 * 0.11, d = d0 + (i % 2) * 5, x = Math.cos(a) * d, z = Math.sin(a) * d;
    if (isWater(x, z, 0.8)) continue;
    camps.push({ x, z, r: 16 });
    for (let j = 0; j < 4; j++) { const aa = r() * 6.283, dd = 1.5 + r() * 5; mobs.push({ id: mobs.length, k: kinds[(i + (j === 3 ? 1 : 0)) % kinds.length], l: lv + (j === 3 ? 1 : 0), hx: x + Math.cos(aa) * dd, hz: z + Math.sin(aa) * dd }); }
  } };
  start(7, 43, ['slime'], 1); start(9, 62, ['boar', 'slime', 'hornet'], 2);
  for (let tries = 0; tries < 6000 && camps.length < 68; tries++) {
    const a = r() * Math.PI * 2, d = 74 + Math.sqrt(r()) * (MOVE_R - 82);
    const x = Math.cos(a) * d, z = Math.sin(a) * d;
    if (isWater(x, z, 0.8)) continue;
    if (camps.some(c => Math.hypot(c.x - x, c.z - z) < (c.r || 27))) continue;
    camps.push({ x, z });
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
  NPCS.push({ id: 'trade', n: ['', 'Торговка Ива', 'Купец Заир-младший', 'Меховщик Тур', 'Скупщик Кром'][v.b], role: 'Скупка трофеев', x: v.x + 4.5, z: v.z + 1.5, rot: -0.6, look: 'trade' });
  NPCS.push({ id: 'smith', n: ['', 'Кузнец Лан', 'Кузнец Фарух', 'Кузнец Ульф', 'Кузнец Грым'][v.b], role: 'Оружие и броня', x: v.x - 4.5, z: v.z + 1.5, rot: 0.6, look: 'smith' });
  NPCS.push({ id: 'way', n: 'Путевой камень', x: v.x, z: v.z - 5, way: 1 });
  [0.5, 2.64, 4.3].forEach((a, i) => OHOUSES.push({ x: v.x + Math.cos(a) * 8.6, z: v.z + Math.sin(a) * 8.6, rot: -a + Math.PI / 2 + Math.PI, w: 4.2, d: 3.6, h: 2.3, c: i, b: v.b }));
});
const HOUSES = [];
(function () { const r = mkRng(77); for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2 + 0.35; if (Math.abs(Math.cos(a)) < 0.18 || Math.abs(Math.sin(a)) < 0.18) continue; HOUSES.push({ x: Math.cos(a) * 17.5, z: Math.sin(a) * 17.5, rot: -a + Math.PI / 2 + Math.PI, w: 5 + r() * 1.5, d: 4.4 + r(), h: 2.6 + r() * 0.8, c: Math.floor(r() * 4) }); } })();
const VCOL = [{ x: 0, z: 0, r: 2.7 }].concat(HOUSES.map(h => ({ x: h.x, z: h.z, r: Math.max(h.w, h.d) * 0.56 })), [{ x: -11.5, z: -6.5, r: 1.3 }, { x: 11.5, z: -6.5, r: 1.3 }]);

/* ---------- декорации мира (деревья, камни…) ---------- */
let _props = null;
function genProps() {
  if (_props) return _props;
  const P = { oak: [], pine: [], cactus: [], palm: [], snowpine: [], dead: [], rock: [], crystal: [], bush: [], flower: [], shroom: [], grass: [], lava: [] };
  const col = new Map();
  const addCol = (x, z, r) => { const k = (Math.floor(x / 8) + 64) * 128 + (Math.floor(z / 8) + 64); let a = col.get(k); if (!a) col.set(k, a = []); a.push(x, z, r); };
  const C = 4.6, N = Math.ceil(WR / C);
  for (let i = -N; i <= N; i++) for (let j = -N; j <= N; j++) {
    const h1 = hash2(i * 3 + 1, j * 3 + 2), h2 = hash2(i * 5 + 7, j * 5 + 3), h3 = hash2(i * 7 + 11, j * 7 + 5), h4 = hash2(i * 11 + 2, j * 13 + 9);
    const x = (i + h1) * C, z = (j + h2) * C, d = Math.hypot(x, z);
    if (d < VR + 3 || d > WR - 6 || villageAt(x, z, 2) || landmarkAt(x, z, -1)) continue;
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
];
const HERO = {}; HEROES.forEach(h => { HERO[h.id] = h; });

/* ---------- трофеи, питомцы, руны, сундуки ---------- */
const ITEMS = {
  goo: { n: 'Слизь', ic: '🟢', v: 6 }, tusk: { n: 'Клык кабана', ic: '🦷', v: 10 }, sting: { n: 'Жало шершня', ic: '🐝', v: 12 },
  pelt: { n: 'Волчья шкура', ic: '🐺', v: 28 }, silk: { n: 'Паучий шёлк', ic: '🕸️', v: 30 }, ring: { n: 'Краденое кольцо', ic: '💍', v: 40 },
  venom: { n: 'Яд скорпиона', ic: '☠️', v: 45 }, bone: { n: 'Древняя кость', ic: '🦴', v: 42 }, glass: { n: 'Песочные часы', ic: '⏳', v: 60 },
  fang: { n: 'Ледяной клык', ic: '🧊', v: 60 }, fur: { n: 'Мех йети', ic: '🧤', v: 85 }, frost: { n: 'Морозный кристалл', ic: '❄️', v: 80 },
  ember: { n: 'Уголёк беса', ic: '🔥', v: 85 }, core: { n: 'Лавовое ядро', ic: '🌋', v: 130 }, horn: { n: 'Рог демона', ic: '😈', v: 120 },
  heart: { n: 'Сердце леса', ic: '💚', v: 1500 }, crown: { n: 'Корона песков', ic: '👑', v: 1600 }, shard: { n: 'Осколок вечной зимы', ic: '💎', v: 1800 }, scale: { n: 'Драконья чешуя', ic: '🐉', v: 2500 },
  kgoo: { n: 'Королевская слизь', ic: '👑', v: 300 }, kring: { n: 'Перстень атамана', ic: '💍', v: 500 }, mask: { n: 'Золотая маска фараона', ic: '🎭', v: 900 }, orb: { n: 'Ледяная сфера', ic: '🔮', v: 1100 }, sigil: { n: 'Печать Мора', ic: '🩸', v: 1400 }, voidheart: { n: 'Сердце Бездны', ic: '🖤', v: 6000 },
  coin: { n: 'Древняя монета', ic: '🪙', v: 100 }, map: { n: 'Старая карта', ic: '🗺️', v: 220 }, idol: { n: 'Золотой идол', ic: '🗿', v: 650 }
};
const DROPS = { slime: 'goo', boar: 'tusk', hornet: 'sting', wolf: 'pelt', spider: 'silk', bandit: 'ring', scorp: 'venom', skel: 'bone', sandsp: 'glass', icewolf: 'fang', yeti: 'fur', frostsp: 'frost', imp: 'ember', lavag: 'core', demon: 'horn', ent: 'heart', scorpking: 'crown', icegiant: 'shard', dragon: 'scale', slimeking: 'kgoo', ataman: 'kring', pharaoh: 'mask', witch: 'orb', archdemon: 'sigil', voidlord: 'voidheart' };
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
const PETQ = 40;
function petUpPrice(k, l) { return nice(Math.max(400, PETS[k].price || 2000) * 0.6 * Math.pow(1.5, l - 1)); }
function petBonusText(k, l) { const P = PETS[k], v = P.v * l * 100; return P.d + ': +' + (v < 10 ? v.toFixed(1).replace('.0', '') : Math.round(v)) + '%'; }
const RUNES = {
  meteor: { n: 'Огненный дождь', ic: '☄️', d: 'Метеор падает на врагов впереди.', t: 'aoe', at: 'ahead', dist: 9, rad: 5.5, delay: 0.8, m: 3.2, cd: 16, mp: 30, el: 'fire', meteor: 1, u: 800 },
  frost: { n: 'Ледяная тюрьма', ic: '🧊', d: 'Замораживает врагов на 2,5 секунды.', t: 'aoe', at: 'ahead', dist: 7, rad: 4.5, m: 1.2, stun: 2.5, cd: 16, mp: 26, el: 'ice', u: 700 },
  chain: { n: 'Цепная молния', ic: '⚡', d: 'Пять молний пробивают врагов насквозь.', t: 'proj', cnt: 5, spr: 0.9, sp: 40, rg: 15, rad: 0.7, pierce: 1, m: 1.3, cd: 12, mp: 26, el: 'arcane', u: 700 },
  light: { n: 'Исцеляющий свет', ic: '🌟', d: 'Лечит тебя и друзей рядом на 30%.', t: 'buff', dur: 1, heal: 0.3, rad: 9, cd: 20, mp: 30, el: 'holy', u: 600 },
  ward: { n: 'Щит маны', ic: '🔰', d: 'Защита +55% на 6 секунд.', t: 'buff', dur: 6, def: 0.55, cd: 20, mp: 24, el: 'arcane', u: 600 },
  recall: { n: 'Возврат', ic: '🌀', d: 'Мгновенно переносит в твою деревню.', t: 'recall', cd: 90, mp: 20, el: 'arcane', u: 500 }
};
let _chests = null;
function genChests() {
  if (_chests) return _chests; const r = mkRng(4242), a = [];
  for (let t = 0; t < 4000 && a.length < 30; t++) { const an = r() * 6.283, d = 46 + Math.sqrt(r()) * (MOVE_R - 56), x = Math.cos(an) * d, z = Math.sin(an) * d; if (isWater(x, z, 1) || villageAt(x, z, 12) || a.some(c => Math.hypot(c.x - x, c.z - z) < 34)) continue; a.push({ id: a.length, x, z, l: lvlAt(x, z), b: biomeAt(x, z) }); }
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
  { ch: 'Глава 6. Разлом', t: 'boss', k: 'voidlord', o: 'Победи Владыку Бездны в Разломе на юго-востоке', done: 'Владыка Бездны повержен. Мир спасён, а о тебе сложат легенды! Но Бездна не спит: Владыка будет возвращаться, и за каждую победу тебя ждёт щедрая награда.' }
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
function newSave(cls) { return { v: 2, cls, lv: 1, xp: 0, gold: 30, wt: 0, at: 0, pot: 3, ab: [1, 0, 0], st: [0, 0, 0], kills: 0, pk: 0, q: null, rev: 0, pvp: 1, inv: {}, pet: null, rune: null, runes: {}, vis: ['home'], home: 'home', ch: {}, pq: { have: 0, done: 0 }, story: 0, sk: 0 }; }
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
  if (Array.isArray(s.vis)) d.vis = VILLAGES.map(v => v.id).filter(id => id === 'home' || s.vis.indexOf(id) >= 0);
  if (VIL[s.home] && d.vis.indexOf(s.home) >= 0) d.home = s.home;
  if (s.ch && typeof s.ch === 'object') for (const k in s.ch) if (+k >= 0 && +k < 40 && num(s.ch[k], 0) > 0) d.ch[k] = num(s.ch[k], 0);
  d.story = Math.min(STORY.length, num(s.story, 0)); d.sk = num(s.sk, 0);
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

if (typeof module !== 'undefined') module.exports = { LANDMARKS, STORY, storyReward, VILLAGES, villageAt, ITEMS, PETS, RUNES, genChests, NPCS, OHOUSES, isWater, LAKE, WR, VR, MOVE_R, WL, BIOMES, MOBS, HEROES, HERO, NPCS, HOUSES, terrainH, biomeW, biomeAt, lvlAt, genMobs, genProps, collideWorld, mobHp, mobDmg, mobXp, mobGold, wDmg, wPrice, aPrice, statPrice, abPrice, xpNeed, maxHp, maxMp, power, defense, newSave, fixSave, newQuest, weaponName, armorName, matName };
