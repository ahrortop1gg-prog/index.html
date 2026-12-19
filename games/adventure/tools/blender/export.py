"""Упаковка деталей в games/adventure/js/models.js"""
import pickle, json, base64, numpy as np, sys
sys.path.insert(0, '/home/claude/bl')
import blx
P = pickle.load(open('/home/claude/bl/parts.pkl', 'rb')); BI = {n: i for i, n in enumerate(blx.BONES)}
S = 8192; COV = ['shirt_s', 'shirt_l', 'pants', 'boots', 'bracers', 'gloves', 'cuirass']
vb = bytearray(); ib = bytearray(); cb = bytearray(); man = {}
def joints(bt):
    J = P['body_' + bt]['J']; out = []
    for n in blx.BONES:
        base = n[:-1] if n[-1] in 'LR' else n; p = np.array(J[base], dtype=np.float64)
        if n.endswith('L'): p = p * [-1, 1, 1]
        out.append([round(float(x), 4) for x in p])
    return out
for name in sorted(P):
    p = P[name]; v = p['v'].astype(np.float64); f = p['f'].astype(np.int64); n = p['n'].astype(np.float64)
    if 'W' in p: W = p['W']
    else: W = np.zeros((len(v), len(blx.BONES)), np.float32); W[:, BI[p['bone']]] = 1
    if p.get('flat'):
        fn = np.cross(v[f[:, 1]] - v[f[:, 0]], v[f[:, 2]] - v[f[:, 0]]); fn /= np.maximum(np.linalg.norm(fn, axis=1, keepdims=True), 1e-12)
        idx = f.reshape(-1); v = v[idx]; W = W[idx]; n = np.repeat(fn, 3, axis=0); f = np.arange(len(v)).reshape(-1, 3)
    assert len(v) < 65536
    bi = np.argsort(-W, axis=1)[:, :3]; bw = np.take_along_axis(W, bi, axis=1); bw = bw / bw.sum(1, keepdims=True)
    q = np.round(bw * 255).astype(int); q[:, 0] = 255 - q[:, 1] - q[:, 2]
    rec = np.zeros(len(v), dtype=[('p', '<i2', 3), ('n', 'i1', 3), ('pad', 'u1'), ('b', 'u1', 3), ('w', 'u1', 2), ('pad2', 'u1')])
    rec['p'] = np.round(v * S).astype(np.int16); rec['n'] = np.clip(np.round(n * 127), -127, 127).astype(np.int8); rec['b'] = bi; rec['w'] = q[:, :2]
    ent = [len(vb), len(v), len(ib), len(f), int(p['slot']), int(bool(p.get('metal'))) | (2 if p.get('glow') else 0), -1]
    vb += rec.tobytes(); ib += f.astype('<u2').tobytes()
    if 'cover' in p:
        m = np.zeros(len(f), np.uint8)
        for k, c in enumerate(COV): m |= (p['cover'][c].astype(np.uint8) << k)
        ent[6] = len(cb); cb += m.tobytes()
    man[name] = ent
blob = bytes(vb) + bytes(ib) + bytes(cb)
hdr = dict(s=S, bones=blx.BONES, parent=[BI.get(blx.PARENT.get(n), -1) if n in blx.PARENT else -1 for n in blx.BONES], J=dict(m=joints('m'), f=joints('f')), cov=COV, vlen=len(vb), ilen=len(ib), parts=man)
js = '/* Модели героев: слеплены и обработаны в Blender, собраны tools/blender/export.py. Не править руками. */\nwindow.ADV_MODELS=' + json.dumps(hdr, separators=(',', ':')) + ';\nwindow.ADV_MODELS.bin="' + base64.b64encode(blob).decode() + '";\n'
open('/home/claude/index.html/games/adventure/js/models.js', 'w').write(js)
print('вершин', len(vb) // 16, 'треугольников', len(ib) // 6, 'файл КБ', len(js) // 1024)
