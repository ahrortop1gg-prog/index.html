'use strict';
/* ===== Земли Легенд — аккаунты (сервер + устройство) и сеть мира (MQTT) ===== */
const API = 'https://adventure-saves-yaponamama.vercel.app/api/acc';

const Store = (function () {
  const LS = {
    get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { } },
    del(k) { try { localStorage.removeItem(k); } catch (e) { } }
  };
  let login = '', token = '', cloud = false, lastCloud = 0, cloudRev = -1;
  const lk = l => 'adv_sav_' + l.toLowerCase(), pk = l => 'adv_pw_' + l.toLowerCase();
  async function call(body) {
    try {
      const ctl = new AbortController(), tm = setTimeout(() => ctl.abort(), 12000);
      const r = await fetch(API, { method: 'POST', headers: { 'Content-Type': 'text/plain' }, body: JSON.stringify(body), signal: ctl.signal });
      clearTimeout(tm); if (!r.ok) return { ok: false, err: 'net' };
      return await r.json();
    } catch (e) { return { ok: false, err: 'net' }; }
  }
  // отпечаток пароля для входа без интернета (сам пароль на устройстве не хранится)
  async function pwPrint(l, pass) {
    try {
      const enc = new TextEncoder(), key = await crypto.subtle.importKey('raw', enc.encode(pass), 'PBKDF2', false, ['deriveBits']);
      const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', salt: enc.encode('adv|' + l.toLowerCase()), iterations: 60000, hash: 'SHA-256' }, key, 256);
      return Array.from(new Uint8Array(bits)).map(b => b.toString(16).padStart(2, '0')).join('');
    } catch (e) { return null; }
  }
  const best = (a, b) => { a = fixSave(a); b = fixSave(b); if (!a) return b; if (!b) return a; return b.rev > a.rev ? b : a; };
  function enter(l, t, isCloud) { login = l; token = t || ''; cloud = !!isCloud; LS.set('adv_last', { login: l, token: token }); }
  async function register(l, pass) {
    const r = await call({ op: 'register', login: l, pass });
    if (!r.ok) return r;
    enter(r.login, r.token, true); LS.set(pk(l), await pwPrint(l, pass));
    return { ok: true, save: best(null, LS.get(lk(l), null)) };
  }
  async function signIn(l, pass) {
    const local = LS.get(lk(l), null), pp = await pwPrint(l, pass), okLocal = pp && LS.get(pk(l), '') === pp;
    let r = await call({ op: 'login', login: l, pass });
    if (!r.ok && r.err === 'nouser' && local && okLocal) r = await call({ op: 'register', login: l, pass });   // аккаунт был создан без сервера
    if (r.ok) { enter(r.login, r.token, true); LS.set(pk(l), pp); cloudRev = r.save ? (r.save.rev || 0) : -1; return { ok: true, save: best(r.save, local) }; }
    if ((r.err === 'net' || r.err === 'server') && local && okLocal) { enter(l, '', false); return { ok: true, save: fixSave(local), offline: true }; }
    return r;
  }
  async function localOnly(l, pass) {   // сервер недоступен — играем на этом устройстве
    if (LS.get(pk(l), null) && LS.get(pk(l), '') !== await pwPrint(l, pass)) return { ok: false, err: 'badpass' };
    LS.set(pk(l), await pwPrint(l, pass)); enter(l, '', false); return { ok: true, save: fixSave(LS.get(lk(l), null)), offline: true };
  }
  async function resume() {
    const last = LS.get('adv_last', null); if (!last || !last.login) return { ok: false };
    const local = LS.get(lk(last.login), null);
    if (last.token) {
      const r = await call({ op: 'load', login: last.login, token: last.token });
      if (r.ok) { enter(last.login, last.token, true); cloudRev = r.save ? (r.save.rev || 0) : -1; return { ok: true, save: best(r.save, local) }; }
      if (r.err === 'token' || r.err === 'nouser') return { ok: false };
    }
    if (local) { enter(last.login, last.token, false); return { ok: true, save: fixSave(local), offline: true }; }
    return { ok: false };
  }
  function saveLocal(s) { if (login) LS.set(lk(login), s); }
  async function saveCloud(s, force) {
    if (!login || !token || !s) return false;
    if (s.rev === cloudRev) return true;
    const now = Date.now(); if (!force && now - lastCloud < 240000) return false;
    if (now - lastCloud < 20000) return false;
    lastCloud = now; const rev = s.rev;
    const r = await call({ op: 'save', login, token, save: s });
    if (r.ok) { cloudRev = rev; cloud = true; } else if (r.err === 'net') cloud = false;
    return r.ok;
  }
  function beacon(s) {
    if (!login || !token || !s || s.rev === cloudRev) return;
    try { if (navigator.sendBeacon(API, new Blob([JSON.stringify({ op: 'save', login, token, save: s })], { type: 'text/plain' }))) cloudRev = s.rev; } catch (e) { }
  }
  function logout() { login = ''; token = ''; LS.del('adv_last'); }
  return { register, signIn, localOnly, resume, saveLocal, saveCloud, beacon, logout, LS, last: () => LS.get('adv_last', null), get login() { return login; }, get cloud() { return cloud && !!token; } };
})();

const Net = (function () {
  const TS = 'ymadv7/w1/s', TE = 'ymadv7/w1/e';
  let mq = null, up = false; const id = rnd(6);
  let onState = () => { }, onEvent = () => { };
  async function start() {
    if (mq) return true;
    for (let i = 0; i < BROKERS.length && !mq; i++) { const m = new MQ(BROKERS[i]); if (await m.start(6000)) mq = m; else m.close(); }
    if (!mq) return false;
    up = true; mq.onState = ok => { up = ok; };
    mq.onMsg = (t, b) => { let o; try { o = JSON.parse(td.decode(b)); } catch (e) { return; } if (!Array.isArray(o) || o[1] === id) return; if (t === TS) onState(o); else onEvent(o); };
    mq.sub(TS); mq.sub(TE);
    document.addEventListener('visibilitychange', () => { if (!document.hidden && mq) mq.nudge(); });
    return true;
  }
  function state(a) { if (mq && up && mq.ok) mq.pub(TS, JSON.stringify(a)); }
  function ev(a) { if (mq && up && mq.ok) mq.pub(TE, JSON.stringify(a)); }
  return { start, state, ev, id, set onState(f) { onState = f; }, set onEvent(f) { onEvent = f; }, get up() { return !!(mq && up && mq.ok); } };
})();
