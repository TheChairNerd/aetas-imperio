// The tables that wait for players, and the matches that are being played at this moment, one line each: anybody may sit down at the first and watch the others.
import { el, press, icon, clear } from './dom.js';
import { TEAM_CSS } from '../view/shared.js';
import { MAPS } from '../sim/map.js';
import { MODES } from '../sim/modes.js';
import { browse } from '../net/online.js';

const long = (secs) => (secs < 60 ? 'just begun' : secs < 3600 ? `${Math.floor(secs / 60)} min` : `${Math.floor(secs / 3600)} h ${Math.floor((secs % 3600) / 60)} min`);
/** watch(eye): somebody has chosen a match; join(eye): or a table that waits for players. The list asks for news by itself for as long as it is on the page. */
export function liveMatches({ watch, join, sound = null }) {
  const many = el('i'), rows = el('div.found'), free = el('i'), tables = el('div.found'), wait = el('div.waiting', el('h3', el('span.glow'), 'Waiting for players', free), tables), e = el('section.matches', wait, el('h3.now', el('span.glow'), 'Being played now', many), rows); wait.hidden = true; let was = null, text = ''; const say = (t, cls = '') => el('p' + cls, t);
  const row = (c) => {
    const people = c.seats.map((s, i) => ({ ...s, i })).filter((s) => !s.ai), bots = c.full - people.length, land = c.own ? 'Their own land' : MAPS[c.map]?.name;
    const b = press(el('button.contest', { type: 'button' }, el('span.names', people.map((s) => el('span', c.full > 8 ? '' : el('span.dot', { style: { background: TEAM_CSS[s.i % 16] } }), s.name)), bots ? el('span.bots', `${bots} computer ${bots > 1 ? 'players' : 'player'}`) : ''), el('small', [land, c.mode === 'own' ? 'Rules of their own' : MODES[c.mode]?.name, c.wait ? '' : long(c.secs)].filter(Boolean).join(' · '), c.eyes ? el('span.eyes', icon('eye'), String(c.eyes)) : ''), el('span.go', icon(c.wait ? 'sword' : 'eye'), c.wait ? 'Join' : 'Watch')), () => { sound?.ui('tap'); off(); (c.wait ? join : watch)(c.eye); }); b.style.touchAction = 'pan-y'; b.title = c.wait ? 'Sit down at this table' : 'Watch this match'; return b;
  };
  const show = (every, older) => {
    const list = every && every.filter((c) => !c.wait), open = every?.filter((c) => c.wait) || [];
    const now = JSON.stringify([every?.map((c) => ({ ...c, secs: long(c.secs) })), older]); if (now === text) return; text = now; const at = rows.scrollTop; clear(rows); many.textContent = list?.length ? String(list.length) : ''; e.classList.toggle('some', !!list?.length); clear(tables); tables.append(...open.map(row)); free.textContent = open.length || ''; wait.hidden = !open.length;
    if (!list) rows.append(say('The place where matches are listed does not answer. Trying again…')); else if (list.length) rows.append(...list.map(row)); else rows.append(say(older ? '' : 'Nobody is playing at the moment. Open a table, and everybody can watch you.'));
    if (older) rows.append(say(`${older} ${older > 1 ? 'matches are' : 'match is'} played with another version of the game. Load the page again to see ${older > 1 ? 'them' : 'it'}.`)); rows.scrollTop = at;
  };
  rows.append(say('Looking for matches…', '.waits')); const off = browse((list, older) => { if (e.isConnected) was = true; else if (was) { off(); return; } show(list, older); }); e.stop = off; return e;
}
