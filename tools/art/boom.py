"""Explosions that really happen: hot gas, soot and dust in a box of air on the graphics card (the gas pushes, burns, rises, cools and rolls), photographed frame by
frame from the height of the game's camera. Nothing is painted. For every frame it keeps how the smoke is lit from five sides, how thick it is and how hot,
so the game can light it with its own sun from any side and make the fire shine.
  python tools/art/boom.py <raw folder> shell vapour nuke crash blaze musket     then     python tools/art/boom.py pack <raw folder> public/tex     (the numbers it prints stand in src/view/blast.js)
Units: one tile of the game = `vox` cells; seconds."""
import sys, os, math, time, json, numpy as np, torch, torch.nn.functional as F
torch.set_grad_enabled(False); dev = 'cuda'; PITCH = math.radians(42)
lin = lambda n: torch.linspace(-1, 1, n, device=dev)
def noise(shape, seed, *octaves):
    """Soft random clouds between -1 and 1: (cells across, strength) for every octave."""
    g = torch.Generator(device=dev).manual_seed(seed); out = torch.zeros(shape, device=dev)
    for cells, k in octaves: r = torch.randn((1, 1, max(2, round(cells * shape[0] / shape[2])), max(2, round(cells * shape[1] / shape[2])), cells), device=dev, generator=g); out += k * F.interpolate(r, shape, mode='trilinear', align_corners=True)[0, 0]
    return out
class Air:
    """A box of air over a floor. Arrays run (z, y, x), y up. Velocities in cells per second."""
    def __init__(s, nz, ny, nx, fields):
        s.n = (nz, ny, nx); s.v = torch.zeros((3, nz, ny, nx), device=dev); s.f = {k: torch.zeros(s.n, device=dev) for k in fields}; z, y, x = torch.meshgrid(*[torch.arange(n, device=dev, dtype=torch.float32) for n in s.n], indexing='ij'); s.P = torch.stack([x, y, z]); s.half = torch.tensor([(nx - 1) / 2, (ny - 1) / 2, (nz - 1) / 2], device=dev).view(3, 1, 1, 1)
        kz = torch.fft.fftfreq(nz, device=dev) * 2 * math.pi; ky = torch.fft.fftfreq(2 * ny, device=dev) * 2 * math.pi; kx = torch.fft.rfftfreq(nx, device=dev) * 2 * math.pi; s.K = (kx.view(1, 1, -1), ky.view(1, -1, 1), kz.view(-1, 1, 1)); s.K2 = sum(k * k for k in s.K); s.K2[0, 0, 0] = 1
        edge = lambda q, n: ((torch.minimum(q, n - 1 - q)) / 10).clamp(0, 1); s.rim = edge(x, nx) * edge(z, nz) * ((ny - 1 - y) / 12).clamp(0, 1)
    def at(s, a, p): return F.grid_sample(a[None], (p / s.half - 1).permute(1, 2, 3, 0)[None], mode='bilinear', padding_mode='border', align_corners=True)[0]
    def carry(s, dt):
        """Everything travels with the wind; a second look back takes away the blur of the first."""
        a = torch.cat([s.v, *[f[None] for f in s.f.values()]]); mid = s.P - 0.5 * dt * s.v; back = s.P - dt * s.at(s.v, mid); one = s.at(a, back); ahead = s.P + dt * s.v; two = one + 0.5 * (a - s.at(one, ahead)); q = a[None]; lo, hi = -F.max_pool3d(-q, 3, 1, 1)[0], F.max_pool3d(q, 3, 1, 1)[0]; lo, hi = s.at(lo, back), s.at(hi, back); b = torch.minimum(torch.maximum(two, lo), hi); s.v = b[:3]
        for i, k in enumerate(s.f): s.f[k] = b[3 + i].clamp(min=0) * s.rim
        s.v *= 0.35 + 0.65 * s.rim
    def curl(s):
        d = lambda a, ax: (torch.roll(a, -1, ax) - torch.roll(a, 1, ax)) * 0.5; x, y, z = s.v; return torch.stack([d(z, 1) - d(y, 0), d(x, 0) - d(z, 2), d(y, 2) - d(x, 1)])
    def swirl(s, k, dt, where=1):
        """Gives back the small eddies that a grid swallows."""
        w = s.curl(); m = w.norm(dim=0); d = lambda ax: (torch.roll(m, -1, ax) - torch.roll(m, 1, ax)) * 0.5; n = torch.stack([d(2), d(1), d(0)]); n /= n.norm(dim=0) + 1e-3; s.v += dt * k * where * torch.stack([n[1] * w[2] - n[2] * w[1], n[2] * w[0] - n[0] * w[2], n[0] * w[1] - n[1] * w[0]])
    def push(s, swell=None):
        """Air cannot be squeezed: it makes way, except where something swells."""
        kx, ky, kz = s.K; up = lambda a, sg: torch.fft.rfftn(torch.cat([a, sg * a.flip(1)], 1)); X, Y, Z = up(s.v[0], 1), up(s.v[1], -1), up(s.v[2], 1); D = 1j * (kx * X + ky * Y + kz * Z)
        if swell is not None: D = D - up(swell, 1)
        D /= s.K2; ny = s.n[1]; dn = lambda a: torch.fft.irfftn(a, s=(s.n[0], 2 * ny, s.n[2]))[:, :ny]; s.v = torch.stack([dn(X + 1j * kx * D), dn(Y + 1j * ky * D), dn(Z + 1j * kz * D)])

# ── the camera ─────────────────────────────────────────────────────────────────────────────
class Lens:
    """Looks along +z' from the height of the game's camera. The picture is `wide` tiles across, its middle lies `high` tiles above the ground."""
    def __init__(s, air, vox, wide, high, px, tall=1.0, deep=None):
        s.px, s.wide, s.deep = px, wide, (deep or wide * 1.25) / wide; w = torch.linspace(-.5, .5, px, device=dev) * wide; deep = deep or wide * 1.25; nd = int(px * deep / wide); d = torch.linspace(-.5, .5, nd, device=dev) * deep; D, U, R = torch.meshgrid(d, w, w, indexing='ij'); c, k = math.cos(PITCH), math.sin(PITCH); y = high + U * c - D * k; z = -(U * k + D * c); nz, ny, nx = air.n; s.step = deep / nd; p = torch.stack([R * vox + (nx - 1) / 2, y * vox, z * vox + (nz - 1) / 2]); s.ground = y < 0; s.G = (p / air.half - 1).permute(1, 2, 3, 0)[None]
    def see(s, a): return F.grid_sample(a[None, None], s.G, mode='bilinear', padding_mode='zeros', align_corners=True)[0, 0].masked_fill(s.ground, 0)
    def photo(s, thick, albedo, heat, v, vox):
        """thick: how much light a tile of it stops; heat: how brightly it shines. Gives light from the right, the left, above, the front, behind; opacity; fire; and where things move on the picture, in pictures per second."""
        T, H, A = s.see(thick) * s.step, s.see(heat), s.see(albedo); out = {}
        def reach(t):      # light that is scattered again and again goes deeper than one straight ray
            return 0.60 * torch.exp(-t) + 0.28 * torch.exp(-0.30 * t) + 0.12 * torch.exp(-0.08 * t)
        sums = dict(right=T.flip(2).cumsum(2).flip(2), left=T.cumsum(2), top=T.flip(1).cumsum(1).flip(1), front=T.cumsum(0), back=T.flip(0).cumsum(0).flip(0)); see_ = torch.exp(-(sums['front'] - T)); part = see_ * (1 - torch.exp(-T)); alpha = part.sum(0)
        for k, t in sums.items(): out[k] = (part * A * reach(t - 0.5 * T)).sum(0)
        # how near to the eye the smoke begins and how far back it goes: where a fifth and where four fifths of it lie behind one. 1 = the nearest side of the box, 0 = the farthest
        so_far = part.cumsum(0) / (alpha + 1e-5); soft = lambda q, w: (F.avg_pool2d((q * w)[None], 9, 1, 4, count_include_pad=False)[0] + 1e-5) / (F.avg_pool2d(w[None], 9, 1, 4, count_include_pad=False)[0] + 2e-5); near, far = (1 - (so_far < v).sum(0).clamp(max=len(part) - 1) / (len(part) - 1) for v in (0.2, 0.8)); w0 = (alpha > 0.02) * alpha
        for _ in range(4): near, far, w0 = soft(near, w0), soft(far, w0), F.avg_pool2d(w0[None], 9, 1, 4, count_include_pad=False)[0]
        out['near'], out['far'] = (F.avg_pool2d(q[None, None], 4)[0, 0] for q in (near, far))
        out['alpha'] = alpha; out['fire'] = (H * see_ * s.step).sum(0); c, k = math.cos(PITCH), math.sin(PITCH); w = part + 1e-6; move = torch.stack([(w * s.see(m)).sum(0) for m in (v[0], v[1] * c - v[2] * k)]) / w.sum(0) / vox / s.wide; m, g = move * alpha, alpha[None]
        for _ in range(3): m, g = (F.avg_pool2d(q[None], 9, 1, 4, count_include_pad=False)[0] for q in (m, g))
        m = m / (g + 1e-3); out['mx'], out['my'] = F.avg_pool2d(m[None], 4)[0]; return out

# ── what bursts ────────────────────────────────────────────────────────────────────────────
def shell(seed=1, vox=62, frames=32, last=2.6, n=(272, 272, 272)):
    """A shell, a bomb, a vehicle: a ball of fire that tears open, throws earth, and leaves dark smoke that rolls upwards. About three tiles across."""
    a = Air(*n, ['T', 'S', 'D']); x, y, z = a.P[0] - (n[2] - 1) / 2, a.P[1], a.P[2] - (n[0] - 1) / 2; r = torch.sqrt(x * x + (y - 0.16 * vox) ** 2 + z * z); lump = noise(n, seed, (11, 0.5), (24, 0.5), (52, 0.4), (90, 0.25)); u = torch.stack([x, y - 0.05 * vox, z]); u = u / (u.norm(dim=0) + 1e-3)
    # where it flies: two dozen directions far, others hardly
    g = np.random.default_rng(seed); m = 24; J = [(math.cos(b) * math.cos(e), math.sin(e), math.sin(b) * math.cos(e), k) for b, e, k in zip((np.arange(m) + g.uniform(-.4, .4, m)) * 2.4, np.arcsin(np.linspace(0.08, 0.98, m)), g.uniform(0.45, 1.25, m) ** 1.4)]; ray = sum(k * torch.exp(((u[0] * jx + u[1] * jy + u[2] * jz) - 1) * 45) for jx, jy, jz, k in J).clamp(max=1.7)
    R = 0.30 * vox * (1 + 0.32 * lump + 0.45 * ray); ball = torch.sigmoid((R - r) / 1.2); a.f['T'] = ball * (2.3 + 0.9 * lump).clamp(min=0.6); a.f['S'] = ball * (1.0 + 0.5 * lump).clamp(min=0.3); flat = torch.sqrt(x * x + z * z); skirt = torch.sigmoid((0.60 * vox * (1 + 0.5 * lump) - flat) / 2) * torch.sigmoid((0.07 * vox * (1 + lump) - y) / 1.5); a.f['D'] = skirt * 1.0; a.v = u * ball * vox * (4.2 + 10.0 * ray); a.v += torch.stack([noise(n, seed + 70 + k, (18, 1.0), (40, 1.0)) for k in range(3)]) * ball * vox * 1.5; a.v[1] += ball * vox * 1.0; ring = skirt * (1 - ball) * vox * 6 * (1 + 0.8 * lump) / (flat + 4); a.v[0] += ring * x; a.v[2] += ring * z
    lens = Lens(a, vox, 4.2, 1.42, 256); when = last * (np.arange(frames) / (frames - 1)) ** 1.8 + 0.012; t, out, i = 0.0, [], 0; rough = 1 + 1.0 * noise(n, seed + 9, (20, 0.7), (48, 0.9)); hard = 1 + 0.5 * noise(n, seed + 19, (24, 0.8), (60, 0.8))
    while i < frames:
        fast = float(a.v.abs().max()); dt = min(0.014, 3.2 / max(fast, 1), max(when[i] - t, 1e-4)); T = a.f['T']; early = math.exp(-t / 0.05); a.push(T * 21 * early * rough.clamp(min=0) if t < 0.3 else None); a.carry(dt); t += dt; T, S, D = a.f['T'], a.f['S'], a.f['D']; a.v[1] += dt * vox * (4.6 * T.clamp(max=1.0) + 0.30 * S - 1.4 * D); a.swirl(14.0 * math.exp(-t * 2.2) + 1.5, dt, (S + D + T).clamp(max=1)); a.v *= 1 - dt * (5.5 * math.exp(-t * 4) + 0.6); a.f['T'] = (T - dt * hard.clamp(0.3, 2) * (0.75 * T + 1.25 * T ** 3)).clamp(min=0); a.f['S'] = S * (1 - dt * 0.12); a.f['D'] = D * (1 - dt * 0.8)
        if t >= when[i] - 1e-5:
            T, S, D = (a.f[k].clamp(min=0) for k in 'TSD'); fade = 1 - 0.9 * float(np.clip((t - 0.50 * last) / (0.50 * last), 0, 1)); q = S * 19 * fade; e = D * 9 * fade; out.append(lens.photo(q + e, (q * 0.085 + e * 0.60) / (q + e + 1e-3), 75 * (T - 0.20).clamp(min=0) ** 2.0, a.v, vox)); i += 1
    return out, dict(wide=4.2, high=1.42, last=last, bend=1.8, first=0.012)
def nuke(seed=5, vox=126, frames=32, last=9.5, n=(352, 336, 352)):
    """The great one. A tile here is the radius of what it destroys: a ball of fire that rises, drags a stem of dust off the ground, meets thinner air and rolls out into a head."""
    a = Air(*n, ['T', 'S', 'D']); x, y, z = a.P[0] - (n[2] - 1) / 2, a.P[1], a.P[2] - (n[0] - 1) / 2; flat = torch.sqrt(x * x + z * z); lump = noise(n, seed, (10, 0.16), (22, 0.40), (52, 0.50), (110, 0.4)); fine = noise(n, seed + 3, (36, 0.8), (90, 0.9)); r = torch.sqrt(x * x + (y - 0.20 * vox) ** 2 + z * z); ball = torch.sigmoid((0.21 * vox * (1 + 0.13 * lump) - r) / 1.3); u = torch.stack([x, y - 0.20 * vox, z]); u = u / (u.norm(dim=0) + 1e-3)
    a.f['T'] = ball * (2.6 + 0.7 * lump).clamp(min=0.8); a.f['S'] = ball * (1 + 0.4 * lump).clamp(min=0.3); skirt = torch.sigmoid((0.42 * vox * (1 + 0.20 * lump) - flat) / 2) * torch.sigmoid((0.030 * vox * (1 + 0.8 * lump) - y) / 1.2) * (1 - ball); a.f['D'] = skirt * 1.25; a.v = u * ball * vox * 0.8; a.v[1] += ball * vox * 0.55; ring = skirt * vox * 1.9 * (1 + 0.4 * lump) / (flat + 6); a.v[0] += ring * x; a.v[2] += ring * z
    lens = Lens(a, vox, 2.8, 0.86, 384); when = last * (np.arange(frames) / (frames - 1)) ** 1.5 + 0.03; t, out, i = 0.0, [], 0; hard = 1 + 0.45 * noise(n, seed + 19, (16, 0.7), (44, 0.8)); foot = torch.sigmoid((0.075 * vox * (1 + 0.4 * lump) - flat) / 1.5) * torch.sigmoid((0.05 * vox - y) / 1.5); lid = torch.sigmoid((y - 1.34 * vox) / (0.10 * vox)); push_ = torch.stack([noise(n, seed + 80 + k, (40, 1.0), (84, 1.0)) for k in range(3)]); low = torch.sigmoid((0.12 * vox - y) / 4)
    while i < frames:
        fast = float(a.v.abs().max()); dt = min(0.040, 2.6 / max(fast, 1), max(when[i] - t, 1e-4)); T = a.f['T']; a.push(a.f['S'].clamp(max=1) * T * 2.4 * math.exp(-t / 0.20) * (1 + 0.4 * fine).clamp(min=0) if t < 1.2 else None); a.carry(dt); t += dt
        if t < 6: k = min(1, (6 - t) / 2); a.f['T'] = torch.maximum(a.f['T'], foot * 0.26 * k * (1 + 0.5 * fine)); a.f['D'] = torch.maximum(a.f['D'], foot * 1.6 * k * (1 + 0.5 * lump).clamp(min=0))
        T, S, D = a.f['T'], a.f['S'], a.f['D']; a.v[1] += dt * vox * ((1.22 * T.clamp(max=1.0) + 0.12 * S) * (1 - lid) - 0.40 * lid * (S + D).clamp(max=1) - 0.22 * D * low * (1 - foot)); a.v[1] *= 1 - dt * 1.2 * lid; a.v += dt * vox * 0.55 * math.exp(-t / 3) * push_ * (S * T).clamp(max=1); a.swirl(5.0 * math.exp(-t / 4) + 1.0, dt, (S + D + T).clamp(max=1)); a.v *= 1 - dt * 0.20; a.f['T'] = (T - dt * hard.clamp(0.3, 2) * (0.105 * T + 0.095 * T ** 3)).clamp(min=0); a.f['S'] = S * (1 - dt * 0.02); a.f['D'] = D * (1 - dt * (0.05 + 0.42 * low * (1 - foot)))
        if t >= when[i] - 1e-5:
            T, S, D = (a.f[k].clamp(min=0) for k in 'TSD'); fade = 1 - 0.93 * float(np.clip((t - 0.62 * last) / (0.38 * last), 0, 1)); cool = (1 - T / 0.75).clamp(0, 1); q = S * 34 * fade; e = D * 20 * fade; H = 70 * (T - 0.27).clamp(min=0) ** 2.0 * S.clamp(max=1); out.append(lens.photo(q + e, (q * (0.16 + 0.44 * cool) + e * 0.42) / (q + e + 1e-3), H, a.v, vox)); i += 1
    return out, dict(wide=2.8, high=0.86, last=last, bend=1.5, first=0.03)
def vapour(seed=7, vox=70, frames=32, last=4.6, n=(320, 248, 320)):
    """A thermobaric bomb: a flat cloud of fuel over the ground takes fire from the middle outwards, all of it burns at once, low and wide; then the heat pulls it up, the air rushes in below, and dark smoke rolls over the top.
    One tile is about how far the fire reaches."""
    a = Air(*n, ['T', 'S', 'D']); x, y, z = a.P[0] - (n[2] - 1) / 2, a.P[1], a.P[2] - (n[0] - 1) / 2; flat = torch.sqrt(x * x + z * z); lump = noise(n, seed, (7, 0.35), (15, 0.5), (34, 0.45), (80, 0.3)); fine = noise(n, seed + 3, (30, 0.8), (84, 0.9)); out_ = flat / vox
    pan = torch.sigmoid((1.02 * vox * (1 + 0.20 * lump) - flat) / 2) * torch.sigmoid((0.34 * vox * (1 + 0.55 * lump) * (1.05 - 0.45 * out_ * out_).clamp(min=0.12) - y) / 1.4); mist = pan * (0.42 + 0.25 * fine).clamp(min=0.05)
    a.f['D'] = mist * 0.9 + torch.sigmoid((0.045 * vox * (1 + lump) - y) / 1.2) * torch.sigmoid((1.25 * vox * (1 + 0.15 * lump) - flat) / 2) * 0.8; a.v[0] += pan * x * 1.6; a.v[2] += pan * z * 1.6; push_ = torch.stack([noise(n, seed + 80 + k, (22, 1.0), (60, 1.0)) for k in range(3)])
    lens = Lens(a, vox, 4.8, 1.04, 320, deep=5.6); when = last * (np.arange(frames) / (frames - 1)) ** 1.75 + 0.012; t, out, i = 0.0, [], 0; rough = 1 + 0.9 * noise(n, seed + 9, (18, 0.7), (48, 0.9)); hard = 1 + 0.5 * noise(n, seed + 19, (22, 0.8), (60, 0.8)); lit = torch.zeros(n, device=dev)
    while i < frames:
        fast = float(a.v.abs().max()); dt = min(0.012, 3.0 / max(fast, 1), max(when[i] - t, 1e-4)); T = a.f['T']; burn = math.exp(-max(0, t - 0.05) / 0.075)
        a.push(T * 7.5 * burn * rough.clamp(min=0) if t < 0.5 else None); a.carry(dt); t += dt
        if t < 0.13: front = torch.sigmoid(((0.10 + 13 * t) * vox * (1 + 0.35 * lump) - flat) / 3); new = pan * front * (1 - lit).clamp(min=0); a.f['T'] = torch.maximum(a.f['T'], new * (2.5 + 0.9 * lump).clamp(min=0.8)); a.f['S'] = torch.maximum(a.f['S'], new * (0.75 + 0.5 * lump).clamp(min=0.2)); a.f['D'] *= 1 - 0.6 * new; lit = torch.maximum(lit, front * pan); a.v += torch.stack([x, x * 0 + 0.45 * vox, z]) / vox * new * vox * 3.2 + push_ * new * vox * 1.6
        T, S, D = a.f['T'], a.f['S'], a.f['D']; a.v[1] += dt * vox * (5.0 * T.clamp(max=1.0) + 0.34 * S - 1.1 * D * (1 - T.clamp(max=1))); a.v += dt * vox * 2.4 * math.exp(-t / 0.8) * push_ * (S * T).clamp(max=1); a.swirl(13.0 * math.exp(-t * 1.6) + 1.6, dt, (S + D + T).clamp(max=1)); a.v *= 1 - dt * (3.2 * math.exp(-t * 4) + 0.5)
        a.f['T'] = (T - dt * hard.clamp(0.3, 2) * (0.62 * T + 0.80 * T ** 3)).clamp(min=0); a.f['S'] = S * (1 - dt * 0.10); a.f['D'] = D * (1 - dt * 0.55)
        if t >= when[i] - 1e-5:
            T, S, D = (a.f[k].clamp(min=0) for k in 'TSD'); fade = 1 - 0.92 * float(np.clip((t - 0.48 * last) / (0.52 * last), 0, 1)); q = S * 17 * fade; e = D * 7 * fade; out.append(lens.photo(q + e, (q * 0.075 + e * 0.62) / (q + e + 1e-3), 82 * (T - 0.18).clamp(min=0) ** 1.9, a.v, vox)); i += 1
    return out, dict(wide=4.8, high=1.04, last=last, bend=1.75, first=0.012)
def crash(seed=3, vox=74, frames=32, last=6.0, n=(304, 176, 304), T_=0.95):
    """A building comes down. One tile here is as wide as the building: its floors fall, press the air out at the foot and drive the dust along the ground; some of it is sucked up again behind them."""
    a = Air(*n, ['D', 'W']); x, y, z = a.P[0] - (n[2] - 1) / 2, a.P[1], a.P[2] - (n[0] - 1) / 2; lump = noise(n, seed, (9, 0.5), (22, 0.5), (54, 0.4), (100, 0.25)); fine = noise(n, seed + 4, (30, 0.8), (84, 0.8)); ang = torch.atan2(z, x); g = np.random.default_rng(seed); gust = 1 + sum(k * torch.cos(m * ang + b) for m, b, k in zip((2, 3, 5, 7, 11), g.uniform(0, 6.3, 5), (0.22, 0.26, 0.24, 0.20, 0.16)))
    box = torch.sigmoid((0.42 * vox * (1 + 0.14 * lump) - (x ** 4 + z ** 4) ** 0.25) / 2.5); flat = torch.sqrt(x * x + z * z); push_ = torch.stack([noise(n, seed + 80 + k, (24, 1.0), (60, 1.0)) for k in range(3)])
    lens = Lens(a, vox, 4.1, 0.56, 320, deep=5.2); when = last * (np.arange(frames) / (frames - 1)) ** 1.35 + 0.05; t, out, i = 0.0, [], 0
    while i < frames:
        fast = float(a.v.abs().max()); dt = min(0.030, 2.8 / max(fast, 1), max(when[i] - t, 1e-4)); p = t / T_; h = 0.95 * max(0, 1 - p * p); down = 2 * 0.95 * p / T_ if p < 1 else 0.0; slab = box * torch.sigmoid((0.12 * vox - y) / 1.5); body = box * torch.sigmoid((h * vox - y) / 1.5)
        a.push(slab * gust.clamp(min=0) * (1 + 0.6 * fine).clamp(min=0) * down * 3.0 if p < 1.12 else None); a.carry(dt); t += dt
        if p < 1: k = 1 - math.exp(-dt * 14); a.v[1] += (-down * vox * 0.7 - a.v[1]) * body * k; a.v += dt * vox * 4 * push_ * body; skin = body * torch.sigmoid((y - (h - 0.16) * vox) / 2); a.f['D'] = torch.maximum(a.f['D'], (slab * 1.5 * min(1, 3 * p) + (skin * 0.9 + body * 0.30 * p) * (2.2 * p - 0.35 + 0.9 * lump).clamp(0, 1)) * (1 + 0.7 * lump).clamp(min=0.1)); a.f['W'] = torch.maximum(a.f['W'], slab * 0.8 * min(1, p * 2))
        D, W = a.f['D'], a.f['W']; a.v[1] += dt * vox * (1.05 * W * (1 + 0.8 * fine).clamp(min=0) - 0.16 * D); a.v += dt * vox * 0.7 * math.exp(-t / 2) * push_ * D.clamp(max=1); a.swirl(8.0 * math.exp(-t / 1.2) + 1.6, dt, D.clamp(max=1)); a.v *= 1 - dt * (0.7 + 1.0 * math.exp(-t)); a.f['W'] = W * (1 - dt * 0.55); a.f['D'] = D * (1 - dt * (0.10 + 0.25 * torch.sigmoid((0.14 * vox - y) / 4)))
        if t >= when[i] - 1e-5: D = a.f['D'].clamp(min=0); fade = 1 - 0.96 * float(np.clip((t - 0.42 * last) / (0.58 * last), 0, 1)) ** 0.9; q = D * 15 * fade; out.append(lens.photo(q, torch.full_like(q, 0.62), torch.zeros_like(q), a.v, vox)); i += 1
    return out, dict(wide=4.1, high=0.56, last=last, bend=1.35, first=0.05)
def blaze(seed=11, vox=84, frames=32, every=1 / 15, n=(192, 304, 192), warm=4.0, blend=10):
    """A roof on fire: it goes on for ever, its last pictures melt into the first ones. One tile is how high the flames stand."""
    a = Air(*n, ['T', 'S']); x, y, z = a.P[0] - (n[2] - 1) / 2, a.P[1], a.P[2] - (n[0] - 1) / 2; flat = torch.sqrt(x * x + z * z); nests = [(0.02, 0.0, 0.15), (0.25, 0.08, 0.09), (-0.22, -0.10, 0.11), (0.06, -0.24, 0.08), (-0.10, 0.22, 0.09)]; bed = sum(torch.sigmoid((r * vox - torch.sqrt((x - p * vox) ** 2 + (z - q * vox) ** 2)) / 2) for p, q, r in nests).clamp(max=1) * torch.sigmoid((0.06 * vox - y) / 1.2); N3 = [noise(n, seed + k, (14, 0.6), (34, 0.8), (70, 0.6)) for k in range(6)]; hard = 1 + 0.4 * noise(n, seed + 19, (18, 0.8), (48, 0.8)); push_ = torch.stack([noise(n, seed + 80 + k, (16, 1.0), (36, 1.0)) for k in range(3)])
    lens = Lens(a, vox, 2.9, 1.18, 256, deep=4.0); t, out, i = 0.0, [], 0; total = frames + blend
    while i < total:
        fast = float(a.v.abs().max()); goal = warm + i * every; dt = min(0.020, 2.8 / max(fast, 1), max(goal - t, 1e-4)); a.push(None); a.carry(dt); t += dt; k = t * 3.1; j = int(k) % 6; w = k - int(k); gust = N3[j] * (1 - w) + N3[(j + 1) % 6] * w; feed = bed * (0.30 + 1.9 * gust).clamp(min=0); a.f['T'] = torch.maximum(a.f['T'], feed.clamp(max=1) * 1.25); a.f['S'] = torch.maximum(a.f['S'], feed.clamp(max=1) * 0.55); T, S_ = a.f['T'], a.f['S']; sw = math.sin(t * 2.3), math.cos(t * 1.7)
        a.v[1] += dt * vox * (13.0 * T.clamp(max=1.2) + 0.8 * S_); a.v += dt * vox * 3.0 * push_.roll((int(t * 40) % n[1]), 2) * (T + 0.4 * S_).clamp(max=1); a.v[0] += dt * vox * 0.5 * sw[0] * T.clamp(max=1); a.v[2] += dt * vox * 0.5 * sw[1] * T.clamp(max=1); a.swirl(15.0, dt, (S_ + T).clamp(max=1)); a.v *= 1 - dt * 0.40; a.f['T'] = (T - dt * hard.clamp(0.3, 2) * (1.15 * T + 0.75 * T ** 3)).clamp(min=0); a.f['S'] = S_ * (1 - dt * (0.18 + 3.0 * torch.sigmoid((flat / vox - 0.40 - 0.16 * y / vox) * 9)))
        if t >= goal - 1e-5: T, S_ = (a.f[q].clamp(min=0) for q in 'TS'); up = y / vox; thin = (1 - (up - 1.35) / 1.45).clamp(0, 1); q = S_ * 12 * thin * (0.12 + 0.88 * (1 - T / 0.42).clamp(0, 1)); out.append(lens.photo(q, torch.full_like(q, 0.13), 30 * (T - 0.15).clamp(min=0) ** 1.5, a.v, vox)); i += 1
    for i in range(blend): w = i / blend; out[i] = {k: out[frames + i][k] * (1 - w) + out[i][k] * w for k in out[i]}
    return out[:frames], dict(wide=2.9, high=1.18, last=frames * every, bend=1.0, first=0.0, loop=True)
def musket(seed=2, vox=104, frames=32, last=2.4, n=(160, 160, 256)):
    """Black powder: a tongue of fire and a white cloud that shoots out to the right, stops, rolls and drifts up. One tile is a tile of the game; the muzzle lies 0.62 left of the middle."""
    a = Air(*n, ['T', 'S']); x, y, z = a.P[0] - (n[2] - 1) / 2 + 0.62 * vox, a.P[1] - 0.55 * vox, a.P[2] - (n[0] - 1) / 2; r = torch.sqrt(y * y + z * z); lump = noise(n, seed, (12, 0.5), (30, 0.6), (70, 0.5)); push_ = torch.stack([noise(n, seed + 80 + k, (22, 1.0), (54, 1.0)) for k in range(3)]); mouth = torch.sigmoid((0.060 * vox * (1 + 0.5 * lump) - r) / 1.0) * torch.sigmoid((x + 0.02 * vox) / 1.0) * torch.sigmoid((0.12 * vox - x) / 1.0); pan = torch.sigmoid((0.05 * vox - torch.sqrt((x + 0.24 * vox) ** 2 + (y - 0.04 * vox) ** 2 + z * z)) / 1.2)
    lens = Lens(a, vox, 2.44, 0.50, 192, deep=2.0); when = last * (np.arange(frames) / (frames - 1)) ** 2.0 + 0.012; t, out, i = 0.0, [], 0; hard = 1 + 0.5 * lump
    while i < frames:
        fast = float(a.v.abs().max()); dt = min(0.012, 3.0 / max(fast, 1), max(when[i] - t, 1e-4)); T = a.f['T']; k = max(0, 1 - t / 0.085); a.push(mouth * 95 * k + pan * 30 * k + T * 7 * math.exp(-t / 0.05) if t < 0.2 else None); a.carry(dt); t += dt
        if k > 0: a.v[0] += (vox * 24 * k * (1 + 0.9 * lump) - a.v[0]) * mouth * (1 - math.exp(-dt * 400)); a.v += dt * vox * 190 * push_ * mouth; a.f['T'] = torch.maximum(a.f['T'], mouth * 2.4 + pan * 1.6); a.f['S'] = torch.maximum(a.f['S'], mouth * 2.2 + pan * 1.2)
        T, S_ = a.f['T'], a.f['S']; a.v[1] += dt * vox * (1.8 * T.clamp(max=1) + 0.30 * S_.clamp(max=1)); a.v += dt * vox * (38 * math.exp(-t / 0.12) + 0.5) * push_ * S_.clamp(max=1); a.swirl(12.0 * math.exp(-t * 4) + 1.4, dt, (S_ + T).clamp(max=1)); a.v *= 1 - dt * (6 * math.exp(-t * 7) + 0.9); a.f['T'] = (T - dt * hard.clamp(0.3, 2) * (9 * T + 6 * T ** 3)).clamp(min=0); a.f['S'] = S_ * (1 - dt * 0.35)
        if t >= when[i] - 1e-5: T, S_ = (a.f[q].clamp(min=0) for q in 'TS'); fade = 1 - 0.97 * float(np.clip((t - 0.30 * last) / (0.70 * last), 0, 1)) ** 0.8; q = S_ * 24 * fade; out.append(lens.photo(q, torch.full_like(q, 0.86), 170 * (T - 0.22).clamp(min=0) ** 1.8, a.v, vox)); i += 1
    return out, dict(wide=2.44, high=0.50, last=last, bend=2.0, first=0.012)
MADE = dict(vapour=vapour, shell=lambda: shell(1), shell2=lambda: shell(23), nuke=nuke, crash=crash, blaze=blaze, musket=musket)
def look(out, file, sun=(0.35, 0.0, 0.62, 0.45, 0.0), tint=(1.0, 0.86, 0.72), every=1, cols=8):
    """A contact sheet, lit about as in the game."""
    from PIL import Image
    im = []
    for o in out[::every]:
        l = sum(o[k] * w for k, w in zip(('right', 'left', 'top', 'front', 'back'), sun)) * 1.5 + (o['top'] + o['front'] + o['left'] + o['right']) * 0.10; c = l[..., None] * torch.tensor([1.0, 0.93, 0.80], device=dev) * torch.tensor(tint, device=dev); h = o['fire']; e = torch.stack([h * 1.0, h ** 1.6 * 0.34, h ** 2.3 * 0.05], -1); a = o['alpha'][..., None]; bg = torch.tensor([0.10, 0.16, 0.035], device=dev); x = bg * (1 - a) + c + e; x = x * (1 + x / 9) / (1 + x); im.append((x.clamp(0, 1) ** (1 / 2.2) * 255).byte().cpu().numpy()[::-1])
    while len(im) % cols: im.append(np.zeros_like(im[0]))
    Image.fromarray(np.concatenate([np.concatenate(im[i:i + cols], 1) for i in range(0, len(im), cols)])).save(file, quality=90)
LIGHT, HOT = 0.55, 20.0      # the brightest that fits in a picture
def pack(raw, to):
    """Eight pictures across. name.webp: light from the right, the left, above. -a: thickness, light from the front and from behind. -f: fire (square root). -m: where things move until the next picture. -d: how near the smoke begins, how far back it goes."""
    from PIL import Image
    info = {}
    for f in sorted(os.listdir(raw)):
        if not f.endswith('.npz'): continue
        d, name = np.load(f'{raw}/{f}'), f[:-4]; i = json.loads(str(d['info'])); n, px = d['alpha'].shape[:2]; q = (np.arange(px) + .5) / px; q = np.clip(np.minimum(q, 1 - q) / 0.045, 0, 1); q = q * q * (3 - 2 * q); rim = (q[None] * q[:, None])[None]; g = lambda k: d[k].astype(np.float32); sheet = lambda a: np.concatenate([np.concatenate(list(a[j:j + 8, ::-1]), 1) for j in range(0, n, 8)]); eight = lambda a: (np.clip(a, 0, 1) * 255 + .5).astype(np.uint8); size = []
        def save(end, *parts, **how): a = np.stack([eight(sheet(p)) for p in parts], -1); a = a[..., 0] if len(parts) == 1 else a; path = f'{to}/boom-{name}{end}.webp'; Image.fromarray(a).convert('RGB').save(path, method=6, **how); b = np.asarray(Image.open(path).convert('RGB')).astype(float); size.append((end, os.path.getsize(path) // 1024, round(float(np.abs(b.reshape(*b.shape[:2], 3) - np.asarray(Image.fromarray(a).convert('RGB'))).mean()), 2)))
        save('', *[g(k) * rim / LIGHT for k in ('right', 'left', 'top')], quality=90); save('-a', g('alpha') * rim, g('front') * rim / LIGHT, g('back') * rim / LIGHT, quality=90); save('-f', np.sqrt(g('fire') * rim / HOT), quality=90)
        when = i['first'] + i['last'] * (np.arange(n + 1) / (n if i.get('loop') else n - 1)) ** i['bend']; dt = np.diff(when)[:, None, None]; mx, my = g('mx') * dt, g('my') * dt; far = float(np.quantile(np.abs(np.stack([mx, my])), 0.9995)); save('-m', .5 + mx / far / 2, .5 - my / far / 2, np.zeros_like(mx), lossless=True)
        if 'near' in d.files: save('-d', g('near'), g('far'), .5 * (g('near') + g('far')), quality=94)
        info[name] = dict(i, n=n, rows=-(-n // 8), light=LIGHT, hot=HOT, far=round(far, 5)); print('PACKED', name, n, 'x', px, size, info[name], flush=True)
    return info
if __name__ == '__main__':
    if sys.argv[1] == 'pack': pack(sys.argv[2], sys.argv[3]); sys.exit()
    raw = sys.argv[1]; os.makedirs(raw, exist_ok=True)
    for name in sys.argv[2:]:
        if name == 'look': continue
        t = time.time(); out, info = MADE[name](); np.savez(f'{raw}/{name}.npz', info=json.dumps(info), **{k: torch.stack([o[k] for o in out]).half().cpu().numpy() for k in out[0]}); look(out, f'{raw}/{name}.jpg', every=max(1, len(out) // 32)); print('MADE', name, len(out), 'frames', round(time.time() - t, 1), 's', round(torch.cuda.max_memory_allocated() / 1e9, 1), 'GB', {k: round(float(torch.stack([o[k] for o in out]).max()), 2) for k in out[0]}, flush=True)
