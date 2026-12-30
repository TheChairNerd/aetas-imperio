// The screen of a recording, on top of the screen of a spectator (watch.js): a bar with the time, and everybody's eyes. Whoever is chosen in the list of players is seen
// from inside: their view, their pointer and what it presses, whom they had chosen, where they sent them. Moving the land leaves their view; one button leads back to it.
import './reel.css';
import { el, press, icon } from './dom.js';
import { TEAM_CSS } from '../view/shared.js';
import { TPS } from '../sim/data.js';
import { createEye } from '../view/stage.js';
import { readTrack, HERE, BAR, DOWN, OTHER, BOX, TOUCH } from '../net/tape.js';
import { begin, runAhead } from '../net/reel.js';
import { unpack, open as unpress } from '../net/snap.js';
import { me, save } from '../store.js';

const SPEEDS = [0.5, 1, 2, 4, 8, 16], clock = (turns) => { const s = Math.max(0, Math.floor(turns * 2 / TPS)), h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60; return (h ? h + ':' + String(m).padStart(2, '0') : m) + ':' + String(s % 60).padStart(2, '0'); }, clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const ARROW = '<svg viewBox="0 0 24 30" width="24" height="30" aria-hidden="true"><path d="M2 2 L2 23 L7.5 18.2 L11.2 27 L15 25.4 L11.3 16.8 L18.6 16.4 Z" fill="var(--c)" stroke="#fff" stroke-width="1.8" stroke-linejoin="round"/></svg>';

/** t: the recording. link: reelLink() of it. leap(U): the match jumps to where the copy U stands. aims: the rings on the land. scene(): the music of this moment. */
export function createReplay({ t, S, view, g, link, hud, sound, chosen, aims, leap, scene = () => {} }) {
  const { eye } = view, { tape } = link, live = hud.el, first = tape.first, last = Math.max(first + 1, tape.last), ahead = runAhead(t, () => { late = true; }), tracks = new Map(), eyes = new Map(), nm = (p) => S.players[p]?.name || 'Somebody', css = (p) => TEAM_CSS[p % 16]; let whose = -1, bound = false, late = true, jumps = 0, dead = false, picks = null, drag = null, was = -1, seen = -1, calm = 0;

  // ── the bar ──
  const act = (e, f) => press(e, () => { sound?.ui('tap'); f(); }), btn = (cls, ic, label, f) => act(el('button.btn' + cls, { title: label, 'aria-label': label }, icon(ic)), f), playI = icon('pause'), play = act(el('button.btn.go', { title: 'Pause ( space )', 'aria-label': 'Pause' }, playI), () => halt());
  const fill = el('i.rdone'), ready = el('i.rready'), knob = el('i.rknob'), marks = el('div.rmarks'), bubble = el('span.rbubble'), line = el('div.rline', { role: 'slider', tabIndex: 0, 'aria-label': 'Time', 'aria-valuemin': 0, 'aria-valuemax': last - first }, el('div.rgroove', ready, fill), marks, knob, bubble), time = el('b', '0:00'), all = el('small', clock(last)), quick = act(el('button.btn.rspeed', { title: 'Speed ( + and − )', 'aria-label': 'Speed' }, el('b', '1×')), () => faster(1, true));
  const point = btn('.rpoint', 'mouse', 'Everybody’s pointers', () => { save({ pointers: me.pointers === false }); point.classList.toggle('on', me.pointers !== false); }), name = el('span'), inside = act(el('button.long.rwhose', icon('eye'), name), () => (bound ? eye.mimic(null) : follow(whose))), bar = el('div.rbar.oak', btn('.rback', 'undo', 'Ten seconds back', () => jump(now() - 100)), play, el('div.rtime', time, all), line, quick, point);
  inside.hidden = true; point.classList.toggle('on', me.pointers !== false); bubble.hidden = true; const frame = el('div.rframe'), box = el('div.rbox'), layer = el('div.rlayer', frame, box); frame.hidden = box.hidden = true; live.prepend(layer); live.append(inside, bar); live.classList.add('reeling'); bar.style.pointerEvents = inside.style.pointerEvents = 'auto';
  const now = () => clamp(link.goal >= 0 ? link.goal : S.tick / 2, first, last), share = (n) => clamp((n - first) / (last - first), 0, 1), halt = (on = !link.still) => { if (!on && link.ended) { jump(first); } link.still = on; draw(); }, faster = (d, round = false) => { let i = SPEEDS.indexOf(link.speed) + d; if (round && i >= SPEEDS.length) i = 0; link.speed = SPEEDS[clamp(i, 0, SPEEDS.length - 1)]; quick.firstChild.textContent = link.speed === 0.5 ? '½×' : link.speed + '×'; quick.classList.toggle('on', link.speed !== 1); };
  const spot = (e) => { const r = line.getBoundingClientRect(); return first + Math.round(clamp((e.clientX - r.left) / r.width, 0, 1) * (last - first)); }, show = (n) => { bubble.hidden = false; bubble.style.left = share(n) * 100 + '%'; const m = ahead.marks.filter((q) => Math.abs(share(q.turn) - share(n)) * line.clientWidth < 7).at(-1); bubble.textContent = clock(n); if (m) bubble.prepend(el('small', m.text)); };
  line.addEventListener('pointerdown', (e) => { if (e.button) return; e.preventDefault(); line.setPointerCapture(e.pointerId); drag = spot(e); show(drag); draw(); }); line.addEventListener('pointermove', (e) => { if (drag === null) { if (e.pointerType === 'mouse') show(spot(e)); return; } drag = spot(e); show(drag); draw(); }); const drop = (e) => { if (drag === null) return; const n = drag; drag = null; bubble.hidden = true; if (e.type === 'pointerup') jump(n); draw(); }; line.addEventListener('pointerup', drop); line.addEventListener('pointercancel', drop); line.addEventListener('pointerleave', () => { if (drag === null) bubble.hidden = true; }); line.addEventListener('keydown', (e) => { const d = { ArrowLeft: -100, ArrowRight: 100, PageUp: 600, PageDown: -600 }[e.key]; if (d) { jump(now() + d); e.preventDefault(); e.stopPropagation(); } });
  function draw() { const n = drag ?? now(), on = !link.still && !link.ended; fill.style.width = knob.style.left = share(n) * 100 + '%'; time.textContent = clock(n); line.setAttribute('aria-valuenow', n - first); line.setAttribute('aria-valuetext', clock(n)); if (was !== on) { was = on; play.replaceChildren(icon(on ? 'pause' : 'play')); play.title = on ? 'Pause ( space )' : 'Play ( space )'; play.setAttribute('aria-label', on ? 'Pause' : 'Play'); play.classList.toggle('on', !on); } if (!late) return; late = false; ready.style.width = share(ahead.done ? last : ahead.ready) * 100 + '%'; if (marks.childElementCount !== ahead.marks.length) marks.replaceChildren(...ahead.marks.map((m) => el('i' + (m.bad ? '.r-bad' : ''), { style: { left: share(m.turn) * 100 + '%', background: m.p >= 0 ? css(m.p) : '#ffe9b0' } }))); }

  // ── from one moment to another ──
  /** The nearest picture before this turn. */
  const picture = (n) => { let best = null; for (const q of [...ahead.pictures, ...tape.roots.map((r) => ({ turn: Math.ceil(r.tick / 2), data: r.data, root: r }))]) if (q.turn <= n && (!best || q.turn >= best.turn)) best = q; return best; };
  async function jump(n) {
    n = clamp(Math.round(n), first, last - 1); const mine = ++jumps, here = S.tick / 2, p = picture(n), from = p ? p.turn : first; if (n >= here && from <= here + 60) { link.hold = false; link.goal = n; draw(); return; } link.hold = true; link.goal = -1;
    try { const U = p ? unpack(await unpress(p.data), t.setup) : await begin(t, tape); if (mine !== jumps || dead) return; const back = U.tick < S.tick, over = !!S.over; leap(U, back); link.seek(U.tick, p?.root || tape.root(U.tick)); if (n > link.at) link.goal = n; if (over && !S.over) scene(); picks = null; for (const p of tracks.keys()) eyes.delete(p); } catch (e) { console.warn('no jump', e); } finally { if (mine === jumps) link.hold = false; draw(); }
  }
  /** The recording goes on with a picture: the match had gone another way, or a part of it was missed. */
  async function take(r) { const mine = ++jumps, goal = link.goal; link.hold = true; try { const U = unpack(await unpress(r.data), t.setup); if (mine !== jumps || dead) return; leap(U, false); link.seek(U.tick, r); link.goal = goal; } catch (e) { console.warn('the recording breaks off', e); link.ended = true; } finally { if (mine === jumps) link.hold = false; } }

  // ── everybody's eyes ──
  for (const [seat, l] of Object.entries(t.tracks)) readTrack(l).then((k) => { if (dead || !k.size || !S.players[seat]) return; tracks.set(+seat, k); hud.traced(+seat); if (!tracks.has(whose) && t.seat === +seat && !seen) hud.through(+seat); });
  /** Whoever looks, as a second pair of eyes: only it knows which spot of the land their pointer is on. */
  const eyeOf = (p) => { let e = eyes.get(p); if (!e) { const o = createEye(S.N, view.land.heightAt); e = { eye: o, a: 0 }; eyes.set(p, e); } return e; }, pins = new Map(), pin = (p) => { let q = pins.get(p); if (!q) { q = el('div.rpin', el('span.rarrow'), el('i.rdot'), el('b', nm(p))); q.firstChild.innerHTML = ARROW; q.style.setProperty('--c', css(p)); layer.append(q); pins.set(p, q); } return q; };
  function follow(p) { whose = p; const had = p >= 0 && tracks.has(p); bound = had; if (!had) eye.mimic(null); g.edges = !had; picks = null; if (had) chosen.clear(); label(); return had; }
  eye.freed = () => { bound = false; g.edges = true; frame.hidden = box.hidden = true; picks = null; chosen.clear(); label(); };
  function label() { inside.hidden = whose < 0 || !tracks.has(whose); inside.classList.toggle('on', bound); name.textContent = bound ? `You see what ${nm(whose)} saw` : `Back to the view of ${nm(whose)}`; inside.style.setProperty('--c', css(Math.max(0, whose))); }
  /** A pointer has pressed something: a ring that opens where it was. */
  const ping = (q, k) => { const r = el('i.rping' + (k === OTHER ? '.r-other' : '')); q.append(r); setTimeout(() => r.remove(), 620); }; let turnAt = -1;
  function pointers(T) {
    const n = Math.floor(T), fresh = n !== turnAt; turnAt = n; let any = false; for (const [p, k] of tracks) {
      const mine = bound && p === whose, wanted = mine || (!bound && me.pointers !== false && (whose < 0 || whose === p)), q = pins.get(p), l = wanted && S.players[p].alive ? k.look(T) : null; if (!l) { if (q) q.hidden = true; if (mine) { frame.hidden = box.hidden = true; } continue; } let x, y, ok = !!(l.flags & HERE);
      if (mine) { any = true; eye.mimic({ ...l.view }); const s = eye.shot, H = innerHeight, W = innerWidth; x = W / 2 + l.x * H * s.k; y = H / 2 + l.y * H * s.k; const w = s.aspect * H * s.k, h = H * s.k; frame.hidden = Math.abs(w - W) < 4 && Math.abs(h - H) < 4; if (!frame.hidden) Object.assign(frame.style, { width: w + 'px', height: h + 'px', left: (W - w) / 2 + 'px', top: (H - h) / 2 + 'px' }); if (l.chosen !== picks) { picks = l.chosen; chosen.clear(); g.node = null; for (const id of picks) if (S.byId.has(id)) chosen.add(id); } if (l.flags & BOX) { drag2 ||= [x, y]; box.hidden = false; Object.assign(box.style, { left: Math.min(x, drag2[0]) + 'px', top: Math.min(y, drag2[1]) + 'px', width: Math.abs(x - drag2[0]) + 'px', height: Math.abs(y - drag2[1]) + 'px' }); } else { if (!(l.flags & DOWN)) drag2 = null; else drag2 ||= [x, y]; box.hidden = true; } }
      else if (ok) { const e = eyeOf(p), v = l.view, W = v.aspect * 1000; if (e.a !== v.aspect) { e.a = v.aspect; e.eye.resize(W, 1000); } e.eye.jump(v.x, v.z, v.dist, v.yaw); e.eye.update(0.1); const at = e.eye.ground(W / 2 + l.x * 1000, 500 + l.y * 1000); if (!at || l.flags & BAR) ok = false; else { const s = eye.screen(at.x, view.land.heightAt(at.x, at.y), at.y); ok = s.ahead; x = s.x; y = s.y; } }
      const o = pin(p); o.hidden = !ok; if (!ok) continue; o.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`; o.classList.toggle('r-bar', !!(l.flags & BAR)); o.classList.toggle('r-finger', !!(l.flags & TOUCH)); o.classList.toggle('r-down', !!(l.flags & (DOWN | OTHER))); o.classList.toggle('r-own', mine); if (fresh && link.speed < 9) { const f = k.flags(n), before = k.flags(n - 1); for (const b of [DOWN, OTHER]) if (f & b && !(before & b)) ping(o, b); }
    } if (bound && !any) g.edges = false;
  } let drag2 = null;
  const RED = [0.85, 0.05, 0.02], GREEN = [0.02, 0.42, 0.05], GOLD = [0.85, 0.45, 0.04]; seen = 0;
  return {
    take, jump, follow, get following() { return bound; }, get whose() { return whose; }, ahead, tracks,
    /** What the players ordered in this turn: the one through whose eyes one looks sees the rings again. */
    orders(c) { if (whose < 0 || link.goal >= 0) return; for (const q of c) if (q.p === whose && (q.k === 'go' || q.k === 'rally') && q.x != null) { const e = q.id && S.byId.get(q.id), foe = e && e.p >= 0 && S.players[e.p].team !== S.players[whose].team; aims.push({ x: q.x, y: q.y, r: 0.55, r0: e && !e.unit ? e.size * 0.62 : 0.55, c: q.k === 'rally' ? GOLD : foe || q.amove || q.shell ? RED : e ? GOLD : GREEN, at: performance.now() }); } },
    /** Once a picture. alpha: how far between two steps. */
    update(dt, alpha) { calm += dt; pointers(Math.max(first, (S.tick - 1 + alpha) / 2)); if (calm > 0.1 || late) { calm = 0; if (!link.ended || was) draw(); } },
    key(e) { const k = e.key.toLowerCase(); if (k === ' ') { halt(); return true; } if (k === '+' || k === '=') { faster(1); return true; } if (k === '-') { faster(-1); return true; } if (k === 'j' || k === 'l') { jump(now() + (k === 'j' ? -100 : 100)); return true; } if (k === 'v' && whose >= 0) { if (bound) eye.mimic(null); else follow(whose); return true; } return false; },
    dispose() { dead = true; jumps++; ahead.stop(); eye.freed = null; eye.mimic(null); layer.remove(); bar.remove(); inside.remove(); },
  };
}
