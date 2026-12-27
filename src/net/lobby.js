// Playing with friends: finds the party, keeps the table where the match is set up, and carries everybody into the match and back.
import { el, press, icon, clear } from '../ui/dom.js';
import { qrPicture } from '../ui/qr.js';
import { me, save } from '../store.js';
import { createNet, findParty, NEAR } from './net.js';
import { goOnline, MEET } from './online.js';
import { REALMS } from '../sim/data.js';
import { createTalk } from './talk.js';

/** open(setup…): starts a match. rest(): the picture behind the menus again. front(): the first page. */
export async function joinParty({ root, menus, open, rest, front, sound, code = '' }) {
  const again = (code = '') => joinParty({ root, menus, open, rest, front, sound, code }), found = tidy(code) ? null : await findParty(), way = found ? { net: createNet(found.base, me), where: address(found), safe: found.safe[0] ? found.safe[0] + '/?party' : '' } : MEET ? await door({ menus, code: tidy(code) }) : null;
  if (!way) { if (!MEET) menus.over('Play with friends', (shut) => el('div.col', { style: { maxWidth: '560px' } }, NEAR ? '' : el('p', { style: { margin: 0 } }, el('b', 'On the website you play alone or make lands. '), 'Friends play together over the network at home:'), ...athome(), menus.long('Look again', () => { shut(); again(); }, '.gold', 'again'), menus.long('Back', shut, '', 'left'))); return null; }
  const { net, where, safe } = way; let room = null, match = null, late = 0, closed = false, asked = false; const talk = createTalk(net, { sound, safe: location.protocol === 'https:' ? '' : safe, note(title, text, more) { menus.over(title, (shut) => el('div.col', { style: { maxWidth: '520px' } }, el('p', { style: { margin: 0 } }, text), more ? menus.long(more.text, () => { shut(); more.act(); }, '.gold', 'ok') : '', menus.long(more ? 'Not now' : 'All right', shut))); } });
  const banner = el('div.banner.oak'); banner.hidden = true; root.append(banner); let lost = false, by = null; const tell = () => { banner.hidden = !(lost || by); clear(banner); if (lost) banner.append(icon('clock'), net.table?.away ? ' The host is gone for the moment. The table waits, or somebody else takes it over…' : ' The connection is gone. Calling again…'); else if (by) banner.append(icon('clock'), ` ${by} has stopped the clock `, menus.long('Go on', () => net.send({ t: 'still', on: false }), '.gold', 'play')); };
  const chat = talk.lobby(), name = el('label.row.name', 'Your name', menus.typed(me.name, (v) => { if (v) { save({ name: v }); net.send({ t: 'seat', set: { name: v } }); } }));
  const act = { set: (p) => net.send({ t: 'set', set: p }), seat(n, p) { const s = room.seats[n]; if (s.me && p.realm) save({ realm: p.realm }); net.send({ t: 'seat', pid: s.pid, set: p }); }, add: () => net.send({ t: 'add' }), drop: (n) => net.send({ t: 'drop', pid: room.seats[n].pid }), start: () => net.send({ t: 'start' }), leave };
  function draw() { if (closed || match || !room) return; const a = document.activeElement; if (a && /INPUT|SELECT/.test(a.tagName) && root.contains(a) && performance.now() - (late || performance.now()) < 5000) { late ||= performance.now(); clearTimeout(draw.t); draw.t = setTimeout(draw, 700); return; } late = 0; for (const s of room.seats) s.mark = !s.ai && !s.me ? talk.mark(s.pid) : ''; menus.table({ heading: 'Play with friends', room, boss: room.boss, act, extra: [name, where, chat], startText: 'Begin', wait: room.seats.find((s) => s.boss)?.name + ' begins the match.' }); }
  function leave() { if (closed) return; closed = true; awake(false); clearTimeout(draw.t); net.close(); plain(); talk.stop(); banner.remove(); match = null; front(); }
  Object.assign(net.on, {
    room(r) { if (!room) { clearTimeout(slow); calm?.(); calm = null; } room = r; talk.sync(r); draw(); }, lost() { lost = true; tell(); }, back() { lost = false; tell(); }, still(m) { by = m.by; tell(); }, news(m) { talk.news(m.text); },
    full(m) { closed = true; net.close(); talk.stop(); banner.remove(); plain(); menus.note('Play with friends', m.why); }, bye(m) { if (closed) return; closed = true; awake(false); net.close(); plain(); talk.stop(); banner.remove(); match = null; front(); if (m.why) menus.note('Play with friends', m.why); },
    async go(m) { clearTimeout(draw.t); awake(true); asked = false; match = {}; talk.out(); const table = () => { if (!match) return; match = null; awake(false); net.forget(); talk.out(); by = null; tell(); rest(); draw(); };
      match = await open({ setup: m.setup, seat: m.seat, link: net.link, talk, leave, again: table, againText: 'Back to the table', clock: () => net.send({ t: 'still', on: true }), over(S) { if (S.over && !asked) { asked = true; net.send({ t: 'over' }); } } }) || match; },
  }); if (net.around) net.around.table = net.around.away = tell;
  // a table whose keeper does not answer yet: often they are only sending the link to somebody else
  let calm = null; const slow = net.table && !net.table.host ? setTimeout(() => { if (!room && !closed) calm = menus.over('Play with friends', () => el('div.col', { style: { maxWidth: '520px' } }, el('p.waits', { style: { margin: 0 } }, `You are at the table ${net.table.code}. Waiting for the host…`), el('p', { style: { margin: 0 } }, 'Perhaps they are sending the link to somebody at this moment. If they do not come back, the table is yours after a while.'), menus.long('Back', () => { calm(); leave(); }, '', 'left'))); }, 1500) : 0; net.open(); return { net, talk, leave, get room() { return room; }, get match() { return match; } };
}

/** A phone that nobody touches for a while turns its screen off, and then the others wait: not during a match. */
let light = null, lit = false; const awake = async (on = lit) => { lit = on; try { if (!on) { light?.release(); light = null; } else if (!document.hidden && navigator.wakeLock && !(light && !light.released)) light = await navigator.wakeLock.request('screen'); } catch { /* the battery is low, or the browser cannot */ } }; document.addEventListener('visibilitychange', () => { if (lit) awake(); });

/** The address for the others, with a code to scan. */
function address(p) {
  const box = el('div.where'), ways = [[p.safe, 'With voice'], [p.plain, 'Without voice']].filter(([l]) => l.length); if (!ways.length) return box; let k = 0;
  const draw = () => { clear(box); const url = ways[k][0][0]; box.append(qrPicture(url + '/?party') || '', el('div', el('small', 'Friends scan this, or open'), el('b', url), el('small', k === 0 && ways[k][0] === p.safe ? 'The browser warns once, because the certificate was made on this computer. Choose to go on (on an iPad: Show Details, then visit).' : 'Opens without any warning, but the microphone stays off.'), ways.length > 1 ? el('div.pick.mini', ways.map(([, t], i) => press(el('button' + (i === k ? '.on' : ''), t), () => { k = i; draw(); }))) : '')); }; draw(); return box;
}

// ── friends anywhere: a table on the internet (online.js) ──
const tidy = (s) => String(s ?? '').toUpperCase().replace(/[^A-Z]/g, '').slice(0, 5), linkTo = (code) => location.origin + location.pathname + (code ? '?party=' + code : ''), plain = () => { if (/[?&]party/.test(location.search)) history.replaceState(null, '', linkTo('')); };
const athome = () => [el('p', { style: { margin: 0 } }, 'One computer opens the party, everybody else joins it from a browser on the same network.'), el('p', { style: { margin: 0 } }, 'On that computer, open the folder of the game and double-click ', el('b', 'Start LAN party'), '. It shows the address for your friends, with a code to scan.')];
const WHY = { none: 'There is no table with this code any more. Ask your friend for a new one, or open a table yourself.', full: 'This table is full.', line: 'The place where friends meet does not answer. Look at your internet connection and try again.', busy: 'That did not work. Try it once more.' };
/** The way in: open a table or join one. Resolves with the line to it, or null when the player goes back. */
function door({ menus, code }) {
  return new Promise((yes) => {
    let gone = false; const done = (v) => { if (!gone) { gone = true; yes(v); } };
    async function go(code) { const shut = menus.over('Play with friends', () => el('div.col', { style: { minWidth: 'min(380px, 76vw)' } }, el('p.waits', { style: { margin: '6px 0' } }, code ? `Looking for the table ${code}…` : 'Opening a table…'), menus.long('Back', () => { shut(); done(null); }, '', 'left'))); try { const net = await goOnline({ who: me, code, realms: Object.keys(REALMS), force: /[?&]relay/.test(location.search) ? 'relay' : '' }); if (gone) { net.close(); return; } shut(); history.replaceState(null, '', linkTo(net.table.code)); done({ net, safe: '', where: invite(net, menus) }); } catch (e) { shut(); if (!gone) ask(WHY[e.why] || WHY.busy); } }
    function ask(why = '') {
      const shut = menus.over('Play with friends', () => { const box = menus.typed('', () => {}, { maxLength: 7, placeholder: 'Code', 'aria-label': 'The code of the table', autocapitalize: 'characters', enterKeyHint: 'go', style: { width: '7em', textTransform: 'uppercase', textAlign: 'center', fontWeight: 700, letterSpacing: '0.12em', fontSize: '22px' } }), join = () => { const c = tidy(box.value); if (c.length === 5) { shut(); go(c); } else box.focus(); }; box.addEventListener('keydown', (e) => { if (e.key === 'Enter') join(); });
        return el('div.col', { style: { width: 'min(520px, 80vw)' } }, why ? el('p', { style: { margin: 0, color: '#8a3018', fontWeight: 700 } }, why) : '', el('label.row', { style: { justifyContent: 'space-between' } }, 'Your name', menus.typed(me.name, (v) => { if (v) save({ name: v }); })), el('p', { style: { margin: '4px 0 0' } }, 'Up to eight friends, wherever they are, each on their own phone, tablet or computer.'), menus.long('Open a table', () => { shut(); go(''); }, '.gold', 'plus'), el('div.row.join', el('span', 'or sit down at a friend’s table'), box, menus.long('Join', join, '', 'ok')), el('details', el('summary', 'All in one house, without the internet?'), ...athome()), menus.long('Back', () => { shut(); done(null); }, '', 'left')); });
    }
    if (code) go(code); else ask();
  });
}
/** What the host sends to the others: the code, the link, and the link as a picture. */
function invite(net, menus) {
  const url = linkTo(net.table.code), b = menus.long('Send the link', async () => { const word = b.lastChild; try { if (navigator.share && matchMedia('(pointer: coarse)').matches) await navigator.share({ title: 'Aetas Imperio', text: `Come and play Aetas Imperio with me. The table is ${net.table.code}.`, url }); else { await navigator.clipboard.writeText(url); word.textContent = 'Copied. Paste it to your friends'; setTimeout(() => { word.textContent = 'Send the link'; }, 3500); } } catch (e) { if (e.name !== 'AbortError') { word.textContent = url; } } }, '', 'rally');
  return el('div.where.net', qrPicture(url) || '', el('div', el('small', 'Friends scan this, open the link, or type the code'), el('b.code', net.table.code), b));
}
