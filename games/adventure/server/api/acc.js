// Сервер аккаунтов игры «Земли Легенд»: логин/пароль и сохранения (Vercel Functions + Vercel Blob).
import { put, get } from '@vercel/blob';
import crypto from 'node:crypto';

const SECRET = crypto.createHash('sha256').update('adv1|' + (process.env.ADV_SECRET || '')).digest();
const RE_LOGIN = /^[A-Za-zА-Яа-яЁё0-9_\-]{3,16}$/;

function cors(res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, GET, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  res.setHeader('Cache-Control', 'no-store');
}
async function readJson(path) {
  const r = await get(path, { access: 'private', useCache: false });
  if (!r || r.statusCode !== 200) return null;
  try { return JSON.parse(await new Response(r.stream).text()); } catch (e) { return null; }
}
async function writeJson(path, obj, overwrite) {
  await put(path, JSON.stringify(obj), { access: 'private', allowOverwrite: overwrite !== false, addRandomSuffix: false, contentType: 'application/json' });
}
const keyOf = login => crypto.createHash('sha256').update('u|' + login.toLowerCase()).digest('hex').slice(0, 40);
const tokenOf = key => crypto.createHmac('sha256', SECRET).update(key).digest('hex');
const hashPw = (pass, salt) => crypto.scryptSync(pass, salt, 32).toString('hex');
function safeEq(a, b) { const x = Buffer.from(String(a)), y = Buffer.from(String(b)); return x.length === y.length && crypto.timingSafeEqual(x, y); }

export default async function handler(req, res) {
  cors(res);
  if (req.method === 'OPTIONS') return res.status(204).end();
  try {
    if (req.method === 'GET') {
      const out = { ok: true, v: 1, secret: !!process.env.ADV_SECRET };
      if (req.query && req.query.deep) {
        const k = 'ping/' + Date.now() + '.json';
        await writeJson('ping/last.json', { t: Date.now(), k });
        const back = await readJson('ping/last.json');
        out.store = !!(back && back.k === k);
      }
      return res.status(200).json(out);
    }
    let b = req.body;
    if (Buffer.isBuffer(b)) b = b.toString('utf8');
    if (typeof b === 'string') { try { b = JSON.parse(b); } catch (e) { b = null; } }
    if (!b || typeof b !== 'object') return res.status(200).json({ ok: false, err: 'bad' });
    const login = String(b.login || '').trim();
    if (!RE_LOGIN.test(login)) return res.status(200).json({ ok: false, err: 'login' });
    const key = keyOf(login);

    if (b.op === 'register') {
      const pass = String(b.pass || '');
      if (pass.length < 4 || pass.length > 64) return res.status(200).json({ ok: false, err: 'pass' });
      if (await readJson('acc/' + key + '.json')) return res.status(200).json({ ok: false, err: 'taken' });
      const salt = crypto.randomBytes(16).toString('hex');
      try { await writeJson('acc/' + key + '.json', { login, salt, hash: hashPw(pass, salt), t: Date.now() }, false); }
      catch (e) { return res.status(200).json({ ok: false, err: 'taken' }); }
      return res.status(200).json({ ok: true, login, token: tokenOf(key), save: null });
    }
    if (b.op === 'login') {
      const pass = String(b.pass || '');
      const acc = await readJson('acc/' + key + '.json');
      if (!acc) return res.status(200).json({ ok: false, err: 'nouser' });
      if (!safeEq(hashPw(pass, acc.salt), acc.hash)) return res.status(200).json({ ok: false, err: 'badpass' });
      const save = await readJson('sav/' + key + '.json');
      return res.status(200).json({ ok: true, login: acc.login, token: tokenOf(key), save });
    }
    if (b.op === 'load') {
      if (!safeEq(b.token || '', tokenOf(key))) return res.status(200).json({ ok: false, err: 'token' });
      return res.status(200).json({ ok: true, login, save: await readJson('sav/' + key + '.json') });
    }
    if (b.op === 'save') {
      if (!safeEq(b.token || '', tokenOf(key))) return res.status(200).json({ ok: false, err: 'token' });
      const s = JSON.stringify(b.save || null);
      if (!b.save || typeof b.save !== 'object' || s.length > 16000) return res.status(200).json({ ok: false, err: 'size' });
      await writeJson('sav/' + key + '.json', b.save);
      return res.status(200).json({ ok: true });
    }
    return res.status(200).json({ ok: false, err: 'op' });
  } catch (e) {
    return res.status(200).json({ ok: false, err: 'server', msg: String(e && e.message || e).slice(0, 200) });
  }
}
