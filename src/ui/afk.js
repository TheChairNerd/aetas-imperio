// Away from the keyboard: a player goes, and either a computer plays for them or their realm stands still. Everybody sees it beside the name.
import { el, press, icon, clear } from './dom.js';
import { me as mind, save } from '../store.js';

/** What stands beside the name of a player: AI, AFK, AFK (AI), or nothing. p: a player of the match, or a seat at the table. */
export const tagOf = (p) => (!p ? '' : p.afk ? (p.afk === 2 || p.afk === 'ai' ? 'AFK (AI)' : 'AFK') : p.bot ?? p.ai ? 'AI' : '');
/** The name with that sign behind it. */
export const named = (p, tag = 'span') => { const t = tagOf(p); return el(tag, p.name, t ? el('i.byname' + (p.afk ? '.off' : ''), t) : null); };
export const GONE = { ai: 'A computer plays for me', still: 'Everything stands still' };

/** Asks how. go(ai) starts it. */
export function askAfk(menus, go, shutAll = () => {}) {
  menus.over('Go AFK', (shut) => el('div.col.afks', { style: { width: 'min(430px, 80vw)' } }, el('p', { style: { margin: '0 0 6px' } }, 'The others see it beside your name. A button at the top of the screen brings you back whenever you like.'),
    ...Object.entries({ ai: ['folk', 'It gathers, builds and defends. Your allies are not left alone.'], still: ['clock', 'Nobody gives orders. Your people go on with what they are doing, and defend themselves.'] }).map(([k, [sign, note]]) => el('div.way', menus.long(GONE[k], () => { shut(); shutAll(); save({ away: k }); go(k === 'ai'); }, (mind.away || 'ai') === k ? '.gold' : '', sign), el('small', note))), menus.long('No, go back', () => shut(), '', 'left')));
}

/** The bar over a match while its player is away. P(): the player now; back(): they are here again. */
export function createAfk(root, { P, back }) {
  const bar = el('div.afk.oak'); bar.hidden = true; root.append(bar); let was = 0, since = 0;
  return {
    /** tick: where the match is. Answers with how long the player was away when they have just come back: { ai, ticks }. */
    turn(tick) {
      const now = P().afk || 0; if (now === was) return null; const old = was, long = tick - since; was = now; since = old ? since : tick; bar.hidden = !now; root.classList.toggle('away', !!now); clear(bar);
      if (now) bar.append(icon(now === 2 ? 'folk' : 'clock'), el('span', el('b', 'You are AFK. '), now === 2 ? 'A computer plays for you.' : 'Your realm stands still.'), press(el('button.long.gold', 'I am back'), back)); return now ? null : { ai: old === 2, ticks: long };
    },
    nudge() { bar.classList.remove('nudge'); void bar.offsetWidth; bar.classList.add('nudge'); }, stop() { bar.remove(); root.classList.remove('away'); },
  };
}
