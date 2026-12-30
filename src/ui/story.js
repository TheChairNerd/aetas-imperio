// What a campaign puts on the screen during a match: the storyteller at the top, the goals at the right, and a golden arrow that shows where.
// The director (src/campaign/director.js) knows the story; this only shows it, says it aloud, and tells the director what the player looks at.
import { el, clear, press, icon } from './dom.js';
import { createDirector } from '../campaign/director.js';
import { LINES, WHO } from '../campaign/script.js';
import { at } from '../files.js';
import { pack } from '../net/snap.js';

/** Reading time where there is no voice, in seconds. */
export const readTime = (text) => 1.4 + text.length * 0.058;
/** The storyteller's portrait. A picture that is missing leaves the frame with the sign of a book. */
export const portrait = (who) => { const f = el('div.teller', icon('book')), im = el('img', { alt: '', draggable: false }); im.onload = () => { clear(f).append(im); }; im.src = at(`tale/face-${who}.webp`); return f; };

/** Says lines one after another, with the words on the screen. say(line key, how it ends) → seconds; the voice may be missing. */
export function createTeller({ sound, show }) {
  const queue = [], started = new Set(); let now = null, until = 0; const next = () => { now = queue.shift() || null; if (!now) { show(null); return; } started.add(now.key); const [who, text] = LINES[now.key], voice = sound?.narrate?.(now.key) || 0; until = performance.now() + ((voice ? voice + 0.45 : readTime(text)) * 1000); show({ ...now, who, text, secs: voice || readTime(text) }); };
  return {
    say(keys, loose = false) { if (!loose) for (let i = queue.length - 1; i >= 0; i--) if (queue[i].loose) queue.splice(i, 1); for (const key of keys) queue.push({ key, loose }); if (!now) next(); }, get speaking() { return !!now; }, said: (k) => started.has(k), get key() { return now?.key; },
    skip() { sound?.hushed?.(); next(); }, update() { if (now && performance.now() > until) next(); }, still(on) { if (on) sound?.hushed?.(); }, stop() { queue.length = 0; now = null; sound?.hushed?.(); show(null); },
  };
}

export function createStory({ match, chapter, sound, step = 0, vars = null, mid = null, keep, won, lost }) {
  const { S, view, g, hud, link } = match, eye = view.eye, live = hud.el, touchy = () => document.body.classList.contains('touch'), click = (e, f) => press(e, () => { sound?.ui('tap'); f(); }); live.classList.add('story'); const small = () => live.classList.contains('phone'); let open = !small(), hintAt = 0, hintOf = '', helping = false, helpAt = 0, over = false;

  // ── the storyteller ──
  const face = el('div.faces'), who = el('b'), text = el('p'), strip = el('div.tells.oak', face, el('div', who, text), el('span.on', icon('right'))); strip.style.display = 'none'; let faceOf = ''; const portraits = {};
  const teller = createTeller({ sound, show(l) { strip.style.display = l ? '' : 'none'; live.classList.toggle('narrated', !!l); if (!l) return; if (l.who !== faceOf) { faceOf = l.who; clear(face).append(portraits[l.who] ||= portrait(l.who)); } who.textContent = WHO[l.who]; text.textContent = l.text; } }); if (window.ResizeObserver) new ResizeObserver(() => { if (strip.offsetHeight) live.style.setProperty('--told', strip.offsetHeight + 'px'); }).observe(strip);      // the news goes below what is said
  press(strip, () => teller.skip());

  // ── the goals ──
  const list = el('div.list'), how = el('p.how'), title = el('b', chapter.title), stepN = el('small'), helpB = click(el('button.do', { title: 'Watch how it is done' }, icon('eye'), el('span', 'Show me')), () => { helping = !helping; helpAt = 0; helpB.classList.toggle('on', helping); helpB.lastChild.textContent = helping ? 'I will do it' : 'Show me'; });
  const again = click(el('button.do', { title: 'Hear it again' }, icon('again'), el('span', 'Again')), () => { const l = D.step?.say; if (l) teller.say(l); }), panel = el('div.goals.oak', press(el('div.head', title, stepN, el('span.fold', icon('down'))), () => { open = !open; sound?.ui('tap'); draw(); }), list, how, el('div.row', helpB, again)); live.append(strip, panel);
  let goals = [], sign = ''; const words = (t) => (t && typeof t === 'object' ? (touchy() ? t.touch : t.mouse) : t) || '';
  function draw() {
    goals = D.over ? [] : D.goals; const s = JSON.stringify([D.at, open, small() && performance.now() - hintAt > 11000, goals.map((q) => [q.text, q.ok, q.n, words(q.how)])]); if (s === sign) return; sign = s; panel.classList.toggle('shut', !open); panel.style.display = goals.length ? '' : 'none'; stepN.textContent = `${D.at + 1} of ${D.total}`; clear(list); const first = goals.find((q) => !q.ok && !q.free) || goals.find((q) => !q.ok);
    for (const q of open ? goals : first ? [first] : goals.slice(-1)) list.append(el('div.goal' + (q.ok ? '.ok' : '') + (q === first ? '.now' : '') + (q.free ? '.free' : ''), el('i', q.ok ? icon('ok') : ''), el('span', q.text), q.n && !q.ok ? el('em', `${q.n[0]}/${q.n[1]}`) : '')); const h = first ? words(first.how) : ''; if (h !== hintOf) { hintOf = h; hintAt = performance.now(); } how.textContent = h; how.style.display = h ? '' : 'none'; panel.classList.toggle('old', small() && performance.now() - hintAt > 11000);
  }

  // ── the golden arrow: on a button, on the land, or at the edge of the screen when the place is out of sight ──
  const finger = el('div.finger', el('i')), sight = el('div.finger.land', el('i')); for (const f of [finger, sight]) f.style.display = 'none'; live.append(finger, sight); let place = null, lit = null; press(sight, () => { if (place) eye.glide(place.x, place.y); });
  const GOLD = [0.95, 0.62, 0.06], spotOf = (m) => { let q = typeof m === 'function' ? m(D.c) : m; if (!q) return null; if (q.at) { const p = typeof q.at === 'string' ? chapter.spots[q.at] : q.at; q = { x: p[0], y: p[1], r: q.r || 1.4 }; } if (typeof q.x !== 'number') return null; return { x: q.x, y: q.y, r: q.size ? q.size * 0.72 : q.unit ? (q.r || 0.3) + 0.45 : q.r || 0.8, h: q.size ? view.tallOf?.(q.id) || 2 : q.unit ? 1.1 : 0.5 }; };
  function point() {
    const wants = goals.filter((q) => !q.ok).sort((a, b) => a.free - b.free), a = helping ? null : wants.find((q) => q.point), b = wants.find((q) => q.mark && !q.free) || wants.find((q) => q.mark), e = a && !g.mode ? hud.find(a.point) : null; if (e !== lit) { lit?.classList.remove('lit'); lit = e; lit?.classList.add('lit'); }
    if (!e) finger.style.display = 'none'; else { const r = e.getBoundingClientRect(), side = r.left < 90 ? 'l' : r.right > innerWidth - 74 && r.bottom < innerHeight - 90 ? 'r' : r.top < 90 ? 't' : 'b'; finger.style.display = ''; finger.className = 'finger ' + side; const x = side === 'l' ? r.right + 4 : side === 'r' ? r.left - 4 : r.left + r.width / 2, y = side === 't' ? r.bottom + 4 : side === 'b' ? r.top - 4 : r.top + r.height / 2; finger.style.transform = `translate(${Math.round(x)}px, ${Math.round(y)}px)`; }
    place = b ? spotOf(b.mark) : null; if (!place || g.plan?.move) { sight.style.display = 'none'; return; }
    const p = eye.screen(place.x, view.land.heightAt(place.x, place.y) + place.h, place.y), css = getComputedStyle(live), px = (n) => parseFloat(css.getPropertyValue(n)) || 0, m = { l: innerWidth < 900 && live.classList.contains('lies') ? 92 : 60, r: live.classList.contains('lies') ? 88 : 60, t: 92, b: live.classList.contains('stands') ? 110 : 70 }, cx = innerWidth / 2, cy = innerHeight / 2, out = !p.ahead || p.x < m.l - 30 || p.x > innerWidth - m.r + 30 || p.y < m.t - 50 || p.y > innerHeight - m.b + 30; sight.style.display = ''; sight.classList.toggle('away', out); void px;
    if (!out) { sight.style.transform = `translate(${Math.round(p.x)}px, ${Math.round(p.y)}px)`; sight.style.setProperty('--a', '0deg'); return; }
    let dx = (p.ahead ? p.x : cx * 2 - p.x) - cx, dy = (p.ahead ? p.y : cy * 2 - p.y) - cy; const k = Math.min(...[dx > 0 ? (innerWidth - m.r - cx) / dx : dx < 0 ? (m.l - cx) / dx : 1e9, dy > 0 ? (innerHeight - m.b - cy) / dy : dy < 0 ? (m.t - cy) / dy : 1e9]); dx *= k; dy *= k; sight.style.transform = `translate(${Math.round(cx + dx)}px, ${Math.round(cy + dy)}px)`; sight.style.setProperty('--a', `${Math.round(Math.atan2(dy, dx) * 57.3 - 90)}deg`);
  }

  // ── the director ──
  const on = {
    say: (keys, more) => teller.say(keys, more === 'step'), speaking: () => teller.speaking, said: teller.said, look: (x, y) => { eye.glide(x, y); view.glimpse?.(x, y); }, eye: () => ({ x: eye.want.x, z: eye.want.z, dist: eye.want.dist, yaw: eye.want.yaw }), chosen: () => g.chosen, choose: (ids) => g.select(ids), group: (i) => g.groupSize(i), setGroup: (i) => g.group(i, true), form: () => g.form || 0, setForm: (n) => g.shape(n), advance: () => g.amove, setAdvance: (yes) => { g.amove = yes; }, news: (t, more) => hud.say(t, more), goals: () => { sign = ''; }, tick: () => { sound?.ui('set'); navigator.vibrate?.(12); },
    save(at2, v) { keep?.({ step: at2, vars: v, state: pack(S) }); /* at once: a moment later the first gifts of this step would be in it, and be given twice */ }, won() { over = true; setTimeout(() => { if (!match.stopped) won(D); }, 900); }, lost(t) { over = true; teller.stop(); setTimeout(() => { if (!match.stopped) lost(t, D); }, 1100); },
  };
  if (!step && !mid && chapter.view) { const [x, y, d] = chapter.view; eye.jump(x, y, d || 20); }
  const D = createDirector({ S, chapter, send: (q) => link.send(q), step, vars, mid, on }); draw(); let clock = 0, atStep = D.at; view.mood?.(D.step?.mood || chapter.mood || 'day', true);
  return {
    director: D, teller, memo: () => (over ? null : D.memo()), get over() { return over; }, turn(events) { D.tick(events); if (D.at !== atStep) { view.mood?.(D.step?.mood || chapter.mood || 'day'); atStep = D.at; helpAt = 0; helping = false; helpB.classList.remove('on'); helpB.lastChild.textContent = 'Show me'; } if (helping && S.tick >= helpAt) { helpAt = S.tick + 60; D.show(); } },
    /** Rings on the ground, drawn with those of the match. */
    rings(t) { if (over) return []; const l = (D.step?.rings?.(D.c) || []).map((q) => ({ c: [0.95, 0.10, 0.04], ...q, r: q.r * (1 + Math.sin(t * 0.009) * 0.05) })); if (place) l.push({ x: place.x, y: place.y, r: place.r * (1 + Math.sin(t * 0.005) * 0.07), c: GOLD }); return l; },
    update(dt) { teller.update(); clock += dt; if (clock > 0.2) { clock = 0; if (over) panel.style.display = 'none'; else draw(); helpB.style.display = D.can ? '' : 'none'; } if (!over) point(); else { finger.style.display = sight.style.display = 'none'; lit?.classList.remove('lit'); } },
    stop() { teller.stop(); strip.remove(); panel.remove(); finger.remove(); sight.remove(); },
  };
}
