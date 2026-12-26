"""The orchestra of the later ages, calculated like the medieval one (instruments.py): parlour piano, brass, clarinet, double bass, a drum
kit, electric guitar and synthesizers. Nothing is recorded or downloaded.
  python later.py <public/audio>      writes later.mp3 + later.json; the game loads them when a match reaches the first of these ages"""
import sys, os, numpy as np
from concurrent.futures import ProcessPoolExecutor
from instruments import SR, rng_of, hz, T, bp, lp, hp, norm, tail, wander, body, string, tone, swell, pitch, formant, skin, rim, metal, noise, sheet
GRAND = [(110, 60, 0.7), (260, 140, 0.8), (620, 300, 0.7), (1500, 900, 0.5)]; BULL = [(70, 30, 1.2), (130, 45, 1.1), (260, 90, 0.8), (600, 260, 0.4)]; PLANK = [(200, 200, 0.4), (900, 600, 0.5), (2400, 900, 0.8)]

def piano(m, dur=4.0):
    up = (m - 60) / 24; x = string('piano', m, dur, pos=0.125, stiff=2.4e-4 * 2 ** (up * 1.4), ring=6.5 * 2 ** (-up * 0.4), damp=0.42, slope=0.92, cut=3000 + 26 * m, wood=GRAND, course=(0, 0.07, -0.05), late=0.0, nail=0.03, knock=0.14)
    r, t = rng_of(f'pno{m}'), T(dur); return tail(norm(x + 0.05 * lp(r.normal(size=len(t)), 500) * np.exp(-t / 0.03)), 0.3)
def brass(m, dur=3.0, players=3):
    """A section: every player starts a little apart, and the louder the brighter."""
    r, t = rng_of(f'brass{m}'), T(dur); f0 = hz(m); k = np.arange(1, 34); x = np.zeros(len(t)); a = np.exp(-(k - 1) / 6.2) * (0.55 + 0.9 * np.exp(-((k * f0 - 1150) / 700) ** 2) + 0.4 * np.exp(-((k * f0 - 2500) / 900) ** 2))
    for i in range(players): lag = r.uniform(0, 0.018); f = pitch(r, f0 * 2 ** (r.normal(0, 4) / 1200), t, 0.0035, r.uniform(4.8, 5.6), 0.5, 0.0014, 0.03); env = swell(np.clip(t - lag, 0, 9), 0.045, dur - lag, 0.22) * (0.80 + 0.20 * np.exp(-t / 0.10)); x += tone(r, f, t, a, env, 0.20, 0.02)
    return tail(norm(x + np.abs(x).max() * bp(r.normal(size=len(t)), 400, 2600) * np.exp(-t / 0.03) * 0.14), 0.08)
def clarinet(m, dur=3.2):
    r, f0, t = rng_of(f'clar{m}'), hz(m), T(dur); k = np.arange(1, 26); a = np.where(k % 2 == 1, 1.0, 0.05 + 0.40 * np.clip((k * f0 - 1700) / 1800, 0, 1)) / k ** 1.05 * np.exp(-k * f0 / 4300); f = pitch(r, f0, t, 0.0028, 4.9, 0.5, 0.0013, 0.010); env = swell(t, 0.055, dur, 0.16) * (1 + 0.04 * wander(r, len(t), 5)); w = r.normal(size=len(t)); return tail(norm(tone(r, f, t, a, env, 0.16) + bp(w, 1200, 5200) * env * 0.012), 0.08)
def bass(m, dur=2.4): return string('bass', m, dur, pos=0.20, stiff=9e-5, ring=2.6, damp=1.5, slope=1.05, cut=1500, wood=BULL, course=(0,), nail=0.05, knock=0.22)
def guitar(m, dur=4.0):
    """A single plucked electric string through a valve and a slow tremolo."""
    t = T(dur); x = string('gtr', m, dur, pos=0.10, stiff=5e-5, ring=5.5, damp=0.36, slope=0.70, cut=5200, wood=PLANK, course=(0,), nail=0.06, knock=0.0); return tail(norm(np.tanh(norm(x) * 1.9) * (1 - 0.16 * (1 + np.sin(2 * np.pi * 5.2 * t)) * np.clip(t / 0.3, 0, 1))), 0.3)
def drive(m, dur=3.6):
    """The same string pushed far too hard."""
    t = T(dur); x = norm(string('drv', m, dur, pos=0.08, stiff=4e-5, ring=9.0, damp=0.30, slope=0.75, cut=4800, wood=PLANK, course=(0, 0.02), nail=0.10, knock=0.0)) * np.exp(t * 0.9); y = np.tanh(9 * x + 1.5 * np.tanh(3 * x) ** 2); return tail(norm(hp(lp(lp(y, 3600), 5000), 85) * np.minimum(1, t / 0.002) * (1 - np.clip((t - dur + 0.6) / 0.6, 0, 1) ** 2)), 0.2)
def saws(r, f, t, spread, n, top=9000):
    x = np.zeros(len(t))
    for c in np.linspace(-spread, spread, n):
        g = f * 2 ** (c / 1200); ph = 2 * np.pi * np.cumsum(np.broadcast_to(g, t.shape)) / SR + r.uniform(0, 6.28); K = int(min(60, top / np.max(g))); x += sum(np.sin(k * ph) / k for k in range(1, K + 1))
    return x / n
def moving(x, f, blocks=64):
    """A low-pass that moves: the sound cut into overlapping slices, each with its own edge."""
    n = len(x); h = n // blocks + 1; out = np.zeros(n + 2 * h); win = np.hanning(2 * h)
    for i in range(blocks + 1): a = max(0, i * h - h); b = min(n, i * h + h); y = lp(x[a:b], float(np.clip(f[min(n - 1, i * h)], 60, 15000))); w = win[a - (i * h - h):a - (i * h - h) + b - a]; out[a:b] += y * w
    return out[:n]
def lead(m, dur=3.0): r, f0, t = rng_of(f'lead{m}'), hz(m), T(dur); f = pitch(r, f0, t, 0.006, 5.4, 0.45, 0.0006, 0.02); return tail(norm(moving(saws(r, f, t, 7, 3), 900 + f0 * 2 + 3200 * np.exp(-t / 0.35)) * swell(t, 0.012, dur, 0.15)), 0.08)
def pluck(m, dur=1.3): r, f0, t = rng_of(f'plk{m}'), hz(m), T(dur); return tail(norm(moving(saws(r, f0, t, 9, 3), f0 * 1.2 + 6500 * np.exp(-t / 0.085)) * np.minimum(1, t / 0.002) * np.exp(-t / 0.34)), 0.05)
def sub(m, dur=2.4): r, f0, t = rng_of(f'sub{m}'), hz(m), T(dur); x = np.sin(2 * np.pi * f0 * t) + 0.55 * moving(saws(r, f0, t, 5, 2, 3000), 220 + 900 * np.exp(-t / 0.16)); return tail(norm(np.tanh(1.5 * x) * swell(t, 0.006, dur, 0.12) * (0.75 + 0.25 * np.exp(-t / 0.3))), 0.06)
def pad(m, dur=6.0): r, f0, t = rng_of(f'pad{m}'), hz(m), T(dur); x = saws(r, f0, t, 12, 5, 6000) + 0.5 * saws(r, f0 * 2.003, t, 9, 3, 6000); return tail(norm(moving(x, 700 + f0 + 700 * np.sin(np.pi * t / dur) + 160 * np.sin(2 * np.pi * 0.7 * t)) * swell(t, 0.7, dur, 1.1)), 0.2)
def glass(m, dur=4.0): r, f0, t = rng_of(f'glass{m}'), hz(m), T(dur); x = np.sin(2 * np.pi * f0 * t + 2.4 * np.exp(-t / 0.5) * np.sin(2 * np.pi * f0 * 3.5 * t)) * np.exp(-t / 1.4) + 0.35 * np.sin(2 * np.pi * f0 * 2.003 * t + np.exp(-t / 0.2) * np.sin(2 * np.pi * f0 * 7 * t)) * np.exp(-t / 0.7); return tail(norm(x * np.minimum(1, t / 0.0015)), 0.2)

def hat(name, dur, d): r, t = rng_of(name), T(dur); x = sum(np.sign(np.sin(2 * np.pi * f * t + r.uniform(0, 6))) for f in (3170, 4210, 5310, 6330, 7450, 8420)); return tail(norm(hp(x * 0.35 + r.normal(size=len(t)) * 1.1, 6500) * np.exp(-t / d) * np.minimum(1, t / 0.0006), 0.6), 0.02)
def cymbal(name, dur, d, ping=0.0): r, t = rng_of(name), T(dur); x = sum(np.sin(2 * np.pi * f * t + r.uniform(0, 6)) * np.exp(-t / (d * r.uniform(0.4, 1.2))) for f in r.uniform(2400, 11000, 46)) / 5 + hp(r.normal(size=len(t)), 4200) * np.exp(-t / (d * 0.55)) * 0.7; return tail(norm(x * np.minimum(1, t / 0.002) + ping * metal(name + 'p', [(3150, 0.5, 1), (4720, 0.3, 0.6), (6900, 0.2, 0.4)], dur), 0.7), 0.1)
def kick(name, dur, f, click, ring): r, t = rng_of(name), T(dur); ph = 2 * np.pi * np.cumsum(f * (1 + 3.4 * np.exp(-t / 0.022) + 0.5 * np.exp(-t / 0.09))) / SR; return tail(norm(np.tanh(1.7 * np.sin(ph) * np.exp(-t / ring)) + click * bp(r.normal(size=len(t)), 1800, 7000) * np.exp(-t / 0.004)), 0.03)
def snare(name, dur, f, wires, d, hard=1.0): r, t = rng_of(name), T(dur); x = (np.sin(2 * np.pi * f * t) + 0.6 * np.sin(2 * np.pi * f * 1.62 * t)) * np.exp(-t / 0.055) * 0.7 + wires * bp(r.normal(size=len(t)), 1500, 9500) * np.exp(-t / d) + hard * hp(r.normal(size=len(t)), 2500) * np.exp(-t / 0.006); return tail(norm(np.tanh(x * 1.3)), 0.03)
def roll(name, dur=0.55): r, t = rng_of(name), T(dur); x = np.zeros(len(t)); one = snare(name + 'a', 0.2, 205, 0.8, 0.05, 0.6); [x.__setitem__(slice(a, a + len(one)), x[a:a + len(one)] + one[:len(x) - a] * g) for a, g in ((int(i * 0.036 * SR), 0.35 + 0.05 * i) for i in range(12))]; return tail(norm(x), 0.04)
def brush(name, dur, d): r, t = rng_of(name), T(dur); return tail(norm(bp(r.normal(size=len(t)), 1800, 8500) * np.minimum(1, t / 0.02) * np.exp(-t / d), 0.5), 0.03)
def clap(name): r, t = rng_of(name), T(0.35); w = bp(r.normal(size=len(t)), 900, 5200); return tail(norm(sum(w * np.where(t >= a, np.exp(-np.clip(t - a, 0, 9) / d), 0) for a, d in ((0, 0.006), (0.011, 0.006), (0.022, 0.07)))), 0.03)
# numbers go on from the medieval skins (0 to 11), so that both sets can lie in one player
KIT = [lambda: kick('kick', 0.55, 48, 0.35, 0.16), lambda: snare('snare', 0.42, 190, 1.0, 0.11), lambda: snare('ghost', 0.22, 205, 0.7, 0.05, 0.3), lambda: hat('hat', 0.10, 0.022), lambda: hat('open', 0.5, 0.16), lambda: cymbal('ride', 1.4, 0.55, 0.6), lambda: cymbal('crash', 2.6, 1.1), lambda: skin('tom', 98, 0.8, 0.5, 0.35, 0.3), lambda: brush('brush', 0.30, 0.09), lambda: roll('roll'), lambda: kick('ekick', 0.7, 41, 0.55, 0.24), lambda: clap('clap2'), lambda: hat('tick', 0.06, 0.010)]
LATER = {'piano': [36, 43, 50, 57, 64, 71, 78, 85], 'brass': [46, 52, 58, 64, 70, 76], 'clarinet': [52, 59, 66, 73, 80], 'bass': [28, 33, 38, 43, 48], 'guitar': [42, 48, 54, 60, 66, 72], 'drive': [38, 43, 48, 53], 'lead': [57, 64, 71, 78], 'pluck': [48, 55, 62, 69, 76], 'sub': [28, 34, 40, 46], 'pad': [43, 50, 57, 64], 'glass': [64, 72, 80], 'skin': list(range(12, 12 + len(KIT)))}
def job(a): k, m = a; return KIT[m - 12]() if k == 'skin' else globals()[k](m)
if __name__ == '__main__':
    jobs = [(k, m) for k, l in LATER.items() for m in l]; only = sys.argv[2:]
    with ProcessPoolExecutor(8) as ex: done = list(ex.map(job, jobs, chunksize=2))
    assert all(np.isfinite(x).all() for x in done); sheet({f'{k}{m}': x for (k, m), x in zip(jobs, done)}, os.path.join(sys.argv[1], 'later'), '112k')
