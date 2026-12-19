"""Мини-библиотека «лепки» через поля расстояний (SDF). Оси как в игре: x вправо, y вверх, z вперёд."""
import numpy as np
from skimage import measure

F = np.float32


def V(*a):
    return np.array(a, dtype=F)


def smin(a, b, k):
    if k <= 0:
        return np.minimum(a, b)
    h = np.clip(0.5 + 0.5 * (b - a) / k, 0, 1)
    return b + (a - b) * h - k * h * (1 - h)


def smax(a, b, k):
    return -smin(-a, -b, k)


def sph(p, c, r):
    return np.linalg.norm(p - V(*c), axis=-1) - r


def rot(ax=0, ay=0, az=0):
    cx, sx, cy, sy, cz, sz = np.cos(ax), np.sin(ax), np.cos(ay), np.sin(ay), np.cos(az), np.sin(az)
    Rx = np.array([[1, 0, 0], [0, cx, -sx], [0, sx, cx]])
    Ry = np.array([[cy, 0, sy], [0, 1, 0], [-sy, 0, cy]])
    Rz = np.array([[cz, -sz, 0], [sz, cz, 0], [0, 0, 1]])
    return (Rz @ Ry @ Rx).astype(F)


def ell(p, c, r, R=None):
    q = p - V(*c)
    if R is not None:
        q = q @ R  # в локальные оси (столбцы R — локальные оси)
    r = V(*r)
    k0 = np.linalg.norm(q / r, axis=-1)
    k1 = np.linalg.norm(q / (r * r), axis=-1)
    return k0 * (k0 - 1.0) / np.maximum(k1, 1e-9)


def rcone(p, a, b, r1, r2):
    a = V(*a); b = V(*b)
    ba = b - a
    l2 = float(ba @ ba)
    rr = r1 - r2
    a2 = l2 - rr * rr
    il2 = 1.0 / l2
    pa = p - a
    y = pa @ ba
    z = y - l2
    w = pa * l2 - ba * y[..., None]
    x2 = np.einsum('...i,...i', w, w)
    y2 = y * y * l2
    z2 = z * z * l2
    k = np.sign(rr) * rr * rr * x2
    d1 = np.sqrt(x2 + z2) * il2 - r2
    d2 = np.sqrt(x2 + y2) * il2 - r1
    d3 = (np.sqrt(x2 * a2 * il2) + y * rr) * il2 - r1
    return np.where(np.sign(z) * a2 * z2 > k, d1, np.where(np.sign(y) * a2 * y2 < k, d2, d3)).astype(F)


def box(p, c, h, r=0.0, R=None):
    q = p - V(*c)
    if R is not None:
        q = q @ R
    q = np.abs(q) - (V(*h) - r)
    return np.linalg.norm(np.maximum(q, 0), axis=-1) + np.minimum(q.max(axis=-1), 0) - r


def torus(p, c, R, r, axis=1):
    q = p - V(*c)
    o = [i for i in range(3) if i != axis]
    d = np.sqrt(q[..., o[0]] ** 2 + q[..., o[1]] ** 2) - R
    return np.sqrt(d * d + q[..., axis] ** 2) - r


def mirror(p):
    q = p.copy()
    q[..., 0] = np.abs(q[..., 0])
    return q


def mesh(f, lo, hi, vox):
    """Марширующие кубы по функции f(P)->d в коробке lo..hi."""
    lo = np.array(lo, dtype=np.float64); hi = np.array(hi, dtype=np.float64)
    n = np.ceil((hi - lo) / vox).astype(int) + 1
    xs = lo[0] + np.arange(n[0]) * vox; ys = lo[1] + np.arange(n[1]) * vox; zs = lo[2] + np.arange(n[2]) * vox
    vol = np.empty(n, dtype=F)
    yy, zz = np.meshgrid(ys, zs, indexing='ij')
    for i, x in enumerate(xs):
        P = np.stack([np.full(yy.shape, x), yy, zz], axis=-1).astype(F).reshape(-1, 3)
        vol[i] = f(P).reshape(yy.shape)
    if vol.min() > 0 or vol.max() < 0:
        raise ValueError('пустая форма')
    v, fc, _, _ = measure.marching_cubes(vol, level=0.0, spacing=(vox, vox, vox))
    return (v + lo).astype(F), fc.astype(np.int32)


def grad(f, P, e=0.003):
    P = P.astype(F)
    g = np.zeros_like(P)
    for i in range(3):
        d = np.zeros(3, dtype=F); d[i] = e
        g[:, i] = f(P + d) - f(P - d)
    n = np.linalg.norm(g, axis=1, keepdims=True)
    return g / np.maximum(n, 1e-9)
