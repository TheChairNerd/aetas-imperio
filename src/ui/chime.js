// The chime: a player marks a place for their allies or for everybody. A bell rings, rings run over the land in the colour of whoever called, a sign with
// their name stands over the place, and when the place is out of the picture the sign waits at the edge of the screen and points there. A tap on it goes there.
import { el, press, icon } from './dom.js';
import { TEAM, TEAM_CSS } from '../view/shared.js';

const LASTS = 9500, RINGS = 6500;
/** Who would hear it: there is nobody to call when only computers of other sides are left. */
export const heardBy = (S, me) => !S.tale && S.players.some((p) => p.id !== me && (p.team === S.players[me].team || !p.bot));

export function createChimes({ S, view, g, live, pings, sound = null }) {
  const marks = [], hue = (p) => TEAM[(S.players[p]?.hue ?? p) % 16], css = (p) => TEAM_CSS[(S.players[p]?.hue ?? p) % 16];
  const drop = (m) => { m.sign.remove(); const i = marks.indexOf(m); if (i >= 0) marks.splice(i, 1); };
  return {
    /** e: what the simulation told: { p, x, y, all }. */
    add(e) {
      for (const m of [...marks]) if (m.p === e.p) drop(m); const arrow = el('i.aimer', icon('arrow')), sign = el('div.called', el('span.pin', icon('chime')), el('b', S.players[e.p].name), arrow), m = { p: e.p, x: e.x, y: e.y, at: performance.now(), sign, arrow }; sign.style.setProperty('--of', css(e.p)); sign.style.pointerEvents = 'auto'; sign.title = 'Go there ( space )'; press(sign, () => { g.eye.glide(e.x, e.y); });
      live.append(sign); m.wide = sign.offsetWidth / 2 + 16; marks.push(m); while (marks.length > 6) drop(marks[0]); g.lastNews = { x: e.x, y: e.y }; for (const d of [0, 900, 1800, 2700]) setTimeout(() => pings.push({ x: e.x, y: e.y, at: performance.now(), c: css(e.p) }), d); sound?.ui('chime'); if (document.body.classList.contains('touch')) navigator.vibrate?.([18, 50, 18]);
    },
    /** The rings on the land, for the picture. */
    rings(t) { const out = []; for (const m of marks) { const age = t - m.at; if (age > RINGS) continue; const c = hue(m.p), fade = Math.min(1, (RINGS - age) / 1200); for (const k of [0, 0.5]) { const u = (age / 1300 + k) % 1, l = (1 - u) * 2.2 * fade; out.push({ x: m.x, y: m.y, r: 0.35 + u * 2.6, c: [c.r * l + 0.05 * l, c.g * l + 0.05 * l, c.b * l + 0.05 * l] }); } } return out; },
    /** Puts every sign over its place, or at the edge of the free land. */
    update() {
      if (!marks.length) return; const t = performance.now(), w = innerWidth, h = innerHeight, small = live.classList.contains('phone'), lies = live.classList.contains('lies'), side = small ? (lies ? 62 : 4) : 70, box = { l: side, r: w - side, t: small && !lies ? 70 : 74, b: h - (small && !lies ? 96 : small ? 26 : 92) };
      for (const m of [...marks]) {
        if (t - m.at > LASTS) { drop(m); continue; } box.l = side + m.wide; box.r = w - side - m.wide; const s = view.eye.screen(m.x, view.land.heightAt(m.x, m.y) + 0.25, m.y), out = !s.ahead || s.x < side || s.x > w - side || s.y < box.t || s.y > box.b; let { x, y } = s;
        if (out) { const c = Math.cos(view.eye.yaw), q = Math.sin(view.eye.yaw), dx = m.x - view.eye.at.x, dz = m.y - view.eye.at.z, a = dx * c - dz * q, b = dx * q + dz * c, X = (box.l + box.r) / 2, Y = (box.t + box.b) / 2, k = Math.min((box.r - box.l) / 2 / Math.max(1e-3, Math.abs(a)), (box.b - box.t) / 2 / Math.max(1e-3, Math.abs(b))); x = X + a * k; y = Y + b * k; m.arrow.style.transform = `rotate(${Math.atan2(b, a)}rad)`; }
        m.sign.classList.toggle('far', out); m.sign.style.opacity = Math.min(1, (LASTS - (t - m.at)) / 700).toFixed(2); m.sign.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) translate(-50%, ${out ? '-50%' : '-100%'})`;
      }
    },
  };
}
