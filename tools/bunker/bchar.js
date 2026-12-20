// ===== «Бункер»: 3D-персонаж по открытым картам (пол, возраст, одежда, профессия, здоровье) =====
const BChar = (() => {
  const P3 = {
    suit: ['#2c3e66', '#3b3f45', '#5b4636', '#2f4f4f'], tie: ['#b8322a', '#2a5bb8', '#7a1f3d', '#c69a2b'], shirt: ['#f7f7f5', '#dbe7f5', '#f3eee3', '#e9e6f4'],
    knit: ['#7a2b3a', '#2d4a6b', '#6b6b6b', '#56603a'], polo: ['#2f6fa8', '#b23a3a', '#3a8a5a', '#e0b12a'],
    blouse: ['#e2aab9', '#a9c4dc', '#efe2cb', '#c8b6e2'], card: ['#6e4a5a', '#3e566e', '#8a7553', '#57476e'], dress: ['#9c2f4a', '#2f5d8a', '#3d6b4f', '#6a4a8c'],
    bright: ['#ff5d8f', '#18b4c9', '#ffb000', '#8f5cff'], bi: ['#d60270', '#9b4f96', '#0038a8', '#7a3fa0'], ace: ['#2b2b2f', '#6b6b70', '#7d2e8c', '#3a3a44']
  };
  const RB = ['#e40303', '#ff8c00', '#ffed00', '#008026', '#004dff', '#750787'];
  const HM = ['sidepart', 'crop', 'quiff', 'slick'], HMO = ['receding', 'buzz', 'sidepart', 'receding'];
  const HF = ['bob', 'long', 'ponytail', 'wavy'], HFO = ['granny', 'bun', 'bob', 'updo'];
  const EYES = ['#4a2c1a', '#3c6a8a', '#4a6a3a', '#3a2a22', '#6a4a2a', '#5a6a7a'];
  const LIPS = ['#dc8a90', '#d4707c', '#e09aa0', '#cf7c86'];

  // описание фигуры для BFig.buildFigure
  function defOf(p, L) {
    const lk = p.look || {}, f = L.g === 'Ж', old = L.age >= 62, pi = L.pal || 0, v = L.outfit || 0, A = L.a, V = L.v;
    const hi = (lk.hs || 0) % 4;
    const d = { g: f ? 'f' : 'm', eye: EYES[((lk.skin || 0) * 2 + (lk.hair || 0)) % 6], fx: [], acc: [], shoes: '#1a1412' };
    d.hair = { s: f ? (old ? HFO : HF)[hi] : (old ? HMO : HM)[hi], c: L.hair };
    if (V.bald || V.chemo) d.hair = { s: 'bald', c: L.hair };
    d.brow = old ? (f ? 'thin' : 'bushy') : f ? ['arch', 'mid', 'thin', 'arch'][hi] : ['mid', 'thick', 'mid', 'thick'][hi];
    if (old || L.age >= 70) { d.age = 'old'; d.fx.push('wrinkles'); } else if (L.age >= 50) d.fx.push('wrinkles');
    if (f) { d.lips = A.redlips ? '#c81828' : LIPS[(pi + hi) % 4]; d.mk = { blush: 0.14, liner: L.age < 60 ? 1 : 0, sh: A.redlips ? 'rgba(60,30,60,.4)' : undefined }; if (L.age < 60) d.acc.push('studs'); }
    else if (L.beard === 2) d.beard = old ? 'full' : 'short'; else if (L.beard === 1) { d.must = 'chevron'; d.fx.push('stubblelight'); }
    if (L.glasses) d.acc.push(f ? 'cateye' : (old ? 'roundglasses' : 'glasses'));
    if (A.sunglasses || V.blind) d.acc.push(V.blind ? 'roundglasses' : 'sunglasses');
    if (V.blind) d.acc.push('sunglasses');
    if (V.fat) d.body = 'heavy'; else if (!f && (A.mil || A.police || A.firehelm || A.rescuehelm || A.balaclava)) d.body = 'broad';
    ['rednose', 'redeyes', 'eyebags', 'spots', 'vitiligo', 'wart', 'gills', 'sores', 'burns', 'tattoo', 'jaundice', 'sad', 'bscar'].forEach(k => { if (V[k] || A[k]) d.fx.push('b_' + k); });
    if (V.scar) d.fx.push('b_bscar');
    if (A.goldchain) d.acc.push('chain'); if (A.choker) d.acc.push('choker'); if (A.gloves) d.acc.push('gloves');
    if (A.headset) d.acc.push('headphones');
    // одежда: по ориентации и внешности
    const pants = c => ({ t: 'pants', c: c });
    let top, low = pants(f ? '#2a2c34' : '#23262e');
    if (L.ori === 'гомо') { top = { t: 'hoodie', c: P3.bright[pi] }; low = pants('#2b3550'); }
    else if (L.ori === 'би') { top = { t: 'hoodie', c: P3.bi[pi] }; low = pants('#1c2a5a'); }
    else if (L.ori === 'асексуал') { top = { t: 'sweater', c: P3.ace[pi], p: 'rib', neck: 'turtle', c2: P3.ace[pi] }; }
    else if (!f) {
      top = [{ t: 'suit', c: P3.suit[pi], c2: '#f7f7f5', neck: 'tie', nc: P3.tie[pi] }, { t: 'vest', c: P3.suit[pi], c2: P3.shirt[pi], neck: 'tie', nc: P3.tie[pi] },
        { t: 'sweater', c: P3.knit[pi], p: 'knit', c2: '#f7f7f5' }, { t: 'sweater', c: P3.polo[pi], nl: 'v', c2: '#f7f7f5' }][v];
    } else {
      top = [{ t: 'cardigan', c: P3.card[pi], p: 'knit', c2: P3.blouse[pi] }, { t: 'dress', c: P3.dress[pi], nl: 'v', sl: 'cap' },
        { t: 'blazer', c: P3.suit[pi], c2: P3.shirt[pi] }, { t: 'sweater', c: P3.blouse[pi], p: 'knit' }][v];
      if (v === 1) { low = { t: 'knee', c: P3.dress[pi] }; d.legs = 'skin'; d.heels = 1; }
      if (v === 2) { low = { t: 'knee', c: P3.suit[pi] }; d.legs = 'skin'; d.heels = 1; }
      if (v === 3) d.acc.push('pearls');
    }
    // спецодежда профессии
    if (A.coat) top = { t: 'trench', c: '#f1f2ee', c2: f ? '#cfe0ee' : '#dbe7f5', neck: f ? undefined : 'tie', nc: '#4a6a8a' };
    if (A.mil) { top = { t: 'uniform', c: '#4b5a32', c2: '#c8c6a8', neck: 'tie', nc: '#3a4426' }; low = pants('#3f4c2a'); d.acc.push('epaulettes'); d.shoes = '#0e0e0e'; }
    if (A.police) { top = { t: 'uniform', c: '#1e2a4a', c2: '#bcd0ea', neck: 'tie', nc: '#101828' }; low = pants('#182238'); d.acc.push('epaulettes'); }
    if (A.pilot) { top = { t: 'uniform', c: '#1f2a44', c2: '#f7f7f5', neck: 'tie', nc: '#101010' }; low = pants('#1a2338'); d.acc.push('epaulettes'); }
    if (A.captain) { top = { t: 'uniform', c: '#f1f1ee', c2: '#f7f7f5', neck: 'tie', nc: '#1a2a4a' }; low = pants('#f1f1ee'); d.acc.push('epaulettes'); }
    if (A.chef) { top = { t: 'uniform', c: '#f6f6f2', c2: '#f6f6f2' }; low = pants('#3a3d44'); }
    if (A.firehelm) { top = { t: 'trench', c: '#3a3226', c2: '#d8b020' }; low = pants('#2a241c'); }
    if (A.rescuehelm) { top = { t: 'trench', c: '#d85a16', c2: '#1c2a4a' }; low = pants('#1c2a4a'); }
    if (A.hivis) { top = { t: 'vest', c: '#f08a1a', c2: '#3a4250' }; low = pants('#2e3440'); }
    if (A.collar) { top = { t: 'sweater', c: '#141416', nl: 'mandarin', p: 'plain' }; low = pants('#141416'); }
    if (A.bowtie) { top = { t: 'vest', c: '#16161a', c2: '#f7f7f5', neck: 'bow', nc: '#16161a' }; low = pants('#16161a'); }
    if (A.leather) { top = { t: 'leather', c: '#161417', c2: '#3a3a40' }; low = pants('#1a1c22'); }
    if (A.hood || A.balaclava) { top = { t: 'hoodie', c: A.balaclava ? '#2e3528' : '#26282e' }; low = pants(A.balaclava ? '#333a2a' : '#1c1e24'); }
    if (A.robe) { top = { t: 'trench', c: '#4a1420', c2: '#2a0a12' }; low = { t: 'long', c: '#4a1420' }; }
    if (A.prison) { top = { t: 'sweater', c: '#e2701a', nl: 'v', c2: '#f0f0ea' }; low = pants('#d86a16'); }
    if (A.boa) { top = { t: 'dress', c: f ? '#b0122a' : '#1c1a22', p: 'satin', nl: f ? 'strapless' : 'v', sl: 'bare' }; low = f ? { t: 'knee', c: '#b0122a', p: 'satin' } : pants('#1c1a22'); if (f) { d.legs = 'skin'; d.heels = 1; d.shoes = '#b0122a'; d.acc.push('hoops', 'nails'); d.lips = '#b0101e'; } }
    if (A.glitter) { top = { t: f ? 'dress' : 'tank', c: f ? '#1c1a22' : '#16161a', p: 'sequin', nl: f ? 'halter' : 'tank', sl: 'bare' }; low = f ? { t: 'knee', c: '#1c1a22', p: 'sequin' } : pants('#16161a'); if (f) { d.legs = '#2a2228'; d.heels = 1; d.acc.push('hoopsbig', 'nails', 'bracelets'); } }
    d.top = top; d.low = low;
    // головные уборы, которые умеет базовая фигура
    const cap = c => ({ t: 'cap', c: c });
    if (A.mil) d.hat = cap('#4b5a32'); if (A.flatcap) d.hat = cap('#5a5e66'); if (A.huntcap) d.hat = cap('#c85a12');
    if (A.police) d.hat = { t: 'captain', c: '#1e2a4a' }; if (A.pilot) d.hat = { t: 'captain', c: '#1f2a44' }; if (A.captain) d.hat = { t: 'captain', c: '#f4f4f0' };
    if (A.beret) d.hat = { t: 'beret', c: '#8a1f2a' }; if (A.fedora) d.hat = { t: 'fedora', c: '#2a2226' };
    return d;
  }

  // всё, чего нет у базовой фигуры: каски, маски, протезы, рога и т. д.
  function extras(T, fig, L, p) {
    const A = L.a, V = L.v, f = L.g === 'Ж', PI = Math.PI, Kit = BFig.Kit;
    const mats = fig.mats, cache = {};
    const M = (c, o) => { const k = c + JSON.stringify(o || {}); if (cache[k]) return cache[k]; const m = new T.MeshStandardMaterial(Object.assign({ color: c, roughness: 0.6 }, o || {})); mats.push(m); return cache[k] = m; };
    const hk = new Kit(), uk = new Kit(), rk = new Kit();
    const white = M('#f4f4f0'), black = M('#141416', { roughness: 0.4 }), steel = M('#b8bec4', { roughness: 0.3, metalness: 0.8 }), gold = M('#d9b25a', { roughness: 0.3, metalness: 0.75 }), red = M('#c8281e', { roughness: 0.45 }), skin = M(L.skin || '#ecc09c', { roughness: 0.56 });
    const topY = f ? 0.5 : 0.52, cz = (f ? 0.1 : 0.105) + (V.fat ? 0.02 : 0), sx = f ? 0.158 : 0.2;
    const hasHat = () => !!(fig.sk && fig.sk.hat);
    // ----- головные уборы -----
    const helmet = (mat, brimR, crest) => { hk.part(mat, 0.112, 0, PI * 2, 0, PI * 0.5, [0, 0.03, -0.004], [1, 1.0, 1.1]); hk.cyl(mat, brimR, brimR, 0.012, [0, 0.034, 0.0], [0.06, 0, 0], 24, [1, 1, 1.18]); if (crest) hk.box(mat, 0.022, 0.03, 0.2, [0, 0.135, -0.005], [0.05, 0, 0]); };
    if (A.hardhat) { helmet(M('#f2c21a', { roughness: 0.35 }), 0.118, 1); hk.cyl(M('#f2c21a', { roughness: 0.35 }), 0.09, 0.09, 0.008, [0, 0.036, 0.085], [0.25, 0, 0], 16, [1, 1, 0.7]); }
    if (A.headlamp) { hk.cyl(steel, 0.022, 0.026, 0.03, [0, 0.085, 0.108], [PI / 2 - 0.2, 0, 0], 12); hk.sph(new T.MeshBasicMaterial({ color: '#fff6c8' }), 0.018, [0, 0.087, 0.124], [1, 1, 0.4]); hk.tor(black, 0.107, 0.006, 0, [0, 0.07, -0.004], [PI / 2, 0, 0], [1, 1.1, 1]); }
    if (A.firehelm) { helmet(M('#c81e1e', { roughness: 0.3 }), 0.124, 1); hk.cyl(M('#c81e1e', { roughness: 0.3 }), 0.1, 0.1, 0.01, [0, 0.03, -0.09], [-0.35, 0, 0], 16, [1.1, 1, 0.9]); hk.box(gold, 0.04, 0.045, 0.008, [0, 0.085, 0.118], [-0.25, 0, 0]); }
    if (A.rescuehelm) { helmet(M('#f07a1a', { roughness: 0.35 }), 0.116, 0); hk.box(white, 0.012, 0.012, 0.2, [0, 0.142, -0.004]); hk.box(M('#1c2a4a'), 0.05, 0.03, 0.008, [0, 0.08, 0.118], [-0.25, 0, 0]); }
    if (A.chef) { const w = M('#fbfbf8', { roughness: 0.8 }); hk.cyl(w, 0.1, 0.098, 0.09, [0, 0.1, -0.004], [-0.05, 0, 0], 20, [1, 1, 1.1]); [[0, 0.19, 0], [-0.06, 0.17, 0.02], [0.06, 0.17, 0.02], [0, 0.17, -0.06], [0.035, 0.17, 0.06], [-0.035, 0.17, 0.06]].forEach(q => hk.sph(w, 0.062, [q[0], q[1], q[2] - 0.004])); }
    if (A.surgcap) { hk.part(M('#5fae9b', { roughness: 0.8 }), 0.108, 0, PI * 2, 0, PI * 0.46, [0, 0.03, -0.006], [1, 1.02, 1.12]); hk.tor(M('#468a7a'), 0.105, 0.005, 0, [0, 0.043, -0.006], [PI / 2 + 0.06, 0, 0], [1, 1.12, 1]); }
    if (A.straw || A.beenet) { const s = M('#d8b86a', { roughness: 0.9 }); hk.cyl(s, 0.085, 0.1, 0.075, [0, 0.105, -0.004], [-0.05, 0, 0], 20, [1, 1, 1.12]); hk.cyl(s, 0.19, 0.2, 0.008, [0, 0.07, -0.004], [-0.05, 0, 0], 28, [1, 1, 1.08]); hk.cyl(M('#7a4a26'), 0.101, 0.101, 0.016, [0, 0.082, -0.004], [-0.05, 0, 0], 20, [1, 1, 1.12]);
      if (A.beenet) hk.cyl(M('#e8e8dc', { transparent: true, opacity: 0.32, side: T.DoubleSide, roughness: 1 }), 0.19, 0.15, 0.24, [0, -0.05, -0.004], null, 20, [1, 1, 1.08]); }
    if (A.ushanka) { const fur = M('#5a4634', { roughness: 1 }), fl = M('#7a6248', { roughness: 1 }); hk.part(fur, 0.114, 0, PI * 2, 0, PI * 0.5, [0, 0.03, -0.006], [1, 0.95, 1.1]); hk.box(fl, 0.2, 0.05, 0.03, [0, 0.07, 0.105], [-0.15, 0, 0]); [-1, 1].forEach(s => hk.sph(fl, 1, [s * 0.108, -0.01, -0.005], [0.022, 0.07, 0.05])); hk.sph(red, 0.012, [0, 0.07, 0.123]); }
    if (A.weldmask) { const m = M('#2a2e33', { roughness: 0.5, metalness: 0.4 }); hk.box(m, 0.15, 0.17, 0.02, [0, 0.14, 0.07], [-1.0, 0, 0]); hk.box(M('#2a6a4a', { roughness: 0.15 }), 0.08, 0.03, 0.022, [0, 0.165, 0.09], [-1.0, 0, 0]); hk.tor(black, 0.106, 0.007, 0, [0, 0.06, -0.004], [PI / 2, 0, 0], [1, 1.1, 1]); }
    if (A.partyhat) { hk.add(new T.ConeGeometry(0.055, 0.17, 16), M('#ff4f8a', { roughness: 0.5 }), [0.01, 0.17, -0.01], [0, 0, -0.12]); [0.1, 0.15, 0.2].forEach((y, i) => hk.tor(M('#ffd23a'), 0.046 - i * 0.016, 0.005, 0, [0.004 + i * 0.006, y, -0.01], [PI / 2, 0, 0])); hk.sph(M('#ffd23a'), 0.02, [0.02, 0.26, -0.01]); }
    if (A.bandana) { const b = M('#b8201e', { roughness: 0.85 }); hk.part(b, 0.106, 0, PI * 2, 0, PI * 0.44, [0, 0.03, -0.006], [1, 1, 1.12]); hk.sph(b, 0.02, [0.03, 0.03, -0.118]); hk.box(b, 0.03, 0.08, 0.008, [0.045, -0.01, -0.12], [0.2, 0, 0.3]); hk.box(b, 0.03, 0.07, 0.008, [0.015, -0.01, -0.125], [0.2, 0, -0.1]); }
    if (A.mil) hk.sph(gold, 0.012, [0, 0.09, 0.118], [1, 1, 0.5]);
    if (A.huntcap) [-1, 1].forEach(s => hk.sph(M('#c85a12', { roughness: 0.9 }), 1, [s * 0.105, 0.0, -0.005], [0.02, 0.055, 0.045]));
    if (A.hood) { const h = M('#26282e', { roughness: 0.9, side: T.DoubleSide }); hk.part(h, 0.128, 0, PI * 2, 0, PI * 0.6, [0, 0.016, -0.034], [1, 1.04, 1.08], [-0.75, 0, 0]); }
    if (A.balaclava) { const b = M('#1c1e1a', { roughness: 0.95 }); hk.sph(b, 0.109, [0, 0.012, -0.004], [1, 1.12, 1.08]); hk.box(skin, 0.12, 0.03, 0.03, [0, 0.022, 0.098]); [-1, 1].forEach(s => { hk.sph(white, 0.012, [s * 0.034, 0.022, 0.108], [1, 0.8, 0.6]); hk.sph(black, 0.006, [s * 0.034, 0.022, 0.116]); }); }
    if (A.robe) { const h = M('#4a1420', { roughness: 0.95, side: T.DoubleSide }); hk.part(h, 0.135, 0, PI * 2, 0, PI * 0.6, [0, 0.018, -0.036], [1, 1.06, 1.1], [-0.75, 0, 0]); uk.tor(gold, 0.07, 0.004, 0, [0, topY - 0.07, cz * 0.6], [PI / 2 - 0.9, 0, 0], [1, 1.6, 1]); uk.cyl(gold, 0.02, 0.02, 0.006, [0, topY - 0.19, cz + 0.012], [PI / 2, 0, 0], 12); }
    // ----- лицо -----
    if (A.mask) { hk.part(M('#a9d6e6', { roughness: 0.9 }), 0.104, PI * 0.18, PI * 0.64, PI * 0.5, PI * 0.3, [0, 0.0, 0.004], [1, 1.1, 1.02], [0, -PI / 2 + PI * 0.0, 0]); [-1, 1].forEach(s => hk.tor(white, 0.03, 0.002, PI, [s * 0.098, -0.02, 0.0], [0, PI / 2, s > 0 ? 0 : PI])); }
    if (A.goggles) { const gl = M('#9ad0e8', { roughness: 0.1, transparent: true, opacity: 0.5 }); [-1, 1].forEach(s => { hk.cyl(black, 0.026, 0.026, 0.02, [s * 0.036, 0.022, 0.1], [PI / 2, 0, 0], 14); hk.cyl(gl, 0.021, 0.021, 0.022, [s * 0.036, 0.022, 0.101], [PI / 2, 0, 0], 14); }); hk.tor(black, 0.104, 0.007, 0, [0, 0.024, 0], [PI / 2, 0, 0], [1, 1.08, 1]); }
    if (A.headmirror) { hk.tor(black, 0.104, 0.006, 0, [0, 0.062, -0.002], [PI / 2 + 0.1, 0, 0], [1, 1.1, 1]); hk.cyl(steel, 0.03, 0.03, 0.006, [0.03, 0.075, 0.105], [PI / 2 - 0.2, 0, 0], 16); hk.cyl(black, 0.007, 0.007, 0.008, [0.03, 0.075, 0.108], [PI / 2 - 0.2, 0, 0], 8); }
    if (A.clownnose) hk.sph(M('#e8201e', { roughness: 0.25 }), 0.02, [0, -0.012, 0.118]);
    if (A.headset) { hk.tor(black, 0.108, 0.006, PI, [0, 0.01, -0.004], [0, 0, 0]); [-1, 1].forEach(s => hk.cyl(black, 0.03, 0.03, 0.022, [s * 0.105, 0.005, 0], [0, 0, PI / 2], 14)); hk.cyl(black, 0.003, 0.003, 0.1, [-0.085, -0.03, 0.05], [PI / 2 - 0.3, 0.5, 0], 5); hk.sph(black, 0.009, [-0.062, -0.045, 0.092]); }
    if (A.earpiece) { hk.sph(M('#e8e4d8'), 0.008, [0.1, 0.0, 0.0]); for (let i = 0; i < 5; i++) hk.tor(M('#e8e4d8'), 0.007, 0.0018, 0, [0.098, -0.02 - i * 0.012, -0.012], [PI / 2, 0, 0]); }
    if (A.cigar) { hk.cyl(M('#5a3a22'), 0.006, 0.007, 0.06, [0.025, -0.066, 0.125], [PI / 2 - 0.1, 0, -0.3], 8); hk.sph(new T.MeshBasicMaterial({ color: '#ff7a2a' }), 0.006, [0.034, -0.063, 0.154]); }
    if (V.eyepatch) { hk.sph(black, 1, [-0.036, 0.022, 0.098], [0.026, 0.024, 0.01]); hk.tor(black, 0.105, 0.0035, 0, [0, 0.04, -0.002], [PI / 2 + 0.25, 0, 0.3], [1, 1.1, 1]); }
    if (V.bandage) { const b = M('#f0ece0', { roughness: 0.95 }); [0.04, 0.055, 0.07].forEach((y, i) => hk.tor(b, 0.109 - i * 0.003, 0.009, 0, [0, y, -0.004], [PI / 2 + 0.05 * (i - 1), 0, 0], [1, 1.1, 1])); hk.sph(M('#c85048'), 1, [0.06, 0.07, 0.085], [0.012, 0.012, 0.004]); }
    if (V.horns) [-1, 1].forEach(s => { const h = M('#b8402a', { roughness: 0.4 }); hk.add(new T.ConeGeometry(0.022, 0.09, 10), h, [s * 0.062, 0.115, 0.01], [0.1, 0, -s * 0.5]); hk.add(new T.ConeGeometry(0.012, 0.06, 8), h, [s * 0.092, 0.17, 0.012], [0.1, 0, -s * 0.05]); });
    if (V.hearing || V.hearing2) (V.hearing2 ? [-1, 1] : [1]).forEach(s => { hk.sph(M('#c8a888'), 1, [s * 0.1, 0.012, -0.018], [0.008, 0.02, 0.012]); hk.tor(M('#d8d8d0', { transparent: true, opacity: 0.7 }), 0.012, 0.0018, PI, [s * 0.1, 0.012, -0.006], [0, PI / 2, 0]); });
    if (V.mute) { const tp = M('#d8d2c0', { roughness: 0.9 }); hk.box(tp, 0.06, 0.012, 0.004, [0, -0.062, 0.1], [0.25, 0, 0.5]); hk.box(tp, 0.06, 0.012, 0.004, [0, -0.062, 0.1], [0.25, 0, -0.5]); }
    if (V.oxygen) { const tb = M('#cfe6f0', { transparent: true, opacity: 0.75, roughness: 0.2 }); hk.tor(tb, 0.1, 0.0025, 0, [0, -0.03, 0.004], [PI / 2 + 0.25, 0, 0], [1, 1.12, 1]); [-1, 1].forEach(s => hk.cyl(tb, 0.0025, 0.0025, 0.016, [s * 0.008, -0.03, 0.108], null, 5)); }
    // ----- корпус -----
    const strap = (m, x0, x1, y0, y1, w) => { const n = 7; for (let i = 0; i < n; i++) { const t = (i + 0.5) / n, y = y0 + (y1 - y0) * t, x = x0 + (x1 - x0) * t, z = cz * (0.72 + 0.3 * Math.sin(Math.min(1, (topY - y) / 0.2) * PI / 2)); uk.box(m, w, Math.abs(y1 - y0) / n + 0.008, 0.004, [x, y, z + 0.006], [0, 0, Math.atan2(x1 - x0, y0 - y1)]); } };
    if (A.stetho) { const t = M('#2a2c30', { roughness: 0.5 }); uk.tor(t, 0.07, 0.005, PI * 1.25, [0, topY - 0.01, 0.004], [PI / 2 - 0.25, 0, PI * 0.5 - PI * 0.625 + PI]); strap(t, -0.05, -0.02, topY - 0.05, topY - 0.2, 0.008); strap(t, 0.05, 0.02, topY - 0.05, topY - 0.2, 0.008); uk.cyl(steel, 0.02, 0.02, 0.008, [0, topY - 0.225, cz + 0.016], [PI / 2, 0, 0], 14); }
    if (A.lanyard) { const t = M('#2a6ac8', { roughness: 0.7 }); strap(t, -0.045, -0.005, topY - 0.03, topY - 0.2, 0.01); strap(t, 0.045, 0.005, topY - 0.03, topY - 0.2, 0.01); uk.box(white, 0.05, 0.065, 0.004, [0, topY - 0.235, cz + 0.016]); uk.box(M('#3a4a6a'), 0.03, 0.02, 0.005, [0, topY - 0.222, cz + 0.017]); }
    if (A.whistle) { const t = M('#c82820'); strap(t, -0.04, -0.004, topY - 0.03, topY - 0.17, 0.005); strap(t, 0.04, 0.004, topY - 0.03, topY - 0.17, 0.005); uk.cyl(steel, 0.012, 0.012, 0.02, [0, topY - 0.185, cz + 0.018], [0, 0, PI / 2], 10); uk.box(steel, 0.02, 0.008, 0.012, [0.018, topY - 0.178, cz + 0.018]); }
    if (A.tape) { const t = M('#f2d21a', { roughness: 0.7 }); strap(t, -0.055, -0.07, topY - 0.02, topY - 0.3, 0.014); strap(t, 0.055, 0.07, topY - 0.02, topY - 0.26, 0.014); uk.tor(t, 0.062, 0.006, PI, [0, topY, -0.01], [PI / 2, 0, PI]); }
    if (A.medals) [[0, '#c8281e'], [1, '#2a5bb8'], [2, '#e0b12a']].forEach(([i, c]) => { const x = -0.105 + i * 0.026; uk.box(M(c), 0.02, 0.022, 0.004, [x, topY - 0.125, cz + 0.016]); uk.cyl(gold, 0.011, 0.011, 0.004, [x, topY - 0.15, cz + 0.016], [PI / 2, 0, 0], 10); });
    if (A.badge) { uk.cyl(gold, 0.02, 0.02, 0.005, [-0.085, topY - 0.14, cz + 0.016], [PI / 2, 0, 0], 6); uk.sph(M('#1e2a4a'), 0.007, [-0.085, topY - 0.14, cz + 0.02], [1, 1, 0.4]); }
    if (A.flagpin) { uk.box(M('#f4f4f0'), 0.02, 0.005, 0.003, [-0.075, topY - 0.105, cz + 0.02]); uk.box(M('#2a5bb8'), 0.02, 0.005, 0.003, [-0.075, topY - 0.11, cz + 0.02]); uk.box(red, 0.02, 0.005, 0.003, [-0.075, topY - 0.115, cz + 0.02]); }
    if (A.collar) uk.box(white, 0.028, 0.024, 0.006, [0, topY + 0.01, (f ? 0.041 : 0.052) + 0.012]);
    if (A.apron) { const a = M(A.surgcap ? '#7a1a16' : '#e8e2d2', { roughness: 0.9 }); for (let i = 0; i < 6; i++) { const y = topY - 0.16 - i * 0.055; uk.box(a, 0.2 + i * 0.012, 0.058, 0.006, [0, y, cz * (1.0 + 0.04 * i) + 0.012 + (V.fat ? 0.02 : 0)], [0.04, 0, 0]); } strap(a, -0.05, -0.07, topY - 0.01, topY - 0.14, 0.016); strap(a, 0.05, 0.07, topY - 0.01, topY - 0.14, 0.016); uk.box(M('#c8c0aa'), 0.09, 0.05, 0.004, [0, topY - 0.3, cz * 1.12 + 0.018]); }
    if (A.hivis) { const r = M('#e8ece8', { roughness: 0.3, metalness: 0.5 }); [-1, 1].forEach(s => strap(r, s * 0.075, s * 0.085, topY - 0.02, topY - 0.36, 0.018)); uk.box(r, 0.24, 0.018, 0.004, [0, topY - 0.3, cz + 0.022]); }
    if (A.rope) { const r = M('#d86a1a', { roughness: 0.9 }); for (let i = 0; i < 4; i++) uk.tor(r, 0.15 + i * 0.004, 0.009, 0, [0.01 + i * 0.012, topY - 0.17, 0.0], [0.15, 0.0, 0.72], [1, 1.25, 0.72]); uk.tor(steel, 0.018, 0.004, 0, [-0.1, topY - 0.33, cz * 0.7], [0, 0.4, 0]); }
    if (A.boa) { const b = M(f ? '#ff5fa8' : '#8f5cff', { roughness: 1 }); for (let i = 0; i < 26; i++) { const a = -PI * 0.9 + i / 25 * PI * 1.8, r = 0.105; uk.sph(b, 0.03 + 0.008 * Math.sin(i * 2.3), [Math.sin(a) * r * 1.25, topY - 0.02 - 0.05 * Math.cos(a) + 0.01 * Math.sin(i * 1.7), -Math.cos(a) * r * 0.8 + 0.02]); } [-1, 1].forEach(s => { for (let i = 0; i < 5; i++) uk.sph(b, 0.028, [s * (0.07 + i * 0.004), topY - 0.1 - i * 0.045, cz + 0.02 - i * 0.002]); }); }
    if (L.ori === 'гомо' && !A.coat && !A.mil && !A.police) { RB.forEach((c, i) => { uk.tor(M(c, { roughness: 0.9 }), 0.07 + i * 0.0045, 0.006, 0, [0, topY + 0.012 - i * 0.004, 0.006], [PI / 2 - 0.25, 0, 0], [1, 1.1, 1]); uk.box(M(c, { roughness: 0.9 }), 0.011, 0.2, 0.006, [0.03 + i * 0.011, topY - 0.14, cz + 0.02], [0.05, 0, 0]); }); }
    if (L.ori === 'би') [['#d60270', 0], ['#9b4f96', 1], ['#0038a8', 2]].forEach(([c, i]) => uk.box(M(c), 0.03, 0.008, 0.004, [-0.08, topY - 0.12 - i * 0.008, cz + 0.02]));
    if (L.ori === 'асексуал') { uk.tor(black, 0.012, 0.004, 0, [-0.08, topY - 0.13, cz + 0.02]); }
    if (V.sling) { const c = M('#f0ece0', { roughness: 0.95 }); for (let i = 0; i < 5; i++) uk.box(c, 0.2, 0.04, 0.012, [0.03, topY - 0.24 - i * 0.03, cz + 0.045 + i * 0.004], [0.1, 0, 0.12]); strap(c, 0.11, -0.03, topY - 0.22, topY - 0.01, 0.02); }
    if (V.hump) uk.sph(M(fig.sk.top.c || '#333'), 1, [0.03, topY - 0.1, -0.1], [0.12, 0.11, 0.09]);
    if (V.pregnant) uk.sph(M(fig.sk.top.c || '#333', { roughness: 0.8 }), 1, [0, 0.19, cz * 0.75], [0.14, 0.14, 0.13]);
    if (V.inhaler) { uk.box(M('#2a8ac8', { roughness: 0.4 }), 0.022, 0.05, 0.02, [0.1, topY - 0.17, cz + 0.02]); uk.box(M('#e8eef2'), 0.02, 0.018, 0.03, [0.1, topY - 0.2, cz + 0.03]); }
    if (V.drip) { rk.cyl(steel, 0.008, 0.008, 1.7, [0.42, 0.85, -0.1], null, 8); rk.cyl(steel, 0.12, 0.14, 0.02, [0.42, 0.01, -0.1], null, 12); rk.box(steel, 0.16, 0.008, 0.008, [0.42, 1.68, -0.1]); rk.sph(M('#e8f2f6', { transparent: true, opacity: 0.8, roughness: 0.2 }), 1, [0.36, 1.56, -0.1], [0.04, 0.07, 0.02]); rk.cyl(M('#cfe6f0', { transparent: true, opacity: 0.8 }), 0.002, 0.002, 0.62, [0.31, 1.2, 0.02], [0.35, 0, 0.16], 4); }
    // ----- у кресла -----
    if (V.cane) { const w = M('#5a3a22', { roughness: 0.5 }); rk.cyl(w, 0.012, 0.012, 0.86, [0.34, 0.44, 0.16], [0.12, 0, -0.1], 8); rk.tor(w, 0.035, 0.012, PI, [0.385, 0.865, 0.21], [0, PI / 2, 0]); }
    if (V.blind) { rk.cyl(white, 0.008, 0.008, 1.05, [-0.34, 0.53, 0.2], [0.14, 0, 0.08], 8); rk.cyl(red, 0.0085, 0.0085, 0.16, [-0.3, 0.09, 0.14], [0.14, 0, 0.08], 8); }
    if (V.tail) { const t = M('#2a1c16', { roughness: 0.7 }); let px = 0.1, py = 0.5, pz = -0.2; for (let i = 0; i < 16; i++) { const a = i / 15; const nx = 0.12 + a * 0.36 + 0.05 * Math.sin(a * 6), ny = 0.5 - 0.3 * Math.sin(a * PI) + a * 0.55, nz = -0.24 - 0.1 * Math.sin(a * 3); rk.sph(t, 0.022 - a * 0.008, [nx, ny, nz]); px = nx; py = ny; pz = nz; } rk.add(new T.ConeGeometry(0.03, 0.07, 4), M('#b8402a'), [px + 0.01, py + 0.04, pz], [0, 0, -0.5], [1, 1, 0.4]); }
    if (V.wheelchair) { const m = M('#3a3e44', { roughness: 0.4, metalness: 0.6 }), tyre = M('#141414', { roughness: 0.9 }); [-1, 1].forEach(s => { rk.tor(tyre, 0.3, 0.018, 0, [s * 0.31, 0.3, -0.06], [0, PI / 2, 0]); rk.tor(m, 0.25, 0.006, 0, [s * 0.335, 0.3, -0.06], [0, PI / 2, 0]); for (let i = 0; i < 6; i++) rk.cyl(m, 0.003, 0.003, 0.58, [s * 0.31, 0.3, -0.06], [i * PI / 6 + PI / 2, 0, 0], 4); rk.cyl(m, 0.012, 0.012, 0.3, [s * 0.27, 1.02, -0.36], [PI / 2 + 0.2, 0, 0], 6); rk.sph(tyre, 0.018, [s * 0.27, 1.05, -0.5]); rk.tor(tyre, 0.06, 0.012, 0, [s * 0.24, 0.06, 0.34], [0, PI / 2, 0]); }); }
    hk.build(fig.head); uk.build(fig.up); rk.build(fig.root);
    // нет руки: правая рука скрыта, рукав подколот
    if (V.noarm && fig.arms[0]) { fig.arms[0].visible = false; const k2 = new Kit(); k2.sph(M(fig.sk.top.c || '#333', { roughness: 0.8 }), 1, [-(sx + 0.005), topY - 0.07, 0], [0.05, 0.075, 0.05]); k2.build(fig.up); }
    if (V.tilt) fig.up.rotation.z = 0.12;
    const sc = L.scale || 1; fig.root.scale.setScalar(sc);
  }

  const WHITE_DEF = { g: 'm', hair: { s: 'bald', c: '#dddddd' }, brow: 'mid', eye: '#dddddd', fx: [], acc: [], top: { t: 'sweater', c: '#eceef0' }, low: { t: 'pants', c: '#eceef0' }, shoes: '#dfe2e5' };
  // p — игрок, L — облик из lookOf(p)
  function make(T, p, L) {
    BFig.init(T);
    let fig;
    if (L.white) {
      fig = BFig.buildFigure({ def: WHITE_DEF, tone: 0 }, '#eceef0');
      const w = new T.MeshStandardMaterial({ color: '#f1f2f3', roughness: 0.62 }), w2 = new T.MeshStandardMaterial({ color: '#d5d9dd', roughness: 0.7 });
      fig.mats.forEach(m => m.dispose()); fig.texs.forEach(t => t.dispose && t.dispose()); fig.mats.length = 0; fig.mats.push(w, w2);
      fig.root.traverse(o => { if (o.isMesh) o.material = w; });
      (fig.eyes || []).forEach(e => { e.visible = false; });
      extras(T, fig, Object.assign({}, L, { skin: '#f1f2f3' }), p);
      fig.root.traverse(o => { if (o.isMesh && o.material !== w && !o.material.isMeshBasicMaterial && !o.userData.keep) { const c = o.material.color; const l = (c.r + c.g + c.b) / 3; if (l > 0.55 && !o.material.metalness) o.material = w; } });
    } else {
      const def = defOf(p, L), ti = BFig.TONES.indexOf(L.skin);
      fig = BFig.buildFigure({ def: def, tone: ti < 0 ? 1 : ti, toneC: L.skin }, def.top && def.top.nc || '#b8322a');
      extras(T, fig, L, p);
    }
    fig.head.scale.setScalar(1.1); fig.head.rotation.x = -0.2;
    fig.root.traverse(o => { if (o.isMesh) { o.castShadow = true; } });
    fig.dispose = () => { fig.root.traverse(o => { if (o.isMesh && o.geometry && !o.geometry.userData.shared) o.geometry.dispose(); }); fig.mats.forEach(m => m.dispose()); (fig.texs || []).forEach(t => t && t.dispose && t.dispose()); };
    return fig;
  }
  return { make, defOf };
})();
