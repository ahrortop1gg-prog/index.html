"""Тело героя и одежда как поля расстояний. Поза «А»: руки разведены на 40° от вертикали."""
from sdf import *
from heads import flat

DA = V(0.643, -0.766, 0.0)          # направление руки в позе привязки
NA = V(0.766, 0.643, 0.0)           # нормаль ладони (от тела)
ZA = V(0, 0, 1)
RH = np.stack([DA, NA, ZA], axis=1)  # столбцы — локальные оси кисти


def make_body(fem=False):
    k = dict(shx=0.215, rib=(0.18, 0.2, 0.118), abd=(0.138, 0.15, 0.1), pel=(0.152, 0.115, 0.11), arm=1.0, leg=1.04, neck=1.0)
    if fem:
        k = dict(shx=0.19, rib=(0.15, 0.19, 0.104), abd=(0.118, 0.15, 0.086), pel=(0.172, 0.12, 0.116), arm=0.82, leg=0.95, neck=0.84)
    a = k['arm']; lg = k['leg']
    SH = V(k['shx'], 1.52, 0.0); EL = SH + 0.31 * DA + V(0, 0, -0.008); WR = EL + 0.27 * DA + V(0, 0, 0.014); HE = WR + 0.175 * DA
    HIP = V(0.105, 0.96, 0.0); KNEE = V(0.105, 0.52, 0.012); ANK = V(0.1, 0.1, -0.012)
    J = dict(hips=V(0, 0.98, 0), spine=V(0, 1.1, 0), chest=V(0, 1.32, 0), head=V(0, 1.645, 0.006), uarm=SH, farm=EL, hand=WR, hend=HE, thigh=HIP, shin=KNEE, foot=ANK)

    def torso(q):
        d = ell(q, (0, 1.36, -0.005), k['rib'])
        d = smin(d, ell(q, (0, 1.13, 0.0), k['abd']), 0.06)
        d = smin(d, ell(q, (0, 0.99, -0.004), k['pel']), 0.05)
        if fem:
            d = smin(d, ell(q, (0.066, 1.395, 0.07), (0.07, 0.068, 0.052)), 0.045)
            d = smin(d, ell(q, (0.08, 0.95, -0.062), (0.092, 0.098, 0.088)), 0.04)
        else:
            d = smin(d, ell(q, (0.085, 1.435, 0.062), (0.1, 0.075, 0.042)), 0.05)
            d = smin(d, ell(q, (0.075, 0.95, -0.062), (0.088, 0.094, 0.084)), 0.04)
            d = smin(d, ell(q, (0.1, 1.38, -0.06), (0.1, 0.15, 0.07)), 0.05)
        d = smin(d, rcone(q, (0.03, 1.582, -0.016), (SH[0] - 0.025, 1.545, -0.006), 0.05 * k['neck'], 0.056 * a), 0.04)
        d = smin(d, rcone(q, (0, 1.5, -0.012), (0, 1.69, 0.012), 0.073 * k['neck'], 0.064 * k['neck']), 0.03)
        return d

    def arm(q):
        d = ell(q, SH + V(0.012, -0.004, 0), (0.078 * a, 0.082 * a, 0.08 * a))
        d = smin(d, rcone(q, SH, EL, 0.064 * a, 0.05 * a), 0.03)
        d = smin(d, rcone(q, SH + 0.07 * DA + V(0, 0, 0.016), SH + 0.22 * DA + V(0, 0, 0.014), 0.05 * a, 0.045 * a), 0.025)
        d = smin(d, rcone(q, SH + 0.08 * DA + V(0, 0, -0.02), SH + 0.24 * DA + V(0, 0, -0.016), 0.046 * a, 0.042 * a), 0.025)
        d = smin(d, rcone(q, EL, WR, 0.047 * a, 0.033 * a), 0.02)
        d = smin(d, rcone(q, EL + 0.03 * DA + V(0, 0, 0.006), EL + 0.13 * DA, 0.052 * a, 0.044 * a), 0.025)
        h = ell(q, WR + 0.065 * DA, (0.062, 0.021, 0.043), RH)
        h = smin(h, ell(q, WR + 0.128 * DA - 0.004 * NA, (0.052, 0.017, 0.04), RH), 0.02)
        h = smin(h, rcone(q, WR + 0.03 * DA + V(0, 0, 0.034), WR + 0.105 * DA + V(0, 0, 0.066) - 0.006 * NA, 0.018, 0.014), 0.014)
        return smin(d, h, 0.018)

    def leg(q):
        d = rcone(q, HIP, KNEE, 0.094 * lg, 0.062 * lg)
        d = smin(d, rcone(q, HIP + V(0.008, -0.08, 0.022), HIP + V(0.0, -0.3, 0.026), 0.084 * lg, 0.068 * lg), 0.03)
        d = smin(d, sph(q, KNEE + V(0, 0, 0.022), 0.05 * lg), 0.025)
        d = smin(d, rcone(q, KNEE, ANK, 0.06 * lg, 0.04 * lg), 0.025)
        d = smin(d, ell(q, (0.105, 0.37, -0.03), (0.052 * lg, 0.11, 0.056 * lg)), 0.03)
        f = rcone(q, (0.1, 0.055, -0.04), (0.106, 0.04, 0.15), 0.05, 0.04)
        f = smax(f, -(q[..., 1] - 0.002), 0.006)
        return smin(d, f, 0.03)

    def body(p):
        q = mirror(p)
        d = smin(torso(q), arm(q), 0.03)
        lg2 = smin(leg(p), leg(p * V(-1, 1, 1)), 0.022)
        return smin(d, lg2, 0.04)

    # --- зоны ---
    def arm_t(q):
        return (q - SH) @ DA

    def armtube(q):
        return rcone(q, SH, HE, 0.125, 0.1)

    def arm_beyond(q, t):       # <0 внутри «руки дальше отметки t»
        return np.maximum(armtube(q), t - arm_t(q))

    DF = (WR - EL) / np.linalg.norm(WR - EL)

    def fore_t(q):
        return (q - EL) @ DF

    def foretube(q):
        return rcone(q, EL, HE, 0.1, 0.1)

    def cloth(off, *cuts):
        def f(p):
            q = mirror(p)
            d = body(p) - off
            for c in cuts:
                d = np.maximum(d, c(q))
            return d
        return f

    Y = lambda q: q[..., 1]

    def cone_shell(y0, y1, r0, r1, th, folds=0.0, nf=9):
        """Юбка/мантия: эллиптический конус-оболочка от y0 (верх) до y1 (низ)."""
        def f(p):
            y = p[..., 1]
            t = np.clip((y0 - y) / (y0 - y1), 0, 1)
            ts = t * t * (3 - 2 * t) * 0.35 + t * 0.65
            rx = r0[0] + (r1[0] - r0[0]) * ts; rz = r0[1] + (r1[1] - r0[1]) * ts
            ang = np.arctan2(p[..., 2], p[..., 0])
            m = 1 + folds * t * np.sin(ang * nf + 0.6)
            rr = np.sqrt((p[..., 0] / (rx * m)) ** 2 + (p[..., 2] / (rz * m)) ** 2)
            d = (rr - 1) * np.minimum(rx, rz) * 0.9 - th
            d = np.maximum(np.maximum(d, y - y0), y1 - y)
            hip = np.maximum(np.maximum(body(p) - (0.014 + th), y - y0), np.maximum(max(y1, 0.8) - y, -arm_beyond(mirror(p), 0.3)))
            return smin(d, hip, 0.03)
        return f

    P = {}
    P['shirt_s'] = dict(f=cloth(0.013, lambda q: 1.035 - Y(q), lambda q: Y(q) - 1.625, lambda q: -arm_beyond(q, 0.235), lambda q: -sph(q, (0, 1.66, 0.085), 0.085)), slot=1, tris=1300)
    P['shirt_l'] = dict(f=cloth(0.013, lambda q: 1.035 - Y(q), lambda q: Y(q) - 1.625, lambda q: -np.maximum(foretube(q), 0.245 - fore_t(q)), lambda q: -sph(q, (0, 1.66, 0.085), 0.085)), slot=1, tris=1800)
    noarm = lambda q: -arm_beyond(q, 0.3)
    P['pants'] = dict(f=cloth(0.011, lambda q: Y(q) - 1.075, lambda q: 0.13 - Y(q), noarm), slot=2, tris=1400)

    def boots(p):
        q = mirror(p); b = body(p); y = Y(q)
        d = np.maximum(b - 0.02, y - 0.43)
        d = smin(d, np.maximum(b - 0.031, np.abs(y - 0.405) - 0.03), 0.008)
        d = smin(d, np.maximum(b - 0.03, y - 0.022), 0.006)
        return d
    P['boots'] = dict(f=boots, slot=3, tris=860)
    P['bracers'] = dict(f=cloth(0.014, lambda q: np.maximum(foretube(q), np.abs(fore_t(q) - 0.14) - 0.095)), slot=4, tris=420)
    P['gloves'] = dict(f=cloth(0.007, lambda q: np.maximum(foretube(q), 0.225 - fore_t(q))), slot=3, tris=460)
    P['belt'] = dict(f=cloth(0.024, lambda q: np.abs(Y(q) - 1.052) - 0.027, noarm), slot=11, tris=260)
    P['buckle'] = dict(f=lambda p: box(p, (0, 1.052, k['abd'][2] + 0.024), (0.036, 0.034, 0.012), 0.008), slot=10, tris=60, metal=1)
    wr = (k['abd'][0] + 0.03, k['abd'][2] + 0.032)
    P['skirt'] = dict(f=cone_shell(1.06, 0.79, wr, (0.222, 0.168), 0.007, 0.022, 10), slot=23, tris=520)
    P['robe'] = dict(f=cone_shell(1.06, 0.1, wr, (0.3, 0.27), 0.008, 0.07, 9), slot=1, tris=820)
    P['hem'] = dict(f=lambda p: np.maximum(cone_shell(1.06, 0.1, wr, (0.3, 0.27), 0.014, 0.07, 9)(p), p[..., 1] - 0.19), slot=4, tris=260)

    def cuirass(p):
        q = mirror(p); b = body(p); y = Y(q)
        d = np.maximum(np.maximum(b - 0.03, 1.075 - y), y - 1.6)
        d = np.maximum(d, -arm_beyond(q, 0.05))
        d = smin(d, np.maximum(b - 0.04, np.abs(y - 1.1) - 0.02), 0.01)                       # нижний кант
        d = smin(d, np.maximum(rcone(q, (0, 1.2, k['rib'][2] + 0.02), (0, 1.5, k['rib'][2] + 0.03), 0.02, 0.03), 0), 0.03)  # центральное ребро
        d = smin(d, torus(p, (0, 1.6, 0.0), 0.085, 0.024), 0.012)                               # горжет
        return d
    P['cuirass'] = dict(f=cuirass, slot=9, tris=1250, metal=1)

    def pauld(p):
        q = mirror(p)
        c = SH + V(0.025, 0.035, 0)
        d = ell(q, c, (0.115, 0.082, 0.108), rot(0, 0, -0.5))
        d = np.maximum(d, -ell(q, c - V(0.01, 0.02, 0), (0.1, 0.075, 0.094), rot(0, 0, -0.5)))
        d = np.maximum(d, (c[1] - 0.05) - Y(q))
        d = smin(d, np.maximum(ell(q, c + V(0.03, -0.045, 0), (0.105, 0.05, 0.1), rot(0, 0, -0.75)), -ell(q, c + V(0.02, -0.06, 0), (0.095, 0.05, 0.09), rot(0, 0, -0.75))), 0.006)
        return d
    P['pauldrons'] = dict(f=pauld, slot=13, tris=520, metal=1, wbone='uarm', wmix=('chest', 0.45))

    # набедренная повязка / тассеты для «голых» бойцов
    P['loin'] = dict(f=cone_shell(1.06, 0.74, wr, (0.215, 0.165), 0.007, 0.05, 6), slot=3, tris=420)

    def scarf(p):
        d = torus(p, (0, 1.6, 0.004), 0.082, 0.036)
        d = smin(d, flat(lambda r: rcone(r, (0.06, 1.58, -0.09), (0.1, 1.28, -0.15), 0.045, 0.03), 1, 1, 0.4, (0.06, 1.58, -0.09))(p), 0.02)
        return d
    P['scarf'] = dict(f=scarf, slot=24, tris=420, wbone1='chest')
    def collar(p):
        q = mirror(p)
        d = np.maximum(rcone(q, (0, 1.56, -0.02), (0, 1.76, -0.045), 0.11, 0.15), -rcone(q, (0, 1.5, -0.01), (0, 1.9, -0.03), 0.094, 0.134))
        return np.maximum(d, (q[..., 2] - 0.03) - (1.6 - q[..., 1]) * 0.4)
    P['collar'] = dict(f=collar, slot=25, tris=360, wbone1='chest')
    P['belly'] = dict(f=cloth(0.006, lambda q: ell(q, (0, 1.2, 0.1), (0.1, 0.27, 0.09))), slot=15, tris=300)
    if not fem:
        P['rock_body'] = dict(f=lambda p: body(p) - 0.03, slot=0, tris=560, flat=1)
        def shards(p):
            q = mirror(p); d = 1e9
            for a, b, r in (((0.2, 1.58, -0.02), (0.3, 1.82, -0.06), 0.05), ((0.12, 1.5, -0.12), (0.16, 1.74, -0.22), 0.045), ((0.27, 1.5, 0.0), (0.4, 1.62, -0.02), 0.04)):
                d = np.minimum(d, rcone(q, a, b, r, 0.004))
            return d
        P['shards'] = dict(f=shards, slot=14, tris=160, flat=1, wbone1='chest', glow=1)
    lo = (-0.78, -0.02, -0.3); hi = (0.78, 1.95, 0.3)
    return dict(f=body, J=J, parts=P, lo=lo, hi=hi, fem=fem)
