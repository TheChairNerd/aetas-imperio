// The band: a small sampler. One sound file holds every instrument, note by note (tools/audio/instruments.py); a note between two
// recorded ones is made by playing the nearer one a little faster or slower.
import { at } from '../files.js';
import { PIECES as OLD, HANDS, write } from './score.js';
import { LATER } from './later.js';
export const PIECES = { ...OLD, ...LATER };
const SIDE = { lute: -0.28, oud: 0.24, dulcimer: 0.38, harp: -0.42, flute: 0.16, ney: -0.10, reed: 0.26, horn: -0.22, fiddle: 0.12, viols: 0, drone: 0, choir: 0, hum: 0, bell: 0.3, skin: 0.04, piano: -0.18, brass: 0.22, clarinet: -0.24, bass: 0.02, guitar: 0.20, drive: -0.16, lead: 0.10, pluck: 0.34, sub: 0, pad: 0, glass: -0.36 }, WET = { lute: 0.30, oud: 0.26, dulcimer: 0.36, harp: 0.42, flute: 0.50, ney: 0.60, reed: 0.42, horn: 0.62, fiddle: 0.46, viols: 0.5, drone: 0.25, choir: 0.7, hum: 0.7, bell: 0.7, skin: 0.30, piano: 0.32, brass: 0.46, clarinet: 0.42, bass: 0.14, guitar: 0.52, drive: 0.20, lead: 0.42, pluck: 0.36, sub: 0.04, pad: 0.5, glass: 0.62 }, RING = { bass: 0.12, drive: 0.05, pluck: 0.5, guitar: 0.7 };
export const PLUCKED = new Set(['lute', 'oud', 'dulcimer', 'harp', 'bell', 'skin', 'piano', 'bass', 'guitar', 'drive', 'pluck', 'glass']);

/** A sheet of sounds: finds the click at its beginning, then cuts the sheet into its pieces, so that nothing has to hold the whole. */
export async function loadSheet(name, rate) {
  const [map, raw] = await Promise.all([fetch(at(`audio/${name}.json`)).then((r) => r.json()), fetch(at(`audio/${name}.mp3`)).then((r) => { if (!r.ok) throw new Error(name); return r.arrayBuffer(); })]);
  const ear = new (window.OfflineAudioContext || window.webkitOfflineAudioContext)(1, 1, rate), buf = await new Promise((ok, no) => { const p = ear.decodeAudioData(raw, ok, no); p?.catch?.(no); }), d = buf.getChannelData(0); let click = 0, top = 0; for (let i = 0, n = Math.min(d.length, rate * 0.4 | 0); i < n; i++) { const a = Math.abs(d[i]); if (a > top) { top = a; click = i; } } if (top < 0.2) throw new Error('No mark in ' + name);
  const cuts = {}, R = buf.sampleRate; for (const [k, [at, dur]] of Object.entries(map)) { const a = click + Math.round(at * R), n = Math.min(Math.round(dur * R), d.length - a), b = ear.createBuffer(1, n, R); b.getChannelData(0).set(d.subarray(a, a + n)); cuts[k] = b; } return cuts;
}

/** The stone room the band plays in: tone shaping, a two-second echo that darkens as it dies, and the volume knob. */
export function createRoom(ctx, out) {
  const knob = ctx.createGain(), warm = ctx.createBiquadFilter(), mid = ctx.createBiquadFilter(), air = ctx.createBiquadFilter(); warm.type = 'lowshelf'; warm.frequency.value = 170; warm.gain.value = 3; mid.type = 'peaking'; mid.frequency.value = 950; mid.Q.value = 0.6; mid.gain.value = -3.5; air.type = 'highshelf'; air.frequency.value = 3800; air.gain.value = -1.5; warm.connect(mid).connect(air).connect(knob).connect(out);
  const R = ctx.sampleRate, n = R * 2.3 | 0, ir = ctx.createBuffer(2, n, R); for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); let y = 0; for (let i = 0; i < n; i++) { const u = i / n, k = 0.55 - 0.48 * u; y += (Math.random() * 2 - 1 - y) * k; d[i] = i < R * 0.012 ? 0 : y * (1 - u) ** 2.6; } } const hall = ctx.createConvolver(), wet = ctx.createGain(); hall.buffer = ir; wet.gain.value = 0.9; hall.connect(wet).connect(warm); return { knob, desk: warm, hall };
}
/** The last thing before the loudspeaker: holds back sudden peaks. */
export function createLimit(ctx) { const c = ctx.createDynamicsCompressor(), top = ctx.createGain(); c.threshold.value = -14; c.knee.value = 14; c.ratio.value = 4; c.attack.value = 0.006; c.release.value = 0.22; top.gain.value = 0.92; c.connect(top).connect(ctx.destination); return c; }

export function createBand(ctx, sheet, out, hall) {
  const notes = {}, take = (more) => { for (const k of Object.keys(more)) { const m = /^([a-z]+)(\d+)$/.exec(k); (notes[m[1]] ||= []).push(+m[2]); } }; take(sheet); const lanes = {}, live = new Set();
  function lane(i) { if (lanes[i]) return lanes[i]; const g = ctx.createGain(), w = ctx.createGain(); let head = g; if (ctx.createStereoPanner) { const p = ctx.createStereoPanner(); p.pan.value = SIDE[i] || 0; g.connect(p); head = p; } head.connect(out); w.gain.value = WET[i] || 0.3; head.connect(w).connect(hall); return (lanes[i] = g); }
  /** One note. t = when, len = seconds held. */
  function play(i, m, t, len, v, slow = false) {
    const list = notes[i]; if (!list || !(v > 0.003)) return; let n = list[0]; if (i === 'skin') n = m; else for (const x of list) if (Math.abs(x - m) < Math.abs(n - m)) n = x; const cut = sheet[i + n], dur = cut.duration, rate = i === 'skin' ? 1 + (Math.random() - 0.5) * 0.02 : 2 ** ((m - n) / 12) * (1 + (Math.random() - 0.5) * 0.0012), full = dur / rate, plucked = PLUCKED.has(i), hold = plucked ? Math.min(full, i === 'skin' ? 9 : len + (RING[i] ?? 1.1)) : Math.min(full - 0.12, len), rel = plucked ? 0.35 : slow ? 0.7 : 0.13;
    const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = cut; s.playbackRate.value = rate; g.gain.setValueAtTime(v, t); const stop = Math.min(full, hold + rel); if (stop < full - 0.02 || !plucked) { g.gain.setValueAtTime(v, t + Math.max(0.01, stop - rel)); g.gain.linearRampToValueAtTime(0.0001, t + stop); } s.connect(g).connect(lane(i)); s.start(t); s.stop(t + stop + 0.02); const h = { s, g, end: t + stop }; live.add(h); s.onended = () => { live.delete(h); g.disconnect(); };
  }
  /** Everything that sounds or waits to sound dies away within `sec`. */
  function hush(sec = 0.8) { const t = ctx.currentTime; for (const h of live) { try { h.g.gain.cancelScheduledValues(t); h.g.gain.setTargetAtTime(0.0001, t, sec / 4); h.s.stop(t + sec); } catch { /* it had ended */ } } }
  return { play, hush, live, /** More instruments, for the later ages. */ add(more) { Object.assign(sheet, more); take(more); }, has: (i) => !!notes[i] };
}

/** The leader: chooses the piece for the season and the danger, and hands out the notes a little ahead of time. */
export function createLeader(ctx, band) {
  let era = 0, want = 'title', hands = {}, now = null, next = 0, rest = 0, last = '', drumOnly = 0; const AHEAD = 1.5, rnd = () => Math.random();
  const pool = (w) => { const now = era > 4 && band.has('piano') ? era : undefined; return Object.entries(PIECES).filter(([, p]) => p.age === now && (w === 'war' ? p.war : typeof w === 'number' ? (now ? !p.war : p.seasons?.includes(w)) : false)).map(([k]) => k); };
  function choose() { if (typeof want === 'string' && PIECES[want]) return want; const l = pool(want), fresh = l.filter((k) => k !== last); return (fresh.length ? fresh : l)[Math.floor(rnd() * (fresh.length || l.length))]; }
  function begin(name, t) { const piece = PIECES[name]; now = { name, piece, part: 0, kind: want }; last = name; next = t; }
  function section() {
    const { piece } = now, [name, tags] = piece.form[now.part].split(':'), w = write(piece, name, tags.split('+'), piece.own ? {} : hands), st = piece.step, last1 = piece.form.length - 1, final = now.part === last1, grow = piece.war ? 1 : now.part === 0 || final ? 0.80 : 0.90 + 0.20 * now.part / last1, half = w.steps / 2, breath = (at) => grow * (0.88 + 0.20 * Math.sin(Math.PI * Math.min(1, (at % half) / half + 0.12)));
    for (const n of w.notes) { const drag = n.skin != null ? 0.004 : 0.010, t = next + n.at * st + rnd() * drag + (n.at % 2 ? st * (piece.swing || 0.03) : 0), v = n.v * (piece.vol || 1) * (0.90 + rnd() * 0.18) * breath(n.at), len = n.len * st; if (n.skin != null) { band.play('skin', n.skin, t, 1, v); continue; } if ((n.turn || (n.may && n.len >= 2 && rnd() < n.may * 0.45)) && n.up && !n.slow) { const q = Math.min(0.075, st * 0.3); band.play(n.i, n.m + n.up, t, q, v * 0.62); band.play(n.i, n.m, t + q, len - q, v); } else band.play(n.i, n.m, t, len * (n.slow ? 1 : 0.97) + (n.slow ? 0.35 : 0), v, n.slow); }
    next += w.steps * st; if (final) { if (piece.war) { now.part = 1; } else { last = now.name; const once = piece.once; now = null; if (once) want = null; rest = next + (once ? 1e9 : typeof want === 'number' ? 14 + rnd() * 22 : 5); } } else now.part++;
  }
  return {
    get playing() { return now?.name || null; }, get want() { return want; }, set hands(h) { hands = HANDS[h] || {}; },
    /** The age being played: from the fifth on each has its own music, and a new age is heard at once. */
    get era() { return era; }, set era(n) { if (n === era) return; const was = era; era = n; if (typeof want === 'number' && now && (n > 4 || was > 4) && band.has('piano')) { band.hush(3); now = null; next = 0; rest = ctx.currentTime + 2.6; } },
    /** what: 'title', a season 0 to 3, 'war', 'won', 'lost' or null for silence. soon = do not wait for the end of the piece. */
    ask(what, soon = false) { if (what === want && !(soon && !now)) return; const was = want, season = typeof what === 'number' && typeof was === 'number'; want = what; if (season && now) return; band.hush(what === 'war' ? 0.9 : 2.4); now = null; next = 0; rest = what === 'war' ? ctx.currentTime + 0.1 : ctx.currentTime + (what === 'won' || what === 'lost' ? 0.9 : was === 'war' ? 6 : 1.4); },
    /** Everything a piece has, written out at once (for checks and recordings). */ all(name, t) { want = name; begin(name, t); for (let n = now.piece.form.length; n > 0 && now; n--) section(); now = null; return next; },
    tick() { const t = ctx.currentTime; if (want == null) return; if (!now) { if (t < rest - 0.2) return; const n = choose(); if (!n) return; begin(n, Math.max(t + 0.12, rest)); } if (next < t) next = t + 0.08; while (now && next < t + AHEAD) section(); }, drumOnly,
  };
}
