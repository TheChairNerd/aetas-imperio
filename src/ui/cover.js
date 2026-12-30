// What hides the match while a device plays, as fast as it can, everything it has missed: nobody can watch or give orders then.
import { el, press, icon } from './dom.js';

const clock = (turns) => { const s = Math.max(0, Math.round(turns / 10)); return `${s / 60 | 0}:${String(s % 60).padStart(2, '0')}`; };
/** looks: for a spectator. reel: a recording that goes to another moment. menu(): the way out. set(done, left): how many turns have been played again, and how many wait. */
export function createCover(root, { looks = false, reel = false, menu }) {
  const bar = el('i'), left = el('b'), box = el('div.cover-up', el('div.sheet.parch', el('h2', reel ? 'Turning the pages' : 'Catching up'), el('p', reel ? 'Looking for that moment of the match.' : looks ? 'The match has gone on. In a moment you see it as it is now.' : 'The match has gone on without you. In a moment you can play again.'), el('div.bar', bar), el('p.left', icon('clock'), el('span', 'Still to go:'), left), press(el('button.long', icon('gear'), 'Menu'), menu))); root.append(box); let far = 0;
  return { set(done, wait) { far = Math.max(far, done / Math.max(1, done + wait)); bar.style.width = (far * 100).toFixed(1) + '%'; left.textContent = clock(wait); }, done() { box.classList.add('gone'); setTimeout(() => box.remove(), 380); } };
}
