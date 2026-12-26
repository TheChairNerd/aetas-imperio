"""Finds the joints of a dressed 3D figure or beast and says how strongly each point follows them. Points are in the game's own way:
x sideways, y up, z forwards, feet on the ground. A point follows at most two joints, one above the other (shoulder and elbow, hip and knee):
the game turns them about the sideways axis only, so a joint is its role and its (y, z)."""
import numpy as np
ss = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))

class Skin:
    """roles and pivots of the joints; for each point: first joint and weight, second joint and weight."""
    def __init__(s, n): s.J = [('body', (0., 0., 0.))]; s.j1 = np.zeros(n, int); s.w1 = np.zeros(n); s.j2 = np.zeros(n, int); s.w2 = np.zeros(n)
    def joint(s, role, p): s.J.append((role, tuple(float(v) for v in p))); return len(s.J) - 1

# ── people ────────────────────────────────────────────────────────────────────────────────
SH, EL, WR, TIP, HIP, KN, AN, NECK = (.106, .806), .172, .318, .4246, (.053, .52), .285, .05, .845      # of a body's height, measured on the blank man
def person(V):
    """Measures a figure that stands with its arms away from the body. The hand ends where the outline steps inwards."""
    T = V[:, 1].max(); ends = []
    for s in (-1, 1):
        q = V[V[:, 0] * s > 0.02 * T]; x = q[:, 0] * s; ys = np.arange(0.30, 0.62, 0.006) * T; o = np.array([np.quantile(x[m], 0.985) if (m := np.abs(q[:, 1] - y) < 0.006 * T).sum() > 6 else 0 for y in ys]); o = np.convolve(np.pad(o, 1, 'edge'), [0.25, 0.5, 0.25], 'valid'); d = np.array([o[min(i + 2, len(o) - 1)] - o[max(i - 2, 0)] for i in range(len(o))]); ok = (ys > 0.33 * T) & (ys < 0.56 * T); i = int(np.argmax(np.where(ok, d, -1)))
        y = ys[i] - 0.004 * T; far = o[min(i + 3, len(o) - 1)]; ends.append((far - 0.022 * T, y, d[i]))
    if min(e[2] for e in ends) < 0.4 * max(e[2] for e in ends): ends = [max(ends, key=lambda e: e[2])] * 2
    tx, ty = np.mean([t[0] for t in ends]), np.mean([t[1] for t in ends]); best = None
    for H in np.linspace(0.84 * T, 1.0 * T, 81):
        d = np.hypot(tx - SH[0] * H, SH[1] * H - ty); e = abs(d - TIP * H * 0.985) + 0.35 * abs(H - 0.955 * T)
        if best is None or e < best[0]: best = (e, H, float(np.arctan2(tx - SH[0] * H, SH[1] * H - ty)))
    _, H, a = best; return dict(T=T, H=H, a=a, tip=(tx, ty))
def split(V, M):
    """For every height the gap between arm and body, as x, on each side; and the height of the armpit."""
    H, a = M['H'], M['a']; ys = np.arange(M['tip'][1] - 0.01 * H, SH[1] * H, 0.008 * H); R = {}
    for s in (-1, 1):
        q = V[V[:, 0] * s > 0.02 * H]; x = q[:, 0] * s; xs, ok, fars = [], [], []
        for y in ys:
            m = np.abs(q[:, 1] - y) < 0.006 * H; u = np.sort(x[m]); arm = SH[0] * H + (SH[1] * H - y) * np.tan(a); found = None; fars.append(np.quantile(u, 0.985) if len(u) > 6 else arm + 0.04 * H)
            if len(u) > 12:
                g = np.diff(u); far = u[int(len(u) * 0.985)]      # from the outside inwards: the first real gap is the one between sleeve and body
                for i in range(len(g) - 1, -1, -1):
                    c = (u[i] + u[i + 1]) / 2
                    if g[i] > 0.009 * H and c < far - 0.030 * H: found = c if c > arm - 0.15 * H else None; break
            xs.append(found if found else np.nan); ok.append(found is not None)
        xs, ok, fars = np.array(xs, float), np.array(ok), np.array(fars)
        pit = ys[ok].max() if ok.any() else 0.70 * H; pit = min(pit, 0.765 * H); guess = SH[0] * H + (SH[1] * H - ys) * np.tan(a) - 0.052 * H
        # where cloth or a pouch touches the arm there is no gap: there the arm is as thick as elsewhere
        if ok.sum() > 3: th = np.clip(np.median((fars - xs)[ok]), 0.05 * H, 0.13 * H); xs = np.where(ok & (fars - xs < 1.45 * th), xs, np.maximum(fars - 1.08 * th, guess - 0.02 * H))
        else: xs = guess
        k = np.pad(xs, 3, 'edge'); xs = np.median(np.stack([k[i:len(k) - 6 + i] for i in range(7)]), 0); R[s] = (ys, xs, pit)
        side = (ys > M['tip'][1] + 0.03 * H) & (ys < 0.68 * H); good = ok & (ys < pit - 0.01 * H) & (ys > M['tip'][1] + 0.05 * H); M.setdefault('line', {})[s] = (np.polyfit(ys[good], ((fars + xs) / 2)[good], 1), float(np.median((fars - xs)[good])) / 2) if good.sum() > 5 else (np.polyfit(ys[side], fars[side] - 0.038 * H, 1), 0.038 * H)      # the middle of the arm, and half its thickness
    return R
def far_along(V, E, L, seed, most=400):
    """How far every point is from the seeds, walking along the surface."""
    d = np.where(seed, 0.0, np.inf); u, v = E.T
    for _ in range(most):
        n = d.copy(); np.minimum.at(n, v, d[u] + L); np.minimum.at(n, u, d[v] + L)
        if np.array_equal(n, d): break
        d = n
    return d
def arms(V, F, M, R):
    """Which points belong to an arm: those that are nearer to it than to the body when one walks along the surface. So a coat stays whole where a hand touches it.
    Both arms stand alike, so the one that was seen more clearly speaks for both."""
    H = M['H']; E = np.unique(np.sort(np.concatenate([F[:, :2], F[:, 1:], F[:, ::2]]), 1), axis=0); out = np.zeros(len(V), int); x, y, z = V.T
    for s in (-1, 1):
        ys, xs, pit = R[s]; X = x * s; c, half = max(M['line'].values(), key=lambda l: np.polyval(l[0], 0.5 * H)); mid = np.polyval(c, y); half = min(half, 0.05 * H); low = M['tip'][1]; on = (y < pit) & (X > 0.02 * H) & (y > 0.10 * H)
        hand = on & (np.abs(X - mid) < 0.62 * half) & (y > low + 0.015 * H); body = on & ((X < mid - half - 0.028 * H) | (y < low - 0.05 * H)); e = E[on[E[:, 0]] & on[E[:, 1]]]; L = np.linalg.norm(V[e[:, 0]] - V[e[:, 1]], axis=1); out[on & (far_along(V, e, L, hand) < far_along(V, e, L, body))] = s
    return out
def skin_person(V, M, R, weapon=-1, roles=('arm', 'off'), skirt=0.5, arm=None, tight=True):
    """weapon: the side of the hand that strikes. roles: how that arm and the other one are moved. arm: what arms() found, for these points.
    tight: only what lies within the thickness of the arm follows it, so that capes, coat tails and wide robes stay on the body."""
    H, a = M['H'], M['a']; S = Skin(len(V)); x, y, z = V.T; mid = np.median(z[(y > 0.55 * H) & (y < 0.75 * H)]); M['mid'] = mid; M['hand'] = {}
    zone = np.zeros(len(V))
    for s in (-1, 1):
        role = roles[0] if s == weapon else roles[1]; ys, xs, pit = R[s]; d = np.array([np.sin(a), -np.cos(a)]); P = np.array([SH[0] * H, SH[1] * H]); X = x * s; along = (X - P[0]) * d[0] + (y - P[1]) * d[1]
        below = (y < pit) & (X > np.interp(y, ys, xs)) & (y > M['tip'][1] - 0.012 * H) if arm is None else (arm == s) & (y < pit); near = lambda k: (lambda m: (np.quantile(X[m], 0.04) / 2 + np.quantile(X[m], 0.96) / 2, np.median(y[m]), np.quantile(z[m], 0.04) / 2 + np.quantile(z[m], 0.96) / 2) if m.sum() > 8 else (P[0] + d[0] * k * H, P[1] + d[1] * k * H, mid))(below & (np.abs(along - k * H) < 0.016 * H)); E_, W_ = near(EL), near(WR + 0.040);  above = ss(P[0] - 0.035 * H, P[0] + 0.040 * H, X) * (y >= pit) * (y < 0.90 * H); w = np.where(below, 1.0, above); w = np.where((y >= pit) & (along > 0.10 * H) & (X > P[0]), 1.0, w)
        if tight:
            c, half = max(M['line'].values(), key=lambda l: np.polyval(l[0], 0.5 * H)); half = float(np.clip(half, 0.030 * H, 0.046 * H)); axis = np.polyval(c, np.minimum(y, pit)); tipm = below & (np.abs(X - axis) < half) & (y < M['tip'][1] + 0.05 * H); zh = float(np.median(z[tipm])) if tipm.sum() > 8 else mid; t = np.clip((SH[1] * H - y) / (SH[1] * H - M['tip'][1]), 0, 1); dz = np.abs(z - (mid + (zh - mid) * t)); r = np.where(y < pit, np.hypot((X - axis) * np.cos(a), dz), 0.86 * dz); w = w * ss(2.35 * half, 1.60 * half, r)
        on = w > 0; j1 = S.joint(role, (s * P[0], P[1], mid)); j2 = S.joint('elbow', (s * E_[0], E_[1], E_[2])); S.j1[on], S.w1[on] = j1, w[on]; S.j2[on] = j2; S.w2[on] = (ss(EL - 0.030, EL + 0.030, along / H) * w)[on]; zone = np.where(on & (w > 0.5), s, zone)
        M['hand'][s] = (s * W_[0], W_[1], W_[2])
    free = S.w1 == 0; neck = NECK * H; h = ss(neck - 0.012 * H, neck + 0.035 * H, y) * free * (np.abs(x) < 0.16 * H); j = S.joint('head', (0, neck, mid)); on = h > 0; S.j1[on], S.w1[on] = j, h[on]; free &= ~on
    for s, r in ((-1, 'legA'), (1, 'legB')):
        kx = HIP[0] * H + (HIP[1] * H - y) * 0.105; d = np.abs(x * s - kx); leg = ss(0.105 * H, 0.060 * H, d); w = ss(HIP[1] * H + 0.02 * H, 0.40 * H, y) * (skirt + (1 - skirt) * leg) * ss(-0.004 * H, 0.030 * H, x * s) * free; on = w > 0
        m = (x * s > 0) & (np.abs(y - KN * H) < 0.03 * H); zk = np.median(z[m]) if m.any() else mid; j1 = S.joint(r, (s * HIP[0] * H, HIP[1] * H, mid)); j2 = S.joint('knee', (s * .08 * H, KN * H, zk)); S.j1[on], S.w1[on] = j1, w[on]; S.j2[on], S.w2[on] = j2, (ss(KN + 0.035, KN - 0.035, y / H) * w)[on]
    S.zone = zone; return S
class Pose:
    """Moves points joint by joint and remembers for every point how directions turned on the way (for the baked normals)."""
    def __init__(s, V, S): s.V = V.copy(); s.S = S; s.R = np.repeat(np.eye(3)[None], len(V), 0)
    def turn(s, w, p, axis, ang):
        """Turns by w*ang about an axis through p (both as things stand now)."""
        axis = np.asarray(axis, float); axis = axis / (np.linalg.norm(axis) + 1e-12); on = w > 1e-5; a = w[on] * ang; K = np.array([[0, -axis[2], axis[1]], [axis[2], 0, -axis[0]], [-axis[1], axis[0], 0]]); Q = np.eye(3) + np.sin(a)[:, None, None] * K + (1 - np.cos(a))[:, None, None] * (K @ K); s.V[on] = np.einsum('nij,nj->ni', Q, s.V[on] - p) + p; s.R[on] = Q @ s.R[on]
    def lay(s, F, G=None): s.V = F(s.V) if callable(F) else s.V @ np.asarray(F).T
def swing(a, b):
    """The shortest turn that takes direction a to direction b: axis and angle, and as a matrix."""
    a, b = a / np.linalg.norm(a), b / np.linalg.norm(b); x = np.cross(a, b); n = np.linalg.norm(x); g = float(np.arctan2(n, a @ b)); x = x / n if n > 1e-9 else np.array([1., 0, 0]); K = np.array([[0, -x[2], x[1]], [x[2], 0, -x[0]], [-x[1], x[0], 0]]); return x, g, np.eye(3) + np.sin(g) * K + (1 - np.cos(g)) * (K @ K)
def reach(P, i, end, goal, pole):
    """Limb i of the skin (its second joint is i + 1) puts its end on the goal; the middle joint points towards the pole. Returns the new middle joint and the matrix of the far part."""
    S = P.S; A, B = np.array(S.J[i][1], float), np.array(S.J[i + 1][1], float); C, G = np.array(end, float), np.array(goal, float); l1, l2 = np.linalg.norm(B - A), np.linalg.norm(C - B); d = G - A; L = min(np.linalg.norm(d), (l1 + l2) * 0.998); d /= np.linalg.norm(d); G = A + d * L; k = (l1 * l1 - l2 * l2 + L * L) / (2 * L); h = np.sqrt(max(0, l1 * l1 - k * k)); n = np.array(pole, float); n -= d * (n @ d); n /= np.linalg.norm(n) + 1e-9; B2 = A + d * k + n * h
    x1, g1, R1 = swing(B - A, B2 - A); x2, g2, R2 = swing(R1 @ (C - B), G - B2); on = S.j1 == i; w1 = np.where(on, S.w1, 0); w2 = np.where(on, S.w2 / np.maximum(S.w1, 1e-6), 0); P.turn(np.clip(w2, 0, 1) * w1, B, R1.T @ x2, g2); P.turn(w1, A, x1, g1); S.J[i + 1] = (S.J[i + 1][0], tuple(B2)); return B2, G, R2 @ R1
def limb(S, name): return next(i for i, (r, _) in enumerate(S.J) if r == name)
def fist(P, S, M, side, hand):
    """Curls the open fingers: what lies beyond the palm is folded short, along the forearm."""
    H = M['H']; i = next(i for i, (r, p) in enumerate(S.J) if r in ('arm', 'off', 'bow', 'draw', 'aim') and np.sign(p[0]) == side); E = np.array(S.J[i + 1][1]); d = np.array(hand) - E; d /= np.linalg.norm(d); m = S.zone == side; t = (P.V[m] - hand) @ d - 0.012 * H; f = np.where(t > 0, t * 0.45, t); P.V[m] += np.outer(f - t, d)
def stout(P, S, M, girth=1.10, crown=1.13, size=1.0):
    """A little sturdier, with a bigger head, so that he reads from far away. Also moves the joints and hands along."""
    H = M['H']; k = size / H; ny = NECK * H; z0 = M['mid']
    def g(V, w): c = 1 + w * (crown - 1); side = girth * (1 - w) + crown * w; return np.stack([V[:, 0] * side, np.where(w > 0, ny + (V[:, 1] - ny) * c, V[:, 1]), z0 + (V[:, 2] - z0) * side], 1) * k
    w = np.where(S.J and True, 0, 0) + sum(np.where(S.j1 == i, S.w1, 0) for i, (r, _) in enumerate(S.J) if r == 'head'); P.V = g(P.V, w); T = np.diag([1 / girth, 1, 1 / girth]); P.R = T @ P.R; one = lambda p: tuple(g(np.array([p], float), np.zeros(1))[0]); S.J = [(r, one(p)) if r != 'body' else (r, p) for r, p in S.J]; M['hand'] = {s: one(p) for s, p in M['hand'].items()}; M['k'] = k

# ── beasts ────────────────────────────────────────────────────────────────────────────────
def beast(V, neck=None, tail=True, cloth=0.0, trunk=False):
    """Measures a standing animal that looks along +z. neck: (y, z) as parts of height and length when the guess is wrong."""
    y, z = V[:, 1], V[:, 2]; T, z0, z1 = y.max(), z.min(), z.max(); L = z1 - z0; foot = V[(y < 0.10 * T) & (~np.bool_(trunk) | (np.abs(V[:, 0]) > 0.30 * np.abs(V[y < 0.10 * T][:, 0]).max()))]; zf = foot[:, 2]; cut = (np.quantile(zf, 0.02) + np.quantile(zf, 0.98)) / 2; F = {}
    for s in (-1, 1):
        for f in (0, 1): m = (foot[:, 0] * s > 0) & ((zf > cut) == bool(f)); F[(s, f)] = foot[m].mean(0) if m.any() else np.array([s * 0.1, 0, 0])
    zF, zB = [(F[(-1, f)][2] + F[(1, f)][2]) / 2 for f in (1, 0)]; mid = (np.abs(z - (zF + zB) / 2) < 0.08 * L) & (np.abs(V[:, 0]) < 0.6 * np.abs(V[:, 0]).max()); belly = np.quantile(y[mid], 0.01); back = np.quantile(y[mid], 0.99); return dict(T=T, L=L, F=F, zF=zF, zB=zB, belly=belly, back=back, z0=z0, z1=z1, neck=neck)
def skin_beast(V, B, tail=True, cloth=0.0, trunk=False):
    x, y, z = V.T; S = Skin(len(V)); h = B['back']; b = B['belly']; free = np.ones(len(V), bool); hipY = b + (h - b) * 0.42; W = np.abs(x).max()
    n = B['neck'] or (b + (h - b) * 0.66, B['zF'] + 0.02 * B['L']); j = S.joint('neck', (0, n[0], n[1])); d = ((z - n[1]) * 0.80 + (y - n[0]) * 0.60) / h; w = ss(0.02, 0.24, d) * ((z > n[1] - 0.10 * h) & (y > b + (h - b) * 0.10))
    if trunk: f0 = max(B['F'][(s, 1)][2] for s in (-1, 1)); w = np.maximum(w, ss(f0 + 0.09 * h, f0 + 0.17 * h, z) * (np.abs(x) < 0.30 * h))    # it hangs from the head, not from the leg behind it
    on = w > 0; S.j1[on], S.w1[on] = j, w[on]; free &= ~on
    if tail:
        zt = B['zB'] - 0.13 * h; j = S.joint('tail', (0, b + (h - b) * 0.80, zt)); w = ss(0.0, 0.10 * h, zt - z) * (np.abs(x) < 0.10 * h) * free; on = w > 0; S.j1[on], S.w1[on] = j, w[on]; free &= ~on
    for (s, f), p in B['F'].items():
        zone = (x * s > 0) & ((z > (B['zF'] + B['zB']) / 2) == bool(f)); px = np.interp(y, [0, hipY], [p[2], B['zF'] if f else B['zB']]); near = ss(0.24 * h, 0.13 * h, np.abs(z - px)); w = ss(hipY, b - 0.06 * h, y) * near * zone * free; w = np.where((y < b - 0.02 * h) & zone & free & (near > 0), np.maximum(w, 1 - cloth), w); on = w > 0
        kn = b * (0.55 if f else 0.62); m = zone & (np.abs(y - kn) < 0.05 * h) & (near > 0.4); zk = np.median(z[m]) if m.any() else p[2]; j1 = S.joint('legB' if (s < 0) == bool(f) else 'legA', (p[0], hipY, B['zF'] if f else B['zB'])); j2 = S.joint('knee' if f else 'hock', (p[0], kn, zk)); S.j1[on], S.w1[on] = j1, w[on]; S.j2[on], S.w2[on] = j2, (ss(kn + 0.05 * h, kn - 0.05 * h, y) * w)[on]
    return S
