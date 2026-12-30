// The recorded matches: those on this device, to watch them again, to keep the good ones, and to hand them to somebody as a file; and those of everybody, which
// lie at the meeting place for five days, or for good when whoever runs it has given them a star.
import './reel.css';
import { el, clear, press, icon } from './dom.js';
import { TEAM_CSS } from '../view/shared.js';
import { MAPS } from '../sim/map.js';
import { MODES } from '../sim/modes.js';
import { TPS } from '../sim/data.js';
import { wordsOf } from '../sim/own.js';
import { tongue } from './tongue.js';
import { me, save } from '../store.js';
import { shelf, take, lay, tidy, left, DAY } from '../net/shelf.js';
import { THERE, look, fetchFilm } from '../net/gallery.js';
import { toFile, fromFile } from '../net/tape.js';

const long = (turns) => { const m = Math.round(turns * 2 / TPS / 60); return m < 60 ? `${Math.max(1, m)} min` : `${Math.floor(m / 60)} h ${m % 60} min`; }, when = (at) => new Date(at).toLocaleString(tongue(), { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }), heavy = (n) => (n > 1e6 ? (n / 1e6).toFixed(1) + ' MB' : Math.max(1, Math.round(n / 1e3)) + ' KB');
const nameOf = (s) => [s.land ? 'Their own land' : MAPS[s.map]?.name, s.own ? wordsOf(s.own.name, tongue()) : MODES[s.mode]?.name].filter(Boolean).join(' · ');
/** Hands a file to whoever sits there. */
function give(blob, name) { const a = el('a', { href: URL.createObjectURL(blob), download: name }); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); }

/** So long it still stays. */
const stays = (ms) => { if (!(ms < Infinity)) return 'stays for good'; const n = Math.max(1, Math.ceil(ms / DAY)); return n === 1 ? 'goes within a day' : `stays ${n} more days`; };

/** over: opens a sheet (menu.js). play(id): shows a recording. rules: the version of the game that is running. can(rules): is the version there with which this one was made? */
export function createTapes({ over, sound = null, play, rules, can = async () => false }) {
  let tab = 'mine'; const tap = (e, f) => press(e, () => { sound?.ui('tap'); f(); }), btn = (cls, ic, label, f) => tap(el('button.btn' + cls, { title: label, 'aria-label': label }, icon(ic)), f), text = (cls, ic, word, f) => tap(el('button.long' + cls, icon(ic), word), f);
  /** One line of the list. */
  const line = ({ who, won, what, facts, old, deeds, star = false }) => el('div.fone' + (old ? '.r-old' : ''), el('div', el('div.fwho', star ? icon('star') : '', who.map((p, i) => el('span' + (won != null && won === p.team ? '.r-won' : ''), el('span.dot', { style: { background: TEAM_CSS[i % 16] } }), p.name))), el('small', what), el('br'), el('small', facts.join(' · ')), old ? [el('br'), el('small', 'Made with an older version of the game, which is not there any more.')] : ''), el('div.fdeeds', deeds));
  function open() {
    over('Recorded matches', (shut) => {
      const list = el('div'), about = el('p'), note = el('p'), pick = el('input', { type: 'file', accept: '.aetas,application/octet-stream', hidden: true }), tabs = el('div.pick.mini.many'), box = el('div.films', THERE ? tabs : '', about, note, list, pick, el('div.row.ffoot', el('div.row', text('', 'getin', 'Open a file', () => pick.click()), text(me.tapes === false ? '' : '.on', 'film', me.tapes === false ? 'Recording is off' : 'Recording is on', toggle)), text('.gold', 'ok', 'Done', shut)));
      const say = (t) => { note.textContent = t; note.hidden = !t; }; say(''); function toggle() { save({ tapes: me.tapes === false }); shut(); open(); } let turn = 0;
      pick.onchange = async () => { const f = pick.files[0]; pick.value = ''; if (!f) return; try { await lay(await fromFile(f)); say(''); go('mine'); } catch (e) { console.warn(e); say('This file holds no recording of a match, or it is damaged.'); } };
      /** Asks once more on the same button. */ const sure = (b, f) => { if (b.classList.contains('warn')) { f(); return; } b.classList.add('warn'); b.title = 'Press again to delete it'; say('Press again to delete it for good.'); setTimeout(() => { b.classList.remove('warn'); say(''); }, 4000); };
      function go(t) { tab = t; const k = ++turn; clear(tabs).append(...[['mine', 'On this device'], ['all', 'From everybody'], ['star', 'With a star']].map(([id, w]) => tap(el('button' + (id === tab ? '.on' : ''), w), () => { say(''); go(id); }))); about.textContent = tab === 'mine' ? 'Every match you play is recorded on this device: watch it again from every side, with what everybody saw and where their pointer was. It stays for five days, with a star for good.' : tab === 'all' ? 'Every match that is played on the internet stays here for five days, so that anybody can watch it.' : 'These matches were good enough to keep. They stay for good.'; if (tab === 'mine') draw(k); else { clear(list).append(el('p.waits', 'Looking for recordings…')); far(k); } }
      async function draw(k = turn) {
        let l; try { l = (await shelf.heads()).filter((h) => !h.lent && left(h) > 0); } catch { if (k === turn) clear(list).append(el('p', 'This browser keeps no recordings.')); return; } if (k !== turn) return; if (!l.length) { clear(list).append(el('p', 'There is none yet. The next match you play will be here.')); return; }
        const lines = await Promise.all(l.map(async (h) => {
          const there = h.rules === rules || await can(h.rules), star = btn(h.star ? '.on' : '', 'star', h.star ? 'It stays for good' : 'Keep it for good', async () => { h.star = !h.star; await shelf.put(h); draw(); }), bin = btn('', 'bin', 'Delete', () => sure(bin, async () => { await shelf.drop(h.id); draw(); })), file = btn('', 'getout', 'Save it as a file', async () => { const t = await take(h.id); if (t) give(await toFile(t), `aetas-${new Date(h.at).toISOString().slice(0, 10)}-${h.setup.map}.aetas`); });
          return line({ who: h.players, won: h.over?.team, what: nameOf(h.setup), facts: [when(h.at), long(h.turns), h.done ? heavy(h.size) : 'not finished', stays(left(h))], old: !there, deeds: [star, file, bin, there ? text('.gold', 'play', 'Watch', () => { shut(); play(h.id); }) : ''] });
        })); if (k === turn) clear(list).append(...lines);
      }
      /** Those of everybody. from: how many are in the list already. */
      async function far(k, from = 0) {
        let m; try { m = await look({ star: tab === 'star', from }); } catch (e) { if (k === turn) { if (!from) clear(list); say(e.message); } return; } if (k !== turn) return; const lines = await Promise.all(m.list.map(async (c) => {
          const there = c.rules === rules || await can(c.rules), b = there ? text('.gold', 'play', 'Watch', async () => { b.disabled = true; b.lastChild.textContent = 'One moment…'; try { const h = await fetchFilm(c.id); if (k !== turn || !box.isConnected) return; shut(); play(h.id); } catch (e) { console.warn(e); say(e.why ? e.message : 'This recording is damaged.'); b.disabled = false; b.lastChild.textContent = 'Watch'; } }) : '';
          return line({ who: c.seats, won: c.won, what: nameOf({ map: c.map, mode: c.mode, land: c.land, own: c.own ? { name: c.own } : null }), facts: [when(c.at), long(c.secs * TPS / 2), stays(c.star ? Infinity : c.left)], old: !there, star: c.star, deeds: b });
        })); if (k !== turn) return; if (!from) clear(list); if (!m.all) list.append(el('p', tab === 'star' ? 'None has a star yet.' : 'There is none at the moment. The next match with friends on the internet will be here.')); list.append(...lines);
        if (m.list.length && from + m.list.length < m.all) { const b = text('', 'down', 'Show more', () => { b.remove(); far(k, from + m.list.length); }); list.append(b); }
      }
      tidy().catch(() => {}).then(() => go(THERE ? tab : 'mine')); return box;
    });
  }
  return { open };
}
