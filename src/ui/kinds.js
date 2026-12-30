// Game types that players have made (src/sim/own.js, made in the workshop at rules/): the sheet where one is chosen for a table, and the sheet that says in plain words how
// one is played. Only loaded when somebody asks for it: it brings the examples along.
import './kinds.css';
import { el, clear, press, icon, ICONS } from './dom.js';
import { read, wordsOf } from '../sim/own.js';
import { goalsOf } from '../sim/drive.js';
import { tongue, tr } from './tongue.js';
import { tell } from '../rules/tell.js';
import { playable, find, put, fresh, EXAMPLES } from '../rules/shelf.js';
import { THERE, look, fetchKind, keepIt } from '../rules/everybody.js';

const w = (t) => wordsOf(t, tongue()), badge = (d) => el('span.kbadge', { style: { background: d.colour || '#d9a22e' } }, icon(ICONS.includes(d.icon) ? d.icon : 'star')), long = (text, act, cls, ic) => press(el('button.long' + cls, icon(ic), text), act);
/** The type with this id: from the shelf of this device, or one of the examples. */
export const typeOf = (id) => read(find(id)?.doc || EXAMPLES.find((d) => d.id === id) || '').doc;
export const workshop = (hash = '') => { location.href = new URL('rules/' + (new URLSearchParams(location.search).has('lang') ? '?lang=' + tongue() : '') + hash, location.href.split(/[?#]/)[0]).href; };
/** A sheet with everything a type says, in the language that is on. more: further buttons. */
export function readRules(root, doc, more = [], done = null) {
  const s = el('div.shade', { style: { zIndex: 40 } }), shut = () => { s.remove(); done?.(); }, box = el('div.sheet.parch.kread', el('h2', badge(doc), w(doc.name)), doc.by ? el('small', `Made by ${doc.by}`) : '', tell(doc, tongue(), tr, goalsOf(doc)).map((p) => [el('h3', p.head), el('ul', p.lines.map((l) => el('li', l)))]), el('div.row.kfoot', more.map(([text, act, ic]) => long(text, () => { shut(); act(); }, '', ic)), long('Done', shut, '.gold', 'ok')));
  s.append(box); s.addEventListener('pointerdown', (e) => { e.stopPropagation(); if (e.target === s) shut(); }); s.style.pointerEvents = 'auto'; root.append(s); return shut;
}
/** All types that can be played here. set(doc): one has been chosen. now: the one that is on. */
export function chooseKind({ root, over, now = null, set, sound = null }) {
  const l = playable(); over('More kinds of game', (shut) => {
    const row = ({ doc, own, good, from }) => { const b = press(el('button.kind' + (now?.id === doc.id ? '.on' : ''), badge(doc), el('span', el('b', w(doc.name)), own ? el('i', from ? 'from the public list' : good ? 'yours, checked' : 'yours, not checked yet') : '', el('small', w(doc.note)))), () => { sound?.ui('tap'); shut(); set(doc); }); b.style.touchAction = 'pan-y'; return el('div.kline', b, press(el('button.btn', { title: 'Read the rules', style: '--b:44px' }, icon('book')), () => readRules(root, doc))); }, mine = l.filter((e) => e.own), [first, ...rest] = l.filter((e) => !e.own);
    return el('div.col.ksheet', row(first), mine.length ? el('h3', 'Your own') : '', mine.map(row), el('h3', 'Examples'), rest.map(row), THERE ? everybody({ root, set: (doc) => { sound?.ui('tap'); shut(); set(doc); } }) : '', el('div.kmake', el('p', 'Make your own kind of game in the rules workshop: with blocks that read like sentences, or with the help of an AI.'), long('To the rules workshop', () => workshop(), '', 'build')), el('div.row.kfoot', long('Done', shut, '.gold', 'ok')));
  });
}
/** What other players have made, in the same sheet: looked up only when somebody asks for it. */
function everybody({ root, set }) {
  const list = el('div.col.kall'), find1 = el('input.kfind', { type: 'search', maxLength: 60, placeholder: 'Look for a game', 'aria-label': 'Look for a game' }), say = (t) => clear(list).append(el('p.ksaid', t)); let turn = 0, timer = 0;
  const open = async (c, then) => { try { const k = await fetchKind(c.id); if (k.bad) return say('This game was made with a newer version. Load the page again to play it.'); then(k.doc); } catch (e) { say(e.message); } };
  const take = (c, doc) => { const d = keepIt(doc, c.id); if (d) set(d); else say('There is no room left on this device'); };
  const row = (c) => { const b = press(el('button.kind', badge(c), el('span', el('b', w(c.name)), c.by ? el('i', `Made by ${c.by}`) : '', el('small', w(c.note)))), () => open(c, (doc) => take(c, doc))); b.style.touchAction = 'pan-y'; return el('div.kline', b, press(el('button.btn', { title: 'Read the rules', style: '--b:44px' }, icon('book')), () => open(c, (doc) => readRules(root, doc, [['Play this', () => take(c, doc), 'play']])))); };
  async function load(from = 0) { const mark = ++turn; if (!from) say('Looking …'); try { const m = await look({ q: find1.value, from }); if (mark !== turn) return; if (!from) clear(list); else list.querySelector('.kmore')?.remove(); list.append(...m.list.map(row)); if (!m.all) say(find1.value.trim() ? 'Nothing like that is in the public list.' : 'Nobody has published a game yet. Yours could be the first.'); else if (from + m.list.length < m.all) list.append(el('div.row.kmore', long('Show more', () => load(from + m.list.length), '', 'down'))); } catch (e) { if (mark === turn) say(e.message); } }
  find1.addEventListener('input', () => { clearTimeout(timer); timer = setTimeout(load, 350); }); find1.addEventListener('pointerdown', (e) => e.stopPropagation()); const box = el('div.col', el('h3', 'From everybody'), long('See what other players have made', () => { clear(box).append(el('h3', 'From everybody'), find1, list); load(); }, '', 'folk')); return box;
}
/** Keeps the type of somebody else on this device, to play or change it later. */
export function keepType(doc) { const same = known(doc), id = find(doc.id) || EXAMPLES.some((d) => d.id === doc.id) ? fresh(doc.id) : doc.id; return same || put({ ...doc, id }); }
/** Is this very type here already? */
export const known = (doc) => playable().some((e) => JSON.stringify({ ...e.doc, id: '' }) === JSON.stringify({ ...doc, id: '' }));
