// Watches what the player at this device does, for the recording of a match (net/record.js): where they look, where their pointer is and what it does, whom they have chosen.
// It only listens, and is asked once a turn. A tap that is shorter than a turn is not missed: it stays marked until somebody has asked.
import { HERE, BAR, DOWN, OTHER, BOX, TOUCH } from '../net/tape.js';

export function createTrace({ canvas, eye, chosen, boxing = () => false }) {
  let x = 0, y = 0, on = false, bar = false, finger = false, held = 0, latch = 0, one = null; const off = [], hear = (type, f) => { addEventListener(type, f, { capture: true, passive: true }); off.push(() => removeEventListener(type, f, { capture: true })); };
  const where = (e) => { x = e.clientX; y = e.clientY; on = true; finger = e.pointerType !== 'mouse'; bar = e.target !== canvas && !held; };
  hear('pointermove', (e) => { if (one !== null && e.pointerId !== one) return; where(e); });
  hear('pointerdown', (e) => { if (one !== null && one !== e.pointerId && e.pointerType !== 'mouse') return; /* the second finger of two */ one = e.pointerId; held = 0; where(e); held = e.button === 2 ? OTHER : e.button === 0 ? DOWN : 0; latch |= held | HERE | (bar ? BAR : 0) | (finger ? TOUCH : 0); });
  const up = (e) => { if (e.pointerId !== one) return; one = null; held = 0; if (finger) on = false; }; hear('pointerup', up); hear('pointercancel', up); hear('blur', () => { held = 0; one = null; }); const gone = () => { if (!finger && !held) on = false; }; document.addEventListener('mouseleave', gone); off.push(() => document.removeEventListener('mouseleave', gone));
  return {
    sample() { const w = innerWidth, h = innerHeight, flags = (on ? HERE | (bar ? BAR : 0) | (finger ? TOUCH : 0) : 0) | held | latch | (held && boxing() ? BOX : 0); latch = 0; return { flags, x: (x - w / 2) / h, y: (y - h / 2) / h, view: eye.cur, aspect: w / h, fov: eye.camera.fov, chosen }; },
    dispose() { for (const f of off) f(); },
  };
}
