// Playing with friends: finds the party, keeps the table where the match is set up, and carries everybody into the match and back.
import { el, press, icon, clear } from '../ui/dom.js';
import { qrPicture } from '../ui/qr.js';
import { me, save } from '../store.js';
import { createNet, findParty, NEAR } from './net.js';
import { createTalk } from './talk.js';

/** open(setup…): starts a match. rest(): the picture behind the menus again. front(): the first page. */
export async function joinParty({ root, menus, open, rest, front, sound }) {
  const found = await findParty(); if (!found) { menus.over('Play with friends', (shut) => el('div.col', { style: { maxWidth: '560px' } }, NEAR ? '' : el('p', { style: { margin: 0 } }, el('b', 'On the website you play alone or make lands. '), 'Friends play together over the network at home:'), el('p', { style: { margin: 0 } }, 'One computer opens the party, everybody else joins it from a browser on the same network.'), el('p', { style: { margin: 0 } }, 'On that computer, open the folder of the game and double-click ', el('b', 'Start LAN party'), '. It shows the address for your friends, with a code to scan.'), menus.long('Look again', () => { shut(); joinParty({ root, menus, open, rest, front, sound }); }, '.gold', 'again'), menus.long('Back', shut, '', 'left'))); return null; }
  const net = createNet(found.base, me), here = location.origin; let room = null, match = null, late = 0, closed = false, asked = false; const talk = createTalk(net, { sound, safe: location.protocol === 'https:' ? '' : (found.safe[0] ? found.safe[0] + '/?party' : ''), note(title, text, more) { menus.over(title, (shut) => el('div.col', { style: { maxWidth: '520px' } }, el('p', { style: { margin: 0 } }, text), more ? menus.long(more.text, () => { shut(); more.act(); }, '.gold', 'ok') : '', menus.long(more ? 'Not now' : 'All right', shut))); } });
  const banner = el('div.banner.oak'); banner.hidden = true; root.append(banner); let lost = false, by = null; const tell = () => { banner.hidden = !(lost || by); clear(banner); if (lost) banner.append(icon('clock'), ' The connection is gone. Calling again…'); else if (by) banner.append(icon('clock'), ` ${by} has stopped the clock `, menus.long('Go on', () => net.send({ t: 'still', on: false }), '.gold', 'play')); };
  const where = address(found), chat = talk.lobby(), name = el('label.row.name', 'Your name', menus.typed(me.name, (v) => { if (v) { save({ name: v }); net.send({ t: 'seat', set: { name: v } }); } }));
  const act = { set: (p) => net.send({ t: 'set', set: p }), seat(n, p) { const s = room.seats[n]; if (s.me && p.realm) save({ realm: p.realm }); net.send({ t: 'seat', pid: s.pid, set: p }); }, add: () => net.send({ t: 'add' }), drop: (n) => net.send({ t: 'drop', pid: room.seats[n].pid }), start: () => net.send({ t: 'start' }), leave };
  function draw() { if (closed || match || !room) return; const a = document.activeElement; if (a && /INPUT|SELECT/.test(a.tagName) && root.contains(a) && performance.now() - (late || performance.now()) < 5000) { late ||= performance.now(); clearTimeout(draw.t); draw.t = setTimeout(draw, 700); return; } late = 0; for (const s of room.seats) s.mark = !s.ai && !s.me ? talk.mark(s.pid) : ''; menus.table({ heading: 'Play with friends', room, boss: room.boss, act, extra: [name, where, chat], startText: 'Begin', wait: room.seats.find((s) => s.boss)?.name + ' begins the match.' }); }
  function leave() { if (closed) return; closed = true; clearTimeout(draw.t); net.close(); talk.stop(); banner.remove(); removeEventListener('pagehide', bye); match = null; front(); } const bye = () => net.send({ t: 'quit' }); void bye;
  Object.assign(net.on, {
    room(r) { room = r; talk.sync(r); draw(); }, lost() { lost = true; tell(); }, back() { lost = false; tell(); }, still(m) { by = m.by; tell(); }, news(m) { talk.news(m.text); },
    full(m) { closed = true; talk.stop(); banner.remove(); menus.note('Play with friends', m.why); }, bye(m) { if (closed) return; closed = true; talk.stop(); banner.remove(); match = null; front(); if (m.why) menus.note('Play with friends', m.why); },
    async go(m) { clearTimeout(draw.t); asked = false; match = {}; talk.out(); const table = () => { if (!match) return; match = null; net.forget(); talk.out(); by = null; tell(); rest(); draw(); };
      match = await open({ setup: m.setup, seat: m.seat, link: net.link, talk, leave, again: table, againText: 'Back to the table', clock: () => net.send({ t: 'still', on: true }), over(S) { if (S.over && !asked) { asked = true; net.send({ t: 'over' }); } } }) || match; },
  }); net.open(); return { net, talk, leave, get room() { return room; }, get match() { return match; } };
}

/** The address for the others, with a code to scan. */
function address(p) {
  const box = el('div.where'), ways = [[p.safe, 'With voice'], [p.plain, 'Without voice']].filter(([l]) => l.length); if (!ways.length) return box; let k = 0;
  const draw = () => { clear(box); const url = ways[k][0][0]; box.append(qrPicture(url + '/?party') || '', el('div', el('small', 'Friends scan this, or open'), el('b', url), el('small', k === 0 && ways[k][0] === p.safe ? 'The browser warns once, because the certificate was made on this computer. Choose to go on (on an iPad: Show Details, then visit).' : 'Opens without any warning, but the microphone stays off.'), ways.length > 1 ? el('div.pick.mini', ways.map(([, t], i) => press(el('button' + (i === k ? '.on' : ''), t), () => { k = i; draw(); }))) : '')); }; draw(); return box;
}
