"""Сборка героя из деталей + позирование (то же, что будет делать игра). Для пробных рендеров."""
import pickle, numpy as np, math
import blx
PARTS = pickle.load(open('/home/claude/bl/parts.pkl', 'rb'))
BI = {n: i for i, n in enumerate(blx.BONES)}

def hexc(h): return np.array([(h >> 16 & 255) / 255, (h >> 8 & 255) / 255, (h & 255) / 255]) ** 2.2
def shade(h, k): return tuple(np.clip(hexc(h) * k, 0, 1))

def outfit(L):
    bt = 'f' if L.get('fem') else 'm'; o = []; B = lambda n, **kw: o.append((n + '_' + bt, kw)); Hd = lambda n, **kw: o.append((n, kw))
    worn = []
    if L.get('metal'):
        for n in ('cuirass', 'pauldrons', 'pants'): B(n)
        B('boots', slot=9, metal=1); B('bracers', slot=13, metal=1); B('gloves', slot=9, metal=1); B('skirt', slot=13, metal=1); B('belt'); B('buckle'); worn = ['cuirass', 'pants', 'boots', 'bracers', 'gloves']
    elif L.get('robe'):
        for n in ('shirt_l', 'robe', 'hem', 'belt', 'buckle', 'boots'): B(n)
        B('pants', slot=1); worn = ['shirt_l', 'boots', 'pants']
    elif L.get('bare'):
        for n in ('pants', 'boots', 'bracers', 'belt', 'buckle', 'loin'): B(n)
        worn = ['pants', 'boots', 'bracers']
    else:
        for n in ('shirt_s', 'pants', 'boots', 'bracers', 'belt', 'buckle', 'skirt'): B(n)
        worn = ['shirt_s', 'pants', 'boots', 'bracers']
    hk = L.get('headk') or ('drg' if L.get('snout') else 'cat' if L.get('ears') == 'cat' else 'gob' if L.get('ears') == 'goblin' else 'orc' if L.get('tusks') else 'skull' if L.get('skull') else 'f' if L.get('fem') else 'm')
    Hd('head_' + hk)
    if hk in ('m', 'f', 'orc'):
        e = 'f' if hk == 'f' else 'm'
        if L.get('eyes'): Hd('glow_eyes')
        else: Hd('eyes_' + e); Hd('iris_' + e); Hd('lids_' + e)
        if not L.get('mask'): Hd('lips_f' if hk == 'f' else 'lips')
        if hk == 'f': Hd('lash')
        if L.get('hat') != 'helmet': Hd('brows_f' if hk == 'f' else 'brows')
    elif hk == 'gob': Hd('eyes_gob'); Hd('iris_gob'); Hd('lids_gob'); Hd('brows')
    elif hk == 'cat': Hd('eyes_cat'); Hd('iris_cat'); Hd('nose_cat'); Hd('muzzle')
    elif hk in ('drg',): Hd('glow_eyes')
    elif hk == 'skull': Hd('glow_eyes'); Hd('teeth')
    if L.get('tusks'): Hd('tusks')
    if L.get('ears') == 'elf': Hd('ear_elf')
    hat = L.get('hat')
    if L.get('hood'): Hd('hood')
    elif hat == 'helmet': Hd('helmet'); Hd('crest')
    elif hat == 'horned': Hd('horned'); Hd('helm_horns')
    else:
        if L.get('mask'): Hd('mask')
        if L.get('mohawk'): Hd('mohawk')
        elif not L.get('bald') and hk in ('m', 'f', 'gob', 'orc') and not (hk in ('gob', 'orc') and not L.get('longhair')):
            Hd('hair_long' if L.get('longhair') else 'hair_slick' if L.get('slick') else 'hair_short')
        if hat == 'wizard': Hd('wizard'); Hd('hatband')
        if hat == 'crown': Hd('crown')
        if hat == 'tricorn': Hd('tricorn'); Hd('skullbadge')
        if hat == 'feathers': Hd('headband'); Hd('feathers')
    if L.get('beard'): Hd('bigbeard' if L.get('bigbeard') else 'beard')
    if L.get('horns'): Hd('horns')
    if L.get('antlers'): Hd('antlers')
    return bt, o, worn

def palette(L):
    sk = L['skin']; P = {0: hexc(sk), 1: hexc(L['body']), 2: shade(L['body'], 0.5), 3: hexc(0x3a2a20), 4: hexc(L['acc']), 5: hexc(L['hair']), 6: hexc(0xf4f0ea), 7: hexc(0x2a1c14), 8: np.clip(hexc(sk) * 0.72 + hexc(0xa03030) * 0.28, 0, 1), 9: hexc(L['body']), 10: hexc(0xd8b040), 11: hexc(0x2a201a), 12: hexc(0xf4ead8), 13: hexc(L['acc']), 14: hexc(L.get('eyes', 0xffd24a)), 15: hexc(L.get('belly', 0xffffff)), 16: hexc(L.get('mohawk', 0)), 17: hexc(L.get('beard', 0)), 18: hexc(L.get('hood') or L.get('mask') or 0), 19: hexc(L.get('horns') if isinstance(L.get('horns'), int) and L.get('horns') > 1 else 0x8a6a4a), 20: hexc(0xbfe6ff), 21: hexc(0x1a1a22), 22: hexc(L['acc']), 23: shade(L['body'], 0.72)}
    return P

def assemble(L):
    bt, o, worn = outfit(L); B = PARTS['body_' + bt]; items = []
    keep = np.ones(len(B['f']), bool)
    for w in worn: keep &= ~B['cover'][w]
    items.append(('body', B['v'], B['f'][keep], B['W'], 0))
    for n, kw in o:
        p = PARTS[n]
        if 'W' in p: W = p['W']
        else: W = np.zeros((len(p['v']), len(blx.BONES)), np.float32); W[:, BI[p['bone']]] = 1
        v = p['v']
        if 'W' not in p: hj = PARTS['body_' + bt]['J']['head']; v = (v - hj) * (L.get('head', 1) * 1.1) + hj
        items.append((n, v, p['f'], W, kw.get('slot', p['slot'])))
    return bt, items

def rx(a): c, s = math.cos(a), math.sin(a); return np.array([[1, 0, 0, 0], [0, c, -s, 0], [0, s, c, 0], [0, 0, 0, 1]])
def ry(a): c, s = math.cos(a), math.sin(a); return np.array([[c, 0, s, 0], [0, 1, 0, 0], [-s, 0, c, 0], [0, 0, 0, 1]])
def rz(a): c, s = math.cos(a), math.sin(a); return np.array([[c, -s, 0, 0], [s, c, 0, 0], [0, 0, 1, 0], [0, 0, 0, 1]])
def tr(p): m = np.eye(4); m[:3, 3] = p; return m
JN = dict(hips='hips', spine='spine', chest='chest', head='head', uarm='uarm', farm='farm', hand='hand', thigh='thigh', shin='shin', foot='foot')

def joints(bt):
    J = PARTS['body_' + bt]['J']; out = {}
    for n in blx.BONES:
        base = n.rstrip('LR') if n[-1] in 'LR' and n not in ('hips',) else n
        p = np.array(J[base], dtype=np.float64)
        if n.endswith('L'): p = p * [-1, 1, 1]
        out[n] = p
    return out

def skin_mats(bt, pose):
    """pose: {bone: (rx, ry, rz)} — как в three.js, порядок XYZ (R = Rx·Ry·Rz)."""
    J = joints(bt); M = {}
    for n in blx.BONES:
        par = blx.PARENT.get(n); r = pose.get(n, (0, 0, 0)); R = rx(r[0]) @ ry(r[1]) @ rz(r[2])
        loc = tr(J[n] - (J[par] if par else 0)) @ R
        M[n] = (M[par] @ loc) if par else loc
    return [M[n] @ tr(-J[n]) for n in blx.BONES]

def posed(items, bt, pose):
    S = np.stack(skin_mats(bt, pose)); out = []
    for name, v, f, W, slot in items:
        vh = np.concatenate([v, np.ones((len(v), 1))], 1)
        pv = np.einsum('vb,bij,vj->vi', W, S, vh)[:, :3]
        out.append((name, pv, f, slot))
    return out

ARM = 0.6
IDLE = dict(uarmR=(0, 0, -ARM), uarmL=(0, 0, ARM), farmR=(-0.25, 0, 0), farmL=(-0.25, 0, 0))
RUN = dict(uarmR=(-0.7, 0, -ARM), uarmL=(0.7, 0, ARM), farmR=(-0.95, 0, 0), farmL=(-0.95, 0, 0), thighR=(0.8, 0, 0), thighL=(-0.8, 0, 0), shinR=(0.15, 0, 0), shinL=(1.1, 0, 0), spine=(0.08, 0.12, 0))
ATK = dict(uarmR=(-2.6, 0, -ARM), uarmL=(0.4, 0, ARM), farmR=(-1.3, 0, 0), farmL=(-0.4, 0, 0), spine=(0, 0.5, 0), thighR=(-0.25, 0, 0), thighL=(0.3, 0, 0))

def render(looks, path, pose=IDLE, views=((0.45, 0.12),), gap=1.15, ortho=None, res=None, center_y=1.08):
    blx.reset(); its = []; n = len(looks)
    for i, L in enumerate(looks):
        bt, items = assemble(L); P = palette(L); h = L.get('h', 1) * 1.0
        for name, v, f, slot in posed(items, bt, pose):
            its.append((v * h + [(i - (n - 1) / 2) * gap, 0, 0], f, tuple(P[slot])))
    return blx.preview(its, path, views=views, res=res or (int(300 * n), 640), center=(0, center_y, 0), ortho=ortho or gap * n * 1.02, samples=12)
