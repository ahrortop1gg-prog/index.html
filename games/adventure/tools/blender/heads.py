"""Головы, причёски, бороды и головные уборы. Всё жёстко привязано к кости головы."""
from sdf import *

C0 = V(0, 1.645, 0.006)   # сустав головы


def A(x, y, z):
    return C0 + V(x, y, z)


def flat(f, sx=1.0, sy=1.0, sz=1.0, c=(0, 0, 0)):
    """Сплющить форму вокруг точки c (масштаб осей)."""
    s = V(sx, sy, sz); c = V(*c); m = float(min(sx, sy, sz))
    return lambda q: f((q - c) / s + c) * m


def head_sdf(kind):
    K = dict(cr=(0.112, 0.125, 0.132), jaw=(0.088, 0.105, 0.1), chin=(0.045, 0.035, 0.04), chz=0.078, brow=0.021, nose=(0.013, 0.019, 0.148, 0.137), eye=0.027, ear='h', cheek=0.034, jc=0.03)
    if kind == 'f':
        K.update(cr=(0.108, 0.125, 0.13), jaw=(0.079, 0.1, 0.094), chin=(0.036, 0.03, 0.034), chz=0.07, brow=0.013, nose=(0.01, 0.015, 0.145, 0.138), eye=0.029, cheek=0.03, jc=0.02)
    if kind == 'gob':
        K.update(cr=(0.128, 0.112, 0.128), jaw=(0.094, 0.095, 0.098), chin=(0.034, 0.03, 0.034), chz=0.085, brow=0.028, nose=(0.016, 0.027, 0.205, 0.118), eye=0.034, ear='gob', cheek=0.038)
    if kind == 'orc':
        K.update(cr=(0.118, 0.118, 0.13), jaw=(0.104, 0.108, 0.104), chin=(0.06, 0.042, 0.05), chz=0.092, brow=0.032, nose=(0.02, 0.026, 0.14, 0.14), eye=0.028, ear='orc', cheek=0.04, jc=0.042)
    if kind == 'skull':
        K.update(jaw=(0.078, 0.1, 0.092), chin=(0.04, 0.03, 0.034), brow=0.018, eye=0.04, ear=None, cheek=0.03, jc=0.022)
    if kind == 'cat':
        K.update(cr=(0.122, 0.118, 0.128), jaw=(0.094, 0.092, 0.094), chin=(0.03, 0.026, 0.03), chz=0.07, brow=0.012, eye=0.034, ear='cat', cheek=0.04)
    if kind == 'drg':
        K.update(cr=(0.11, 0.112, 0.125), jaw=(0.086, 0.09, 0.1), chin=(0.03, 0.026, 0.03), brow=0.03, eye=0.028, ear=None, cheek=0.03)

    def f(p):
        q = mirror(p)
        d = ell(q, A(0, 0.2, -0.012), K['cr'])
        d = smin(d, ell(q, A(0, 0.115, 0.028), K['jaw']), 0.04)
        d = smin(d, ell(q, A(0, 0.045, K['chz']), K['chin']), 0.03)
        d = smin(d, sph(q, A(0.068, 0.07, 0.0), K['jc']), 0.03)
        d = smin(d, rcone(q, A(0, 0.2, 0.104), A(0.06, 0.198, 0.094), K['brow'], K['brow'] * 0.95), 0.02)
        d = smin(d, ell(q, A(0.062, 0.135, 0.075), (K['cheek'], 0.03, 0.03)), 0.03)
        d = smin(d, rcone(q, A(0, -0.04, -0.008), A(0, 0.08, 0.0), 0.057, 0.06), 0.03)
        if kind in ('m', 'f', 'gob', 'orc'):
            n = K['nose']
            d = smin(d, rcone(q, A(0, 0.192, 0.116), A(0, n[3], n[2]), n[0], n[1]), 0.012)
            d = smin(d, sph(q, A(n[1] * 0.85, n[3] - 0.006, n[2] - 0.02), n[1] * 0.66), 0.01)
            d = smax(d, -ell(q, A(0, 0.083, 0.128), (0.03 if kind != 'gob' else 0.046, 0.004, 0.02)), 0.004)
        if kind == 'orc':
            d = smin(d, ell(q, A(0, 0.07, 0.1), (0.06, 0.03, 0.04)), 0.02)
        if kind == 'cat':
            d = smin(d, ell(q, A(0.02, 0.105, 0.118), (0.036, 0.03, 0.036)), 0.02)
            d = smax(d, -ell(q, A(0, 0.086, 0.15), (0.004, 0.02, 0.02)), 0.004)
        if kind == 'drg':
            d = smin(d, rcone(q, A(0, 0.135, 0.06), A(0, 0.1, 0.215), 0.074, 0.046), 0.03)
            d = smin(d, sph(q, A(0.022, 0.125, 0.235), 0.017), 0.012)
            d = smin(d, rcone(q, A(0.05, 0.215, 0.085), A(0.085, 0.255, -0.02), 0.02, 0.012), 0.015)
            d = smax(d, -ell(q, A(0, 0.075, 0.2), (0.06, 0.005, 0.08)), 0.005)
        if kind == 'skull':
            d = smax(d, -ell(q, A(0, 0.128, 0.13), (0.014, 0.024, 0.03)), 0.006)
            d = smax(d, -ell(q, A(0.07, 0.1, 0.05), (0.03, 0.035, 0.05)), 0.012)
        d = smax(d, -sph(q, A(0.044, 0.172, 0.13), K['eye']), 0.012 if kind != 'skull' else 0.006)
        e = K['ear']
        if e == 'h':
            d = smin(d, ell(q, A(0.114, 0.16, -0.006), (0.012, 0.036, 0.024), rot(0, -0.35, 0)), 0.008)
        elif e == 'gob':
            d = smin(d, ell(q, A(0.2, 0.2, -0.025), (0.115, 0.034, 0.011), rot(0, 0.2, 0.42)), 0.012)
        elif e == 'orc':
            d = smin(d, ell(q, A(0.135, 0.185, -0.012), (0.04, 0.03, 0.011), rot(0, 0.25, 0.5)), 0.01)
        elif e == 'cat':
            d = smin(d, flat(lambda r: rcone(r, A(0.07, 0.27, -0.005), A(0.092, 0.385, -0.02), 0.05, 0.004), 1, 1, 0.42, A(0.07, 0.27, -0.005))(q), 0.012)
        return d
    return f


def parts():
    P = {}
    H = {k: head_sdf(k) for k in ('m', 'f', 'gob', 'orc', 'cat', 'drg', 'skull')}
    for k, f in H.items():
        P['head_' + k] = dict(f=f, slot=0, tris=1900 if k not in ('gob',) else 2200)
    M = lambda f: (lambda p: f(mirror(p)))
    # глаза, брови, губы
    for k, r, ir in (('m', 0.0235, 0.0122), ('f', 0.0255, 0.0135), ('gob', 0.028, 0.014), ('cat', 0.029, 0.015)):
        P['eyes_' + k] = dict(f=M(lambda q, r=r: sph(q, A(0.044, 0.172, 0.1), r)), slot=6, tris=140)
        P['iris_' + k] = dict(f=M(lambda q, r=r, ir=ir: ell(q, A(0.044, 0.171, 0.1 + r - 0.0035), (ir * 1.3, ir * 1.3, 0.006))), slot=7, tris=60)
        P['lids_' + k] = dict(f=M(lambda q, r=r: np.maximum(sph(q, A(0.044, 0.172, 0.1), r + 0.0028), np.minimum((C0[1] + 0.172 + r * 0.3) - q[..., 1], q[..., 1] - (C0[1] + 0.172 - r * 0.5)))), slot=0, tris=110)
    P['glow_eyes'] = dict(f=M(lambda q: sph(q, A(0.044, 0.172, 0.112), 0.022)), slot=14, tris=100)
    P['brows'] = dict(f=M(lambda q: rcone(q, A(0.018, 0.209, 0.121), A(0.068, 0.205, 0.099), 0.0078, 0.006)), slot=5, tris=70)
    P['brows_f'] = dict(f=M(lambda q: rcone(q, A(0.02, 0.212, 0.116), A(0.066, 0.21, 0.097), 0.005, 0.0035)), slot=5, tris=60)
    P['lash'] = dict(f=M(lambda q: np.maximum(sph(q, A(0.044, 0.172, 0.1), 0.0295), np.abs(q[..., 1] - C0[1] - 0.1775) - 0.0035)), slot=7, tris=70)
    P['lips'] = dict(f=lambda p: ell(p, A(0, 0.084, 0.1235), (0.029, 0.0105, 0.012)), slot=8, tris=60)
    P['lips_f'] = dict(f=lambda p: ell(p, A(0, 0.083, 0.119), (0.026, 0.0125, 0.012)), slot=8, tris=60)
    P['nose_cat'] = dict(f=lambda p: ell(p, A(0, 0.118, 0.154), (0.013, 0.009, 0.008)), slot=8, tris=40)
    P['muzzle'] = dict(f=M(lambda q: ell(q, A(0.021, 0.103, 0.124), (0.036, 0.03, 0.033))), slot=15, tris=160)
    P['tusks'] = dict(f=M(lambda q: rcone(q, A(0.036, 0.078, 0.124), A(0.046, 0.128, 0.135), 0.012, 0.004)), slot=12, tris=80)
    P['teeth'] = dict(f=lambda p: np.maximum(np.abs(ell(p, A(0, 0.085, 0.07), (0.05, 0.02, 0.062))) - 0.004, -(p[..., 2] - C0[2] - 0.08)), slot=12, tris=120)
    P['ear_elf'] = dict(f=M(lambda q: ell(q, A(0.135, 0.185, -0.022), (0.016, 0.07, 0.022), rot(0.35, -0.3, -0.45))), slot=0, tris=120)

    hm = H['m']
    Y = lambda q: q[..., 1] - C0[1]
    Z = lambda q: q[..., 2] - C0[2]
    cran = lambda q: ell(q, A(0, 0.2, -0.012), (0.112, 0.125, 0.132))

    def strands(q, amp=0.004, n=26.0):
        return amp * np.sin(np.arctan2(q[..., 0], Z(q) + 0.02) * n) * np.clip((Y(q) - 0.05) * 6, 0, 1)

    def hairline(q, lift=0.0):   # <0 там, где растут волосы
        return (0.215 + lift) - Y(q) + np.clip(Z(q), -1, 1) * 0.42 - np.clip(-Z(q) - 0.02, 0, 1) * 0.9

    def hair_short(p):
        q = mirror(p)
        d = cran(q) - 0.016 + strands(q)
        d = smin(d, ell(q, A(0, 0.29, 0.03), (0.085, 0.045, 0.085)) + strands(q), 0.03)
        return smax(d, hairline(q), 0.012)
    P['hair_short'] = dict(f=hair_short, slot=5, tris=800)

    def hair_slick(p):
        q = mirror(p)
        d = cran(q) - 0.014 + strands(q, 0.003, 30)
        d = smin(d, rcone(q, A(0, 0.3, 0.06), A(0, 0.27, -0.09), 0.07, 0.06) + strands(q, 0.003, 30), 0.03)
        return smax(d, hairline(q, 0.012), 0.008)
    P['hair_slick'] = dict(f=hair_slick, slot=5, tris=800)

    def hair_long(p):
        q = mirror(p)
        d = cran(q) - 0.018 + strands(q)
        d = smin(d, ell(q, A(0, 0.285, 0.02), (0.09, 0.05, 0.09)) + strands(q), 0.03)
        d = smax(d, hairline(q, -0.004), 0.012)
        back = ell(q, A(0, 0.06, -0.085), (0.118, 0.215, 0.07)) + strands(q, 0.005, 22)
        back = smin(back, ell(q, A(0.085, 0.06, -0.03), (0.04, 0.17, 0.06)) + strands(q, 0.004, 22), 0.03)
        back = np.maximum(back, -(hm(p) - 0.006))
        back = np.maximum(back, Z(q) - 0.045)
        return smin(d, back, 0.02)
    P['hair_long'] = dict(f=hair_long, slot=5, tris=1300)

    P['mohawk'] = dict(f=lambda p: np.maximum(np.maximum(flat(lambda r: ell(r, A(0, 0.25, -0.03), (0.05, 0.14, 0.15)), 0.36, 1, 1, A(0, 0.25, -0.03))(p) + 0.004 * np.sin(Z(p) * 70 + Y(p) * 40), -(cran(p) + 0.004)), 0.16 - Y(p) - Z(p) * 0.6), slot=16, tris=420)

    def beard(big):
        def f(p):
            q = mirror(p)
            d = hm(p) - (0.02 if big else 0.012) + strands(q, 0.004, 34)
            d = np.maximum(d, Y(q) - 0.118 + np.clip(Z(q) - 0.02, 0, 1) * 0.28)        # ниже скул, спереди ниже рта
            d = np.maximum(d, -(Z(q) + 0.012))
            d = smax(d, -ell(q, A(0, 0.086, 0.13), (0.03, 0.011, 0.03)), 0.006)          # рот открыт
            tip = rcone(q, A(0, 0.03, 0.07), A(0, -0.2 if big else -0.07, 0.085), 0.075 if big else 0.05, 0.026 if big else 0.02) + strands(q, 0.005, 30)
            if big:
                tip = flat(lambda r: rcone(r, A(0, 0.03, 0.07), A(0, -0.2, 0.085), 0.085, 0.03), 1, 1, 0.62, A(0, 0, 0.08))(q) + strands(q, 0.005, 30)
            d = smin(d, tip, 0.03)
            d = smin(d, rcone(q, A(0.006, 0.098, 0.134), A(0.05, 0.078, 0.112), 0.011, 0.007), 0.008)  # усы
            return d
        return f
    P['beard'] = dict(f=beard(False), slot=17, tris=700)
    P['bigbeard'] = dict(f=beard(True), slot=17, tris=900)

    def hood(p):
        q = mirror(p)
        d = cran(q) - 0.034
        d = smin(d, ell(q, A(0, 0.09, -0.03), (0.13, 0.14, 0.125)), 0.05)
        d = smin(d, ell(q, A(0, -0.035, -0.01), (0.185, 0.07, 0.13)), 0.05)          # на плечах
        d = smin(d, rcone(q, A(0, 0.27, -0.1), A(0, 0.2, -0.19), 0.06, 0.02), 0.04)   # хвостик капюшона
        d = np.maximum(d, -ell(q, A(0, 0.135, 0.11), (0.088, 0.115, 0.13)))            # вырез под лицо
        return np.maximum(d, -(Y(q) + 0.075))
    P['hood'] = dict(f=hood, slot=18, tris=820)

    def mask(p):
        q = mirror(p)
        d = hm(p) - 0.009
        band = np.abs(Y(q) - 0.176) - 0.03
        d = np.maximum(d, 0.012 - Y(q))
        return np.maximum(d, -np.maximum(band, -(Z(q) - 0.03)))
    P['mask'] = dict(f=mask, slot=18, tris=800)

    def helmet(p):
        q = mirror(p)
        o = ell(q, A(0, 0.165, -0.004), (0.136, 0.168, 0.15))
        d = o
        d = np.maximum(d, -np.maximum(np.maximum(np.abs(Y(q) - 0.176) - 0.017, -(Z(q) - 0.03)), q[..., 0] - 0.085))   # прорезь для глаз
        d = np.maximum(d, -np.maximum(np.maximum(q[..., 0] - 0.007, Y(q) - 0.165), -(Z(q) - 0.05)))                  # вертикальная щель
        d = np.maximum(d, 0.01 - Y(q))
        d = smin(d, np.maximum(np.maximum(o - 0.008, np.abs(Y(q) - 0.228) - 0.012), 0), 0.006)                         # обод
        return d
    P['helmet'] = dict(f=helmet, slot=9, tris=1100, metal=1)
    P['crest'] = dict(f=lambda p: np.maximum(flat(lambda r: ell(r, A(0, 0.285, -0.05), (0.05, 0.1, 0.17)), 0.3, 1, 1, A(0, 0.285, -0.05))(p) + 0.004 * np.sin(Z(p) * 90), 0.2 - Y(p) - Z(p) * 0.3), slot=4, tris=300)

    def horned(p):
        q = mirror(p)
        o = ell(q, A(0, 0.2, -0.008), (0.134, 0.14, 0.148))
        d = np.maximum(o, 0.185 - Y(q) - np.clip(-Z(q), 0, 1) * 0.3)
        d = smin(d, np.maximum(np.maximum(o - 0.008, np.abs(Y(q) - 0.196) - 0.014), 0), 0.006)
        d = smin(d, np.maximum(box(q, A(0, 0.165, 0.142), (0.012, 0.05, 0.01), 0.005), 0), 0.006)   # наносник
        return d
    P['horned'] = dict(f=horned, slot=13, tris=700, metal=1)

    def horn(a, b, c, r0, r1):
        return lambda q: smin(smin(rcone(q, a, b, r0, (r0 + r1) / 2), rcone(q, b, c, (r0 + r1) / 2, r1), 0.01), sph(q, a, r0), 0.0)
    P['helm_horns'] = dict(f=M(horn(A(0.125, 0.235, 0), A(0.215, 0.28, 0.0), A(0.235, 0.39, 0.01), 0.036, 0.006)), slot=12, tris=260)
    P['horns'] = dict(f=M(horn(A(0.07, 0.29, 0.02), A(0.11, 0.37, 0.0), A(0.1, 0.46, -0.045), 0.03, 0.005)), slot=19, tris=260)
    P['horns_big'] = dict(f=M(horn(A(0.08, 0.285, 0.0), A(0.19, 0.33, -0.03), A(0.21, 0.47, 0.03), 0.042, 0.006)), slot=19, tris=320)

    def antlers(q):
        d = horn(A(0.06, 0.3, 0), A(0.13, 0.4, -0.01), A(0.15, 0.53, -0.03), 0.02, 0.008)(q)
        d = smin(d, rcone(q, A(0.115, 0.38, -0.01), A(0.2, 0.44, 0.02), 0.014, 0.006), 0.008)
        d = smin(d, rcone(q, A(0.142, 0.46, -0.02), A(0.09, 0.53, 0.01), 0.012, 0.005), 0.008)
        return d
    P['antlers'] = dict(f=M(antlers), slot=19, tris=420)

    def wizard(p):
        q = p
        brim = ell(q, A(0, 0.235, -0.01), (0.26, 0.016, 0.26)) + 0.012 * np.sin(np.arctan2(q[..., 0], Z(q)) * 3)
        c = rcone(q, A(0, 0.25, -0.01), A(0, 0.45, -0.04), 0.128, 0.07)
        c = smin(c, rcone(q, A(0, 0.45, -0.04), A(0.03, 0.62, -0.13), 0.07, 0.016), 0.04)
        d = smin(brim, c, 0.03)
        return np.maximum(d, -(cran(p) + 0.0))
    P['wizard'] = dict(f=wizard, slot=1, tris=900, sym=0)
    P['hatband'] = dict(f=lambda p: np.maximum(rcone(p, A(0, 0.25, -0.01), A(0, 0.45, -0.04), 0.136, 0.078), np.abs(Y(p) - 0.275) - 0.02), slot=4, tris=200)

    def crown(p, n=7):
        ang = np.arctan2(p[..., 0], Z(p) + 0.012); rr = np.sqrt(p[..., 0] ** 2 + (Z(p) + 0.012) ** 2)
        top = 0.33 + 0.065 * np.abs(np.cos(ang * n / 2.0)) ** 3
        d = np.abs(rr - 0.108) - 0.009
        return np.maximum(np.maximum(d, Y(p) - top), 0.255 - Y(p))
    P['crown'] = dict(f=crown, slot=20, tris=600, sym=0)

    def tricorn(p):
        ang = np.arctan2(p[..., 0], Z(p) + 0.01); rr = np.sqrt(p[..., 0] ** 2 + (Z(p) + 0.01) ** 2)
        lift = 0.07 * np.clip(rr - 0.12, 0, 1) / 0.12 * (0.55 + 0.45 * np.cos(ang * 3))
        brim = np.maximum(np.abs(Y(p) - 0.245 - lift) - 0.011, rr - 0.245 - 0.02 * np.cos(ang * 3 + np.pi))
        d = smin(brim, ell(p, A(0, 0.27, -0.01), (0.122, 0.075, 0.13)), 0.02)
        return np.maximum(d, -(cran(p) + 0.002))
    P['tricorn'] = dict(f=tricorn, slot=21, tris=800, sym=0)
    P['skullbadge'] = dict(f=lambda p: sph(p, A(0, 0.3, 0.125), 0.022), slot=12, tris=40)

    def feathers(p):
        q = mirror(p)
        d = np.maximum(cran(q) - 0.02, np.abs(Y(q) - 0.235 + Z(q) * 0.25) - 0.02)
        return d
    P['headband'] = dict(f=feathers, slot=4, tris=260)

    def fth(p):
        d = 1e9
        for i, a in enumerate((-0.9, -0.45, 0.0, 0.45, 0.9)):
            b = A(np.sin(a) * 0.1, 0.25, -0.075 - np.cos(a) * 0.045); t = A(np.sin(a) * 0.2, 0.47 - abs(a) * 0.06, -0.14 - np.cos(a) * 0.03)
            d = np.minimum(d, flat(lambda r, b=b, t=t: rcone(r, b, (b + t) / 2, 0.012, 0.034), 1, 1, 0.35, b)(p))
            d = np.minimum(d, flat(lambda r, b=b, t=t: rcone(r, (b + t) / 2, t, 0.034, 0.006), 1, 1, 0.35, b)(p))
        return d
    P['feathers'] = dict(f=fth, slot=22, tris=420, sym=0)
    P['rock_head'] = dict(f=lambda p: hm(p) - 0.022, slot=0, tris=240, flat=1)
    for v in P.values():
        v.setdefault('bone', 'head')
    lo = A(-0.34, -0.26, -0.27); hi = A(0.34, 0.68, 0.3)
    return P, lo, hi
