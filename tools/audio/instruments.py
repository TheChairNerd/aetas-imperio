"""Builds the instruments of Aetas Imperio note by note from physics: plucked and hammered strings, pipes, reeds, bowed
strings, voices, skins and bells. Nothing is recorded or downloaded.
  python instruments.py <work-folder> <public/audio>      writes band.mp3 + band.json (instruments) and noises.mp3 + noises.json; add the word noises for those alone
Every sheet starts with a click, so that the game finds the exact beginning whatever the browser adds in front."""
import sys, os, json, subprocess, zlib, numpy as np
from concurrent.futures import ProcessPoolExecutor
from scipy.signal import butter, sosfilt, fftconvolve
SR = 44100
rng_of = lambda name: np.random.default_rng(zlib.crc32(name.encode()))
hz = lambda m: 440.0 * 2 ** ((m - 69) / 12)
T = lambda d: np.arange(int(d * SR)) / SR
def bp(x, lo, hi, n=2): return sosfilt(butter(n, [max(20, lo), min(SR / 2 - 200, hi)], 'band', fs=SR, output='sos'), x)
def lp(x, f, n=2): return sosfilt(butter(n, min(f, SR / 2 - 200), 'low', fs=SR, output='sos'), x)
def hp(x, f, n=2): return sosfilt(butter(n, f, 'high', fs=SR, output='sos'), x)
def norm(x, peak=0.85): return x / (np.abs(x).max() + 1e-9) * peak
def tail(x, s=0.05): n = int(s * SR); x = x.copy(); x[-n:] *= np.cos(np.linspace(0, np.pi / 2, n)) ** 2; return x
def wander(r, n, rate): k = max(4, int(n / SR * rate) + 4); return np.interp(np.arange(n), np.linspace(0, n, k), r.normal(size=k))      # a slow random walk, for hands and breath

# ── strings ─────────────────────────────────────────────────────────────────────────────
def body(f, peaks, floor=0.35): return floor + sum(g / (1 + ((f - c) / w) ** 2) for c, w, g in peaks)
LUTE = [(120, 40, 1.0), (215, 50, 1.3), (400, 90, 0.9), (720, 160, 0.7), (1500, 500, 0.5)]
HARP = [(160, 70, 0.9), (330, 120, 0.8), (800, 400, 0.5)]
BOX = [(260, 80, 0.7), (540, 140, 0.9), (1200, 400, 0.8), (2600, 900, 0.7)]
def string(name, m, dur, pos=0.16, stiff=6e-5, ring=2.6, damp=0.55, slope=0.9, cut=4200, wood=LUTE, course=(0, 0.045), late=0.004, nail=0.10, knock=0.10):
    r, f0, t = rng_of(f'{name}{m}'), hz(m), T(dur); out = np.zeros(len(t)); K = max(4, min(70, int(12500 / f0)))
    for c, cents in enumerate(course):
        g, sh = f0 * 2 ** (cents / 12 / 10 * 1.0), int(c * late * SR)
        for k in range(1, K + 1):
            f = k * g * np.sqrt(1 + stiff * k * k)
            if f > 14000: break
            a = abs(np.sin(np.pi * k * (pos + 0.004 * c))) / k ** slope * np.exp(-f / cut) * body(f, wood) * np.exp(r.normal(0, 0.18)); d = 6.9 / ring * (f0 / 220) ** 0.35 * (1 + damp * (f / 1000) ** 1.15); p = r.uniform(0, 0.6)
            y = 0.72 * np.exp(-t * d * 1.7) * np.sin(2 * np.pi * f * t + p) + 0.28 * np.exp(-t * d * 0.55) * np.sin(2 * np.pi * (f + 0.11 * k ** 0.5) * t + p + 0.4)
            out[sh:] += a * y[:len(t) - sh] * (1 if c == 0 else 0.8)
    out *= np.minimum(1, t / 0.0012); w = r.normal(size=len(t)); amp = np.abs(out).max()
    out += amp * nail * hp(w, 2400) * np.exp(-t / 0.0035) * 0.6; thump = sum(np.exp(-t / 0.035) * np.sin(2 * np.pi * c * t + r.uniform(0, 6)) * g for c, _, g in wood[:3]); out += amp * knock * thump
    return tail(norm(out), 0.25)

# ── breath, reeds, bows, voices ─────────────────────────────────────────────────────────────
def tone(r, f, t, amps, env, bright=0.25, flutter=0.0):
    ph = 2 * np.pi * np.cumsum(f) / SR; out = np.zeros(len(t)); top = f.mean()
    for k, a in enumerate(amps, 1):
        if k * top > 15000: break
        if a > 1e-4: out += a * env ** (1 + bright * (k - 1)) * np.sin(k * ph + r.uniform(0, 6.28)) * (1 + flutter * wander(r, len(t), 9))
    return out
def pitch(r, f0, t, vib=0.0, rate=5.2, after=0.35, drift=0.0012, scoop=0.0): return f0 * (1 + vib * np.clip((t - after) / 0.5, 0, 1) * np.sin(2 * np.pi * rate * t + r.uniform(0, 6)) + drift * wander(r, len(t), 4) - scoop * np.exp(-t / 0.045))
def swell(t, a, dur, rel=0.35): return np.clip(t / a, 0, 1) ** 0.8 * np.clip((dur - t) / rel, 0, 1)
def flute(m, dur, low=False):
    r, f0, t = rng_of(f'flute{m}{low}'), hz(m), T(dur); f = pitch(r, f0, t, 0.0065 if not low else 0.009, 5.0 if not low else 4.4, 0.45, 0.0016, 0.018); env = swell(t, 0.07, dur) * (1 + 0.06 * wander(r, len(t), 5)); amps = [1, 0.30, 0.16, 0.05, 0.03, 0.012] if not low else [1, 0.42, 0.30, 0.10, 0.07, 0.03, 0.02]
    w = r.normal(size=len(t)); breath = (bp(w, f0 * 1.6, f0 * 5) * 0.10 + hp(w, 3500) * 0.018 + bp(w, f0 * 0.9, f0 * 1.15) * 0.25) * (1.6 if low else 0.8); chiff = bp(w, f0 * 2.5, f0 * 6) * np.exp(-t / 0.03) * 0.35
    return tail(norm(tone(r, f, t, amps, env, 0.35) + breath * env * 0.55 + chiff * np.minimum(1, t / 0.004)), 0.1)
def formant(f0, peaks, slope, floor=0.02, top=11000): k = np.arange(1, min(80, int(top / f0)) + 1); f = k * f0; return (floor + sum(g * np.exp(-((f - c) / w) ** 2) for c, w, g in peaks)) / k ** slope
def reed(m, dur):
    r, f0, t = rng_of(f'reed{m}'), hz(m), T(dur); f = pitch(r, f0, t, 0.0085, 5.6, 0.3, 0.0022, 0.03); env = swell(t, 0.045, dur, 0.2) * (1 + 0.05 * wander(r, len(t), 8)); a = formant(f0, [(1050, 480, 1.0), (2700, 750, 0.55), (4200, 900, 0.18)], 0.35, 0.10); w = r.normal(size=len(t))
    return tail(norm(tone(r, f, t, a, env, 0.10, 0.03) + bp(w, 1800, 6000) * env * 0.02), 0.08)
def horn(m, dur):
    r, f0, t = rng_of(f'horn{m}'), hz(m), T(dur); f = pitch(r, f0, t, 0.003, 4.8, 0.7, 0.0015, 0.022); env = swell(t, 0.09, dur, 0.4); k = np.arange(1, 24); a = np.exp(-(k - 1) / 4.2) * (0.6 + 0.8 * np.exp(-((k * f0 - 520) / 420) ** 2)); w = r.normal(size=len(t)); two = tone(r, f, t, a, env, 0.16) + tone(r, f * 1.0035, t, a, env, 0.16) * 0.7
    return tail(norm(two + bp(w, 300, 1600) * np.exp(-t / 0.05) * 0.25), 0.1)
FIDDLE = [(280, 70, 1.1), (470, 110, 1.0), (720, 180, 0.6), (1050, 260, 0.7), (2600, 900, 0.9)]
def bow(r, f0, t, env, vib, bright, dark): f = pitch(r, f0, t, vib, r.uniform(4.9, 5.9), 0.35, 0.0018, 0.006); k = np.arange(1, min(70, int(11000 / f0)) + 1); a = body(k * f0, FIDDLE, 0.3) / k ** 1.05 * np.exp(-k * f0 / dark) * np.exp(r.normal(0, 0.15, len(k))); return tone(r, f, t, a, env, bright, 0.03)
def fiddle(m, dur): r, f0, t = rng_of(f'fiddle{m}'), hz(m), T(dur); env = swell(t, 0.09, dur) * (1 + 0.07 * wander(r, len(t), 7)); w = r.normal(size=len(t)); x = bow(r, f0, t, env, 0.0055, 0.10, 4200); return tail(norm(x + np.abs(x).max() * bp(w, 900, 5000) * env * 0.05), 0.1)
def viols(m, dur): r, f0, t = rng_of(f'viols{m}'), hz(m), T(dur); x = sum(np.roll(bow(r, f0 * 2 ** (c / 1200), t, swell(t, r.uniform(0.35, 0.6), dur, 0.8), 0.004, 0.18, 2600), 0) for c in (-7, -3, 1, 4, 8)); return tail(norm(x), 0.2)
def drone(m, dur): r, f0, t = rng_of(f'drone{m}'), hz(m), T(dur); wheel = 1 + 0.16 * np.sin(2 * np.pi * 1.55 * t) + 0.05 * wander(r, len(t), 12); x = sum(bow(r, f0 * 2 ** (c / 1200) * o, t, swell(t, 0.7, dur, 0.9), 0.0, 0.05, 3000) * g for c, o, g in ((-4, 1, 1), (3, 1, 0.9), (1, 2, 0.35))); buzz = np.tanh(3 * norm(hp(x, 700))) * 0.10; return tail(norm(norm(x) * wheel + buzz * wheel), 0.2)
def choir(m, dur, open_=True):
    r, f0, t = rng_of(f'choir{m}{open_}'), hz(m), T(dur); x = np.zeros(len(t)); form = [(640, 130, 1.0), (1080, 170, 0.6), (2550, 260, 0.22), (3300, 350, 0.12)] if open_ else [(380, 110, 1.0), (760, 150, 0.45), (2500, 260, 0.10), (3200, 300, 0.05)]
    for v in range(8): s = r.uniform(0.94, 1.07); a = formant(f0, [(c * s, w * s, g) for c, w, g in form], 0.55, 0.012, 7000); f = pitch(r, f0 * 2 ** (r.normal(0, 7) / 1200), t, r.uniform(0.004, 0.009), r.uniform(4.4, 5.7), r.uniform(0.3, 0.9), 0.003, 0.012); x += tone(r, f, t, a, swell(t, r.uniform(0.3, 0.7), dur, r.uniform(0.6, 1.0)), 0.05, 0.02)
    w = r.normal(size=len(t)); return tail(norm(norm(x) + sum(bp(w, c - 120, c + 120) * g for c, _, g in form) * swell(t, 0.5, dur, 0.8) * 0.05), 0.2)

# ── skins, wood and metal ───────────────────────────────────────────────────────────────────
def skin(name, f0, dur, ring, drop=0.25, slap=0.3, modes=(1, 1.593, 2.136, 2.296, 2.653, 2.918, 3.5), tilt=1.1, cut=6000):
    r, t = rng_of(name), T(dur); x = np.zeros(len(t)); bend = 1 + drop * np.exp(-t / 0.028); ph = 2 * np.pi * np.cumsum(f0 * bend) / SR
    for i, q in enumerate(modes): x += np.exp(-t * 6.9 / ring * (1 + 0.8 * i)) * np.sin(q * ph + r.uniform(0, 1)) / (i + 1) ** tilt
    w = r.normal(size=len(t)); return tail(norm(norm(x) + slap * lp(w, cut) * np.exp(-t / 0.007) + slap * 0.35 * bp(w, 200, 1800) * np.exp(-t / 0.035)), 0.03)
def rim(name, f0, dur=0.28, noise=0.6): r, t = rng_of(name), T(dur); x = sum(np.exp(-t / d) * np.sin(2 * np.pi * f0 * q * t + r.uniform(0, 6)) * g for q, d, g in ((1, 0.045, 0.8), (1.72, 0.03, 0.6), (2.63, 0.018, 0.5), (4.1, 0.01, 0.4))); w = r.normal(size=len(t)); return tail(norm(x + noise * bp(w, 1500, 9000) * np.exp(-t / 0.010)), 0.03)
def metal(name, parts, dur, strike=0.1): r, t = rng_of(name), T(dur); x = sum(g * np.exp(-t / d) * np.sin(2 * np.pi * f * t + r.uniform(0, 6)) for f, d, g in parts); w = r.normal(size=len(t)); return tail(norm(x * np.minimum(1, t / 0.0008) + strike * hp(w, 3000) * np.exp(-t / 0.004)), 0.05)
def bell(name, f, dur, k=1.0): return metal(name, [(f * q * (1 + e), d * k, g) for q, d, g in ((0.5, 3.6, 0.55), (1, 2.2, 0.8), (1.2, 1.7, 0.65), (1.5, 1.1, 0.35), (2, 1.3, 0.8), (2.5, 0.7, 0.3), (2.67, 0.6, 0.35), (3.0, 0.5, 0.3), (4.1, 0.35, 0.25), (5.4, 0.2, 0.18)) for e in (0, 0.0013)], dur, 0.12)
def jingle(name, dur, hits=7): r, t = rng_of(name), T(dur); x = np.zeros(len(t)); [x.__iadd__(np.where(t >= at, np.exp(-np.clip(t - at, 0, 9) / r.uniform(0.02, 0.07)) * np.sin(2 * np.pi * r.uniform(4200, 11500) * t + r.uniform(0, 6)), 0) * r.uniform(0.3, 1)) for h in range(hits) for at in [h * 0.011 * r.uniform(0.6, 1.4)] for _ in range(5)]; return tail(norm(x, 0.7), 0.03)
def shaker(name, dur=0.14): r, t = rng_of(name), T(dur); return tail(norm(bp(r.normal(size=len(t)), 4500, 12000) * np.sin(np.pi * np.clip(t / dur, 0, 1)) ** 2, 0.5), 0.02)

def job(a):
    k, m = a
    if k == 'lute': return string(k, m, 3.0, pos=0.17, ring=3.4, damp=0.50, cut=3800)
    if k == 'oud': return string(k, m, 3.0, pos=0.12, ring=2.4, damp=0.75, slope=0.8, cut=3000, course=(0, 0.03), nail=0.16, knock=0.18)
    if k == 'dulcimer': return string(k, m, 3.6, pos=0.09, stiff=1.6e-4, ring=5.0, damp=0.30, slope=0.75, cut=7200, wood=BOX, course=(0, 0.05, -0.04), late=0.0, nail=0.20, knock=0.05)
    if k == 'harp': return string(k, m, 3.6, pos=0.34, stiff=3e-5, ring=5.0, damp=0.62, slope=1.15, cut=2600, wood=HARP, course=(0,), nail=0.03, knock=0.06)
    if k == 'flute': return flute(m, 3.4)
    if k == 'ney': return flute(m, 4.0, True)
    if k == 'reed': return reed(m, 2.6)
    if k == 'horn': return horn(m, 3.2)
    if k == 'fiddle': return fiddle(m, 3.6)
    if k == 'viols': return viols(m, 6.0)
    if k == 'drone': return drone(m, 7.0)
    if k == 'choir': return choir(m, 6.0)
    if k == 'hum': return choir(m, 6.0, False)
    if k == 'bell': return bell(f'bell{m}', hz(m), 5.0)
    if k == 'skin': return [lambda: skin('dum', 78, 0.9, 0.55), lambda: skin('dum2', 92, 0.8, 0.42, slap=0.45), lambda: rim('tek', 620), lambda: rim('tek2', 710, 0.24, 0.8), lambda: rim('ka', 1050, 0.16, 0.9), lambda: skin('war', 52, 2.2, 1.7, 0.45, 0.35, cut=2600), lambda: skin('war2', 61, 1.8, 1.2, 0.5, 0.6, cut=3800), lambda: jingle('jing', 0.42), lambda: jingle('jing2', 0.25, 4), lambda: shaker('shake'), lambda: metal('zill', [(2310, 0.55, 1), (3170, 0.4, 0.6), (5230, 0.3, 0.6), (6890, 0.2, 0.4), (2322, 0.5, 0.7)], 1.2), lambda: rim('clap', 1250, 0.2, 2.2)][m]()
BAND = {'lute': [45, 50, 55, 60, 65, 70, 75], 'oud': [38, 43, 48, 53, 58, 63], 'dulcimer': [55, 60, 65, 70, 75, 80, 85], 'harp': [43, 49, 55, 61, 67, 73, 79], 'flute': [67, 72, 77, 82, 87], 'ney': [55, 60, 65, 70, 75], 'reed': [57, 62, 67, 72, 77], 'horn': [45, 50, 55, 60, 65], 'fiddle': [55, 60, 65, 70, 75, 80], 'viols': [38, 45, 52, 59, 66], 'drone': [38, 43, 50], 'choir': [45, 50, 55, 60], 'hum': [45, 52, 59], 'bell': [57, 69], 'skin': list(range(12))}

# ── noises of the game ──────────────────────────────────────────────────────────────────────
def mix(dur, *parts): n = int(dur * SR); x = np.zeros(n); [x.__setitem__(slice(int(a * SR), min(n, int(a * SR) + len(p))), x[int(a * SR):min(n, int(a * SR) + len(p))] + p[:max(0, n - int(a * SR))] * g) for a, p, g in parts]; return tail(x, 0.03)
def noise(name, dur, lo, hi, a, d): r, t = rng_of(name), T(dur); return norm(bp(r.normal(size=len(t)), lo, hi) * np.minimum(1, t / a) * np.exp(-np.clip(t - a, 0, 99) / d))
def steel(name, f, dur=0.9, ring=0.28): r = rng_of(name); return metal(name, [(f * q * r.uniform(0.98, 1.02), ring * r.uniform(0.4, 1.2), g) for q, g in ((1, 0.6), (1.47, 0.8), (2.09, 1), (2.56, 0.8), (3.39, 0.7), (4.08, 0.6), (5.13, 0.4), (6.7, 0.3))], dur, 0.7)
def wood(name, f, dur=0.3, d=0.03): r = rng_of(name); return metal(name, [(f, d * 1.6, 1), (f * 1.83, d, 0.7), (f * 2.7, d * 0.7, 0.5), (f * 4.2, d * 0.4, 0.3)], dur, 0.5)
def thud(name, f=70, dur=0.5): return skin(name, f, dur, 0.22, 0.6, 0.5, cut=900)
def bird(name, notes, dur):
    t = T(dur); x = np.zeros(len(t))
    for at, ln, f0, f1, wob in notes: u = np.clip((t - at) / ln, 0, 1); f = f0 + (f1 - f0) * u + wob * np.sin(2 * np.pi * 38 * t); on = ((t >= at) & (t < at + ln)); x += on * np.sin(2 * np.pi * np.cumsum(np.where(on, f, 0)) / SR) * np.sin(np.pi * u) ** 0.7
    return tail(norm(x, 0.5), 0.02)
def loop(x, s=0.5): n = int(s * SR); w = np.linspace(0, 1, n); y = x[:-n].copy(); y[:n] = x[:n] * np.sqrt(w) + x[-n:] * np.sqrt(1 - w); return y
def wind(name, lo, hi, dur=7.5): r, t = rng_of(name), T(dur); return loop(norm(bp(r.normal(size=len(t)), lo, hi) * (0.6 + 0.4 * np.clip(wander(r, len(t), 0.9), -1, 1.5)), 0.6))
def river(dur=6.5): r, t = rng_of('river'), T(dur); x = lp(r.normal(size=len(t)), 900) * 0.6; [x.__iadd__(np.where((t > a), np.exp(-np.clip(t - a, 0, 9) / 0.03) * np.sin(2 * np.pi * (f + 900 * (t - a)) * t), 0) * 0.05) for a, f in zip(r.uniform(0, dur, 90), r.uniform(350, 1100, 90))]; return loop(norm(x, 0.6))
def fire(dur=5.5): r, t = rng_of('fire'), T(dur); x = lp(r.normal(size=len(t)), 420) * 0.5 * (1 + 0.5 * wander(r, len(t), 6)); [x.__iadd__(np.where(t > a, np.exp(-np.clip(t - a, 0, 9) / r.uniform(0.002, 0.012)), 0) * hp(r.normal(size=len(t)), 1500) * g) for a, g in zip(r.uniform(0, dur, 46), r.uniform(0.1, 0.7, 46))]; return loop(norm(x, 0.7))
def fall(name, dur, big): r, t = rng_of(name), T(dur); x = lp(r.normal(size=len(t)), 260) * np.exp(-t / (dur * 0.35)) * 1.2; [x.__iadd__(np.where(t > a, np.exp(-np.clip(t - a, 0, 9) / r.uniform(0.012, 0.07)), 0) * bp(r.normal(size=len(t)), f * 0.6, f * 2) * g) for a, f, g in zip(np.sort(r.exponential(dur * 0.22, big)), r.uniform(160, 1900, big), r.uniform(0.3, 1.3, big))]; return tail(norm(x), 0.3)
def hoof(name): return mix(0.5, *[(a, skin(name + str(i), 150 + 30 * (i % 2), 0.12, 0.06, 0.5, 0.8, cut=2200), g) for i, (a, g) in enumerate(((0, 1), (0.1, 0.7), (0.23, 0.9), (0.33, 0.6)))])
def scrape(name, dur, lo, hi): r, t = rng_of(name), T(dur); return norm(bp(r.normal(size=len(t)), lo, hi) * np.sin(np.pi * t / dur) ** 1.5 * (1 + 0.8 * np.sign(np.sin(2 * np.pi * (38 + 20 * t) * t))))
def swish(name, dur, f0, f1): r, t = rng_of(name), T(dur); x = r.normal(size=len(t)); u = t / dur; return norm(sum(bp(x, f0 + (f1 - f0) * c - 300, f0 + (f1 - f0) * c + 900) * np.exp(-((u - c) / 0.18) ** 2) for c in (0.1, 0.35, 0.6, 0.85)) * np.sin(np.pi * u), 0.7)
def creak(name, dur=0.7): r, t = rng_of(name), T(dur); f = 90 + 60 * np.sin(2 * np.pi * 1.1 * t) + 20 * wander(r, len(t), 10); x = np.sign(np.sin(2 * np.pi * np.cumsum(f) / SR)) ; return tail(norm(bp(x, 350, 2600) * np.sin(np.pi * t / dur)), 0.05)
def call(m0, m1): a, b = horn(m0, 0.8), horn(m1, 1.7); return mix(2.3, (0, a, 0.8), (0.55, b, 1))
# the later ages: powder without smoke, engines, light
def crack(name, dur, body, cut, tail_=0.12, hard=1.0):
    """A shot: the crack, the push of the barrel, and what comes back from the houses."""
    r, t = rng_of(name), T(dur); n = r.normal(size=len(t)); x = lp(n, cut) * np.exp(-t / 0.012) * 1.6 * hard + bp(n, 300, 2600) * np.exp(-t / 0.035) + np.sin(2 * np.pi * body * t * np.exp(-t * 5)) * np.exp(-t / 0.05) * 1.1; e = bp(r.normal(size=len(t)), 250, 1800) * np.exp(-t / tail_) * 0.20; [e.__iadd__(np.concatenate([np.zeros(int(d * SR)), x[:len(x) - int(d * SR)]]) * g) for d, g in ((0.07, 0.16), (0.13, 0.10), (0.21, 0.06))]; return tail(norm(np.tanh((x + e) * 1.4)), 0.05)
def boom(name, dur, f, deep=1.0):
    r, t = rng_of(name), T(dur); n = r.normal(size=len(t)); x = np.sin(2 * np.pi * np.cumsum(f * (0.35 + 0.65 * np.exp(-t * 6))) / SR) * np.exp(-t / (0.35 * deep)) * 1.3 + lp(n, 420) * np.exp(-t / (0.30 * deep)) * 2.4 + bp(n, 500, 3200) * np.exp(-t / 0.045) * 0.9; [x.__iadd__(np.where(t > a, np.exp(-np.clip(t - a, 0, 9) / 0.02), 0) * bp(n, q, q * 2.5) * 0.35) for a, q in zip(r.uniform(0.12, dur * 0.6, 14), r.uniform(300, 1600, 14))]; return tail(norm(np.tanh(x * 1.2)), 0.15)
def zap(name, dur, f0, f1, wob=0.0, grit=0.25):
    r, t = rng_of(name), T(dur); f = f1 + (f0 - f1) * np.exp(-t / (dur * 0.28)); ph = 2 * np.pi * np.cumsum(f * (1 + wob * np.sin(2 * np.pi * 47 * t))) / SR; return tail(norm((np.sin(ph) + 0.5 * np.sin(ph * 2.01) + 0.3 * np.sign(np.sin(ph * 0.5)) + grit * bp(r.normal(size=len(t)), 1500, 7000)) * np.minimum(1, t / 0.003) * np.exp(-t / (dur * 0.35)), 0.8), 0.04)
def motor(name, f, dur=4.0):
    r, t = rng_of(name), T(dur); w = f * (1 + 0.012 * wander(r, len(t), 3)); ph = np.cumsum(w) / SR; x = sum(np.exp(-((ph * k) % 1) / 0.13) * g for k, g in ((1, 1), (0.5, 0.6), (2, 0.35))); return loop(norm(lp(x - x.mean(), 900) + 0.12 * bp(r.normal(size=len(t)), 300, 2400) * (0.6 + 0.4 * np.sin(2 * np.pi * ph)), 0.55))
def rotor(name, f=11.5, dur=4.0):
    r, t = rng_of(name), T(dur); ph = (t * f) % 1; b = np.exp(-ph / 0.16); return loop(norm(lp(r.normal(size=len(t)), 700) * b * 2 + np.sin(2 * np.pi * 62 * t) * b * 0.8 + bp(r.normal(size=len(t)), 900, 3000) * 0.10, 0.6))
def noises():
    S = lambda i: string('lute', i, 1.2, ring=1.6); D = lambda i, d=1.6: job(('dulcimer', i))[:int(d * SR)]
    return {
        'tap': mix(0.09, (0, wood('tap', 900, 0.08, 0.008), 0.6), (0, noise('tapn', 0.05, 1200, 5000, 0.001, 0.008), 0.25)), 'no': mix(0.28, (0, thud('no', 110, 0.2), 0.8), (0.08, thud('no2', 90, 0.2), 0.7)), 'set': mix(0.35, (0, wood('set', 520, 0.2, 0.02), 0.8), (0.05, noise('setn', 0.2, 500, 3000, 0.002, 0.03), 0.3)), 'chat': mix(0.7, (0, D(79, 0.6), 0.5), (0.09, D(86, 0.6), 0.4)),
        'coin': mix(0.8, *[(i * 0.055, metal(f'coin{i}', [(3300 + 270 * i, 0.12, 1), (5400 + 190 * i, 0.09, 0.8), (7900, 0.05, 0.4)], 0.5), 0.55) for i in range(5)]), 'dice': mix(0.6, *[(a, wood(f'd{i}', 1100 + 170 * (i % 3), 0.08, 0.008), g) for i, (a, g) in enumerate(((0, 0.8), (0.07, 0.7), (0.13, 0.6), (0.21, 0.5), (0.27, 0.35), (0.31, 0.25)))]), 'bell': bell('town', 392, 3.2, 0.8), 'alarm': call(50, 57), 'grand': mix(3.2, (0, D(62, 2.4), 0.5), (0.16, D(69, 2.4), 0.5), (0.32, D(74, 2.4), 0.6), (0.32, horn(62, 2.2), 0.35), (0.32, horn(57, 2.2), 0.3), (0.32, skin('war', 52, 2.2, 1.7, 0.45, 0.35), 0.6)),
        'hammer1': mix(0.3, (0, wood('h1', 420, 0.2, 0.022), 0.9), (0, thud('h1t', 120, 0.2), 0.4)), 'hammer2': mix(0.3, (0, wood('h2', 510, 0.2, 0.02), 0.9), (0, thud('h2t', 130, 0.2), 0.4)), 'chop1': mix(0.35, (0, wood('c1', 260, 0.3, 0.03), 0.9), (0, noise('c1n', 0.1, 900, 5000, 0.001, 0.012), 0.6)), 'chop2': mix(0.35, (0, wood('c2', 300, 0.3, 0.028), 0.9), (0, noise('c2n', 0.1, 900, 5000, 0.001, 0.014), 0.6)), 'pick1': mix(0.4, (0, steel('p1', 1700, 0.35, 0.05), 0.5), (0, noise('p1n', 0.15, 700, 6000, 0.001, 0.02), 0.6)), 'pick2': mix(0.4, (0, steel('p2', 1950, 0.35, 0.05), 0.5), (0, noise('p2n', 0.15, 700, 6000, 0.001, 0.02), 0.6)), 'scythe': swish('sc', 0.4, 2500, 5200), 'treefall': mix(1.6, (0, creak('tf', 0.7), 0.45), (0.65, fall('tf2', 0.9, 14), 0.8)),
        **{f'sword{i + 1}': mix(0.7, (0, steel(f's{i}', f, 0.7, 0.16), 0.6), (0, noise(f'sn{i}', 0.1, 2000, 9000, 0.001, 0.02), 0.5)) for i, f in enumerate((880, 1040, 1230, 760))}, 'shield1': mix(0.35, (0, thud('sh1', 130, 0.3), 0.9), (0, wood('sh1w', 340, 0.2, 0.025), 0.5)), 'shield2': mix(0.35, (0, thud('sh2', 150, 0.3), 0.9), (0, wood('sh2w', 390, 0.2, 0.025), 0.5)),
        'bow1': mix(0.4, (0, S(43)[:int(0.12 * SR)], 0.5), (0.02, swish('b1', 0.28, 4200, 1800), 0.45)), 'bow2': mix(0.4, (0, S(45)[:int(0.12 * SR)], 0.5), (0.02, swish('b2', 0.26, 4600, 2000), 0.45)), 'hit1': mix(0.2, (0, thud('hi1', 160, 0.15), 0.7), (0, noise('hi1n', 0.08, 800, 4000, 0.001, 0.01), 0.5)), 'throw': mix(1.0, (0, creak('th', 0.35), 0.4), (0.25, thud('th2', 85, 0.4), 0.8), (0.3, swish('th3', 0.5, 700, 300), 0.6)), 'boom': mix(1.3, (0, thud('bo', 48, 0.9), 1.0), (0, fall('bo2', 1.2, 22), 0.6)), 'ram': mix(0.7, (0, thud('ra', 62, 0.6), 1), (0, wood('raw', 180, 0.4, 0.05), 0.7)),
        'crash': fall('crash', 2.8, 70), 'crash2': fall('crash2', 1.5, 30), 'down1': mix(0.5, (0, thud('do1', 95, 0.35), 0.8), (0.06, noise('do1n', 0.25, 300, 2200, 0.01, 0.06), 0.4)), 'down2': mix(0.5, (0, thud('do2', 85, 0.35), 0.8), (0.05, steel('do2s', 1500, 0.3, 0.05), 0.15)), 'splash': mix(0.8, (0, noise('spl', 0.8, 400, 4500, 0.02, 0.18), 0.8), (0.1, noise('spl2', 0.6, 900, 2500, 0.05, 0.12), 0.5)), 'hoof1': hoof('ho1'), 'hoof2': hoof('ho2'), 'march': mix(0.6, (0, thud('ma', 120, 0.15), 0.6), (0.02, steel('mas', 2600, 0.15, 0.02), 0.1), (0.28, thud('ma2', 110, 0.15), 0.6), (0.3, steel('mas2', 2900, 0.15, 0.02), 0.1)), 'creak': creak('cr'), 'crack': mix(1.6, (0, noise('ck', 0.4, 300, 6000, 0.001, 0.05), 0.9), (0.12, noise('ck2', 0.5, 200, 3000, 0.001, 0.08), 0.7), (0.3, fall('ck3', 1.2, 12), 0.5)),
        'bird1': bird('b1', [(0, 0.09, 3400, 4100, 0), (0.13, 0.09, 3400, 4100, 0), (0.27, 0.22, 4600, 3000, 60)], 0.6), 'bird2': bird('b2', [(i * 0.085, 0.06, 5200 - i * 130, 4300 - i * 130, 0) for i in range(8)], 0.8), 'bird3': bird('b3', [(0, 0.3, 2300, 2700, 0), (0.38, 0.45, 2650, 1900, 25)], 0.95), 'cuckoo': bird('cu', [(0, 0.22, 690, 670, 0), (0.42, 0.32, 545, 530, 0)], 0.9), 'crow': mix(0.9, *[(a, norm(bp(np.sign(np.sin(2 * np.pi * np.cumsum(520 - 260 * T(0.24)) / SR)) * np.sin(np.pi * T(0.24) / 0.24) ** 0.6 + 0.4 * noise(f'cw{i}', 0.24, 900, 3000, 0.02, 0.2), 700, 2600)), 0.6) for i, a in enumerate((0, 0.36))]), 'owl': bird('ow', [(0, 0.35, 370, 350, 0), (0.55, 0.12, 365, 360, 0), (0.75, 0.6, 375, 335, 4)], 1.5),
        **{f'rifle{i + 1}': crack(f'rf{i}', 0.55, b, c) for i, (b, c) in enumerate(((150, 7000), (170, 8000), (135, 6200)))}, **{f'burst{i + 1}': mix(0.8, *[(k * g, crack(f'bu{i}{k}', 0.4, 160 + 9 * k, 7000, 0.08), 0.8) for k in range(4)]) for i, g in enumerate((0.082, 0.094))}, 'shell1': mix(1.6, (0, boom('sg1', 1.5, 95, 0.8), 0.9), (0, crack('sg1c', 0.6, 80, 5000, 0.2), 0.7)), 'shell2': mix(1.6, (0, boom('sg2', 1.5, 85, 0.8), 0.9), (0, crack('sg2c', 0.6, 72, 4500, 0.2), 0.7)),
        'blast1': boom('bl1', 2.2, 70, 1.3), 'blast2': boom('bl2', 2.2, 62, 1.4), 'rocket1': mix(1.3, (0, noise('ro1', 1.2, 500, 5200, 0.03, 0.30), 0.9), (0, noise('ro1b', 1.0, 90, 420, 0.02, 0.25), 0.9)), 'rocket2': mix(1.3, (0, noise('ro2', 1.2, 600, 6000, 0.03, 0.26), 0.9), (0, noise('ro2b', 1.0, 90, 380, 0.02, 0.28), 0.9)), 'plasma1': zap('pl1', 0.42, 1500, 170), 'plasma2': zap('pl2', 0.42, 1350, 150), 'plasma3': zap('pl3', 0.42, 1680, 190), 'beam1': zap('be1', 0.8, 2600, 420, 0.05, 0.4), 'beam2': zap('be2', 0.8, 2400, 380, 0.05, 0.4),
        '~motor': motor('mo', 31), '~rotor': rotor('rt'), '~wind': wind('w1', 150, 700), '~gale': wind('w2', 220, 1500), '~river': river(), '~fire': fire(),
    }

def sheet(items, out, rate):
    """One long file with everything in it, and a list of where each piece lies (seconds after the click)."""
    gap = np.zeros(int(0.07 * SR)); lead = np.zeros(int(0.3 * SR)); at0 = int(0.15 * SR); lead[at0:at0 + 40] = 0.98 * np.hanning(40); parts, where, n = [lead], {}, len(lead)
    for k, x in items.items(): where[k] = [round((n - at0 - 20) / SR, 5), round(len(x) / SR, 4)]; parts += [x, gap]; n += len(x) + len(gap)
    y = (np.clip(np.concatenate(parts), -1, 1) * 32767).astype('<i2'); p = subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 's16le', '-ar', str(SR), '-ac', '1', '-i', '-', '-c:a', 'libmp3lame', '-b:a', rate, out + '.mp3'], input=y.tobytes()); assert p.returncode == 0; json.dump(where, open(out + '.json', 'w'), separators=(',', ':')); print(os.path.basename(out), len(items), 'pieces', round(n / SR), 's', os.path.getsize(out + '.mp3') // 1024, 'KB')
if __name__ == '__main__':
    if sys.argv[3:] == ['noises']: sheet(noises(), os.path.join(sys.argv[2], 'noises'), '96k'); sys.exit()      # only the noises
    work, out = sys.argv[1:3]; os.makedirs(work, exist_ok=True); os.makedirs(out, exist_ok=True); jobs = [(k, m) for k, l in BAND.items() for m in l]
    with ProcessPoolExecutor(10) as ex: other = ex.submit(noises); done = list(ex.map(job, jobs, chunksize=2)); extra = other.result()
    items = {f'{k}{m}': x for (k, m), x in zip(jobs, done)}; np.savez(os.path.join(work, 'band.npz'), **items); np.savez(os.path.join(work, 'noises.npz'), **{k.replace('~', '_'): v for k, v in extra.items()}); sheet(items, os.path.join(out, 'band'), '112k'); sheet(extra, os.path.join(out, 'noises'), '96k')
