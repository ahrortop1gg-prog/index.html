"""Сборка всех деталей: лепка -> упрощение в Блендере -> веса -> кэш parts.pkl"""
import sys, time, pickle, numpy as np
sys.path.insert(0, '/home/claude/bl')
import blx, body, heads
from sdf import *
from scipy.spatial import cKDTree
only = set(sys.argv[1].split(',')) if len(sys.argv) > 1 and sys.argv[1] != 'all' else None
try: OUT = pickle.load(open('/home/claude/bl/parts.pkl', 'rb'))
except Exception: OUT = {}
blx.reset()
NB = len(blx.BONES); BI = {n: i for i, n in enumerate(blx.BONES)}

def autobox(f, lo, hi, vox):
    lo = np.array(lo, dtype=np.float64); hi = np.array(hi, dtype=np.float64); c = 0.02
    n = np.ceil((hi - lo) / c).astype(int) + 1
    g = np.stack(np.meshgrid(*[lo[i] + np.arange(n[i]) * c for i in range(3)], indexing='ij'), axis=-1).reshape(-1, 3).astype(np.float32)
    d = f(g); m = g[d < c * 1.3]
    if len(m) == 0: m = g[d < c * 2.5]
    a = np.maximum(m.min(0) - c - vox * 2, lo); b = np.minimum(m.max(0) + c + vox * 2, hi)
    return a, b

def sculpt(name, spec, lo, hi, vox):
    t = time.time(); f = spec['f']; vx = spec.get('vox', vox)
    a, b = autobox(f, lo, hi, vx)
    ext = float((b - a).max())
    if 'vox' not in spec: vx = float(np.clip(ext / 110.0, 0.0012, vox))
    v, fc = mesh(f, a, b, vx)
    v2, f2 = blx.decimate(v, fc, spec['tris'], weld=vx * 0.35)
    n = grad(f, v2, max(vx * 0.8, 0.0015))
    print('%-14s vox %.4f  %6d -> %5d tris  %.1fs' % (name, vx, len(fc), len(f2), time.time() - t), flush=True)
    return v2, f2, n

def top3(W):
    idx = np.argsort(-W, axis=1)[:, :3]; w = np.take_along_axis(W, idx, axis=1); w = w / np.maximum(w.sum(1, keepdims=True), 1e-9)
    return idx.astype(np.uint8), w.astype(np.float32)

for bt in ('m', 'f'):
    B = body.make_body(bt == 'f'); key = 'body_' + bt
    if only is None or key in only or key not in OUT:
        v, f, n = sculpt(key, dict(f=B['f'], tris=3800), B['lo'], B['hi'], 0.006)
        # веса считаем автовесами Блендера на ровной вспомогательной сетке и переносим на рабочую
        cv, cf = mesh(B['f'], B['lo'], B['hi'], 0.011)
        cW, ob, ao = blx.auto_weights(cv, cf, B['J'])
        ok = cW.sum(1) >= 1e-4; print('  вспомогательная сетка: вершин', len(cv), 'без весов', int((~ok).sum()))
        cW = cW[ok] / cW[ok].sum(1, keepdims=True); tr = cKDTree(cv[ok]); dd, jj = tr.query(v, k=4); ww = 1.0 / (dd + 0.003) ** 2; ww /= ww.sum(1, keepdims=True)
        W = np.einsum('vk,vkb->vb', ww, cW[jj]); W = W / W.sum(1, keepdims=True)
        OUT[key] = dict(v=v, f=f, n=n, W=W, J={k: np.array(x) for k, x in B['J'].items()}, slot=0)
    bv = OUT[key]['v']; bW = OUT[key]['W']; tree = cKDTree(bv)
    for pn, spec in B['parts'].items():
        k2 = pn + '_' + bt
        if only is not None and k2 not in only and pn not in only and k2 in OUT: continue
        v, f, n = sculpt(k2, spec, B['lo'], B['hi'], 0.006)
        if 'wbone1' in spec:
            W = np.zeros((len(v), NB), dtype=np.float32); W[:, BI[spec['wbone1']]] = 1
        elif 'wbone' in spec:
            W = np.zeros((len(v), NB), dtype=np.float32); side = np.where(v[:, 0] < 0, 'L', 'R'); mb, mw = spec['wmix']
            for i in range(len(v)): W[i, BI[spec['wbone'] + side[i]]] = 1 - mw; W[i, BI[mb]] = mw
        else:
            dd, jj = tree.query(v, k=4); ww = 1.0 / (dd + 0.004) ** 2; ww /= ww.sum(1, keepdims=True); W = np.einsum('vk,vkb->vb', ww, bW[jj])
        OUT[k2] = dict(v=v, f=f, n=n, W=W, slot=spec['slot'], metal=spec.get('metal', 0), flat=spec.get('flat', 0), glow=spec.get('glow', 0))
    # какие грани тела скрыты под какой одеждой
    cov = {}
    for pn, spec in B['parts'].items():
        if pn not in ('shirt_s', 'shirt_l', 'pants', 'boots', 'bracers', 'gloves', 'cuirass'): continue
        inside = spec['f'](bv) < -0.004; cov[pn] = inside[OUT[key]['f']].all(1)
    OUT[key]['cover'] = cov
HP, lo, hi = heads.parts()
for pn, spec in HP.items():
    if only is not None and pn not in only and pn in OUT: continue
    v, f, n = sculpt(pn, spec, lo, hi, 0.004)
    OUT[pn] = dict(v=v, f=f, n=n, bone='head', slot=spec['slot'], metal=spec.get('metal', 0), flat=spec.get('flat', 0), glow=1 if pn == 'glow_eyes' else 0)
pickle.dump(OUT, open('/home/claude/bl/parts.pkl', 'wb'))
print('деталей', len(OUT), 'вершин', sum(len(o['v']) for o in OUT.values()), 'треугольников', sum(len(o['f']) for o in OUT.values()))
