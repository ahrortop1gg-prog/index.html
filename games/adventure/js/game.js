'use strict';
/* ===== Земли Легенд — игра: управление, бой, монстры, сеть, интерфейс ===== */
(function () {
  const $ = id => document.getElementById(id);
  const r1 = v => Math.round(v * 10) / 10, r2 = v => Math.round(v * 100) / 100;
  const TOUCH = matchMedia('(pointer:coarse)').matches;
  const S = { phase: 'load', time: 0, rt: 0, save: null, dirty: false, saveT: 0, panel: null, pickMode: 'new', pickId: 'knight', offline: false, net: false };
  let ME = null, isHost = true, hostId = '', preview = null, lastZone = -1;
  const others = new Map(), mobs = [], projs = [], delayed = [], texts = [], npcs = [], chests = [];
  const joy = { x: 0, y: 0, id: null }, K = { up: 0, down: 0, left: 0, right: 0 }, held = { atk: false, mouse: false }, mouse = { x: 0, y: 0 };
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const bossSeen = {};
  // на простой графике модели монстров и жителей появляются ближе: каждая такая модель — тысячи треугольников
  let MOB_IN = 60, MOB_OUT = 72, NPC_V = 110, arT = -8, arN = 0, arK = 1, arUp = 0;
  function perfDist() { const q = GFX.q; MOB_IN = q === 'low' ? 48 : q === 'med' ? 56 : 62; MOB_OUT = MOB_IN + 12; NPC_V = q === 'low' ? 56 : q === 'med' ? 80 : 120; }
  const FU = ['к', ' млн', ' млрд', ' трлн', ' квдрлн', ' квнтлн', ' скстлн', ' сптлн'];
  const fmt = n => { if (!(n >= 10000)) return String(Math.round(n || 0)); let i = -1; if (n >= 1e27) return n.toExponential(1).replace('e+', '·10^'); while (n >= 1000 && i < FU.length - 1) { n /= 1000; i++; } return (n >= 100 ? n.toFixed(0) : n.toFixed(1)) + FU[i]; };
  const inSafe = p => p.x > 400 || !!villageAt(p.x, p.z, 1);
  const lerpAng = (a, b, t) => a + angDiff(b, a) * t;

  /* ---------- звук ---------- */
  const AU = { ctx: null, mus: Store.LS.get('adv_mus', 1), g: null, timer: null, step: 0 };
  function actx() { if (!AU.ctx) { try { AU.ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return null; } } if (AU.ctx.state === 'suspended') AU.ctx.resume(); return AU.ctx; }
  function tone(f, d, type, vol, slide, when, dest) { const a = actx(); if (!a) return; const t = a.currentTime + (when || 0), o = a.createOscillator(), g = a.createGain(); o.type = type || 'sine'; o.frequency.setValueAtTime(f, t); if (slide) o.frequency.linearRampToValueAtTime(Math.max(30, f + slide), t + d); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + d); o.connect(g); g.connect(dest || a.destination); o.start(t); o.stop(t + d + 0.05); }
  function noise(d, vol, fc) { const a = actx(); if (!a) return; const n = Math.floor(a.sampleRate * d), b = a.createBuffer(1, n, a.sampleRate), ch = b.getChannelData(0); for (let i = 0; i < n; i++) ch[i] = (Math.random() * 2 - 1) * (1 - i / n); const s = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain(); f.type = 'lowpass'; f.frequency.value = fc || 1200; g.gain.value = vol; s.buffer = b; s.connect(f); f.connect(g); g.connect(a.destination); s.start(); }
  const SFX = {
    swing() { noise(0.09, 0.1, 2400); }, hit() { tone(170, 0.09, 'square', 0.09, -70); noise(0.07, 0.1, 900); }, cast() { tone(480, 0.2, 'sine', 0.09, 420); },
    coin() { tone(990, 0.06, 'square', 0.05); tone(1320, 0.1, 'square', 0.05, 0, 0.06); }, hurt() { tone(150, 0.16, 'sawtooth', 0.1, -70); },
    lvl() { [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.22, 'triangle', 0.11, 0, i * 0.09)); }, die() { tone(220, 0.6, 'sawtooth', 0.12, -170); },
    buy() { tone(660, 0.08, 'triangle', 0.09); tone(880, 0.14, 'triangle', 0.09, 0, 0.08); }, err() { tone(150, 0.12, 'square', 0.06); },
    boom() { noise(0.35, 0.2, 320); tone(80, 0.3, 'sine', 0.16, -40); }, heal() { tone(620, 0.22, 'sine', 0.07, 320); }
  };
  const SCALE = [220, 261.6, 293.7, 329.6, 392, 440, 523.3, 587.3, 659.3], CH = [[0, 2, 4], [1, 3, 5], [0, 3, 5], [2, 4, 6]];
  function musTick() {
    const a = AU.ctx; if (!a || !AU.mus || document.hidden) return; if (!AU.g) { AU.g = a.createGain(); AU.g.gain.value = 0.16; AU.g.connect(a.destination); }
    const st = AU.step++, ch = CH[Math.floor(st / 8) % 4], night = GFX.dayF < 0.5 ? 0.5 : 1;
    if (st % 8 === 0) ch.forEach(i => tone(SCALE[i] / 2, 3.6, 'sine', 0.1, 0, 0, AU.g));
    if (st % 2 === 0 || Math.random() < 0.3) tone(SCALE[ch[(st * 5 + (st >> 3)) % 3] + (st % 4 === 2 ? 2 : 0)] * night, 0.9, 'triangle', 0.05, 0, 0, AU.g);
  }
  function musStart() { if (!AU.timer) AU.timer = setInterval(musTick, 460); }

  /* ---------- мелочи интерфейса ---------- */
  function toast(t) { const b = $('toast'), d = document.createElement('div'); d.textContent = t; b.appendChild(d); while (b.children.length > 3) b.firstChild.remove(); setTimeout(() => d.remove(), 3200); }
  let banT = null;
  function banner(t, sub) { const b = $('banner'); b.innerHTML = esc(t) + (sub ? '<small>' + esc(sub) + '</small>' : ''); b.classList.add('on'); clearTimeout(banT); banT = setTimeout(() => b.classList.remove('on'), 2600); }
  function floatText(x, y, z, str, color, big) {
    if (texts.length > 26) { const o = texts.shift(); o.el.remove(); }
    const el = document.createElement('div'); el.textContent = str; el.style.color = color || '#fff'; if (big) el.style.fontSize = '24px'; $('texts').appendChild(el);
    texts.push({ el, x: x + (Math.random() - 0.5) * 0.8, y, z, t: 0 });
  }
  function updTexts(dt) { for (let i = texts.length - 1; i >= 0; i--) { const o = texts[i]; o.t += dt; if (o.t > 0.9) { o.el.remove(); texts.splice(i, 1); continue; } const p = GFX.toScreen(o.x, o.y + o.t * 2.2, o.z); o.el.style.transform = 'translate(' + (p.x | 0) + 'px,' + (p.y | 0) + 'px) translate(-50%,-50%) scale(' + (1 + Math.max(0, 0.25 - o.t) * 2) + ')'; o.el.style.opacity = p.ok ? Math.min(1, (0.9 - o.t) * 4) : 0; } }
  function markDirty(force) { if (!S.save) return; S.save.rev++; S.dirty = true; Store.saveLocal(S.save); if (force) Store.saveCloud(S.save, true); }

  /* ---------- вход ---------- */
  let authMode = 'login';
  const ERR = { login: 'Логин: 3–16 букв или цифр, можно _ и -', pass: 'Пароль: от 4 символов', taken: 'Такой логин уже занят — придумай другой', nouser: 'Такого игрока нет. Создай его на вкладке «Новый игрок»', badpass: 'Неверный пароль', net: 'Нет связи с сервером аккаунтов', server: 'Сервер аккаунтов сейчас не отвечает', token: 'Нужно войти заново', bad: 'Ошибка запроса' };
  function showAuth() {
    S.phase = 'auth'; $('auth').classList.remove('hidden'); const last = Store.last();
    if (last && last.login) { $('aResume').textContent = '▶ Продолжить: ' + last.login; $('aResume').classList.remove('hidden'); $('aLogin').value = last.login; }
  }
  function setMode(m) { authMode = m; $('tLogin').classList.toggle('on', m === 'login'); $('tReg').classList.toggle('on', m === 'reg'); $('aGo').textContent = m === 'login' ? 'Войти' : 'Создать героя'; $('aMsg').textContent = ''; $('aLocal').classList.add('hidden'); }
  const fsEl = () => document.fullscreenElement || document.webkitFullscreenElement, fsCan = () => { const d = document.documentElement; return !!(d.requestFullscreen || d.webkitRequestFullscreen) && document.fullscreenEnabled !== false; };
  function fsOn() { try { const d = document.documentElement, f = d.requestFullscreen || d.webkitRequestFullscreen; if (f && !fsEl()) { const r = f.call(d); if (r && r.catch) r.catch(() => { }); } } catch (e) { } try { screen.orientation.lock('landscape').catch(() => { }); } catch (e) { } }
  function fsToggle() { if (!fsCan()) { toast('Этот браузер не умеет разворачивать игру на весь экран. На iPhone добавь страницу на экран «Домой» — она откроется без панелей'); return; } if (fsEl()) { try { (document.exitFullscreen || document.webkitExitFullscreen).call(document); } catch (e) { } } else fsOn(); }
  function goFull() { if (TOUCH && fsCan()) fsOn(); }
  async function doAuth(kind) {
    actx(); goFull(); const l = $('aLogin').value.trim(), p = $('aPass').value, msg = $('aMsg');
    if (kind !== 'resume') { if (!/^[A-Za-zА-Яа-яЁё0-9_\-]{3,16}$/.test(l)) { msg.textContent = ERR.login; return; } if (p.length < 4) { msg.textContent = ERR.pass; return; } }
    msg.style.color = '#cfe6ff'; msg.textContent = 'Подключаюсь…'; $('aGo').disabled = true;
    const r = kind === 'resume' ? await Store.resume() : kind === 'local' ? await Store.localOnly(l, p) : authMode === 'reg' ? await Store.register(l, p) : await Store.signIn(l, p);
    $('aGo').disabled = false; msg.style.color = '';
    if (!r.ok) { msg.textContent = kind === 'resume' ? 'Введи логин и пароль, чтобы войти' : (ERR[r.err] || 'Не получилось войти'); if (kind === 'resume') $('aResume').classList.add('hidden'); if (r.err === 'net' || r.err === 'server') $('aLocal').classList.remove('hidden'); return; }
    msg.textContent = ''; S.offline = !!r.offline; S.save = r.save; $('auth').classList.add('hidden');
    if (S.offline) toast('Нет связи с сервером: прогресс пока хранится только на этом устройстве');
    if (!S.save) showPick('new'); else startPlay();
  }

  /* ---------- выбор героя ---------- */
  function showPick(mode) {
    S.phase = 'pick'; S.pickMode = mode; $('pick').classList.remove('hidden'); $('hud').classList.add('hidden'); document.body.classList.add('menu');
    $('pickTitle').textContent = mode === 'new' ? 'Выбери героя' : 'Смена героя';
    $('heroList').innerHTML = HEROES.map(h => '<div class="hc" data-h="' + h.id + '"><span>' + h.ic + '</span>' + esc(h.n) + '</div>').join('');
    selectHero(S.save ? S.save.cls : 'knight');
  }
  function selectHero(id) {
    S.pickId = id; const h = HERO[id];
    if (preview) GFX.dispose(preview); preview = GFX.mkHero(h.look, S.save ? S.save.wt : 2); preview.position.set(0, 500, 0); GFX.add(preview);
    [...$('heroList').children].forEach(c => c.classList.toggle('on', c.dataset.h === id));
    const bar = (n, v) => '<span>' + n + '</span><i><b style="width:' + Math.round(clamp(v, 0.06, 1) * 100) + '%"></b></i>';
    $('heroInfo').innerHTML = '<h2>' + h.ic + ' ' + esc(h.n) + '<small>' + esc(h.role) + '</small></h2><p>' + esc(h.d) + '</p><div class="bars">' + bar('Здоровье', h.hp / 200) + bar('Урон', (h.atk * h.basic.m / h.basic.cd) / 3.2) + bar('Защита', h.def / 0.32 + 0.05) + bar('Скорость', (h.spd - 4.6) / 3.6) + bar('Магия', h.mp / 145) + '</div><div class="abl">' + h.ab.map(a => '<div><span>' + a.ic + '</span><b>' + esc(a.n) + '</b>' + esc(a.d) + '</div>').join('') + '</div>';
    const cost = S.pickMode === 'change' && id !== S.save.cls ? 300 : 0;
    $('pickGo').textContent = S.pickMode === 'new' ? 'Играть за героя: ' + h.n : (cost ? 'Сменить за 300 💰' : 'Оставить как есть');
  }
  function confirmPick() {
    actx(); const id = S.pickId;
    if (S.pickMode === 'new') { S.save = newSave(id); markDirty(true); $('pick').classList.add('hidden'); startPlay(); return; }
    if (id !== S.save.cls) { if (S.save.gold < 300) { toast('Не хватает золота: нужно 300 💰'); SFX.err(); return; } S.save.gold -= 300; S.save.cls = id; recalc(); buildMyModel(); setupButtons(); markDirty(true); SFX.buy(); toast('Теперь ты — ' + HERO[id].n + '!'); }
    $('pick').classList.add('hidden'); $('hud').classList.remove('hidden'); document.body.classList.remove('menu'); S.phase = 'play'; GFX.cam(ME.x, ME.y, ME.z, 0, true);
  }

  /* ---------- мой герой ---------- */
  function petB(kind) { const p = S.save && S.save.pet; if (!p || !PETS[p.k]) return 0; const P = PETS[p.k]; return (P.bonus === kind || (P.bonus === 'both' && (kind === 'gold' || kind === 'xp'))) ? P.v * p.l : 0; }
  function foodB(kind) { const f = S.save && S.save.fb; if (!f || Date.now() > f.u) return 0; return f.k === kind || (f.k === 'all' && kind !== 'regen' && kind !== 'spd') ? f.v : 0; }
  function hungerSt() { const f = S.save.food; return f >= 50 ? 1 : f <= 0 ? 3 : f < 20 ? 2 : 0; }
  function myFit() { const s = S.save; return { o: s.fit.o, h: s.fit.h, a: s.art, k: kwActive(s) }; }
  function eat(id) { const s = S.save, F = FOODS[id]; s.food = Math.min(100, s.food + F.sat); if (F.heal) healMe(ME.mhp * F.heal); if (F.buff) { s.fb = { k: F.buff[0], v: F.buff[1], u: Date.now() + F.buff[2] * 1000 }; } SFX.heal(); toast(F.ic + ' ' + F.n + ': ' + F.d); recalc(); }
  function recalc() { const s = S.save, hs = hungerSt(), A = ARTS[s.art], kon = kwActive(s); ME.kwOn = kon; ME.hst = hs; ME.mhp = Math.round(maxHp(s) * (kon ? 1.3 : 1)); ME.mmp = Math.round(maxMp(s) * (1 + petB('mp')) * (kon ? 1.3 : 1)); ME.pw = power(s) * (1 + petB('atk') + foodB('atk') + (A ? A.dmg : 0)) * (hs === 1 ? 1.05 : hs === 2 ? 0.9 : hs === 3 ? 0.8 : 1) * (kon ? 1.5 : 1); ME.def = Math.min(0.85, defense(s) + petB('def') + foodB('def') + (kon ? 0.15 : 0)); ME.hp = Math.min(ME.hp, ME.mhp); ME.mp = Math.min(ME.mp, ME.mmp); }
  function updPet(o, k, dt) {
    if (o.petK !== k) { if (o.petM) { GFX.dispose(o.petM); o.petM = null; } o.petK = k; if (k && PETS[k]) { const P = PETS[k], B = MOBS[P.base]; o.petM = GFX.mkMob(P.base, Object.assign({}, B, { s: P.s, c1: P.c1 || B.c1, c2: P.c2 || B.c2, boss: 0 })); GFX.add(o.petM); o.px = o.x; o.pz = o.z; o.prot = 0; o.pa = -1; } }
    const m = o.petM; if (!m) return;
    const tx = o.x - Math.sin(o.rot) * 1.5 + Math.cos(o.rot) * 1.0, tz = o.z - Math.cos(o.rot) * 1.5 - Math.sin(o.rot) * 1.0, ax = tx - o.px, az = tz - o.pz, d = Math.hypot(ax, az); let mv = 0;
    if (d > 14) { o.px = tx; o.pz = tz; } else if (d > 0.3) { const st = Math.min(d, (3 + d * 2.6) * dt); o.px += ax / d * st; o.pz += az / d * st; o.prot = lerpAng(o.prot, Math.atan2(ax, az), Math.min(1, dt * 10)); mv = 1; }
    m.position.set(o.px, terrainH(o.px, o.pz), o.pz); m.rotation.y = o.prot; m.visible = !o.inv && !o.dead; if (o.pa >= 0) { o.pa += dt / 0.4; if (o.pa >= 1) o.pa = -1; }
    GFX.animMob(m, { t: S.time + 5, mv, atk: o.pa, cast: -1, dead: false });
  }
  function dropPet(o) { if (o.petM) { GFX.dispose(o.petM); o.petM = null; } o.petK = undefined; }
  /* ---------- квами ---------- */
  function kwState() { const s = S.save, k = s.kw, now = Date.now(); if (s.lv < KW_LV) return 'lock'; if (k.a > now) return 'on'; if (k.h) return 'hungry'; if (k.c > now) return 'cd'; return 'ready'; }
  function useKwami() {
    if (!ME || ME.dead || S.phase !== 'play') return; const s = S.save, st = kwState(), K = KWAMI[s.cls];
    if (st === 'lock') { toast('Квами пробудится, когда герой достигнет ' + KW_LV + ' уровня'); return; }
    if (st === 'on') { toast(K.n + ' с тобой ещё ' + Math.ceil((s.kw.a - Date.now()) / 60000) + ' мин.'); return; }
    if (st === 'hungry') { toast(K.n + ' проголодался. Покорми его едой из рюкзака'); openPanel('bag'); return; }
    if (st === 'cd') { toast(K.n + ' отдыхает ещё ' + Math.ceil((s.kw.c - Date.now()) / 1000) + ' с'); return; }
    const now = Date.now(); s.kw.a = now + KW_DUR * 1000; s.kw.c = s.kw.a + KW_CD * 1000; s.kw.h = 1;
    recalc(); ME.hp = ME.mhp; ME.mp = ME.mmp; buildMyModel(); ME.cast = 0;
    GFX.pillar(ME.x, ME.y, ME.z, K.col, 16, 2); GFX.ringBurst(ME.x, ME.y + 0.3, ME.z, K.col, 50, 8); GFX.burst(ME.x, ME.y + 1.2, ME.z, K.col, 70, 9, 0.8, 1.1); GFX.shake(0.6); SFX.lvl(); SFX.boom();
    banner(K.n + ', превращение!', 'Ты сильнее на 10 минут'); markDirty(true);
  }
  function updKw(o, cls, show, on, dt) {
    if (!show || !KWAMI[cls]) { if (o.kwM) { GFX.dispose(o.kwM); o.kwM = null; } return; }
    if (!o.kwM || o.kwC !== cls) { if (o.kwM) GFX.dispose(o.kwM); o.kwM = GFX.mkKwami(KWAMI[cls]); o.kwC = cls; GFX.add(o.kwM); }
    const t = S.time * (on ? 3.2 : 1.1) + (o === ME ? 0 : 2), r = on ? 1.15 : 0.85, m = o.kwM, x = o.x + Math.cos(t) * r, z = o.z + Math.sin(t) * r * 0.7 - 0.3, y = terrainH(o.x, o.z) + (o.th || 2.5) * 0.78 + Math.sin(S.time * 2.6) * 0.14;
    m.position.set(x, y, z); m.rotation.y = on ? t + 1.6 : lerpAng(m.rotation.y, o.rot || 0, Math.min(1, dt * 4)); m.visible = !o.inv && !o.dead; m.scale.setScalar(on ? 1.25 : 1);
    if (on && Math.random() < dt * 14) { const c = KWAMI[cls].col; GFX.part(o.x + (Math.random() - 0.5) * 1.2, terrainH(o.x, o.z) + 0.2 + Math.random() * 2.2, o.z + (Math.random() - 0.5) * 1.2, 0, 1.4, 0, c, 0.22, 0.8, 0); }
  }
  /* ---------- сюжет ---------- */
  const DIRS = ['↑', '↗', '→', '↘', '↓', '↙', '←', '↖'];
  function storyStep() { return S.save ? STORY[S.save.story] || null : null; }
  function storyTarget() {
    const st = storyStep(); if (!st) return null;
    if (st.t === 'talk') return { x: 0, z: -12 };
    if (st.t === 'visit') { const v = VIL[st.v]; return { x: v.x, z: v.z }; }
    let b = null, bd = 1e9; for (const m of mobs) if (m.k === st.k) { const d = Math.hypot(m.hx - ME.x, m.hz - ME.z) + (m.st === 3 ? 400 : 0); if (d < bd) { bd = d; b = m; } }
    return b ? { x: b.hx, z: b.hz } : null;
  }
  let cardT = null;
  function storyCard(title, text, ms) { const c = $('scard'); c.innerHTML = '<b>' + esc(title) + '</b>' + esc(text); c.classList.add('on'); clearTimeout(cardT); cardT = setTimeout(() => c.classList.remove('on'), ms || 11000); }
  function storyAdvance() {
    const s = S.save, i = s.story, st = STORY[i]; if (!st) return; const r = storyReward(i); if (i >= 28) { r.xp = Math.max(r.xp, xpNeed(s.lv)); r.gold = Math.max(r.gold, Math.round(mobGold('wolf', s.lv) * 12)); } s.story++; s.sk = 0; s.gold += r.gold; SFX.lvl();
    toast('Сюжет: +' + fmt(r.gold) + ' 💰 и +' + fmt(r.xp) + ' опыта'); GFX.pillar(ME.x, ME.y, ME.z, 0xffe06a, 8, 1.2);
    if (st.key) { s.key = 1; toast('🗝️ Получен Ключ снов! Врата тёмных снов теперь откроются'); }
    const nx = STORY[s.story];
    if (st.done) storyCard(st.ch, st.done + (nx ? ' Дальше: ' + nx.o + '.' : ''), 14000); else if (nx) storyCard(nx.ch, nx.o + '.', 8000);
    if (!nx) banner('Легенда завершена!', 'Ты спас все миры');
    gainXp(r.xp); markDirty(true);
    // босс сюжета уже побеждён несколько минут назад (например, заодно с его слугами) — засчитываем, не заставляя ждать возрождения
    if (nx && nx.t === 'boss' && bossSeen[nx.k] && Date.now() - bossSeen[nx.k] < 600000) { delete bossSeen[nx.k]; setTimeout(() => { if (S.phase === 'play' && storyStep() === nx) { toast('Ты уже победил этого босса — засчитано'); const ak = ART_OF[nx.k]; if (ak && !S.save.arts[ak]) giveArt(ak, ME.x, ME.y + 3, ME.z); storyAdvance(); } }, 3500); }
  }
  function giveArt(id, x, y, z) { const s = S.save, A = ARTS[id]; if (!A || s.arts[id]) return; s.arts[id] = 1; floatText(x, y, z, A.ic + ' ' + A.n, '#ffb0ff', true); banner('Найден артефакт!', A.n); storyCard('Магический артефакт', A.n + ': ' + A.d + '. Открой рюкзак 🎒 и возьми его в руки.', 12000); SFX.lvl(); GFX.pillar(x, y - 5, z, A.col, 8, 1.4); markDirty(true); }
  function addItem(id, x, y, z) { const s = S.save; s.inv[id] = (s.inv[id] || 0) + 1; floatText(x, y, z, ITEMS[id].ic + ' ' + ITEMS[id].n, '#7dffb0'); }
  function buildMyModel() {
    if (ME.model) GFX.dispose(ME.model); if (ME.tag) GFX.dispose(ME.tag);
    const h = HERO[S.save.cls], lk = lookFor(S.save.cls, myFit()); ME.model = GFX.mkHero(lk, S.save.wt); GFX.ghost(ME.model, 0x5ab0e8); GFX.add(ME.model); ME.th = 2.55 * (lk.h || 1) + (lk.hover || 0) + (lk.hat === 'wizard' ? 0.35 : 0);
    ME.tag = GFX.mkTag(Store.login, '#9fe8ff'); GFX.add(ME.tag);
  }
  function setupButtons() {
    const h = HERO[S.save.cls];
    $('bAtk').firstChild.textContent = h.basic.t === 'proj' ? (h.basic.arrow ? '🏹' : '✨') : '⚔️';
    h.ab.forEach((a, i) => { const b = $('bA' + (i + 1)); b.innerHTML = a.ic + '<small></small>'; });
    const rn = RUNES[S.save.rune]; $('bA4').classList.toggle('hidden', !rn); if (rn) $('bA4').innerHTML = rn.ic + '<small></small>';
    { const r2 = RUNES[S.save.rune2]; $('bG').innerHTML = (r2 ? r2.ic : '📖') + '<small></small>'; }
    $('bU').innerHTML = h.ult.ic + '<small></small>'; { const pt = S.save.pet && PETS[S.save.pet.k]; $('bPet').classList.toggle('hidden', !pt); if (pt) $('bPet').innerHTML = pt.sup.ic + '<small></small>'; }
    $('portI').textContent = h.ic; $('meN').textContent = Store.login;
  }
  async function startPlay() {
    const s = S.save; document.body.classList.remove('menu'); $('pick').classList.add('hidden'); $('hud').classList.remove('hidden');
    if (preview) { GFX.dispose(preview); preview = null; }
    ME = { artN: 0, hst: 0, kwOn: false, id: Net.id, x: 0, z: 6, y: 0, rot: Math.PI, vx: 0, vz: 0, hp: 1e9, mp: 1e9, dead: false, respT: 0, cds: [0, 0, 0, 0, 0, 0, 0, 0], potCd: 0, atk: -1, cast: -1, atkDur: 0.3, buffs: [], atkM: 1, defA: 0, inv: false, slowT: 0, slowM: 1, stunT: 0, stoneT: 0, stoneImm: 0, silT: 0, dots: [], hurtT: -9, faceT: 0, dash: null, kx: 0, kz: 0, mv: 0, model: null, tag: null, th: 2.5 };
    { const v = VIL[s.home] || VILLAGES[0]; ME.x = v.x; ME.z = v.z + (v.b ? 3 : 6); }
    recalc(); ME.hp = ME.mhp; ME.mp = ME.mmp; buildMyModel(); setupButtons(); if (!s.q) s.q = newQuest(s.lv, Math.random);
    S.phase = 'play'; GFX.cam(ME.x, terrainH(ME.x, ME.z), ME.z, 0, true); musStart();
    { const st = storyStep(); if (st) setTimeout(() => storyCard(st.ch, st.o + '. Жёлтая метка на карте покажет, куда идти.', 12000), 1800); }
    if (!TOUCH) { $('kb').classList.remove('hidden'); setTimeout(() => $('kb').classList.add('hidden'), 22000); $('joy').classList.add('hidden'); }
    if (!S.net) { S.net = true; Net.onState = onState; Net.onEvent = onEvent; const ok = await Net.start(); if (!ok) toast('Нет связи с сервером мира — пока играешь один'); }
  }
  function gainXp(n) {
    const s = S.save; s.xp += n; let up = false;
    while (s.xp >= xpNeed(s.lv)) { s.xp -= xpNeed(s.lv); s.lv++; up = true; }
    if (up) { recalc(); ME.hp = ME.mhp; ME.mp = ME.mmp; SFX.lvl(); GFX.pillar(ME.x, ME.y, ME.z, 0xffe06a, 10, 1.3); GFX.burst(ME.x, ME.y + 1, ME.z, 0xffe06a, 40, 7, 0.6, 1); banner('Уровень ' + s.lv + '!', 'Здоровье и сила выросли'); markDirty(true); }
  }
  function healMe(v) { if (ME.dead || v <= 0) return; const b = ME.hp; ME.hp = Math.min(ME.mhp, ME.hp + v); if (ME.hp - b >= 1) floatText(ME.x, ME.y + 2.6, ME.z, '+' + Math.round(ME.hp - b), '#7dff8a'); }
  function petrify(t) {
    if (ME.dead || S.rt < ME.stoneImm) return; ME.stoneT = t; ME.stoneImm = S.rt + t + 5; ME.stunT = Math.max(ME.stunT, t); ME.dash = null; ME.atk = ME.cast = -1;
    GFX.stone(ME.model, true); banner('Ты окаменел!', 'Камень спадёт через ' + t + ' секунды'); SFX.err(); GFX.burst(ME.x, ME.y + 1.2, ME.z, 0x9a9a94, 26, 5, 0.5, 0.8);
  }
  function hurtMe(dmg, src) {
    if (!ME || ME.dead) return; if (src.pvp && inSafe(ME)) return;
    dmg = dmg * (1 - Math.min(0.85, ME.def + ME.defA)); if (src.pvp) dmg *= 0.6; if (ME.stoneT > 0) dmg *= 0.5; dmg = Math.max(1, Math.round(dmg));
    if (src.fx === 'p') petrify(3); else if (src.fx === 's' && ME.silT <= 0) { ME.silT = 4; toast('Порча! Заклинания недоступны 4 секунды'); SFX.err(); }
    ME.hp -= dmg; ME.hurtT = S.time; floatText(ME.x, ME.y + 2.4, ME.z, '-' + dmg, '#ff6a7a');
    if (!src.dot) { GFX.shake(0.3); SFX.hurt(); GFX.burst(ME.x, ME.y + 1.2, ME.z, 0xff4050, 8, 4, 0.4, 0.4); }
    const ab = src.ab;
    if (ab && src.pvp && !src.dot) {
      if (ab.stun) ME.stunT = Math.max(ME.stunT, ab.stun * 0.6); if (ab.slow) { ME.slowT = ab.slow[1]; ME.slowM = ab.slow[0]; }
      if (ab.dot) ME.dots.push({ dps: ab.dot[0] * src.pw, t: ab.dot[1], acc: 0, by: src.by });
      if (ab.kb && src.fx != null) { const ax = ME.x - src.fx, az = ME.z - src.fz, l = Math.hypot(ax, az) || 1; ME.kx += ax / l * ab.kb * 1.6; ME.kz += az / l * ab.kb * 1.6; }
    }
    if (src.by) Net.ev(['ph', ME.id, src.by, dmg]);
    if (ME.hp <= 0) die(src);
  }
  function die(src) {
    const s = S.save; ME.dead = true; ME.hp = 0; ME.respT = 5; ME.buffs = []; ME.dots = []; ME.dash = null; ME.silT = 0; if (ME.stoneT > 0) { ME.stoneT = 0; GFX.stone(ME.model, false); } ME.stunT = 0; SFX.die(); GFX.burst(ME.x, ME.y + 1, ME.z, 0xff4050, 30, 6, 0.6, 0.9);
    if (src.by) { const g = s.gold; s.gold = 0; Net.ev(['pk', ME.id, src.by, Math.floor(g / 2), Store.login]); const o = others.get(src.by); toast('Тебя победил игрок ' + (o ? o.name : '') + '. Всё золото потеряно: ' + fmt(g) + ' 💰'); }
    else { const g = s.gold; s.gold = 0; toast('Ты пал в бою. Всё золото потеряно: ' + fmt(g) + ' 💰. Трофеи остались при тебе'); }
    $('dead').classList.remove('hidden'); markDirty(true);
  }
  function respawn() { const v = VIL[S.save.home] || VILLAGES[0]; ME.dead = false; ME.x = v.x; ME.z = v.z + (v.b ? 3 : 6); ME.vx = ME.vz = ME.kx = ME.kz = 0; ME.hp = ME.mhp; ME.mp = ME.mmp; ME.hurtT = -9; $('dead').classList.add('hidden'); GFX.cam(ME.x, terrainH(ME.x, ME.z), ME.z, 0, true); GFX.pillar(ME.x, terrainH(ME.x, ME.z), ME.z, 0x9fe8ff, 8, 1); }
  function usePotion() {
    const s = S.save; if (!ME || ME.dead || ME.potCd > 0) return; if (s.pot < 1) { toast('Зелья кончились — купи у алхимика в деревне'); SFX.err(); return; }
    if (ME.hp >= ME.mhp && ME.mp >= ME.mmp) return; s.pot--; ME.potCd = 6; healMe(ME.mhp * 0.4); ME.mp = Math.min(ME.mmp, ME.mp + ME.mmp * 0.35); SFX.heal(); GFX.burst(ME.x, ME.y + 1.2, ME.z, 0xff6a9a, 16, 3, 0.45, 0.7, -2); markDirty();
  }

  /* ---------- бой ---------- */
  function pvpOk(p) { return !!(p && p.pvp && S.save.pvp && !p.dead && !inSafe(ME) && !inSafe(p)); }
  function abRange(ab) { return ab.t === 'aoe' ? (ab.at === 'self' ? ab.rad * 0.8 : ab.dist) : ab.t === 'dash' ? ab.dist : (ab.t === 'buff' || ab.t === 'recall') ? 0 : ab.rg; }
  function aim(range, useMouse) {
    if (useMouse) { const g = GFX.pickGround(mouse.x, mouse.y, ME.y + 1); if (g) { const ax = g.x - ME.x, az = g.z - ME.z, l = Math.hypot(ax, az) || 1, d = Math.min(l, Math.max(range, 1)); return { dx: ax / l, dz: az / l, tx: ME.x + ax / l * d, tz: ME.z + az / l * d }; } }
    let best = null, bs = 1e9; const R = range + 2;
    const look = (x, z, r) => { const ax = x - ME.x, az = z - ME.z, d = Math.hypot(ax, az) - r; if (d > R) return; const sc = d + Math.abs(angDiff(Math.atan2(ax, az), ME.rot)) * 2.2; if (sc < bs) { bs = sc; best = { x, z }; } };
    for (const m of mobs) if (m.st !== 3 && m.model) look(m.x, m.z, m.rad);
    for (const p of others.values()) if (pvpOk(p) && !p.inv) look(p.x, p.z, 0.4);
    if (best) { const ax = best.x - ME.x, az = best.z - ME.z, l = Math.hypot(ax, az) || 1, d = Math.min(l, Math.max(range, 1)); return { dx: ax / l, dz: az / l, tx: ME.x + ax / l * d, tz: ME.z + az / l * d }; }
    const dx = Math.sin(ME.rot), dz = Math.cos(ME.rot), d = Math.min(Math.max(range, 1), 6); return { dx, dz, tx: ME.x + dx * d, tz: ME.z + dz * d };
  }
  function tryCast(idx, useMouse) {
    if (!ME || S.phase !== 'play' || ME.dead || ME.stunT > 0 || S.panel || ME.dash) return;
    const s = S.save, h = HERO[s.cls], pt = s.pet && PETS[s.pet.k] ? s.pet : null;
    if (idx === 7 && !s.grim) { toast('Вторую ячейку заклинаний даёт Гримуар колдуна. Он спрятан в его башне в Тёмном царстве'); return; }
    if (idx === 7 && !RUNES[s.rune2]) { toast('Ячейка гримуара пуста. Выбери заклинание у Духа колдуна в его башне'); return; }
    if (idx && idx !== 6 && ME.silT > 0) { toast('Порча: заклинания вернутся через ' + Math.ceil(ME.silT) + ' с'); return; }
    if (idx === 6 && !pt) { toast('Сначала заведи питомца у зверолова в Тихой Гавани'); return; }
    if (idx === 5 && s.lv < ULT_LV) { toast('Суперспособность откроется на ' + ULT_LV + ' уровне'); SFX.err(); return; }
    const ab = idx === 7 ? RUNES[s.rune2] : idx === 6 ? PETS[pt.k].sup : idx === 5 ? h.ult : idx === 4 ? RUNES[s.rune] : idx ? h.ab[idx - 1] : h.basic, lvl = idx === 6 ? pt.l : idx === 5 ? 1 + Math.floor(s.lv / 5) : idx === 7 ? (s.runes[s.rune2] || 0) : idx === 4 ? (s.runes[s.rune] || 0) : idx ? s.ab[idx - 1] : 1;
    if (idx === 4 && !ab) { toast('Руну можно изучить у чародейки в Тихой Гавани'); return; }
    if (idx && lvl < 1) { toast('«' + ab.n + '» ещё не открыта — загляни к наставнику в деревне'); SFX.err(); return; }
    const kon = !!ME.kwOn && idx !== 6; const ab0 = ab;
    const cost = ab.mpP ? Math.round(ME.mmp * ab.mpP) : (ab.mp || 0);
    if (ME.cds[idx] > 0) { if (idx >= 5) toast((idx === 5 ? 'Суперспособность' : idx === 7 ? '«' + ab.n + '»' : 'Сила питомца') + ' будет готова через ' + Math.ceil(ME.cds[idx]) + ' с'); return; } if (idx && ME.mp < cost) { toast(idx === 5 ? 'Нужна половина маны' : 'Не хватает маны'); return; }
    const a = aim(abRange(kon ? kwAb(ab0) : ab0), useMouse);
    ME.cds[idx] = ab.cd * (kon ? 0.7 : 1); if (idx) ME.mp -= cost; ME.rot = Math.atan2(a.dx, a.dz); ME.faceT = 0.4;
    if (idx === 5) { banner(ab.ic + ' ' + ab.n + '!', 'Суперспособность'); GFX.shake(0.5); } else if (idx === 6) toast(ab.ic + ' ' + PETS[pt.k].n + ': ' + ab.n + '!');
    if (idx >= 5 || ab.t === 'buff' || ab.t === 'aoe' || (idx && ab.t === 'proj')) ME.cast = 0; else { ME.atk = 0; ME.atkDur = Math.min(0.45, Math.max(0.24, ab.cd * 0.75)); }
    if (!ab.inv) for (const b of ME.buffs) if (b.inv) b.t = 0;
    const pw = ME.pw * ME.atkM;
    const ck = idx === 7 ? '@' + s.rune2 : idx === 6 ? '#' + pt.k : idx === 5 ? '!' + s.cls : idx === 4 ? '@' + s.rune : s.cls;
    Net.ev(['c', ME.id, ck, idx, lvl, r1(ME.x), r1(ME.z), r2(a.dx), r2(a.dz), r1(a.tx), r1(a.tz), Math.round(pw), kon ? 1 : 0]);
    doCast({ id: ME.id, local: true, pw, kw: kon }, ck, idx, lvl, ME.x, ME.z, a.dx, a.dz, a.tx, a.tz);
  }
  function inArea(cx, cz, dx, dz, arc, rad, x, z, r) { const ax = x - cx, az = z - cz, d = Math.hypot(ax, az); if (d > rad + r) return false; if (arc >= 3 || d < 1.3) return true; return Math.abs(angDiff(Math.atan2(ax, az), Math.atan2(dx, dz))) <= arc + 0.15; }
  function hitMob(m, c, mult, ab, fx, fz) {
    let dmg = c.pw * mult * (0.9 + Math.random() * 0.2); const crit = Math.random() < 0.12; if (crit) dmg *= 1.8; dmg = Math.max(1, Math.round(dmg));
    const y = terrainH(m.x, m.z) + m.th * 0.6; floatText(m.x, y + 0.8, m.z, (crit ? '💥' : '') + dmg, crit ? '#ffd24a' : '#fff', crit); GFX.burst(m.x, y, m.z, EL[ab.el] || 0xffffff, crit ? 14 : 7, 5, 0.4, 0.35); SFX.hit(); m.flash = 0.15;
    const e = [ab.stun || 0, ab.slow ? ab.slow[0] : 0, ab.slow ? ab.slow[1] : 0, ab.dot ? Math.round(ab.dot[0] * c.pw) : 0, ab.dot ? ab.dot[1] : 0, ab.kb || 0, r1(fx), r1(fz)];
    const A = c.local ? ARTS[S.save.art] : null;
    if (A) { if (A.slow && !e[1]) { e[1] = A.slow[0]; e[2] = A.slow[1]; } if (A.dot && !e[3]) { e[3] = Math.round(A.dot[0] * c.pw); e[4] = A.dot[1]; } if (A.stunN && ++ME.artN % A.stunN === 0) { e[0] = Math.max(e[0], 1); floatText(m.x, y + 1.6, m.z, '💫', '#ffe06a'); } if (A.leech) healMe(dmg * A.leech); GFX.burst(m.x, y, m.z, A.col, 5, 4, 0.35, 0.3); }
    if (isHost) mobHit(m, dmg, ME.id, e); else { Net.ev(['mh', ME.id, m.id, dmg].concat(e)); m.hp = Math.max(1, m.hp - dmg); }
    return dmg;
  }
  function hitArea(c, cx, cz, rad, dx, dz, arc, mult, ab) {
    if (c.local) {
      let tot = 0; for (const m of mobs) if (m.st !== 3 && m.model && inArea(cx, cz, dx, dz, arc, rad, m.x, m.z, m.rad)) tot += hitMob(m, c, mult, ab, cx, cz);
      if (ab.leech && tot > 0) healMe(tot * ab.leech);
    } else if (c.mob) { if (!ME.dead && inArea(cx, cz, dx, dz, arc, rad, ME.x, ME.z, 0.5)) hurtMe(c.dmg, { mob: 1, fx: c.fx }); }
    else if (pvpOk(others.get(c.id)) && inArea(cx, cz, dx, dz, arc, rad, ME.x, ME.z, 0.5)) hurtMe(c.pw * mult * (0.9 + Math.random() * 0.2), { pvp: 1, by: c.id, ab, pw: c.pw, fx: cx, fz: cz });
  }
  function boomFx(x, z, rad, hex) { const y = terrainH(x, z); GFX.ring(x, z, rad, hex, 0.45); GFX.ringBurst(x, y + 0.4, z, hex, 18, rad); GFX.burst(x, y + 0.8, z, hex, 22, rad * 1.6, 0.6, 0.6); }
  function aoeHit(c, cx, cz, rad, ab, mult) { boomFx(cx, cz, rad, EL[ab.el] || 0xffffff); if (rad > 4 || ab.expl) { SFX.boom(); if (Math.hypot(cx - ME.x, cz - ME.z) < 16) GFX.shake(0.25); } hitArea(c, cx, cz, rad, 0, 0, 9, mult, ab); }
  function spawnProj(c, x, z, dx, dz, ab, mult, hex) {
    const mesh = GFX.mkProj(ab.el, { arrow: ab.arrow, rad: ab.rad, hex }); mesh.rotation.y = Math.atan2(dx, dz);
    projs.push({ c, x, z, dx, dz, sp: ab.sp, left: ab.rg, rad: ab.rad || 0.6, ab, mult, hit: new Set(), mesh, hex: hex || EL[ab.el] || 0xffffff });
  }
  function doCast(c, cls, idx, lvl, x, z, dx, dz, tx, tz) {
    const c0 = String(cls)[0], cn = String(cls).slice(1);
    let ab = c0 === '$' ? GRIM : c0 === '@' ? RUNES[cn] : c0 === '#' ? (PETS[cn] && PETS[cn].sup) : c0 === '!' ? (HERO[cn] && HERO[cn].ult) : HERO[cls] ? (idx ? HERO[cls].ab[idx - 1] : HERO[cls].basic) : null; if (!ab) return;
    if (c.kw && !ab.pet && ab.t !== 'recall') ab = kwAb(ab);
    if (ab.ult || ab.pet) { const yy = terrainH(x, z), cc = EL[ab.el] || 0xffffff; GFX.pillar(x, yy, z, cc, ab.ult ? 14 : 8, ab.ult ? 1.6 : 1.1); GFX.ringBurst(x, yy + 0.3, z, cc, ab.ult ? 40 : 22, ab.ult ? 7 : 4); GFX.burst(x, yy + 1.2, z, cc, ab.ult ? 50 : 24, 8, 0.7, 0.9); if (Math.hypot(x - ME.x, z - ME.z) < 40) SFX.boom(); }
    if (ab.t === 'recall') { GFX.pillar(x, terrainH(x, z), z, 0x9fe8ff, 9, 1); if (c.local) { const v = VIL[S.save.home] || VILLAGES[0]; ME.x = v.x; ME.z = v.z + (v.b ? 3 : 6); ME.vx = ME.vz = 0; GFX.cam(ME.x, terrainH(ME.x, ME.z), ME.z, 0, true); GFX.pillar(ME.x, terrainH(ME.x, ME.z), ME.z, 0x9fe8ff, 9, 1); SFX.cast(); toast('Ты вернулся в деревню: ' + v.n); } return; }
    const mult = (ab.m || 0) * (idx ? abMult(lvl) : 1), col = EL[ab.el] || 0xffffff, y = terrainH(x, z), near = Math.hypot(x - ME.x, z - ME.z) < 40;
    if (ab.t === 'melee') {
      GFX.slash(x, y + 1.1, z, Math.atan2(dx, dz), ab.rg, ab.arc, col); if (near) SFX.swing();
      if (ab.cone) for (let i = 0; i < 26; i++) { const a = Math.atan2(dx, dz) + (Math.random() - 0.5) * ab.arc * 2, sp = ab.rg * (1.4 + Math.random() * 1.2); GFX.part(x + dx * 0.6, y + 1.3, z + dz * 0.6, Math.sin(a) * sp, 0.6, Math.cos(a) * sp, Math.random() < 0.3 ? 0xffe06a : col, 0.7, 0.5, -1); }
      hitArea(c, x, z, ab.rg, dx, dz, ab.arc, mult, ab);
    } else if (ab.t === 'proj') {
      const n = ab.cnt || 1, a0 = Math.atan2(dx, dz); if (near) (idx ? SFX.cast : SFX.swing)();
      for (let i = 0; i < n; i++) { const a = a0 + (n > 1 ? (i / (n - 1) - 0.5) * ab.spr : 0); spawnProj(c, x + Math.sin(a) * 0.8, z + Math.cos(a) * 0.8, Math.sin(a), Math.cos(a), ab, mult); }
    } else if (ab.t === 'aoe') {
      let cx = x, cz = z; if (ab.at === 'ahead') { const l = Math.hypot(tx - x, tz - z), d = Math.min(l, ab.dist) || ab.dist; cx = x + dx * d; cz = z + dz * d; }
      if (near) SFX.cast();
      if (ab.delay) { GFX.ring(cx, cz, ab.rad, col, ab.delay, true); if (ab.meteor) GFX.meteor(cx, cz, ab.rad, col, ab.delay); delayed.push({ t: ab.delay, c, cx, cz, rad: ab.rad, ab, mult }); }
      else aoeHit(c, cx, cz, ab.rad, ab, mult);
    } else if (ab.t === 'dash') {
      GFX.burst(x, y + 1, z, col, 16, 4, 0.5, 0.5); if (near) SFX.cast();
      if (c.local) ME.dash = { dx, dz, left: ab.dist, sp: ab.blink ? 400 : 34, ab, mult, c, hit: new Set() };
      else {
        const ex = x + dx * ab.dist, ez = z + dz * ab.dist;
        if (ab.land) delayed.push({ t: ab.dist / 34, c, cx: ex, cz: ez, rad: ab.land, ab, mult });
        else if (ab.m && pvpOk(others.get(c.id))) { const px = ME.x - x, pz = ME.z - z, t = clamp(px * dx + pz * dz, 0, ab.dist); if (Math.hypot(px - dx * t, pz - dz * t) < 1.7) hurtMe(c.pw * mult, { pvp: 1, by: c.id, ab, pw: c.pw, fx: x, fz: z }); }
      }
    } else if (ab.t === 'buff') {
      GFX.pillar(x, y, z, col, 6, 0.8); GFX.ringBurst(x, y + 0.3, z, col, 20, ab.rad || 2.5); if (near) SFX.cast(); const k = abMult(lvl);
      if (c.local) { ME.buffs = ME.buffs.filter(b => b.n !== ab.n); ME.buffs.push({ n: ab.n, t: ab.dur, atk: (ab.atk || 0) * k, def: ab.def || 0, spd: ab.spd || 0, regen: (ab.regen || 0) * k, inv: ab.inv }); if (ab.heal) { healMe(ab.heal * k * ME.mhp); SFX.heal(); } }
      else if (ab.rad && ab.heal && !ME.dead && Math.hypot(ME.x - x, ME.z - z) < ab.rad) { healMe(ab.heal * k * ME.mhp); SFX.heal(); if (ab.regen) ME.buffs.push({ n: ab.n + c.id, t: ab.dur, regen: ab.regen * k }); GFX.burst(ME.x, ME.y + 1, ME.z, 0x7dff8a, 14, 3, 0.45, 0.7, -2); }
    }
  }
  function updProjs(dt) {
    for (let i = projs.length - 1; i >= 0; i--) {
      const p = projs[i]; let y = 0, done = false; const sub = Math.max(1, Math.ceil(p.sp * dt / 1.1));
      for (let q = 0; q < sub && !done; q++) {
      const st = p.sp * dt / sub; p.x += p.dx * st; p.z += p.dz * st; p.left -= st; y = terrainH(p.x, p.z) + 1.15;
      p.mesh.position.set(p.x, y, p.z); if (!p.ab.arrow) GFX.part(p.x, y, p.z, 0, 0.3, 0, p.hex, p.rad * 0.9, 0.3, 0);
      done = p.left <= 0; let boom = false;
      if (p.c.local) { for (const m of mobs) { if (m.st === 3 || !m.model || p.hit.has(m.id)) continue; if (Math.hypot(m.x - p.x, m.z - p.z) < p.rad + m.rad) { p.hit.add(m.id); if (p.ab.expl) { boom = true; break; } const d = hitMob(m, p.c, p.mult, p.ab, p.x - p.dx, p.z - p.dz); if (p.ab.leech) healMe(d * p.ab.leech); if (!p.ab.pierce) { done = true; break; } } } }
      else if (!ME.dead && Math.hypot(ME.x - p.x, ME.z - p.z) < p.rad + 0.6 && !p.hit.has('me')) {
        if (p.c.mob) { p.hit.add('me'); hurtMe(p.c.dmg, { mob: 1 }); done = true; }
        else if (pvpOk(others.get(p.c.id))) { p.hit.add('me'); if (p.ab.expl) boom = true; else { hurtMe(p.c.pw * p.mult, { pvp: 1, by: p.c.id, ab: p.ab, pw: p.c.pw, fx: p.x - p.dx, fz: p.z - p.dz }); if (!p.ab.pierce) done = true; } }
      }
      if (p.ab.expl && (boom || p.left <= 0)) { aoeHit(p.c, p.x, p.z, p.ab.expl, p.ab, p.mult); done = true; }
      }
      if (done) { GFX.burst(p.x, y, p.z, p.hex, 6, 3, 0.35, 0.3); GFX.rmProj(p.mesh); projs.splice(i, 1); }
    }
    for (let i = delayed.length - 1; i >= 0; i--) { const d = delayed[i]; d.t -= dt; if (d.t <= 0) { delayed.splice(i, 1); aoeHit(d.c, d.cx, d.cz, d.rad, d.ab, d.mult); } }
  }

  /* ---------- мой герой: движение ---------- */
  function updMe(dt) {
    const s = S.save, h = HERO[s.cls], m = ME.model;
    for (let i = 0; i < ME.cds.length; i++) if (ME.cds[i] > 0) ME.cds[i] -= dt; if (ME.potCd > 0) ME.potCd -= dt;
    let atkM = 1, defA = 0, spdM = 1, regen = 0, inv = false;
    for (let i = ME.buffs.length - 1; i >= 0; i--) { const b = ME.buffs[i]; b.t -= dt; if (b.t <= 0) { ME.buffs.splice(i, 1); continue; } atkM += b.atk || 0; defA += b.def || 0; spdM += b.spd || 0; regen += b.regen || 0; if (b.inv) inv = true; }
    ME.atkM = atkM; ME.defA = defA; ME.inv = inv;
    if (ME.dead) { ME.respT -= S.rdt || dt; $('deadT').textContent = 'Возрождение в деревне через ' + Math.max(1, Math.ceil(ME.respT)) + '…'; if (ME.respT <= 0) respawn(); GFX.animHero(m, { t: S.time, mv: 0, atk: -1, cast: -1, dead: ME.dead }); ME.tag.visible = false; return; }
    ME.stunT = Math.max(0, ME.stunT - dt); ME.slowT = Math.max(0, ME.slowT - dt); ME.silT = Math.max(0, ME.silT - dt);
    if (ME.stoneT > 0) { ME.stoneT -= dt; if (ME.stoneT <= 0) { ME.stoneT = 0; GFX.stone(ME.model, false); GFX.burst(ME.x, ME.y + 1.2, ME.z, 0x9a9a94, 22, 5, 0.5, 0.7); toast('Камень спал'); } }
    if (ME.silT > 0 && Math.random() < dt * 8) GFX.part(ME.x + (Math.random() - 0.5), ME.y + 2.5, ME.z + (Math.random() - 0.5), 0, 0.5, 0, 0xb04aff, 0.3, 0.5, 0);
    for (let i = ME.dots.length - 1; i >= 0; i--) { const d = ME.dots[i]; d.t -= dt; d.acc += dt; if (d.acc >= 0.5) { d.acc -= 0.5; hurtMe(d.dps * 0.5, { dot: 1, pvp: 1, by: d.by }); if (ME.dead) return; } if (d.t <= 0) ME.dots.splice(i, 1); }
    const safe = inSafe(ME), calm = S.time - ME.hurtT > 5;
    s.food = Math.max(0, s.food - dt * (safe ? 0.02 : 0.055)); { const hs = hungerSt(); if (hs !== ME.hst) { if (hs === 2) toast('🍖 Ты проголодался: урон снижен. Поешь в таверне или из рюкзака'); else if (hs === 3) toast('🍖 Ты очень голоден: урон сильно снижен, здоровье само не восстанавливается'); recalc(); } }
    if (s.fb && Date.now() > s.fb.u) { s.fb = null; toast('Действие еды закончилось'); recalc(); }
    spdM += foodB('spd') + (ME.kwOn ? 0.15 : 0); regen += foodB('regen');
    if (ME.kwOn && !kwActive(s)) { recalc(); buildMyModel(); toast(KWAMI[s.cls].n + ' устал: превращение закончилось. Покорми его — после отдыха он снова поможет'); GFX.burst(ME.x, ME.y + 1.2, ME.z, KWAMI[s.cls].col, 30, 5, 0.5, 0.8); markDirty(true); }
    if (s.lv >= KW_LV && !s.kw.u) { s.kw.u = 1; storyCard('Квами пробудился!', 'Это ' + KWAMI[s.cls].n + ', дух твоего героя. Нажми на кнопку квами: на 10 минут ты станешь сильнее и изменишься. Потом квами отдыхает 5 минут, и его нужно покормить едой из рюкзака.', 16000); SFX.lvl(); markDirty(true); }
    ME.hp = Math.min(ME.mhp, ME.hp + ME.mhp * ((calm && ME.hst !== 3 ? (ME.hst === 1 ? 0.03 : 0.02) : 0) + regen + petB('regen') + (safe ? 0.08 : 0)) * dt); ME.mp = Math.min(ME.mmp, ME.mp + ME.mmp * (0.019 + 0.003 * s.st[2] + (safe ? 0.05 : 0)) * dt);
    let ix = joy.x + K.right - K.left, iz = joy.y + K.down - K.up; const l = Math.hypot(ix, iz); if (l > 1) { ix /= l; iz /= l; }
    if (ME.stunT > 0 || S.panel) { ix = 0; iz = 0; }
    const wet = isWater(ME.x, ME.z, -0.4), sp = h.spd * spdM * (ME.slowT > 0 ? ME.slowM : 1) * (wet ? 0.6 : 1);
    if (ME.dash) {
      const d = ME.dash; let left = Math.min(d.left, d.sp * dt); d.left -= left;
      while (left > 0) { const st = Math.min(1, left); ME.x += d.dx * st; ME.z += d.dz * st; left -= st; collideWorld(ME, 0.45); }
      GFX.part(ME.x, ME.y + 1, ME.z, 0, 0.5, 0, EL[d.ab.el] || 0xffffff, 0.9, 0.35, 0);
      if (d.ab.m && !d.ab.land) for (const mb of mobs) if (mb.st !== 3 && mb.model && !d.hit.has(mb.id) && Math.hypot(mb.x - ME.x, mb.z - ME.z) < 1.5 + mb.rad) { d.hit.add(mb.id); hitMob(mb, d.c, d.mult, d.ab, ME.x - d.dx, ME.z - d.dz); }
      if (d.left <= 0) { if (d.ab.land) aoeHit(d.c, ME.x, ME.z, d.ab.land, d.ab, d.mult); else GFX.burst(ME.x, ME.y + 1, ME.z, EL[d.ab.el] || 0xffffff, 14, 4, 0.5, 0.4); ME.dash = null; }
      ME.vx = ME.vz = 0;
    } else { const k = Math.min(1, dt * 14); ME.vx += (ix * sp - ME.vx) * k; ME.vz += (iz * sp - ME.vz) * k; ME.x += (ME.vx + ME.kx) * dt; ME.z += (ME.vz + ME.kz) * dt; }
    const kd = Math.max(0, 1 - dt * 6); ME.kx *= kd; ME.kz *= kd;
    collideWorld(ME, 0.45);
    const th = terrainH(ME.x, ME.z); ME.y = isWater(ME.x, ME.z) ? Math.max(th, WL - 0.85) : th;
    ME.mv = Math.min(1, Math.hypot(ME.vx, ME.vz) / Math.max(1, sp)); ME.faceT -= dt;
    if (l > 0.15 && ME.faceT <= 0 && !ME.dash) ME.rot = lerpAng(ME.rot, Math.atan2(ix, iz), Math.min(1, dt * 12));
    if (held.atk) tryCast(0, held.mouse);
    if (ME.atk >= 0) { ME.atk += dt / ME.atkDur; if (ME.atk >= 1) ME.atk = -1; } if (ME.cast >= 0) { ME.cast += dt / 0.45; if (ME.cast >= 1) ME.cast = -1; }
    m.position.set(ME.x, ME.y, ME.z); m.rotation.y = ME.rot; m.visible = !inv || (Math.floor(S.time * 12) % 2 === 0);
    if (ME.stoneT <= 0) GFX.animHero(m, { t: S.time, mv: ME.mv, atk: ME.atk, cast: ME.cast, dead: false, hit: clamp(1 - (S.time - ME.hurtT) / 0.25, 0, 1) });
    const pt = s.pet; updPet(ME, pt ? pt.k : null, dt); updKw(ME, s.cls, s.lv >= KW_LV, ME.kwOn, dt);
    if (pt && ME.petM) { ME.petT = (ME.petT || 1) - dt; if (ME.petT <= 0) { ME.petT = 0.5; let best = null, bd = 7; for (const mb of mobs) if (mb.st !== 3 && mb.model && (mb.st === 1 || mb.st === 2 || mb.hp < mb.mhp)) { const d = Math.hypot(mb.x - ME.px, mb.z - ME.pz) - mb.rad; if (d < bd) { bd = d; best = mb; } }
      if (best) { const P = PETS[pt.k]; ME.petT = 2.2; ME.pa = 0; ME.prot = Math.atan2(best.x - ME.px, best.z - ME.pz); GFX.part(ME.px, terrainH(ME.px, ME.pz) + 0.8, ME.pz, (best.x - ME.px) * 3, 1, (best.z - ME.pz) * 3, P.bonus === 'bite' || P.bite ? 0xff7a2a : 0xffffff, 0.8, 0.3, 0); hitMob(best, { pw: ME.pw * 0.18 * (1 + 0.12 * (pt.l - 1)) * (P.bite || 1) * (P.bonus === 'bite' ? 1.5 + P.v * pt.l : 1) }, 1, { el: P.bonus === 'bite' || P.bite ? 'fire' : 'phys' }, ME.px, ME.pz); } } }
    ME.tag.visible = true; ME.tag.position.set(ME.x, ME.y + ME.th, ME.z); GFX.setTag(ME.tag, Store.login + ' · ' + s.lv, ME.hp / ME.mhp);
    if (ME.stunT > 0 && Math.random() < 0.3) GFX.part(ME.x + (Math.random() - 0.5), ME.y + 2.4, ME.z + (Math.random() - 0.5), 0, 0.4, 0, 0xffe06a, 0.4, 0.4, 0);
  }

  /* ---------- другие игроки ---------- */
  function onState(o) {
    if (S.phase === 'load' || !HERO[o[8]]) return; const id = String(o[1]); let p = others.get(id);
    if (!p) { p = { id, x: +o[2], z: +o[3], rot: +o[4] || 0, model: null, tag: null, atk: -1, cast: -1, mv: 0 }; others.set(id, p); if (S.phase === 'play') toast('В мир вошёл ' + String(o[11] || 'игрок').slice(0, 16)); }
    p.tx = +o[2] || 0; p.tz = +o[3] || 0; p.trot = +o[4] || 0; p.hp = +o[5] || 0; p.mhp = +o[6] || 1; p.lv = +o[7] || 1;
    const fc = String(o[13] || '').slice(0, 40); if (p.cls !== o[8] || p.wt !== o[9] || p.fit !== fc) { p.cls = o[8]; p.wt = +o[9] || 0; p.fit = fc; p.rebuild = true; }
    p.pvp = !!(o[10] & 1); p.dead = !!(o[10] & 2); p.inv = !!(o[10] & 4); p.stone = !!(o[10] & 8); p.name = String(o[11] || 'Игрок').slice(0, 16); p.last = S.rt; p.petWant = PETS[o[12]] ? o[12] : null;
  }
  function dropOther(p) { if (p.model) GFX.dispose(p.model); if (p.tag) GFX.dispose(p.tag); if (p.kwM) GFX.dispose(p.kwM); dropPet(p); others.delete(p.id); }
  function updOthers(dt) {
    for (const p of others.values()) {
      if (S.rt - p.last > 7) { dropOther(p); continue; }
      const far = Math.hypot(p.tx - ME.x, p.tz - ME.z) > 90;
      if (far) { if (p.model) { GFX.dispose(p.model); GFX.dispose(p.tag); p.model = p.tag = null; } dropPet(p); p.x = p.tx; p.z = p.tz; continue; }
      if (!p.model || p.rebuild) { if (p.model) { GFX.dispose(p.model); GFX.dispose(p.tag); } const h = { look: lookFor(p.cls, parseFit(p.fit)) }; p.model = GFX.mkHero(h.look, p.wt); GFX.ghost(p.model, 0xe8a05a); GFX.add(p.model); p.tag = GFX.mkTag(p.name, '#fff'); GFX.add(p.tag); p.th = 2.55 * (h.look.h || 1) + (h.look.hover || 0); p.rebuild = false; }
      const ox = p.x, oz = p.z, k = Math.min(1, dt * 10); p.x += (p.tx - p.x) * k; p.z += (p.tz - p.z) * k; p.rot = lerpAng(p.rot, p.trot, k);
      const v = Math.hypot(p.x - ox, p.z - oz) / Math.max(dt, 0.001); p.mv = lerp(p.mv, Math.min(1, v / 5), 0.3);
      if (p.atk >= 0) { p.atk += dt / 0.32; if (p.atk >= 1) p.atk = -1; } if (p.cast >= 0) { p.cast += dt / 0.45; if (p.cast >= 1) p.cast = -1; }
      const y = isWater(p.x, p.z) ? Math.max(terrainH(p.x, p.z), WL - 0.85) : terrainH(p.x, p.z);
      p.model.position.set(p.x, y, p.z); p.model.rotation.y = p.rot; p.model.visible = !p.inv; if (!!p.model.userData.stone !== !!p.stone) GFX.stone(p.model, p.stone); if (!p.stone) GFX.animHero(p.model, { t: S.time + 3, mv: p.mv, atk: p.atk, cast: p.cast, dead: p.dead });
      updPet(p, p.petWant, dt); updKw(p, p.cls, p.lv >= KW_LV, !!p.fit && p.fit.split('|')[3] === '1', dt);
      p.tag.visible = !p.inv && !p.dead; p.tag.position.set(p.x, y + p.th, p.z); GFX.setTag(p.tag, (p.pvp ? '⚔ ' : '') + p.name + ' · ' + p.lv, p.hp / p.mhp, p.pvp && S.save.pvp ? '#ffb0a0' : '#bfe8ff');
    }
  }

  /* ---------- монстры ---------- */
  const MTH = { blob: 1.6, quad: 1.9, bug: 1.7, float: 2.7, brute: 3.1, dragon: 3.2, human: 2.6 };
  function initMobs() {
    for (const d of genMobs()) { const Kk = MOBS[d.k], hp = mobHp(d.k, d.l); mobs.push({ id: d.id, k: d.k, l: d.l, K: Kk, hx: d.hx, hz: d.hz, x: d.hx, z: d.hz, tx: d.hx, tz: d.hz, rot: (d.id * 1.7) % 6.28, trot: 0, hp, mhp: hp, st: 0, tgt: null, atkCd: 0, wind: 0, resp: 0, slowT: 0, slowM: 1, stunT: 0, dots: [], contrib: [], model: null, tag: null, anim: -1, mv: 0, wt: Math.random() * 4, wx: d.hx, wz: d.hz, snap: -9, n: 0, dieT: 0, flash: 0, near: false, rad: 0.55 * (Kk.s || 1) + (Kk.b === 'brute' || Kk.b === 'dragon' ? 0.3 : 0), th: (MTH[Kk.b] || 2) * (Kk.s || 1) }); }
  }
  function mobName(m) { return (m.K.boss ? '👑 ' : '') + m.K.n + ' · ' + m.l; }
  function mobHit(m, dmg, by, e) {
    if (m.st === 3) return; m.hp -= dmg; if (m.contrib.indexOf(by) < 0) m.contrib.push(by); if (!m.tgt || Math.random() < 0.35) m.tgt = by; if (m.st === 0 || m.st === 4) m.st = 1;
    if (e) { const bossK = m.K.boss ? 0.35 : 1; if (e[0]) m.stunT = Math.max(m.stunT, e[0] * bossK); if (e[1]) { m.slowM = m.K.boss ? Math.max(0.7, e[1]) : e[1]; m.slowT = e[2]; } if (e[3]) m.dots.push({ dps: e[3], t: e[4], acc: 0, by }); if (e[5] && !m.K.boss) { const ax = m.x - e[6], az = m.z - e[7], l = Math.hypot(ax, az) || 1; m.x += ax / l * e[5] * 0.35; m.z += az / l * e[5] * 0.35; } }
    if (m.hp <= 0) { m.hp = 0; m.st = 3; m.resp = m.K.boss ? 240 : 45; m.tgt = null; m.dots = []; const ev = ['md', ME.id, m.id, by, m.contrib.slice(0, 12)]; m.contrib = []; Net.ev(ev); onMobDead(ev); }
  }
  function onMobDead(o) {
    const m = mobs[o[2]]; if (!m) return; m.st = 3; m.hp = 0; m.dieT = 0.5; if (!isHost) m.snap = S.rt;
    const y = terrainH(m.x, m.z); if (m.model) { GFX.burst(m.x, y + 1, m.z, m.K.c1, m.K.boss ? 70 : 22, m.K.boss ? 10 : 5, 0.6, 0.8); if (m.K.boss) { SFX.boom(); GFX.shake(0.6); } }
    if (Array.isArray(o[4]) && o[4].indexOf(ME.id) >= 0 && S.save) {
      const s = S.save, xp = Math.round(mobXp(m.k, m.l) * (1 + petB('xp') + foodB('xp'))), g = Math.round(mobGold(m.k, m.l) * (0.85 + Math.random() * 0.3) * (1 + petB('gold') + foodB('gold')));
      if (m.K.drop && (m.K.boss || Math.random() < 0.24)) addItem(m.K.drop, m.x, y + 3.8, m.z); if (Math.random() < 0.035) addItem('coin', m.x, y + 4.5, m.z); if (Math.random() < (m.K.boss ? 0.4 : 0.006)) addItem('idol', m.x, y + 5.2, m.z);
      if (!s.pq.done && m.l >= 5 && s.pq.have < PETQ) { s.pq.have++; if (s.pq.have >= PETQ) toast('Задание зверолова выполнено! Загляни к ней в Тихой Гавани за питомцем'); }
      s.gold += g; s.kills++; floatText(m.x, y + 2.2, m.z, '+' + g + ' 💰', '#ffd24a'); floatText(m.x, y + 3, m.z, '+' + xp + ' опыта', '#b8a8ff'); SFX.coin(); GFX.burst(m.x, y + 1, m.z, 0xffd24a, 10, 4, 0.4, 0.7);
      if (m.k === 'warlock' && !s.wk) { s.wk = 1; storyCard('Печать спала', 'Колдун повержен, дверь его башни открыта. Зайди внутрь: там спрятан гримуар с ещё одной способностью.', 14000); }
      if (m.K.boss) { banner('Босс повержен!', m.K.n); const p = 2 + Math.floor(Math.random() * 3); s.pot = Math.min(20, s.pot + p); toast('Трофеи босса: +' + g + ' 💰 и ' + p + ' зелья'); }
      if (s.q && s.q.k === m.k) { s.q.have++; if (s.q.have >= s.q.need) { s.gold += s.q.gold; toast('Задание выполнено! +' + s.q.gold + ' 💰 и +' + s.q.xp + ' опыта'); SFX.lvl(); const qx = s.q.xp; s.q = newQuest(s.lv, Math.random); gainXp(qx); } }
      { const ak = ART_OF[m.k], sx = storyStep(); if (ak && !s.arts[ak] && (Math.random() < (m.K.leg ? 0.35 : 0.4) || (sx && sx.t === 'boss' && sx.k === m.k))) giveArt(ak, m.x, y + 5.6, m.z); }
      if (m.K.boss) bossSeen[m.k] = Date.now();
      const sst = storyStep(); if (sst && sst.k === m.k) { if (sst.t === 'boss') { delete bossSeen[m.k]; storyAdvance(); } else if (sst.t === 'kill' && ++s.sk >= sst.n) storyAdvance(); }
      gainXp(xp); markDirty(m.K.boss);
    }
  }
  function mobAttack(m, t) {
    m.atkCd = m.K.cd; m.n++; const dmg = Math.round(mobDmg(m.k, m.l) * (0.9 + Math.random() * 0.2)); let ev;
    if (m.K.boss && m.n % 3 === 0) {
      const sp = m.K.sp, evs = [], rage = m.hp < m.mhp * 0.5, Z = (x, z, r, k, tm, fx) => evs.push(['mz', ME.id, m.id, r1(x), r1(z), r, Math.round(dmg * k), tm, fx || 0]);
      const vol = n => { const b = Math.atan2(t.x - m.x, t.z - m.z); for (let i = 0; i < n; i++) { const a = b + (i - (n - 1) / 2) * 0.3; evs.push(['mp', ME.id, m.id, r1(m.x), r1(m.z), r2(Math.sin(a)), r2(Math.cos(a)), dmg]); } };
      const rain = n => { Z(t.x, t.z, 4.6, 1.4, 1.1); for (let i = 1; i < n; i++) { const a = Math.random() * 6.28, d = 4 + Math.random() * 6; Z(t.x + Math.cos(a) * d, t.z + Math.sin(a) * d, 4.2, 1.3, 1.1 + i * 0.22); } };
      if (sp === 'nova') Z(m.x, m.z, rage ? 10 : 8, 1.6, 1.5);
      else if (sp === 'volley') vol(rage ? 5 : 3);
      else if (sp === 'rain') rain(rage ? 5 : 3);
      else if (sp === 'tri') { const b = Math.atan2(t.x - m.x, t.z - m.z); for (let i = -1; i <= 1; i++) Z(m.x + Math.sin(b + i * 0.62) * 6.5, m.z + Math.cos(b + i * 0.62) * 6.5, 3.8, 1.45, 1.0 + (i + 1) * 0.18); if (rage) vol(3); if (m.n % 6 === 0) Z(m.x, m.z, 9, 1.5, 1.7); }
      else if (sp === 'gaze') { Z(t.x, t.z, 5.4, 0.7, 1.35, 'p'); vol(rage ? 5 : 3); if (rage) { const a = Math.random() * 6.28; Z(t.x + Math.cos(a) * 7, t.z + Math.sin(a) * 7, 4.6, 0.7, 1.9, 'p'); } }
      else if (sp === 'hex') { rain(rage ? 5 : 3); Z(t.x, t.z, 5, 0.9, 1.6, 's'); if (rage && m.n % 6 === 0) Z(m.x, m.z, 10, 1.6, 1.7); }
      else if (sp === 'arcane') { if (m.n % 6 === 0) { Z(m.x, m.z, 11, 1.7, 1.7); vol(7); } else { rain(rage ? 6 : 4); Z(t.x, t.z, 4.6, 0.9, 1.7, 's'); } if (rage && m.n % 2 === 0) { const a = Math.random() * 6.28; GFX.burst(m.x, terrainH(m.x, m.z) + 1.5, m.z, 0x4ad0ff, 30, 6, 0.5, 0.7); m.x = m.hx + Math.cos(a) * 7; m.z = m.hz + 2 + Math.sin(a) * 7; } }
      else if (sp === 'worlds') { const q = m.n % 12; if (q === 0) { Z(m.x, m.z, 13, 1.8, 1.9); vol(9); } else if (q === 3) { for (let i = 0; i < 6; i++) { const a = i * 1.047 + m.n; Z(m.x + Math.cos(a) * 9, m.z + Math.sin(a) * 9, 4.6, 1.4, 1.2 + i * 0.12); } Z(t.x, t.z, 5, 0.8, 1.6, 's'); } else if (q === 6) { rain(rage ? 8 : 5); Z(t.x, t.z, 5.4, 0.7, 1.5, 'p'); } else { rain(rage ? 5 : 3); vol(rage ? 7 : 5); } }
      else if (sp === 'void') { if (m.n % 6 === 0) { Z(m.x, m.z, 11, 1.7, 1.7); vol(7); } else rain(rage ? 6 : 4); }
      else { Z(t.x, t.z, 5.5, 1.5, 1.1); if (rage) Z(m.x, m.z, 7, 1.3, 1.6); }
      for (const e of evs) { Net.ev(e); onEvent(e, true); } return;
    }
    if (m.K.ranged) { const ax = t.x - m.x, az = t.z - m.z, l = Math.hypot(ax, az) || 1; ev = ['mp', ME.id, m.id, r1(m.x), r1(m.z), r2(ax / l), r2(az / l), dmg]; }
    else ev = ['ma', ME.id, m.id, t.id, dmg];
    Net.ev(ev); onEvent(ev, true);
  }
  function stepTo(m, tx, tz, sp, dt) { const ax = tx - m.x, az = tz - m.z, l = Math.hypot(ax, az); if (l < 0.05) { m.mv = 0; return true; } const st = Math.min(l, sp * dt); m.x += ax / l * st; m.z += az / l * st; m.rot = lerpAng(m.rot, Math.atan2(ax, az), Math.min(1, dt * 10)); m.mv = 1; return l <= st; }
  function updMobsHost(dt) {
    const pl = [{ id: ME.id, x: ME.x, z: ME.z, bad: ME.dead || ME.inv || inSafe(ME) }]; for (const p of others.values()) pl.push({ id: p.id, x: p.x, z: p.z, bad: p.dead || p.inv || inSafe(p) });
    const act = [];
    for (const m of mobs) {
      let nd = 1e9; for (const p of pl) { const d = Math.hypot(p.x - m.x, p.z - m.z); if (d < nd) nd = d; } m.near = nd < 66;
      if (m.st === 3) { m.resp -= dt; if (m.resp <= 0) { m.st = 0; m.hp = m.mhp; m.x = m.hx; m.z = m.hz; m.stunT = m.slowT = 0; m.dieT = 0; if (m.model) GFX.burst(m.x, terrainH(m.x, m.z) + 1, m.z, 0xffffff, 12, 3, 0.4, 0.5); } continue; }
      if (nd > 58) { if (m.hp < m.mhp || m.x !== m.hx) { m.x = m.hx; m.z = m.hz; m.hp = m.mhp; m.st = 0; m.tgt = null; m.contrib = []; } m.mv = 0; continue; }
      act.push(m); m.atkCd -= dt; m.slowT -= dt; m.mv = 0;
      for (let i = m.dots.length - 1; i >= 0; i--) { const d = m.dots[i]; d.t -= dt; d.acc += dt; if (d.acc >= 0.5) { d.acc -= 0.5; mobHit(m, Math.max(1, Math.round(d.dps * 0.5)), d.by, null); if (m.st === 3) break; } if (d.t <= 0) m.dots.splice(i, 1); }
      if (m.st === 3) continue;
      if (m.stunT > 0) { m.stunT -= dt; continue; }
      const sp = m.K.spd * (m.slowT > 0 ? m.slowM : 1), home = Math.hypot(m.x - m.hx, m.z - m.hz);
      let t = m.tgt ? pl.find(p => p.id === m.tgt) : null; if (t && (t.bad || Math.hypot(t.x - m.x, t.z - m.z) > 40)) t = null;
      if (!t && m.st !== 4) { let bd = m.K.ar; for (const p of pl) { if (p.bad) continue; const d = Math.hypot(p.x - m.x, p.z - m.z); if (d < bd) { bd = d; t = p; } } }
      if (home > (m.K.boss ? 40 : 32)) { m.st = 4; t = null; }
      m.tgt = t ? t.id : null;
      if (m.st === 4) { m.hp = Math.min(m.mhp, m.hp + m.mhp * 0.4 * dt); if (stepTo(m, m.hx, m.hz, sp * 1.6, dt)) { m.st = 0; m.hp = m.mhp; m.contrib = []; } }
      else if (!t) { if (m.st !== 0) { m.st = home > 8 ? 4 : 0; } else { m.wt -= dt; if (m.wt <= 0) { m.wt = 2 + Math.random() * 4; const a = Math.random() * 6.283, d = Math.random() * 5; m.wx = m.hx + Math.cos(a) * d; m.wz = m.hz + Math.sin(a) * d; } stepTo(m, m.wx, m.wz, sp * 0.35, dt); m.mv *= 0.5; } }
      else {
        const d = Math.hypot(t.x - m.x, t.z - m.z), want = m.K.ranged ? m.K.rg * 0.8 : m.K.rg * 0.75 + 0.3;
        if (m.st === 2) { m.rot = lerpAng(m.rot, Math.atan2(t.x - m.x, t.z - m.z), Math.min(1, dt * 8)); m.wind -= dt; if (m.wind <= 0) { m.st = 1; mobAttack(m, t); } }
        else { m.st = 1; if (d > want) stepTo(m, t.x, t.z, sp, dt); else { m.rot = lerpAng(m.rot, Math.atan2(t.x - m.x, t.z - m.z), Math.min(1, dt * 10)); if (m.atkCd <= 0) { m.st = 2; m.wind = m.K.boss ? 0.7 : 0.45; m.anim = 0; } } }
      }
      const vv = villageAt(m.x, m.z, 3); if (vv) { const ax = m.x - vv.x, az = m.z - vv.z, dv = Math.hypot(ax, az) || 1, R = vv.r + 3; m.x = vv.x + ax / dv * R; m.z = vv.z + az / dv * R; m.tgt = null; if (m.st === 1) m.st = 4; }
      if (m.mv) collideWorld(m, 0.4);
    }
    for (let i = 0; i < act.length; i++) for (let j = i + 1; j < act.length; j++) { const a = act[i], b = act[j]; let dx = a.x - b.x, dz = a.z - b.z; const mn = a.rad + b.rad, d2 = dx * dx + dz * dz; if (d2 < mn * mn && d2 > 1e-5) { const d = Math.sqrt(d2), ov = (mn - d) / 2; dx /= d; dz /= d; a.x += dx * ov; a.z += dz * ov; b.x -= dx * ov; b.z -= dz * ov; } }
    // игрока не пускаем сквозь монстров
    if (!ME.dead && !ME.dash) for (const a of act) { const dx = ME.x - a.x, dz = ME.z - a.z, mn = a.rad + 0.4, d2 = dx * dx + dz * dz; if (d2 < mn * mn && d2 > 1e-5) { const d = Math.sqrt(d2); ME.x = a.x + dx / d * mn; ME.z = a.z + dz / d * mn; } }
  }
  function updMobsClient(dt) {
    for (const m of mobs) {
      if (S.rt - m.snap > 2) { if (m.st !== 0 || m.x !== m.hx) { m.st = 0; m.x = m.tx = m.hx; m.z = m.tz = m.hz; m.hp = m.mhp; m.dieT = 0; } m.mv = 0; continue; }
      const ox = m.x, oz = m.z, k = Math.min(1, dt * 9); m.x += (m.tx - m.x) * k; m.z += (m.tz - m.z) * k; m.rot = lerpAng(m.rot, m.trot, k); m.mv = Math.min(1, Math.hypot(m.x - ox, m.z - oz) / Math.max(dt, 0.001) / 3);
    }
  }
  function drawMobs(dt) {
    const s = S.save;
    for (const m of mobs) {
      const d = Math.hypot(m.x - ME.x, m.z - ME.z);
      if (d > MOB_OUT) { if (m.model) { GFX.dispose(m.model); GFX.dispose(m.tag); m.model = m.tag = null; } continue; }
      if (!m.model) { if (d > MOB_IN) continue; m.model = GFX.mkMob(m.k); m.bs = m.model.scale.x; GFX.add(m.model); m.tag = GFX.mkTag(mobName(m), m.K.boss ? '#ffb040' : m.l >= s.lv + 3 ? '#ff8a8a' : m.l <= s.lv - 4 ? '#b8b8c8' : '#ffe9a8'); if (m.K.boss) m.tag.scale.set(4.6, 1.15, 1); GFX.add(m.tag); }
      const y = terrainH(m.x, m.z); m.model.position.set(m.x, y, m.z); m.model.rotation.y = m.rot;
      if (m.st === 3) { if (m.dieT > 0) { m.dieT -= dt; m.model.scale.setScalar(m.bs * Math.max(0.02, m.dieT / 0.5)); m.model.visible = true; } else m.model.visible = false; m.tag.visible = false; continue; }
      if (m.flash > 0) m.flash -= dt; m.model.visible = true; m.model.scale.setScalar(m.bs * (m.flash > 0 ? 1.12 : 1));
      if (m.anim >= 0) { m.anim += dt / 0.55; if (m.anim >= 1) m.anim = -1; }
      GFX.animMob(m.model, { t: S.time + m.id * 0.37, mv: m.mv, atk: m.anim, cast: -1, dead: false });
      m.tag.visible = d < 36; if (m.tag.visible) { m.tag.position.set(m.x, y + m.th + (m.K.boss ? 0.6 : 0), m.z); GFX.setTag(m.tag, mobName(m), m.hp / m.mhp); }
      if (m.stunT > 0 && isHost && Math.random() < 0.2) GFX.part(m.x, y + m.th, m.z, (Math.random() - 0.5) * 2, 0.5, (Math.random() - 0.5) * 2, 0xffe06a, 0.4, 0.4, 0);
    }
  }

  /* ---------- сеть: события ---------- */
  function onEvent(o, local) {
    if (S.phase !== 'play' || !ME) return; const k = o[0], from = String(o[1]);
    if (k === 'c') { const p = others.get(from), pf = String(o[2])[0], rn = pf === '@' || pf === '#' || pf === '!' || pf === '$'; if (!p || (!rn && !HERO[o[2]])) return; if (rn || (o[3] && HERO[o[2]].ab[o[3] - 1] && HERO[o[2]].ab[o[3] - 1].t !== 'melee')) p.cast = 0; else p.atk = 0; p.tx = +o[5]; p.tz = +o[6]; doCast({ id: from, local: false, pw: clamp(+o[11] || 1, 1, 1e12), kw: !!o[12] }, o[2], o[3] | 0, clamp(o[4] | 0, 1, 999), +o[5], +o[6], +o[7], +o[8], +o[9], +o[10]); }
    else if (k === 'mh') { if (!isHost) return; const m = mobs[o[2]]; if (m && others.has(from)) mobHit(m, clamp(+o[3] || 0, 0, 1e7), from, o.slice(4)); }
    else if (k === 'md') { if (from === hostId || local) onMobDead(o); }
    else if (k === 'mb') { if (isHost || from !== hostId) return; for (const e of o[2]) { const m = mobs[e[0]]; if (!m) continue; m.tx = e[1] / 10; m.tz = e[2] / 10; if (e[4] === 3) { if (m.st !== 3) { m.st = 3; m.dieT = 0; } } else { if (m.st === 3) { m.x = m.tx; m.z = m.tz; } if (e[4] === 2 && m.st !== 2) m.anim = 0; m.st = e[4]; m.hp = e[3]; } m.trot = e[5] / 10; m.snap = S.rt; } }
    else if (k === 'ma') { const m = mobs[o[2]]; if (!m) return; m.anim = 0; if (o[3] === ME.id && !ME.dead) { if (Math.hypot(m.x - ME.x, m.z - ME.z) < m.K.rg + m.rad + 2.2) hurtMe(+o[4], { mob: 1 }); else floatText(ME.x, ME.y + 2.4, ME.z, 'мимо', '#cfe6ff'); } }
    else if (k === 'mp') { const m = mobs[o[2]]; if (!m) return; m.anim = 0; spawnProj({ mob: 1, dmg: +o[7] }, +o[3], +o[4], +o[5], +o[6], { sp: 15, rg: 17, rad: 0.75, el: 'fire' }, 1, m.K.c1); }
    else if (k === 'mz') { const m = mobs[o[2]]; if (!m) return; m.anim = 0; const fx = o[8] === 'p' || o[8] === 's' ? o[8] : 0; GFX.ring(+o[3], +o[4], +o[5], fx === 'p' ? 0xd8ff5a : fx === 's' ? 0xb04aff : 0xff3a2a, +o[7], true); delayed.push({ t: +o[7], c: { mob: 1, dmg: +o[6], fx }, cx: +o[3], cz: +o[4], rad: +o[5], ab: { el: fx === 'p' ? 'poison' : fx === 's' ? 'arcane' : 'fire', expl: 1 }, mult: 1 }); }
    else if (k === 'ph') { const p = others.get(from); if (p && o[2] === ME.id) { floatText(p.x, terrainH(p.x, p.z) + 2.6, p.z, String(o[3]), '#ffd24a'); SFX.hit(); } }
    else if (k === 'pk') { const p = others.get(from), kn = o[2] === ME.id ? 'Ты' : (others.get(String(o[2])) || {}).name || 'Игрок'; toast('⚔ ' + kn + (o[2] === ME.id ? ' победил ' : ' победил игрока ') + String(o[4] || '').slice(0, 16)); if (o[2] === ME.id) { const g = clamp(+o[3] || 0, 0, 1e9); S.save.gold += g; S.save.pk++; if (p) floatText(p.x, terrainH(p.x, p.z) + 3, p.z, '+' + g + ' 💰', '#ffd24a', true); SFX.coin(); markDirty(); } }
    else if (k === 'bye') { const p = others.get(from); if (p) dropOther(p); }
  }
  let stT = 0, sbT = 0;
  function netTick(dt) {
    let h = ME.id; for (const p of others.values()) if (S.rt - p.last < 4 && p.id < h) h = p.id;
    const was = isHost; hostId = h; isHost = h === ME.id;
    if (isHost && !was) for (const m of mobs) { m.tgt = null; if (m.st === 3) m.resp = Math.min(m.resp || 30, 30); else m.st = 0; }
    if (!isHost && was) for (const m of mobs) m.snap = S.rt;
    stT -= dt; if (stT <= 0) { stT = (ME.mv > 0.05 || ME.dash) ? 0.12 : 0.4; const s = S.save; Net.state(['s', ME.id, r1(ME.x), r1(ME.z), r2(ME.rot), Math.round(ME.hp), ME.mhp, s.lv, s.cls, s.wt, (s.pvp ? 1 : 0) | (ME.dead ? 2 : 0) | (ME.inv ? 4 : 0) | (ME.stoneT > 0 ? 8 : 0), Store.login, s.pet ? s.pet.k : 0, fitCode(s)]); }
    if (isHost && others.size) { sbT -= dt; if (sbT <= 0) { sbT = 0.2; const a = []; for (const m of mobs) if (m.near) a.push([m.id, Math.round(m.x * 10), Math.round(m.z * 10), Math.round(m.hp), m.st, Math.round(m.rot * 10)]); for (let i = 0; i < a.length; i += 40) Net.ev(['mb', ME.id, a.slice(i, i + 40)]); } }
  }

  /* ---------- NPC ---------- */
  function buildNpcs() {
    const ic = { smith: '⚒️', alch: '🧪', mentor: '📜', guard: '❗', trade: '💰', beast: '🐾', mage: '🔮', wspell: '📖' };
    Object.assign(ic, { tavern: '🍖', tailor: '👕', talk: '💬' });
    for (const n of NPCS) { if (n.gate != null) { const m = GFX.mkDoor('🌀', false), y = terrainH(n.x, n.z); m.position.set(n.x, y, n.z); GFX.add(m, 1); const t = GFX.mkTag(n.n, '#e8c8ff'); t.position.set(n.x, y + 4.4, n.z); GFX.add(t, 1); GFX.setTag(t, n.n, -1); npcs.push({ n, m }); continue; }
      if (n.spot) { const m = GFX.mkDoor(n.ic, false), y = terrainH(n.x, n.z); m.position.set(n.x, y, n.z); GFX.add(m, 1); const t = GFX.mkTag(n.n, '#9fe8ff'); t.position.set(n.x, y + 4.2, n.z); GFX.add(t, 1); GFX.setTag(t, n.n, -1); npcs.push({ n, m }); continue; }
      if (n.door) { const m = GFX.mkDoor(n.ic, n.out); m.position.set(n.x, terrainH(n.x, n.z), n.z); GFX.add(m, 1); if (n.shop) { const t = GFX.mkTag(n.n, '#ffe9a8'); t.position.set(n.x, terrainH(n.x, n.z) + 4.3, n.z); GFX.add(t, 1); GFX.setTag(t, n.n, -1); } npcs.push({ n, m }); continue; }
      const y = terrainH(n.x, n.z), m = n.way ? GFX.mkWaystone() : GFX.mkNpc(n.look, ic[n.id]); m.position.set(n.x, y, n.z); m.rotation.y = n.rot || 0; GFX.add(m, 1); const t = GFX.mkTag(n.n, n.way ? '#9fe8ff' : '#ffe9a8'); t.position.set(n.x, y + (n.way ? 3.4 : 2.75), n.z); GFX.add(t, 1); GFX.setTag(t, n.n, -1); npcs.push({ n, m }); }
    for (const c of genChests()) chests.push({ c, m: null });
    { const q = GFX.q, r = mkRng(4242), per = v => v.b ? (q === 'low' ? 1 : q === 'med' ? 2 : 3) : (q === 'low' ? 4 : q === 'med' ? 7 : 10); let k = 0; for (const v of VILLAGES) for (let i = 0; i < per(v); i++, k++) { const a = r() * 6.283, d = 4 + r() * (v.r - 9); walkers.push({ v, k, x: v.x + Math.cos(a) * d, z: v.z + Math.sin(a) * d, tx: v.x, tz: v.z, wait: r() * 4, rot: 0, mv: 0, m: null, sp: 1.5 + r() * 0.7 }); } }
  }
  const CHEST_CD = 15 * 60000, chestReady = c => Date.now() - (S.save.ch[c.id] || 0) > CHEST_CD;
  function drawChests() { for (const o of chests) { const c = o.c, near = Math.hypot(c.x - ME.x, c.z - ME.z) < 62; if (!near) { if (o.m) { GFX.dispose(o.m); o.m = null; } continue; } if (!o.m) { o.m = GFX.mkChest(); o.m.position.set(c.x, terrainH(c.x, c.z), c.z); o.m.rotation.y = c.id * 1.3; GFX.add(o.m); } const rdy = chestReady(c); o.m.userData.lid.rotation.x = rdy ? 0 : -1.3; o.m.userData.glow.visible = !rdy; if (rdy && Math.random() < 0.06) GFX.part(c.x + (Math.random() - 0.5), terrainH(c.x, c.z) + 0.6, c.z + (Math.random() - 0.5), 0, 1.6, 0, 0xffe06a, 0.35, 0.9, 0); } }
  function openChest(c) {
    const s = S.save, y = terrainH(c.x, c.z); if (!chestReady(c)) return; s.ch[c.id] = Date.now();
    const g = Math.round(mobGold('wolf', c.l) * (5 + Math.random() * 4) + 25); s.gold += g; floatText(c.x, y + 2, c.z, '+' + g + ' 💰', '#ffd24a', true);
    const tb = BIOMES[c.b].mobs; for (let i = 0, n = 1 + (Math.random() < 0.5 ? 1 : 0); i < n; i++) addItem(DROPS[tb[Math.floor(Math.random() * tb.length)]], c.x, y + 2.8 + i * 0.7, c.z);
    if (Math.random() < 0.04) { const pool = ['a_slime', 'a_fang', 'a_leaf'].filter(k => !s.arts[k]); if (pool.length) giveArt(pool[Math.floor(Math.random() * pool.length)], c.x, y + 5.6, c.z); }
    if (Math.random() < 0.3) addItem('map', c.x, y + 4.3, c.z); if (Math.random() < 0.08) addItem('idol', c.x, y + 5, c.z); if (Math.random() < 0.35 && s.pot < 20) { s.pot++; floatText(c.x, y + 1.3, c.z, '+1 🧪', '#ff9ab0'); }
    GFX.burst(c.x, y + 0.8, c.z, 0xffd24a, 40, 6, 0.5, 0.9); GFX.pillar(c.x, y, c.z, 0xffe06a, 6, 0.9); SFX.lvl(); markDirty(true);
  }
  const walkers = [];
  function updWalkers(dt) {
    for (const w of walkers) {
      const near = Math.abs(w.x - ME.x) < 62 && Math.abs(w.z - ME.z) < 62;
      if (!near) { if (w.m) { GFX.dispose(w.m); w.m = null; } continue; }
      if (!w.m) { w.m = GFX.mkVillager(w.k); GFX.add(w.m); }
      if (w.wait > 0) { w.wait -= dt; w.mv = Math.max(0, w.mv - dt * 5); if (w.wait <= 0) { const a = Math.random() * 6.283, d = 3 + Math.random() * (w.v.r - 7); w.tx = w.v.x + Math.cos(a) * d; w.tz = w.v.z + Math.sin(a) * d; w.stuck = 0; } }
      else { const ax = w.tx - w.x, az = w.tz - w.z, l = Math.hypot(ax, az), ox = w.x, oz = w.z; if (l < 0.6 || w.stuck > 1.2) w.wait = 1.5 + Math.random() * 5; else { w.x += ax / l * w.sp * dt; w.z += az / l * w.sp * dt; collideWorld(w, 0.45); const pd = Math.hypot(w.x - ME.x, w.z - ME.z); if (pd < 1.1 && pd > 0.01) { w.x += (w.x - ME.x) / pd * (1.1 - pd); w.z += (w.z - ME.z) / pd * (1.1 - pd); } const mvd = Math.hypot(w.x - ox, w.z - oz); if (mvd < w.sp * dt * 0.35) w.stuck = (w.stuck || 0) + dt; w.rot = lerpAng(w.rot, Math.atan2(ax, az), Math.min(1, dt * 7)); w.mv = Math.min(0.55, w.mv + dt * 3); } }
      w.m.position.set(w.x, terrainH(w.x, w.z), w.z); w.m.rotation.y = w.rot; GFX.animHero(w.m, { t: S.time * 0.62 + w.k * 1.7, mv: w.mv, atk: -1, cast: -1, dead: false });
    }
  }
  function goDoor(n) {
    const R = ROOMS[n.room]; if (!R) return; if (n.lock && !S.save[n.lock] && !S.save.grim) { toast('Дверь запечатана магией. Победи Колдуна — и печать спадёт'); SFX.err(); return; } SFX.buy(); closePanel();
    if (n.out) { ME.x = R.ex.x; ME.z = R.ex.z; banner(VILLAGES[R.vi] ? VILLAGES[R.vi].n : R.n, 'Ты вышел на улицу'); }
    else { ME.x = R.x; ME.z = R.z + R.d / 2 - 2.4; ME.rot = Math.PI; banner(R.n, R.t === 'tavern' ? 'Здесь можно поесть' : R.t === 'tailor' ? 'Здесь шьют одежду' : R.t === 'tower' ? 'Где-то здесь спрятан гримуар' : 'Здесь безопасно'); }
    ME.vx = ME.vz = ME.kx = ME.kz = 0; ME.dash = null; ME.y = terrainH(ME.x, ME.z); GFX.cam(ME.x, ME.y, ME.z, 0, true); lastZone = null;
  }
  function goGate(n) {
    const g = GATES[n.gate]; if (!g) return; if (g.need && S.save.story <= STORY.findIndex(q => q.k === g.need)) { toast('Проход закрыт. Он откроется, когда падёт ' + MOBS[g.need].n); SFX.err(); return; } if (g.key && !S.save.key) { toast('Врата заперты. Нужен Ключ снов: его отдаёт Серафим-привратник тому, кто прошёл весь сюжет'); SFX.err(); return; } if (S.save.lv < g.lv) { toast('Эти врата откроются герою ' + g.lv + ' уровня. Сейчас у тебя ' + S.save.lv); SFX.err(); return; }
    GFX.pillar(ME.x, ME.y, ME.z, 0xd8b0ff, 10, 1); ME.x = g.to.x; ME.z = g.to.z; ME.vx = ME.vz = ME.kx = ME.kz = 0; ME.dash = null; ME.y = terrainH(ME.x, ME.z); GFX.cam(ME.x, ME.y, ME.z, 0, true); lastZone = null; SFX.cast();
    const W = worldAt(ME.x, ME.z); banner(W.n, W.b ? 'Монстры ' + W.lv[0] + '+ уровня' : 'Ты вернулся домой'); GFX.pillar(ME.x, ME.y, ME.z, 0xd8b0ff, 10, 1.2); markDirty(false);
  }
  function takeGrim() {
    const s = S.save; if (s.grim) { toast('Гримуар уже твой. Заклинания для него продаёт Дух колдуна — он стоит рядом'); return; }
    s.grim = 1; SFX.lvl(); GFX.pillar(ME.x, ME.y, ME.z, 0x4ad0ff, 14, 2); GFX.burst(ME.x, ME.y + 1.4, ME.z, 0x4ad0ff, 60, 8, 0.7, 1.1);
    s.rune2 = null; setupButtons(); hc.k7 = null; storyCard('Гримуар колдуна', 'Гримуар твой: у тебя появилась вторая ячейка заклинаний (кнопка 📖, клавиша 8). Поговори с Духом колдуна рядом: купи у него любое заклинание и усиливай его за золото.', 16000); markDirty(true);
  }
  function useSpot(n) { if (!n) return false; if (n.spot) takeGrim(); else if (n.chest) openChest(n.chest); else if (n.gate != null) goGate(n); else if (n.door) goDoor(n); else { S.npc = n; openPanel(n.id); } return true; }
  function nearNpc() { let b = null, bd = 3.6; for (const o of npcs) { let d = Math.hypot(o.n.x - ME.x, o.n.z - ME.z); if (o.n.door) { if (d > 2.3) continue; d += 0.9; } if (d < bd) { bd = d; b = o.n; } } if (!b) for (const o of chests) if (o.m && chestReady(o.c) && Math.hypot(o.c.x - ME.x, o.c.z - ME.z) < 2.8) return { id: 'chest', n: 'Сундук', chest: o.c, x: o.c.x, z: o.c.z }; return b; }

  /* ---------- окна ---------- */
  function openPanel(k) { S.panel = k; $('scard').classList.remove('on'); $('panel').classList.remove('hidden'); joy.x = joy.y = 0; held.atk = false; renderPanel(); }
  function closePanel() { S.panel = null; $('panel').classList.add('hidden'); }
  function row(ic, title, sub, btn, act, dis) { return '<div class="row"><div class="ic">' + ic + '</div><div class="tx"><b>' + title + '</b>' + sub + '</div>' + (btn ? '<button class="' + (dis ? '' : 'gold') + '" data-act="' + act + '"' + (dis ? ' disabled' : '') + '>' + btn + '</button>' : '') + '</div>'; }
  function renderPanel() {
    const s = S.save, h = HERO[s.cls], k = S.panel; let t = '', b = ''; $('pGold').textContent = '💰 ' + fmt(s.gold);
    const can = p => s.gold < p;
    if (k === 'smith') {
      t = '⚒️ ' + (S.npc ? S.npc.n : 'Кузнец'); const wp = wPrice(s.wt + 1), ap = aPrice(s.at + 1);
      b += '<div class="hd">Оружие</div>' + row('🗡️', esc(weaponName(s.cls, s.wt + 1)), 'Сейчас: ' + esc(weaponName(s.cls, s.wt)) + '<br>Урон <em>' + Math.round(wDmg(s.wt)) + ' → ' + Math.round(wDmg(s.wt + 1)) + '</em>', fmt(wp) + ' 💰', 'w', can(wp));
      b += '<div class="hd">Броня</div>' + row('🛡️', esc(armorName(s.at + 1)), 'Сейчас: ' + (s.at ? esc(armorName(s.at)) : 'обычная одежда') + '<br>Здоровье <em>+12%</em>, защита <em>+2%</em>', fmt(ap) + ' 💰', 'a', can(ap));
      b += '<div class="sub">Улучшать можно бесконечно — каждый новый уровень сильнее прежнего.</div>';
    } else if (k === 'trade') {
      t = '💰 ' + (S.npc ? S.npc.n : 'Торговец'); const ids = Object.keys(s.inv).filter(i => s.inv[i] > 0 && ITEMS[i]).sort((a, c) => ITEMS[c].v - ITEMS[a].v); let tot = 0; ids.forEach(i => { tot += ITEMS[i].v * s.inv[i]; });
      b += '<div class="hd">Твои трофеи</div>';
      if (!ids.length) b += '<div class="sub">Пока пусто. Трофеи выпадают с монстров и лежат в сундуках 📦 по всему миру. При смерти они не теряются.</div>';
      else { b += row('🧺', 'Продать всё', 'Все трофеи разом', '+' + fmt(tot) + ' 💰', 'sellall', false); ids.forEach(i => { b += row(ITEMS[i].ic, esc(ITEMS[i].n) + ' × ' + s.inv[i], ITEMS[i].v + ' 💰 за штуку', '+' + fmt(ITEMS[i].v * s.inv[i]) + ' 💰', 'sell:' + i, false); }); }
      const pp = potPrice(s.lv); b += '<div class="hd">В дорогу</div>' + row('🧪', 'Зелье исцеления', 'У тебя: <em>' + s.pot + ' из 20</em>', pp + ' 💰', 'p1', can(pp) || s.pot >= 20);
    } else if (k === 'beast') {
      t = '🐾 Зверолов Мира'; const pt = s.pet;
      if (pt) { const P = PETS[pt.k], up = petUpPrice(pt.k, pt.l); b += '<div class="hd">Твой питомец</div>' + row(P.ic, esc(P.n) + ' · ур. ' + pt.l, esc(petBonusText(pt.k, pt.l)) + '<br>После улучшения: <em>' + esc(petBonusText(pt.k, pt.l + 1).split(': ')[1]) + '</em>. Помогает в бою', 'Улучшить ' + fmt(up) + ' 💰', 'petup', can(up)); b += row(P.sup.ic, 'Суперспособность питомца: ' + esc(P.sup.n), esc(P.sup.d) + '<br>Перезарядка ' + P.sup.cd + ' с, маны не тратит. Сильнее с каждым уровнем питомца. Зелёная кнопка или клавиша 6.', '', '', false); }
      else b += '<div class="sub">У тебя пока нет питомца. Питомец ходит за тобой, кусает врагов и даёт постоянный бонус. Держать можно только одного.</div>';
      b += '<div class="hd">Питомец за задание</div>' + (s.pq.done ? '<div class="sub">Лунный волк уже был твоей наградой 🌙</div>' : row('🌙', 'Лунный волк', 'Победи ' + PETQ + ' монстров 5+ уровня: <em>' + s.pq.have + ' из ' + PETQ + '</em><br>' + esc(petBonusText('moon', 1)), s.pq.have >= PETQ ? (pt ? 'Заменить' : 'Забрать') : 'В пути…', 'petq', s.pq.have < PETQ));
      b += '<div class="hd">Купить' + (pt ? ' (заменит нынешнего)' : '') + '</div>';
      for (const id in PETS) { const P = PETS[id]; if (P.quest || (pt && pt.k === id)) continue; b += row(P.ic, esc(P.n), esc(petBonusText(id, 1)), fmt(P.price) + ' 💰', 'pet:' + id, can(P.price)); }
    } else if (k === 'mage') {
      t = '🔮 Чародейка Ивэн'; b += '<div class="sub">Руна — четвёртая способность для любого героя. Изучить можно все, а в бой взять одну.</div>';
      for (const id in RUNES) { const R = RUNES[id]; if (R.tw) continue; const l = s.runes[id] || 0, eq = s.rune === id, pr = l ? runeUp(id, l) : R.u; b += row(R.ic, esc(R.n) + (l ? ' · ур. ' + l : '') + (eq ? ' · в бою' : ''), esc(R.d), !l ? 'Изучить ' + fmt(pr) + ' 💰' : eq ? (R.t === 'recall' ? 'Выбрана' : 'Усилить ' + fmt(pr) + ' 💰') : 'Взять в бой', 'rune:' + id, !l ? can(pr) : eq ? (R.t === 'recall' || can(pr)) : false); }
    } else if (k === 'wspell') {
      t = '📖 Дух колдуна';
      if (!s.grim) b += '<div class="sub">«Ты победил меня, смертный. Возьми гримуар с пьедестала — тогда я научу тебя своей магии».</div>';
      else { b += '<div class="sub">Гримуар дал тебе вторую ячейку заклинаний (кнопка 📖, клавиша 8). Купи любое заклинание, усиливай его за золото и поставь в ячейку. Вместе с руной у тебя две дополнительные способности сразу.</div>';
        const r1 = RUNES[s.rune], r2 = RUNES[s.rune2]; b += '<div class="sub">Ячейка руны (4): <b>' + (r1 ? r1.ic + ' ' + esc(r1.n) : 'пусто') + '</b> · Ячейка гримуара (8): <b>' + (r2 ? r2.ic + ' ' + esc(r2.n) : 'пусто') + '</b></div>';
        for (const pass of [1, 0]) { b += '<div class="hd">' + (pass ? 'Магия колдуна' : 'Руны чародейки') + '</div>'; for (const id in RUNES) { const R = RUNES[id]; if (!!R.tw !== !!pass) continue; const l = s.runes[id] || 0, e2 = s.rune2 === id, e1 = s.rune === id, pr = l ? runeUp(id, l) : R.u;
          b += row(R.ic, esc(R.n) + (l ? ' · ур. ' + l : '') + (e2 ? ' · в ячейке гримуара' : e1 ? ' · в ячейке руны' : ''), esc(R.d) + ' Перезарядка ' + R.cd + ' с.', !l ? 'Купить ' + fmt(pr) + ' 💰' : R.t === 'recall' ? '' : 'Усилить ' + fmt(pr) + ' 💰', 'sp2:' + id, can(pr));
          if (l && !e2) b += row('', '', '', 'Поставить в ячейку гримуара', 'sl2:' + id, false); if (l && !e1 && e2) b += row('', '', '', 'Переставить в ячейку руны', 'sl1:' + id, false); } } }
    } else if (k === 'way') {
      t = '🌀 Путевой камень'; b += '<div class="sub">Переносит в деревни, где ты уже был. Последняя посещённая деревня — место твоего возрождения.</div>';
      for (const v of VILLAGES) { const here = villageAt(ME.x, ME.z, 2) === v, kn = s.vis.indexOf(v.id) >= 0; b += row(v.b ? ['', '🌲', '🏜️', '🏔️', '🌋', '🌸', '🏰', '🍄', '☁️', '🌑', '🌌', '⚙️', '🌊'][v.b] : '🏠', esc(kn ? v.n : '???'), kn ? (v.b ? BIOMES[v.b].n : 'Главная деревня') + (s.home === v.id ? ' · <em>ты возрождаешься здесь</em>' : '') : 'Ещё не открыта — дойди до неё пешком (' + ['', 'запад', 'восток', 'север', 'юг'][v.b || 0] + ')', here ? 'Ты здесь' : 'Перенестись', 'tp:' + v.id, here || !kn); }
    } else if (k === 'alch') {
      t = '🧪 Алхимик Лия'; const p = potPrice(s.lv);
      b += row('🧪', 'Зелье исцеления', 'Лечит 40% здоровья и 35% маны. У тебя: <em>' + s.pot + ' из 20</em>', p + ' 💰', 'p1', can(p) || s.pot >= 20) + row('🧪', 'Пять зелий', 'Запас в дорогу', p * 5 + ' 💰', 'p5', can(p * 5) || s.pot > 15);
    } else if (k === 'mentor') {
      t = '📜 Наставник Орсо'; b += '<div class="hd">Суперспособность</div>' + row(h.ult.ic, esc(h.ult.n) + (s.lv < ULT_LV ? ' · откроется на ' + ULT_LV + ' уровне' : ' · сила +' + Math.round((abMult(1 + Math.floor(s.lv / 5)) - 1) * 100) + '%'), esc(h.ult.d) + '<br>Перезарядка ' + h.ult.cd + ' с, тратит половину маны. Растёт сама каждые 5 уровней героя. Золотая кнопка или клавиша 5.', '', '', false) + '<div class="hd">Способности</div>';
      h.ab.forEach((a, i) => { const l = s.ab[i], pr = l ? abPrice(i, l) : a.u; b += row(a.ic, esc(a.n) + (l ? ' · ур. ' + l : ' · закрыта'), esc(a.d) + (l ? '<br>Сила <em>+' + Math.round((abMult(l) - 1) * 100) + '% → +' + Math.round((abMult(l + 1) - 1) * 100) + '%</em>' : ''), (l ? 'Улучшить ' : 'Открыть ') + fmt(pr) + ' 💰', 'ab' + i, can(pr)); });
      b += '<div class="hd">Тренировки</div>';
      [['💪', 'Сила', '+4% к урону'], ['❤️', 'Живучесть', '+5% к здоровью'], ['🔷', 'Дух', '+5% к мане и её восстановлению']].forEach((x, i) => { const pr = statPrice(s.st[i]); b += row(x[0], x[1] + ' · ' + s.st[i], x[2], fmt(pr) + ' 💰', 'st' + i, can(pr)); });
      b += '<div class="hd">Другой герой</div>' + row(h.ic, 'Сменить героя', 'Уровень, золото и снаряжение останутся. Стоит 300 💰', 'Выбрать', 'hero', false);
    } else if (k === 'guard') {
      t = '❗ Страж Рен'; const q = s.q, sst = storyStep();
      if (sst) b += '<div class="hd">' + esc(sst.ch) + '</div>' + (sst.t === 'talk' ? row('📖', 'Сюжет', esc(sst.o), 'Говорить', 'plot', false) : row('🧭', 'Цель', esc(sst.o) + (sst.t === 'kill' ? ' (' + s.sk + '/' + sst.n + ')' : '') + '<br>Жёлтая метка на карте покажет дорогу.', '', '', false));
      else b += '<div class="hd">Легенда завершена 👑</div><div class="sub">Владыка Бездны будет возвращаться — собирай друзей и бей его снова ради добычи.</div>';
      if (q) b += row('📌', 'Задание: ' + esc(MOBS[q.k].n) + ' × ' + q.need, 'Убито: <em>' + q.have + ' из ' + q.need + '</em><br>Награда: ' + q.gold + ' 💰 и ' + q.xp + ' опыта', 'Другое', 'quest', false);
      b += '<div class="hd">Бои с игроками</div><div class="seg"><button data-act="pvp1" class="' + (s.pvp ? 'on' : '') + '">⚔ Сражаюсь с игроками</button><button data-act="pvp0" class="' + (s.pvp ? '' : 'on') + '">🕊 Мирный режим</button></div><div class="sub">В деревне никто никого не может ранить. Режим меняется только здесь.</div>';
      b += '<div class="hd">Земли вокруг</div><div class="sub" style="text-align:left">Сюжет необязателен: ходи куда хочешь. За краем этих земель есть другие миры: Восточные врата за Золотыми песками ведут в Долину сакуры (с 15 уровня), Южные врата в Пепельных землях — в Тёмное царство (с 25 уровня). Оттуда врата ведут ещё дальше: в Светящиеся топи (с 32) и на Небесные острова (с 40). А за последними вратами, которые открывает только Ключ снов, лежит Царство тёмных снов. Говорят, у трона его повелителя спит ещё один портал — к самым звёздам. В углах мира стоят логова легендарных боссов — Титана (северо-восток), Гидры (северо-запад) и Короля-лича (юго-запад); они гораздо сильнее сюжетных. Запад — Шепчущий лес. Восток — Золотые пески. Север — Ледяные пики. Юг — Пепельные земли. В каждой земле есть своя деревня с кузнецом, торговцем и путевым камнем. Чем дальше от Тихой Гавани, тем сильнее монстры. По миру спрятаны сундуки 📦. Погибнешь — потеряешь всё золото, так что трать его вовремя. На краю каждой земли живёт босс 👑 — на него лучше идти вместе.</div>';
    } else if (k === 'story') {
      const dl = S.dlg || { t: '', lines: [] }; t = '📖 ' + esc(dl.t); b = dl.lines.map((x, i) => i === 0 ? '<div class="hd">' + esc(x) + '</div>' : '<div class="say">' + esc(x) + '</div>').join('') + '<div class="seg"><button class="gold" data-act="plotok">Я готов!</button></div>';
    } else if (k === 'tavern') {
      const R = S.room || { vb: 0, n: 'Таверна' }; t = '🍖 ' + esc(R.n); const fb = s.fb && Date.now() < s.fb.u ? s.fb : null;
      b += '<div class="sub">Сытость: <em>' + Math.round(s.food) + ' из 100</em>' + (s.food >= 50 ? ' — ты сыт: +5% к урону, здоровье восстанавливается быстрее' : s.food < 20 ? ' — ты голоден, урон снижен' : '') + (fb ? '<br>Действует бонус от еды ещё ' + Math.ceil((fb.u - Date.now()) / 60000) + ' мин.' : '') + '</div><div class="hd">Поесть сейчас</div>';
      for (const id in FOODS) { const F = FOODS[id]; if (F.bag || (F.vb != null && F.vb !== R.vb)) continue; const pr = foodPrice(id, s.lv); b += row(F.ic, esc(F.n) + (F.vb != null ? ' · местное блюдо' : ''), esc(F.d), fmt(pr) + ' 💰', 'eat:' + id, can(pr)); }
      b += '<div class="hd">Взять с собой в рюкзак</div>';
      for (const id in FOODS) { const F = FOODS[id]; if (!F.bag) continue; const pr = foodPrice(id, s.lv); b += row(F.ic, esc(F.n) + (s.bag[id] ? ' · в рюкзаке ' + s.bag[id] : ''), esc(F.d), fmt(pr) + ' 💰', 'tk:' + id, can(pr)); }
    } else if (k === 'tailor') {
      t = '👕 Портниха Агнес'; const B = h.look, noO = B.rocky || B.nude;
      b += '<div class="sub">Купленная одежда остаётся у тебя навсегда. Переодеться можно здесь или в рюкзаке 🎒. Другие игроки видят твой наряд.</div><div class="hd">Наряды</div>';
      if (noO) b += '<div class="sub">Этому герою наряды не подходят, но шляпу подобрать можно.</div>';
      else { b += row('🙂', 'Обычный облик героя', 'Без наряда', s.fit.o ? 'Надеть' : 'Надето', 'fit:o:', !s.fit.o); for (const id in OUTFITS) { const O = OUTFITS[id], own = s.ward.indexOf(id) >= 0, on = s.fit.o === id; b += row(O.ic, esc(O.n), own ? 'Уже твоё' : 'Цена: ' + fmt(O.p) + ' 💰', on ? 'Надето' : own ? 'Надеть' : 'Купить', 'fit:o:' + id, on || (!own && can(O.p))); } }
      b += '<div class="hd">Головные уборы</div>';
      if (B.rocky) b += '<div class="sub">Каменной голове шляпы не идут.</div>';
      else { b += row('🙂', 'Без головного убора', 'Как у героя по умолчанию', s.fit.h ? 'Снять' : 'Надето', 'fit:h:', !s.fit.h); for (const id in HATS) { const O = HATS[id], own = s.ward.indexOf(id) >= 0, on = s.fit.h === id; b += row(O.ic, esc(O.n), own ? 'Уже твоё' : 'Цена: ' + fmt(O.p) + ' 💰', on ? 'Надето' : own ? 'Надеть' : 'Купить', 'fit:h:' + id, on || (!own && can(O.p))); } }
    } else if (k === 'talk') {
      const n = S.npc || { n: 'Житель', g: 0 }; t = '💬 ' + esc(n.n); b += '<div class="say">' + esc(GOSSIP[(n.g * 7 + Math.floor(S.rt / 40)) % GOSSIP.length]) + '</div><div class="seg"><button data-act="talkmore">Что ещё расскажешь?</button></div>';
    } else if (k === 'bag') {
      t = '🎒 Рюкзак'; const arts = Object.keys(s.arts), foods = Object.keys(s.bag).filter(i => s.bag[i] > 0), tr = Object.keys(s.inv).filter(i => s.inv[i] > 0 && ITEMS[i]).sort((a, c) => ITEMS[c].v - ITEMS[a].v);
      if (s.grim) b += '<div class="hd">Реликвии</div>' + row('📖', 'Гримуар колдуна', 'Вторая ячейка заклинаний' + (RUNES[s.rune2] ? ': ' + RUNES[s.rune2].ic + ' ' + RUNES[s.rune2].n + ' · ур. ' + s.runes[s.rune2] : ' пуста') + '. Заклинания продаёт Дух колдуна в башне', '', '', true);
      b += '<div class="hd">Магические артефакты</div>';
      if (!arts.length) b += '<div class="sub">Пока пусто. Артефакты падают с боссов и изредка лежат в сундуках. Артефакт в руках меняет оружие и даёт ударам особое свойство.</div>';
      else { if (s.art) b += row('✋', 'Обычное оружие', 'Убрать артефакт в рюкзак', 'Взять', 'art:', false); for (const id of arts) { const A = ARTS[id], on = s.art === id; b += row(A.ic, esc(A.n) + (on ? ' · в руках' : ''), esc(A.d), on ? 'В руках' : 'Взять', 'art:' + id, on); } }
      if (s.lv >= KW_LV) { const K = KWAMI[s.cls], ks = kwState(), now = Date.now(); b += '<div class="hd">Квами: ' + esc(K.n) + '</div><div class="sub">' + (ks === 'on' ? 'Превращение действует ещё ' + Math.ceil((s.kw.a - now) / 60000) + ' мин.' : ks === 'hungry' ? 'Квами голоден. Покорми его любой едой из рюкзака.' + (s.kw.c > now ? ' Отдыхать ему ещё ' + Math.ceil((s.kw.c - now) / 1000) + ' с.' : '') : ks === 'cd' ? 'Сыт и отдыхает ещё ' + Math.ceil((s.kw.c - now) / 1000) + ' с.' : 'Готов к превращению — нажми кнопку квами или клавишу 7.') + ' В облике квами: урон +50%, здоровье и мана +30%, защита +15%, способности шире и перезаряжаются быстрее.</div>'; if (s.kw.h) { const fs = Object.keys(s.bag).filter(i => s.bag[i] > 0); if (!fs.length) b += '<div class="sub">Еды нет — купи в таверне хлеб, мясо или пирог «с собой».</div>'; else for (const id of fs) b += row(FOODS[id].ic, 'Покормить: ' + esc(FOODS[id].n) + ' × ' + s.bag[id], 'Квами съест одну штуку', 'Покормить', 'kwf:' + id, false); } }
      b += '<div class="hd">Еда · сытость ' + Math.round(s.food) + ' из 100</div>';
      if (!foods.length) b += '<div class="sub">Еды с собой нет. Её продают в тавернах.</div>'; else for (const id of foods) { const F = FOODS[id]; b += row(F.ic, esc(F.n) + ' × ' + s.bag[id], esc(F.d), 'Съесть', 'use:' + id, false); }
      b += '<div class="hd">Трофеи на продажу</div>';
      if (!tr.length) b += '<div class="sub">Трофеев нет. Они падают с монстров и лежат в сундуках, а продаются торговцам.</div>'; else { let tot = 0; for (const i of tr) { tot += ITEMS[i].v * s.inv[i]; b += row(ITEMS[i].ic, esc(ITEMS[i].n) + ' × ' + s.inv[i], 'Стоит ' + fmt(ITEMS[i].v * s.inv[i]) + ' 💰', '', '', false); } b += '<div class="sub">Всего на ' + fmt(tot) + ' 💰 — продай торговцу в любой деревне.</div>'; }
      if (s.ward.length) { b += '<div class="hd">Гардероб</div>'; if (s.fit.o) b += row('🙂', 'Обычный облик героя', 'Снять наряд', 'Снять', 'fit:o:', false); if (s.fit.h) b += row('🙂', 'Без головного убора', '', 'Снять', 'fit:h:', false); for (const id of s.ward) { const O = OUTFITS[id] || HATS[id], isO = !!OUTFITS[id], on = isO ? s.fit.o === id : s.fit.h === id; b += row(O.ic, esc(O.n), isO ? 'Наряд' : 'Головной убор', on ? 'Надето' : 'Надеть', 'fit:' + (isO ? 'o:' : 'h:') + id, on); } }
    } else if (k === 'menu') {
      t = h.ic + ' ' + esc(Store.login);
      b += '<div class="stat"><div><span>Герой</span><b>' + esc(h.n) + '</b></div><div><span>Уровень</span><b>' + s.lv + '</b></div><div><span>Опыт</span><b>' + fmt(s.xp) + ' / ' + fmt(xpNeed(s.lv)) + '</b></div><div><span>Урон</span><b>' + Math.round(ME.pw) + '</b></div><div><span>Здоровье</span><b>' + ME.mhp + '</b></div><div><span>Защита</span><b>' + Math.round(ME.def * 100) + '%</b></div><div><span>Монстров убито</span><b>' + s.kills + '</b></div><div><span>Побед над игроками</span><b>' + s.pk + '</b></div></div>';
      b += '<div class="sub">' + (Store.cloud ? '☁️ Прогресс сохраняется на сервере' : '📱 Сейчас прогресс хранится только на этом устройстве') + ' · ' + (Net.up ? '🟢 в сети' : '🔴 нет связи с миром') + '</div>';
      b += '<div class="hd">Графика</div><div class="seg">' + [['low', 'Простая'], ['med', 'Средняя'], ['high', 'Красивая']].map(q => '<button data-act="q' + q[0] + '" class="' + (GFX.q === q[0] ? 'on' : '') + '">' + q[1] + '</button>').join('') + '</div>';
      b += '<div class="seg"><button data-act="bag">🎒 Рюкзак</button><button data-act="fs">⛶ Во весь экран</button><button data-act="zin">🔍 Камера ближе</button><button data-act="zout">🔭 Камера дальше</button><button data-act="mus">' + (AU.mus ? '🎵 Музыка: вкл' : '🔇 Музыка: выкл') + '</button><button data-act="help">❔ Как играть</button></div><button data-act="logout">Выйти из аккаунта</button>';
    } else if (k === 'help') {
      t = '❔ Как играть';
      b += '<div class="sub" style="text-align:left;font-size:13.5px;line-height:1.5;color:#e6e0f0">🕹 Слева — джойстик, справа — удар ⚔️ и три способности. На компьютере: WASD, мышь или Пробел — атака, 1 2 3 — способности, 4 — руна, F — зелье, E — говорить и открывать сундуки.<br><br>⚔ Убивай монстров — получай опыт и золото. За золото у кузнеца покупай оружие и броню, у наставника открывай и усиливай способности, у алхимика бери зелья. У зверолова можно завести питомца, у чародейки — изучить руну. С монстров и из сундуков 📦 падают трофеи — продавай их торговцу.<br><br>💀 При смерти теряется всё золото (трофеи остаются), поэтому не носи много — трать.<br><br>🗺 Чем дальше от деревни, тем сильнее монстры. Цвет имени подскажет: красный — опасно, жёлтый — по силам, серый — слабый.<br><br>👥 Все игроки в одном мире. Монстров можно бить вместе — награду получит каждый, кто попал. Вне деревни игроки могут сражаться друг с другом, если оба не в мирном режиме.</div><button data-act="menu">Назад</button>';
    }
    $('pTitle').textContent = t; $('pBody').innerHTML = b;
  }
  function panelAct(a) {
    const s = S.save, h = HERO[s.cls]; let ok = true;
    const pay = p => { if (s.gold < p) { SFX.err(); toast('Не хватает золота'); return false; } s.gold -= p; SFX.buy(); return true; };
    if (a === 'sellall' || a.slice(0, 5) === 'sell:') { let g = 0; for (const i of (a === 'sellall' ? Object.keys(s.inv) : [a.slice(5)])) if (ITEMS[i] && s.inv[i] > 0) { g += ITEMS[i].v * s.inv[i]; delete s.inv[i]; } if (g) { s.gold += g; SFX.coin(); toast('Продано на ' + fmt(g) + ' 💰'); } }
    else if (a.slice(0, 4) === 'pet:') { const id = a.slice(4), P = PETS[id]; if (P && !P.quest && pay(P.price)) { s.pet = { k: id, l: 1 }; recalc(); toast('Теперь с тобой ' + P.n + '!'); } }
    else if (a === 'petup') { if (s.pet && pay(petUpPrice(s.pet.k, s.pet.l))) { s.pet.l++; recalc(); } }
    else if (a === 'petq') { if (!s.pq.done && s.pq.have >= PETQ) { s.pq.done = 1; s.pet = { k: 'moon', l: 1 }; recalc(); SFX.lvl(); toast('Лунный волк теперь твой питомец!'); } }
    else if (a.slice(0, 5) === 'rune:') { const id = a.slice(5), R = RUNES[id], l = s.runes[id] || 0; if (!R) return; if (!l) { if (pay(R.u)) { s.runes[id] = 1; s.rune = id; toast('Изучена руна: ' + R.n); } } else if (s.rune !== id) { if (s.rune2 === id) s.rune2 = null; s.rune = id; ME.cds[4] = Math.max(ME.cds[4], 3); } else if (R.t !== 'recall' && pay(runeUp(id, l))) s.runes[id]++; setupButtons(); hc.k4 = null; }
    else if (a.slice(0, 4) === 'sp2:') { const id = a.slice(4), R = RUNES[id], l = s.runes[id] || 0; if (!R || !s.grim) return; if (!l) { if (pay(R.u)) { s.runes[id] = 1; if (!s.rune2 && s.rune !== id) s.rune2 = id; toast('Изучено заклинание: ' + R.n); SFX.lvl(); } } else if (pay(runeUp(id, l))) { s.runes[id]++; toast('«' + R.n + '» теперь ' + s.runes[id] + ' уровня'); } setupButtons(); hc.k4 = hc.k7 = null; }
    else if (a.slice(0, 4) === 'sl2:') { const id = a.slice(4); if (!RUNES[id] || !s.runes[id] || !s.grim) return; if (s.rune === id) { s.rune = s.rune2 && s.runes[s.rune2] ? s.rune2 : null; ME.cds[4] = Math.max(ME.cds[4], 3); } s.rune2 = id; ME.cds[7] = Math.max(ME.cds[7], 3); toast('«' + RUNES[id].n + '» — в ячейке гримуара'); setupButtons(); hc.k4 = hc.k7 = null; }
    else if (a.slice(0, 4) === 'sl1:') { const id = a.slice(4); if (!RUNES[id] || !s.runes[id]) return; if (s.rune2 === id) s.rune2 = s.rune && s.runes[s.rune] ? s.rune : null; s.rune = id; ME.cds[4] = Math.max(ME.cds[4], 3); ME.cds[7] = Math.max(ME.cds[7], 3); toast('«' + RUNES[id].n + '» — в ячейке руны'); setupButtons(); hc.k4 = hc.k7 = null; }
    else if (a.slice(0, 3) === 'tp:') { const v = VIL[a.slice(3)]; if (v && s.vis.indexOf(v.id) >= 0) { closePanel(); GFX.pillar(ME.x, ME.y, ME.z, 0x9fe8ff, 9, 1); ME.x = v.x; ME.z = v.z + (v.b ? 3 : 6); ME.vx = ME.vz = 0; const y = terrainH(ME.x, ME.z); GFX.cam(ME.x, y, ME.z, 0, true); GFX.pillar(ME.x, y, ME.z, 0x9fe8ff, 9, 1); SFX.cast(); } return; }
    else if (a === 'w') { if (pay(wPrice(s.wt + 1))) { s.wt++; recalc(); buildMyModel(); GFX.pillar(ME.x, ME.y, ME.z, tierCol(s.wt), 6, 0.9); toast('Куплено: ' + weaponName(s.cls, s.wt)); } }
    else if (a === 'a') { if (pay(aPrice(s.at + 1))) { s.at++; const f = ME.hp / ME.mhp; recalc(); ME.hp = ME.mhp * f; toast('Куплено: ' + armorName(s.at)); } }
    else if (a === 'p1' || a === 'p5') { const n = a === 'p1' ? 1 : 5; if (s.pot + n <= 20 && pay(potPrice(s.lv) * n)) s.pot += n; }
    else if (a.slice(0, 2) === 'ab') { const i = +a[2], l = s.ab[i]; if (pay(l ? abPrice(i, l) : h.ab[i].u)) { s.ab[i]++; toast(l ? h.ab[i].n + ': уровень ' + s.ab[i] : 'Открыта способность: ' + h.ab[i].n); GFX.pillar(ME.x, ME.y, ME.z, EL[h.ab[i].el], 7, 1); } }
    else if (a.slice(0, 2) === 'st') { const i = +a[2]; if (pay(statPrice(s.st[i]))) { s.st[i]++; const f = ME.hp / ME.mhp; recalc(); ME.hp = ME.mhp * f; } }
    else if (a === 'hero') { closePanel(); showPick('change'); return; }
    else if (a === 'quest') { s.q = newQuest(s.lv, Math.random); }
    else if (a.slice(0, 4) === 'eat:' || a.slice(0, 3) === 'tk:') { const tk = a[0] === 't', id = a.slice(tk ? 3 : 4), F = FOODS[id]; if (F && pay(foodPrice(id, s.lv))) { if (tk) { s.bag[id] = Math.min(99, (s.bag[id] || 0) + 1); toast(F.ic + ' ' + F.n + ' — в рюкзаке'); } else eat(id); } }
    else if (a.slice(0, 4) === 'kwf:') { const id = a.slice(4); if (s.kw.h && FOODS[id] && s.bag[id] > 0) { if (--s.bag[id] <= 0) delete s.bag[id]; s.kw.h = 0; SFX.heal(); toast(KWAMI[s.cls].n + ' наелся и доволен' + (s.kw.c > Date.now() ? '. Ему ещё нужно отдохнуть' : '. Он готов к превращению')); } }
    else if (a.slice(0, 4) === 'use:') { const id = a.slice(4); if (FOODS[id] && s.bag[id] > 0) { if (--s.bag[id] <= 0) delete s.bag[id]; eat(id); } }
    else if (a.slice(0, 4) === 'art:') { const id = a.slice(4); if (!id || (ARTS[id] && s.arts[id])) { s.art = id || null; ME.artN = 0; recalc(); buildMyModel(); SFX.buy(); toast(id ? ARTS[id].ic + ' ' + ARTS[id].n + ' — в руках' : 'Артефакт убран в рюкзак'); } }
    else if (a.slice(0, 4) === 'fit:') { const slot = a[4], id = a.slice(6), T2 = slot === 'o' ? OUTFITS : HATS; if (!id) { s.fit[slot] = null; buildMyModel(); } else if (T2[id]) { if (s.ward.indexOf(id) < 0) { if (pay(T2[id].p)) { s.ward.push(id); s.fit[slot] = id; buildMyModel(); toast(T2[id].ic + ' ' + T2[id].n + ' — куплено и надето'); } } else { s.fit[slot] = id; buildMyModel(); SFX.buy(); } } }
    else if (a === 'talkmore') { if (S.npc) S.npc = Object.assign({}, S.npc, { g: (S.npc.g || 0) + 1 + Math.floor(Math.random() * 5) }); ok = false; }
    else if (a === 'bag') { S.panel = 'bag'; renderPanel(); return; }
    else if (a === 'plot') { const st = storyStep(); if (st && st.t === 'talk') { S.dlg = { t: st.ch, lines: st.say }; S.panel = 'story'; } }
    else if (a === 'plotok') { closePanel(); const st = storyStep(); if (st && st.t === 'talk') storyAdvance(); return; }
    else if (a === 'zin' || a === 'zout') { Store.LS.set('adv_zoom', GFX.zoom(a === 'zin' ? 0.88 : 1.14)); }
    else if (a === 'pvp1' || a === 'pvp0') { s.pvp = a === 'pvp1' ? 1 : 0; toast(s.pvp ? 'Теперь ты сражаешься с игроками вне деревни' : 'Мирный режим: игроки не могут ранить тебя, а ты их'); }
    else if (a[0] === 'q' && a.length > 1 && a !== 'quest') { Store.LS.set('adv_q', a.slice(1)); Store.saveLocal(s); Store.saveCloud(s, true); toast('Перезапускаю игру с новой графикой…'); setTimeout(() => location.reload(), 700); return; }
    else if (a === 'fs') { fsToggle(); return; }
    else if (a === 'mus') { AU.mus = AU.mus ? 0 : 1; Store.LS.set('adv_mus', AU.mus); ok = false; }
    else if (a === 'help' || a === 'menu') { S.panel = a; renderPanel(); return; }
    else if (a === 'logout') { Store.saveLocal(s); Net.ev(['bye', ME.id]); Store.saveCloud(s, true).then(() => { Store.logout(); location.reload(); }); toast('Сохраняю и выхожу…'); return; }
    if (ok) markDirty(true); renderPanel();
  }

  /* ---------- HUD ---------- */
  let mapImg = null, mmT = 0; const hc = {};
  function setTxt(id, v) { if (hc[id] !== v) { hc[id] = v; $(id).textContent = v; } }
  let stoT = 0;
  function hud(dt) {
    const s = S.save, h = HERO[s.cls];
    const w = (id, f) => { const v = Math.round(clamp(f, 0, 1) * 100) + '%'; if (hc[id] !== v) { hc[id] = v; $(id).firstElementChild.style.width = v; } };
    w('bHp', ME.hp / ME.mhp); w('bMp', ME.mp / ME.mmp); w('bXp', s.xp / xpNeed(s.lv));
    const hs = Math.max(0, Math.ceil(ME.hp)) + ' / ' + ME.mhp; if (hc.hs !== hs) { hc.hs = hs; $('bHp').lastElementChild.textContent = hs; }
    const ms = Math.floor(ME.mp) + ' / ' + ME.mmp; if (hc.ms !== ms) { hc.ms = ms; $('bMp').lastElementChild.textContent = ms; }
    setTxt('lvl', String(s.lv)); setTxt('goldB', '💰 ' + fmt(s.gold) + '  ' + (s.food < 20 ? '🍽️' : '🍖') + ' ' + Math.round(s.food) + (s.fb ? ' ✨' : '')); setTxt('potN', String(s.pot));
    const cd = (id, v, mx) => { const f = v > 0 ? clamp(v / mx, 0, 1).toFixed(2) : '0'; if (hc['c' + id] !== f) { hc['c' + id] = f; $(id).style.setProperty('--cd', f); } };
    { const ks = kwState(), kk = ks + (ks === 'on' ? Math.ceil((s.kw.a - Date.now()) / 60000) : ''), b = $('bKw'); if (hc.kw !== kk) { hc.kw = kk; b.classList.toggle('hidden', ks === 'lock'); b.classList.toggle('rdy', ks === 'ready'); b.classList.toggle('on', ks === 'on'); b.lastElementChild.textContent = ks === 'on' ? Math.ceil((s.kw.a - Date.now()) / 60000) + ' мин' : ks === 'hungry' ? '🍽️' : ''; } cd('bKw', ks === 'cd' ? (s.kw.c - Date.now()) / 1000 : 0, KW_CD); }
    if (hc.grim !== s.grim) { hc.grim = s.grim; $('bG').classList.toggle('hidden', !s.grim); } if (s.grim) { const r2 = RUNES[s.rune2]; cd('bG', ME.cds[7], r2 ? r2.cd : 1); const k7 = !r2 ? 'E' : ME.mp < r2.mp ? 'M' : ''; if (hc.k7 !== k7) { hc.k7 = k7; $('bG').classList.toggle('nomp', k7 === 'M'); $('bG').lastElementChild.textContent = k7 === 'E' ? '➕' : ''; } }
    cd('bAtk', ME.cds[0], h.basic.cd); cd('bPot', ME.potCd, 6); cd('bU', ME.cds[5], h.ult.cd); { const lk = s.lv < ULT_LV, nm = !lk && ME.mp < ME.mmp * h.ult.mpP, key = (lk ? 'L' : '') + (nm ? 'M' : '') + (ME.cds[5] > 0 ? '' : 'R'); if (hc.ku !== key) { hc.ku = key; const b = $('bU'); b.classList.toggle('lock', lk); b.classList.toggle('nomp', nm); b.classList.toggle('rdy', !lk && !nm && ME.cds[5] <= 0); b.lastElementChild.textContent = lk ? '🔒' : ''; } } { const pk = s.pet && PETS[s.pet.k] ? s.pet.k : ''; if (hc.pk !== pk) { hc.pk = pk; setupButtons(); } if (pk) cd('bPet', ME.cds[6], PETS[pk].sup.cd); } { const rn = RUNES[s.rune]; if (rn) { cd('bA4', ME.cds[4], rn.cd); const nm = ME.mp < rn.mp; if (hc.k4 !== nm) { hc.k4 = nm; $('bA4').classList.toggle('nomp', nm); } } }
    h.ab.forEach((a, i) => { const b = $('bA' + (i + 1)); cd('bA' + (i + 1), ME.cds[i + 1], a.cd); const lk = s.ab[i] < 1, nm = !lk && ME.mp < a.mp, key = (lk ? 'L' : '') + (nm ? 'M' : ''); if (hc['k' + i] !== key) { hc['k' + i] = key; b.classList.toggle('lock', lk); b.classList.toggle('nomp', nm); b.lastElementChild.textContent = lk ? '🔒' : ''; } });
    const n = S.panel ? null : nearNpc(), ak = n ? n.n + n.x : ''; if (hc.act !== ak) { hc.act = ak; const b = $('bAct'); b.classList.toggle('hidden', !n); if (n) b.textContent = (n.spot ? n.ic + ' ' + n.n : n.chest ? '📦 Открыть сундук' : n.way ? '🌀 Путевой камень' : n.gate != null ? '🌀 Войти во врата' : n.door ? (n.out ? '🚪 Выйти на улицу' : n.ic + ' Войти: ' + n.n) : '💬 ' + n.n.split(' ')[0]) + (TOUCH ? '' : ' (E)'); }
    const rm = roomAt(ME.x, ME.z); S.room = rm;
    const vz = rm ? null : villageAt(ME.x, ME.z, 1), z = rm ? 'r' + rm.id : vz ? vz.id : biomeAt(ME.x, ME.z); if (rm) { if (z !== lastZone) { lastZone = z; setTxt('zone', rm.n); } } else if (z !== lastZone) { lastZone = z; const nm = vz ? vz.n : BIOMES[z].n; setTxt('zone', nm); banner(nm, vz ? 'Деревня · здесь безопасно' : 'Монстры ' + lvlAt(ME.x, ME.z) + '+ уровня'); if (vz) { if (s.vis.indexOf(vz.id) < 0) { s.vis.push(vz.id); toast('Открыта деревня «' + vz.n + '». Теперь сюда можно переноситься через путевой камень'); SFX.lvl(); } if (s.home !== vz.id) { s.home = vz.id; markDirty(true); } } }
    const sst = storyStep(); if (sst && sst.t === 'visit' && vz && vz.id === sst.v) storyAdvance();
    stoT -= dt; if (stoT <= 0) { stoT = 0.5; const st2 = storyStep(), tg = st2 && storyTarget(); let tx = st2 ? '<b>' + esc(st2.ch.split('.')[0]) + ':</b> ' + esc(st2.o) + (st2.t === 'kill' ? ' (' + s.sk + '/' + st2.n + ')' : '') : '<b>Легенда завершена 👑</b>'; let tg2 = tg; if (tg) { const ox0 = S.room ? S.room.ex.x : ME.x, oz0 = S.room ? S.room.ex.z : ME.z, Wm = worldAt(ox0, oz0), Wt = worldAt(tg.x, tg.z); if (Wm !== Wt) { const gt = gateToward(Wm, Wt); if (gt) tg2 = { x: gt.x, z: gt.z, gate: 1 }; } }
      if (tg) { const tgx = tg2, ox = S.room ? S.room.ex.x : ME.x, oz = S.room ? S.room.ex.z : ME.z, dx = tgx.x - ox, dz = tgx.z - oz, dd = Math.hypot(dx, dz); S.stg = tgx; if (tgx.gate) tx += ' <i>через врата</i>'; if (dd > 14) tx += ' <i>' + DIRS[Math.round(Math.atan2(dx, -dz) / (Math.PI / 4) + 8) % 8] + ' ' + Math.round(dd) + ' м</i>'; } else S.stg = null; if (hc.st !== tx) { hc.st = tx; $('story').innerHTML = tx; } }
    const q = s.q, qs = q ? '<b>Задание:</b> ' + esc(MOBS[q.k].n) + ' ' + q.have + '/' + q.need : ''; if (hc.q !== qs) { hc.q = qs; $('quest').innerHTML = qs; $('quest').classList.toggle('hidden', !q); }
    setTxt('online', (Net.up ? '🟢 ' : '🔴 ') + 'игроков: ' + (others.size + 1));
    mmT -= dt; if (mmT <= 0) { mmT = 0.25; drawMap(); }
    S.saveT += dt; if (S.saveT > 12) { S.saveT = 0; if (S.dirty) { S.dirty = false; Store.saveLocal(s); Store.saveCloud(s, false); } }
  }
  const mapImgs = {};
  function drawMap() {
    const c = $('mm'), x = c.getContext('2d'), n = c.width, px = S.room ? S.room.ex.x : ME.x, pz = S.room ? S.room.ex.z : ME.z, W = worldAt(px, pz), sc = W.b ? W.R : WR, fx = v => ((v - W.cx) / sc * 0.5 + 0.5) * n, fz = v => ((v - W.cz) / sc * 0.5 + 0.5) * n, here = (a, b) => worldAt(a, b) === W;
    const img = mapImgs[W.id] || (mapImgs[W.id] = GFX.mapImage(108, W));
    x.clearRect(0, 0, n, n); x.save(); x.beginPath(); x.arc(n / 2, n / 2, n / 2, 0, 7); x.clip(); x.imageSmoothingEnabled = true; x.drawImage(img, 0, 0, n, n);
    x.fillStyle = '#ff4a4a'; for (const m of mobs) { if (m.st === 3 || !here(m.hx, m.hz)) continue; if (m.K.boss) { x.font = '16px serif'; x.textAlign = 'center'; x.fillText('👑', fx(m.hx), fz(m.hz) + 5); x.fillStyle = '#ff4a4a'; } else if (!S.room && Math.abs(m.x - ME.x) < 60 && Math.abs(m.z - ME.z) < 60) x.fillRect(fx(m.x) - 1.5, fz(m.z) - 1.5, 3, 3); }
    x.font = '15px serif'; x.textAlign = 'center'; for (const v of VILLAGES) if (here(v.x, v.z) && S.save.vis.indexOf(v.id) >= 0) x.fillText('🏠', fx(v.x), fz(v.z) + 5);
    for (const g of GATES) if (here(g.x, g.z)) x.fillText('🌀', fx(g.x), fz(g.z) + 5);
    if (S.stg && here(S.stg.x, S.stg.z)) { const k = 0.5 + 0.5 * Math.sin(S.rt * 5); x.strokeStyle = '#ffe06a'; x.lineWidth = 3; x.beginPath(); x.arc(fx(S.stg.x), fz(S.stg.z), 7 + k * 5, 0, 7); x.stroke(); x.fillStyle = '#ffe06a'; x.beginPath(); x.arc(fx(S.stg.x), fz(S.stg.z), 3, 0, 7); x.fill(); }
    for (const p of others.values()) { if (!here(p.x, p.z)) continue; x.fillStyle = '#4ad0ff'; x.beginPath(); x.arc(fx(p.x), fz(p.z), 4, 0, 7); x.fill(); x.strokeStyle = '#04243a'; x.lineWidth = 1.5; x.stroke(); }
    x.translate(fx(px), fz(pz)); x.rotate(-ME.rot + Math.PI); x.fillStyle = '#fff'; x.strokeStyle = '#000'; x.lineWidth = 2; x.beginPath(); x.moveTo(0, -8); x.lineTo(6, 6); x.lineTo(0, 3); x.lineTo(-6, 6); x.closePath(); x.stroke(); x.fill(); x.restore();
  }

  /* ---------- управление ---------- */
  function bindUI() {
    $('tLogin').onclick = () => setMode('login'); $('tReg').onclick = () => setMode('reg');
    $('aGo').onclick = () => doAuth(); $('aResume').onclick = () => doAuth('resume'); $('aLocal').onclick = () => doAuth('local');
    $('aPass').addEventListener('keydown', e => { if (e.key === 'Enter') doAuth(); });
    $('heroList').addEventListener('click', e => { const c = e.target.closest('.hc'); if (c) selectHero(c.dataset.h); });
    $('pickGo').onclick = confirmPick;
    $('pX').onclick = closePanel; $('panel').addEventListener('click', e => { if (e.target === $('panel')) closePanel(); });
    $('pBody').addEventListener('click', e => { const b = e.target.closest('[data-act]'); if (b && !b.disabled) panelAct(b.dataset.act); });
    $('fsB').onclick = fsToggle;
    $('bagB').onclick = () => openPanel('bag'); $('menuB').onclick = () => openPanel('menu'); $('me').onclick = () => openPanel('menu');
    const press = (id, down, upf) => { const b = $(id); b.addEventListener('pointerdown', e => { e.preventDefault(); actx(); down(); }); if (upf) { ['pointerup', 'pointercancel', 'pointerleave'].forEach(n => b.addEventListener(n, upf)); } };
    press('bAtk', () => { held.atk = true; held.mouse = false; tryCast(0); }, () => { held.atk = false; });
    press('bA1', () => tryCast(1)); press('bA2', () => tryCast(2)); press('bA3', () => tryCast(3)); press('bPot', usePotion);
    press('bAct', () => { useSpot(nearNpc()); }); press('bA4', () => tryCast(4)); press('bU', () => tryCast(5)); press('bPet', () => tryCast(6)); press('bKw', useKwami); press('bG', () => tryCast(7));
    const jz = $('joyZone'), base = $('joy'), knob = $('knob'); let jc = null;
    const jmove = e => { if (!jc) return; let dx = e.clientX - jc.x, dy = e.clientY - jc.y; const l = Math.hypot(dx, dy), mx = 50; if (l > mx) { dx *= mx / l; dy *= mx / l; } joy.x = dx / mx; joy.y = dy / mx; knob.style.transform = 'translate(' + dx + 'px,' + dy + 'px)'; };
    jz.addEventListener('pointerdown', e => { if (e.pointerType === 'mouse') return; e.preventDefault(); actx(); joy.id = e.pointerId; jz.setPointerCapture(e.pointerId); jc = { x: e.clientX, y: e.clientY }; base.style.left = (e.clientX - 59) + 'px'; base.style.top = (e.clientY - 59) + 'px'; base.style.bottom = 'auto'; base.classList.remove('hidden'); });
    jz.addEventListener('pointermove', e => { if (e.pointerId === joy.id) jmove(e); });
    const jend = e => { if (e.pointerId !== joy.id) return; joy.id = null; jc = null; joy.x = joy.y = 0; knob.style.transform = ''; };
    jz.addEventListener('pointerup', jend); jz.addEventListener('pointercancel', jend);
    const KM = { KeyW: 'up', ArrowUp: 'up', KeyS: 'down', ArrowDown: 'down', KeyA: 'left', ArrowLeft: 'left', KeyD: 'right', ArrowRight: 'right' };
    window.addEventListener('keydown', e => {
      if (e.target.tagName === 'INPUT') return; if (S.phase !== 'play') return;
      if (KM[e.code]) { K[KM[e.code]] = 1; e.preventDefault(); return; } if (e.repeat) return; actx();
      if (e.code === 'Escape') { if (S.panel) closePanel(); else openPanel('menu'); return; } if (S.panel) return;
      if (e.code === 'Space' || e.code === 'KeyJ') { held.atk = true; held.mouse = false; e.preventDefault(); }
      else if (e.code === 'Digit1' || e.code === 'KeyQ') tryCast(1); else if (e.code === 'Digit2') tryCast(2); else if (e.code === 'Digit3' || e.code === 'KeyR') tryCast(3);
      else if (e.code === 'KeyB' || e.code === 'KeyI') openPanel('bag');
      else if (e.code === 'Digit7' || e.code === 'KeyV') useKwami();
      else if (e.code === 'Digit8' || e.code === 'KeyG') tryCast(7);
      else if (e.code === 'Digit5' || e.code === 'KeyX') tryCast(5); else if (e.code === 'Digit6' || e.code === 'KeyC') tryCast(6);
      else if (e.code === 'Digit4' || e.code === 'KeyT') tryCast(4); else if (e.code === 'KeyF') usePotion(); else if (e.code === 'KeyE' || e.code === 'Enter') { if (!useSpot(nearNpc())) tryCast(2); }
    });
    window.addEventListener('keyup', e => { if (KM[e.code]) K[KM[e.code]] = 0; if (e.code === 'Space' || e.code === 'KeyJ') held.atk = false; });
    window.addEventListener('blur', () => { K.up = K.down = K.left = K.right = 0; held.atk = false; });
    const cv = $('cv');
    const md = e => { if (e.pointerType !== 'mouse' || e.button !== 0 || S.phase !== 'play' || S.panel) return; actx(); mouse.x = e.clientX; mouse.y = e.clientY; held.atk = true; held.mouse = true; };
    cv.addEventListener('pointerdown', md); jz.addEventListener('pointerdown', md);
    window.addEventListener('pointermove', e => { if (e.pointerType === 'mouse') { mouse.x = e.clientX; mouse.y = e.clientY; } });
    window.addEventListener('pointerup', e => { if (e.pointerType === 'mouse' && held.mouse) { held.atk = false; held.mouse = false; } });
    window.addEventListener('contextmenu', e => e.preventDefault());
    window.addEventListener('wheel', e => { if (S.phase === 'play' && !S.panel) Store.LS.set('adv_zoom', GFX.zoom(e.deltaY > 0 ? 1.08 : 0.93)); }, { passive: true });
    const flush = () => { if (S.save && ME) { Store.saveLocal(S.save); Store.beacon(S.save); } };
    document.addEventListener('visibilitychange', () => { if (document.hidden) flush(); }); window.addEventListener('pagehide', () => { if (ME) Net.ev(['bye', ME.id]); flush(); });
  }

  /* ---------- главный цикл ---------- */
  let last = 0, pvT = 0, fpsN = 0, fpsT = 0, fpsDone = false;
  function frame(now) {
    requestAnimationFrame(frame); const rdt = Math.min(1, (now - last) / 1000 || 0.016), dt = Math.min(0.1, rdt); last = now; S.time += dt; S.rt += rdt; S.rdt = rdt;
    if (S.phase === 'play') {
      if (!fpsDone && S.time > 4) { fpsN++; fpsT += rdt; if (fpsN >= 240 || fpsT > 12) { fpsDone = true; if (fpsT / fpsN > 0.045 && GFX.q !== 'low' && !document.hidden) toast('Игра идёт медленно? В меню ☰ можно выбрать графику попроще'); } }
      // если устройство не успевает (например, нагрелось за долгую игру), картинка понемногу становится менее чёткой, зато игра остаётся плавной
      if (!window.ADV_NO_AR && !document.hidden && rdt < 0.5) { arT += rdt; arN++; if (arT >= 3) { const avg = arT / arN; arT = arN = 0; if (avg > 0.042 && arK > 0.55) { arK = Math.max(0.55, arK - 0.15); arUp = 0; GFX.scale(arK); } else if (avg < 0.021 && arK < 1) { if (++arUp >= 4) { arUp = 0; arK = Math.min(1, arK + 0.15); GFX.scale(arK); } } else arUp = 0; } }
      updMe(dt); updOthers(dt); netTick(rdt); if (isHost) updMobsHost(dt); else updMobsClient(dt); updProjs(dt); drawMobs(dt); hud(dt);
      GFX.cam(ME.x, ME.y, ME.z, dt); GFX.ambient(dt, ME.x, ME.y, ME.z); GFX.updateEnv(dt, ME.x, ME.z, S.time);
      updWalkers(dt);
      for (const o of npcs) { if (o.n.door || o.n.spot || o.n.gate != null) { if (Math.abs(o.n.x - ME.x) < 50 && Math.abs(o.n.z - ME.z) < 50) { o.m.userData.icon.position.y = (o.n.out ? 1.6 : 3.4) + Math.sin(S.time * 2.4) * 0.12; o.m.userData.ring.rotation.y = S.time; } continue; } if (o.n.way) { o.m.userData.cr.rotation.y = S.time * 1.5; o.m.userData.cr.position.y = 2.5 + Math.sin(S.time * 2) * 0.12; continue; } { const ax = Math.abs(o.n.x - ME.x), az = Math.abs(o.n.z - ME.z); o.m.visible = ax < NPC_V && az < NPC_V; if (ax > 60 || az > 60) continue; } o.m.userData.icon.position.y = 3.9 + Math.sin(S.time * 2.4) * 0.12; GFX.animHero(o.m, { t: S.time + o.n.x, mv: 0, atk: -1, cast: -1, dead: false }); }
      drawChests();
    } else if (S.phase === 'pick') {
      const port = window.innerWidth < window.innerHeight; if (port) GFX.camFix(0, 501.3, 9.4, 0, 499.5, 0); else GFX.camFix(1.9, 501.6, 6.0, 1.9, 501.05, 0); GFX.updateEnv(dt, 0, 0, S.time);
      if (preview) { pvT += dt; const k = (pvT % 3.2); preview.rotation.y = 0.25 + Math.sin(S.time * 0.6) * 0.8; GFX.animHero(preview, { t: S.time, mv: 0, atk: k > 2.6 && k < 3 ? (k - 2.6) / 0.4 : -1, cast: -1, dead: false }); }
    } else { GFX.camOrbit(0, 2, 0, 34, 13, S.time * 0.06 + 0.9); GFX.updateEnv(dt, 0, 0, S.time); for (const o of npcs) if (!o.n.way && !o.n.door && !o.n.spot && o.n.gate == null && o.n.x < 400 && o.n.x > -400) GFX.animHero(o.m, { t: S.time + o.n.x, mv: 0, atk: -1, cast: -1, dead: false }); }
    GFX.updateFx(dt); updTexts(dt); GFX.render();
  }
  function boot() {
    if (!window.THREE) { $('loadT').textContent = 'Не загрузилась графика. Проверь интернет и обнови страницу.'; return; }
    try { GFX.init($('cv'), Store.LS.get('adv_q', TOUCH ? 'med' : 'high')); } catch (e) { $('loadT').textContent = 'Устройство не смогло запустить 3D-графику: ' + e.message; return; }
    perfDist();
    try { GFX.zoom(+Store.LS.get('adv_zoom', 0.9) || 0.9, true); } catch (e) {}
    buildNpcs(); initMobs(); bindUI(); requestAnimationFrame(frame); $('load').classList.add('hidden'); showAuth();
  }
  window.__adv = { S, get ME() { return ME; }, others, mobs, chests, useSpot, recalc, get isHost() { return isHost; }, tryCast, openPanel, panelAct };
  boot();
})();
