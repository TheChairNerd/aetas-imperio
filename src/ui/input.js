// Fingers, pens, mice and keys, turned into a few plain wishes for the match (g).
//   one finger      drag = move over the land, tap = choose or order, double tap = all of that kind
//   hold and drag   = draw a box (or keep a thumb on the box button and drag with the other hand)
//   two fingers     always move, zoom and turn, whatever else is going on
//   mouse           left = choose or box, right = order (at once, on the press), middle drag and wheel = move and zoom, Alt + wheel = turn
//   the edge        a mouse at the border of the screen moves the view, also over the bars and while a box is drawn (switched off in the settings)
import { me as mind } from '../store.js';
/** How wide the border is over the land, and over a bar or a button; how long the view goes on when the mouse has left the window through it. */
const RIM = 14, THIN = 3, ON = 1600;
/** Where to and how fast the border under the mouse moves the view: two numbers from -1 to 1. thin: something else lies there too. */
export function atEdge(x, y, w, h, thin = false) { const rim = thin ? THIN : RIM, f = (d) => (d >= rim ? 0 : d <= THIN ? 1 : 0.35 + 0.65 * (rim - d) / (rim - THIN)), one = (a, size) => f(size - 1 - a) - f(a); return [one(x, w), one(y, h)]; }
export function createInput(canvas, eye, g) {
  const pts = new Map(), glide = { x: 0, y: 0 }, keys = new Set(), off = []; let mode = null, one = null, pinch = null, timer = 0, last = { t: -999, x: 0, y: 0 }, edge = { x: 0, y: 0, in: false, thin: false, left: 0 }, box = null, dead = false, shift = false;
  const on = (el, type, f, o) => { el.addEventListener(type, f, o); off.push(() => el.removeEventListener(type, f, o)); }, now = () => performance.now(), touchy = (e) => e.pointerType !== 'mouse';
  const mark = (e) => document.body.classList.toggle('touch', touchy(e));
  const spread = () => { const [a, b] = [...pts.values()]; return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, d: Math.max(24, Math.hypot(a.x - b.x, a.y - b.y)), a: Math.atan2(b.y - a.y, b.x - a.x) }; }, round = (a) => a - Math.round(a / 6.2831853) * 6.2831853;
  // The corner where a box began stays on its spot of the land, also when the picture moves or zooms meanwhile.
  const pin = (p) => { const q = eye.ground(p.x0, p.y0); p.on = q && { x: q.x, y: q.y, z: eye.lift(q.x, q.y) }; const s = p.on && eye.screen(p.on.x, p.on.z, p.on.y); if (s) { p.ox = p.x0 - s.x; p.oy = p.y0 - s.y; } };
  const frame = (p) => { if (p.on) { const s = eye.screen(p.on.x, p.on.z, p.on.y); if (s.ahead) { p.x0 = s.x + p.ox; p.y0 = s.y + p.oy; } } return { x0: Math.min(p.x, p.x0), y0: Math.min(p.y, p.y0), x1: Math.max(p.x, p.x0), y1: Math.max(p.y, p.y0) }; };
  const calm = () => { clearTimeout(timer); timer = 0; }, letGo = () => { calm(); g.hover?.(null); if (mode === 'box') g.box(null); if (mode === 'plan') g.planEnd?.(false); mode = null; one = null; };

  on(canvas, 'pointerdown', (e) => {
    if (dead) return; mark(e); try { canvas.setPointerCapture(e.pointerId); } catch { /* a pointer that is already gone */ } e.preventDefault(); document.activeElement?.blur?.(); glide.x = glide.y = 0; const p = { x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, t: now(), button: e.button, touch: touchy(e), id: e.pointerId, vx: 0, vy: 0, lt: now() }; pts.set(e.pointerId, p);
    if (pts.size === 2) { letGo(); mode = 'pinch'; pinch = spread(); pinch.sum = 0; pinch.free = false; return; } if (pts.size > 2) return; one = p;
    if (!p.touch) { if (e.button === 1) mode = 'pan'; else if (e.button === 2) { mode = 'rest'; g.right(p.x, p.y, e.shiftKey, e.altKey, e.ctrlKey && !/Mac/.test(navigator.platform || '')); } else if (g.plan) { mode = 'plan'; g.planStart(p.x, p.y, false); } else mode = 'press'; return; }
    if (g.plan && g.planStart(p.x, p.y, true)) { mode = 'plan'; return; } mode = 'press'; if (g.lasso) { mode = 'lasso'; return; } g.hover?.(p.x, p.y, true);
    timer = setTimeout(() => { if (mode === 'press' && !g.plan) { mode = 'held'; navigator.vibrate?.(12); g.held?.(p.x, p.y); } }, 360);
  });
  on(canvas, 'pointermove', (e) => {
    const p = pts.get(e.pointerId); if (!p) { if (!touchy(e)) { if (g.plan) g.planHover(e.clientX, e.clientY); else g.hover?.(e.clientX, e.clientY); } return; }
    const dx = e.clientX - p.x, dy = e.clientY - p.y, t = now(), dt = Math.max(1, t - p.lt); p.x = e.clientX; p.y = e.clientY; p.lt = t; p.vx = p.vx * 0.6 + dx / dt * 0.4; p.vy = p.vy * 0.6 + dy / dt * 0.4;
    if (mode === 'pinch') { if (pts.size < 2) return; const s = spread(); eye.drag(s.x - pinch.x, s.y - pinch.y); eye.zoom(pinch.d / s.d, s.x, s.y); const da = round(s.a - pinch.a), sum = pinch.sum + da, free = pinch.free || (Math.abs(sum) > 0.16 && s.d > 70); /* a little twist while zooming is not meant */ if (free) eye.turn(da, s.x, s.y, true); pinch = Object.assign(s, { sum, free }); return; } if (p !== one) return; const far = Math.hypot(p.x - p.x0, p.y - p.y0), slack = p.touch ? 11 : 5;
    if (mode === 'press' && far > slack) { calm(); if (p.touch || g.pans) { mode = 'pan'; g.hover?.(null); eye.drag(p.x - p.x0, p.y - p.y0); } else { mode = 'box'; pin(p); } return; } if ((mode === 'held' || mode === 'lasso') && far > slack) { mode = 'box'; pin(p); }
    if (mode === 'pan') eye.drag(dx, dy); else if (mode === 'box') g.box(frame(p), e.shiftKey); else if (mode === 'plan') g.planMove(p.x, p.y);
  });
  const up = (e) => {
    const p = pts.get(e.pointerId); if (!p) return; pts.delete(e.pointerId); calm(); if (p.touch) g.hover?.(null); const lost = e.type === 'pointercancel'; if (mode === 'pinch') { if (pts.size < 2) { mode = pts.size ? 'rest' : null; one = null; } return; } if (p !== one) return; const was = mode; mode = null; one = null; const add = e.shiftKey, x = p.x, y = p.y;
    if (was === 'box') { const r = frame(p); g.box(null); if (!lost) g.take(r, add); return; } if (lost) { if (was === 'plan') g.planEnd(false); return; }
    if (was === 'plan') { g.planEnd(true, add); return; } if (was === 'pan') { if (p.touch && now() - p.lt < 60) { glide.x = p.vx * 16; glide.y = p.vy * 16; } return; }
    if (was === 'rest') return; if (was === 'held') { g.long(x, y); return; }
    if (was === 'press' || was === 'lasso') { const t = now(), twice = t - last.t < 330 && Math.hypot(x - last.x, y - last.y) < 26; last = { t: twice ? -999 : t, x, y }; g.tap(x, y, { touch: p.touch, twice, add }); }
  };
  on(canvas, 'pointerup', up); on(canvas, 'pointercancel', up); on(canvas, 'lostpointercapture', (e) => { if (pts.has(e.pointerId)) up({ ...e, pointerId: e.pointerId, type: 'pointercancel' }); }); on(canvas, 'contextmenu', (e) => e.preventDefault());
  on(canvas, 'wheel', (e) => { e.preventDefault(); if (dead) return; const roll = Math.max(-120, Math.min(120, (e.deltaY || e.deltaX) * (e.deltaMode ? 30 : 1))); if (e.altKey) { eye.turn(roll * 0.0032, e.clientX, e.clientY); return; } eye.zoom(Math.exp(Math.max(-60, Math.min(60, e.deltaY * (e.deltaMode ? 18 : 1))) * (e.ctrlKey ? 0.012 : 0.0028)), e.clientX, e.clientY); }, { passive: false });
  for (const t of ['gesturestart', 'gesturechange', 'dblclick']) on(document, t, (e) => e.preventDefault(), { passive: false });
  // The mouse is followed everywhere: over the land, over the bars of the match and while a button is held. Only a sheet that lies over everything keeps the view still.
  on(document, 'pointermove', (e) => { if (e.pointerType !== 'mouse') { edge.in = false; return; } edge.x = e.clientX; edge.y = e.clientY; edge.left = 0; const over = pts.size ? canvas : e.target; edge.thin = over !== canvas; edge.in = over === canvas || !!over.closest?.('#world, .hud'); if (over.closest?.('.shade, .say, input, textarea')) edge.in = false; }, true);
  on(document, 'mouseleave', (e) => { edge.x = e.clientX; edge.y = e.clientY; edge.left = now(); g.hover?.(null); }); on(document, 'pointerover', (e) => { if (e.target !== canvas && e.pointerType === 'mouse') g.hover?.(null); });
  const typing = () => /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName || '');
  on(window, 'keydown', (e) => { shift = e.shiftKey; if (dead || typing()) return; if (e.key === 'Alt') { e.preventDefault(); return; } /* or the browser opens its menu */ if (e.code === 'BracketLeft' || e.code === 'BracketRight') { eye.turn(e.code === 'BracketLeft' ? -Math.PI / 4 : Math.PI / 4); e.preventDefault(); return; } if (e.key.startsWith('Arrow')) { keys.add(e.key); e.preventDefault(); return; } if (g.key(e)) e.preventDefault(); }); on(window, 'keyup', (e) => { shift = e.shiftKey; if (e.key === 'Alt') e.preventDefault(); keys.delete(e.key); g.keyup?.(e); }); on(window, 'blur', () => { keys.clear(); edge.in = false; });
  return {
    get busy() { return pts.size > 0; },
    /** Glides on after a flick, and moves with the arrow keys or at the edge of the screen. */
    update(dt) {
      if (dead) return; if (mode === 'box' && one) g.box(frame(one), shift); if (Math.abs(glide.x) + Math.abs(glide.y) > 0.25 && !pts.size) { const k = dt * 60; eye.drag(glide.x * k, glide.y * k); const d = Math.exp(-dt * 4.6); glide.x *= d; glide.y *= d; } let x = 0, y = 0; if (keys.has('ArrowLeft')) x--; if (keys.has('ArrowRight')) x++; if (keys.has('ArrowUp')) y--; if (keys.has('ArrowDown')) y++;
      if (g.edges && mind.edges !== false && edge.in && (!pts.size || (one && !one.touch && (mode === 'box' || mode === 'plan'))) && !(edge.left && now() - edge.left > ON) && document.hasFocus()) { const [a, b] = atEdge(edge.x, edge.y, innerWidth, innerHeight, edge.thin && !edge.left); if (a) x = a; if (b) y = b; } if (x || y) eye.push(x, y, dt);
    },
    dispose() { dead = true; calm(); for (const f of off) f(); },
  };
}
