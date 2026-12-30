// Boom and Bust on the screen: the Economy window (how everybody is doing, what is offered and owed, a new offer), the line at the edge that says what is
// due next, and the note of somebody who offers a loan or asks for one. The rules are in src/sim/credit.js. me = -1: somebody who only looks on.
import { el, clear, press, icon } from './dom.js';
import { TEAM_CSS } from '../view/shared.js';
import { TPS } from '../sim/data.js';
import { health, dueOf, interestOf, totalOf, marketRate, STATES, LOAN } from '../sim/credit.js';

const SUMS = [100, 200, 300, 500, 1000, 2000], RATES = [0, 5, 8, 10, 15, 20, 30], TERMS = [1, 2, 4, 6, 8, 12];

export function createLedger({ S, me, g, live, sound }) {
  const looks = me < 0, P = looks ? null : S.players[me]; let box = null, head = null, books = null, papers = null, clocks = [], sign = '', seen = '', to = -1, sum = 1, rate = 3, terms = 2;
  const mmss = (t) => { const s = Math.max(0, Math.ceil(t / TPS)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; }, shut = () => { box?.remove(); box = null; clocks = []; }, tap = (cls, text, f, off = false) => press(el('button.long' + cls, { disabled: off }, text), () => { sound?.ui('tap'); f(); });
  const dot = (p) => el('span.dot', { style: { background: TEAM_CSS[p % 16] } }), who = (p) => (p < 0 ? 'The open market' : el('span', dot(p), p === me ? 'You' : S.players[p].name)), seasons = (n) => (n > 1 ? `${n} seasons` : '1 season'), grade = (p) => el('b.grade.' + p.economy, STATES[p.economy].rating);
  const mine = (o) => looks || o.from === me || o.to === me, asked = (o) => !looks && o.by !== me && (o.from === me || o.to === me);
  function drawBooks() {
    const all = S.players.filter((p) => p.alive).map((p) => ({ p, h: health(S, p.id) })), r = marketRate(S), s = r + '|' + all.map(({ p, h }) => [p.id, p.economy, h.income, h.debt, h.lent, h.due, h.late, h.partners].join()).join('|'); if (s === seen) return; seen = s; const now = P && STATES[P.economy], n = P ? Math.min(3, health(S, me).partners) : 0;
    clear(head); if (P) head.append(el('div.state.' + P.economy, el('b', now.name), el('span', now.note))); head.append(el('p', 'Market interest rate: ', el('b', r === null ? 'no deals yet' : r + ' %'), '. ', n > 1 ? `Free trade with ${n} partners: your market fee is ${n * 25} % lower.` : n ? 'Free trade with one partner: your market fee is 25 % lower.' : looks ? '' : 'Free trade: every realm you have a deal with makes your market fee a quarter lower, up to three. Theirs too.'));
    clear(books).append(el('tr', ['Realm', 'Rating', 'Economy', 'Income', 'Debt', 'Lent out', 'Next payments', 'Partners'].map((h) => el('th', h))), ...all.map(({ p, h }) => el('tr', el('td', who(p.id)), el('td', grade(p)), el('td', { title: STATES[p.economy].note }, STATES[p.economy].name, h.late ? el('small', ` Payments missed: ${h.late}.`) : ''), [h.income, h.debt, h.lent, h.due, h.partners].map((v) => el('td', String(v))))));
  }
  /** A running loan: who owes whom, how much of it is paid back, and when the next payment is due. */
  function loan(l, open) {
    const all = l.owed + interestOf(l, S), owes = l.to === me, first = l.n || l.owed, clock = el('b.due', mmss(l.next - S.tick)); clocks.push([clock, l.next]);
    return el('div.paper.debt' + (owes ? '.owe' : '') + (l.late ? '.late' : ''), el('div.lwhat', el('p', owes ? ['You owe ', who(l.from), ' '] : l.from === me ? [who(l.to), ' owes you '] : [who(l.to), ' owes ', who(l.from), ' '], el('b', `${l.owed} gold`)), el('div.paid', { title: 'Paid back so far' }, el('i', { style: { width: Math.round(100 * Math.min(1, Math.max(0, 1 - l.owed / first))) + '%' } })), el('p.small', el('span', `Next payment ${dueOf(l, S)}, ${l.rate} % interest, ${seasons(l.left)} left.`), l.late ? el('b.missed', ` Payments missed: ${l.late}.`) : '')), clock, owes ? tap('', `Pay off ${all}`, () => g.repay(l.id), !open || P.res[3] < all) : '');
  }
  function drawPapers() {
    const others = S.players.filter((p) => p.alive && p.id !== me), shown = S.offers.filter((o) => mine(o) || o.from < 0 || o.to < 0), open = !looks && P.alive && !S.over, market = !looks && S.ents.some((e) => e.type === 'market' && e.p === me && e.done && e.hp > 0); if (to >= 0 && !others.some((p) => p.id === to)) to = -1; const n = SUMS[sum], gold = P?.res[3] ?? 0;
    const s = [to, sum, rate, terms, open, market, gold >= n, others.length, ...shown.map((o) => [o.id, gold >= o.n]), ...S.loans.filter(mine).map((l) => [l.id, l.owed, l.left, l.late, gold >= l.owed + interestOf(l, S)])].join(); if (s === sign) return; sign = s; clear(papers); clocks = []; const left = (o) => { const c = el('b.due', mmss(o.end - S.tick)); clocks.push([c, o.end]); return c; };
    if (shown.length) papers.append(el('h3', 'Offers')); for (const o of shown) {
      const own = o.by === me, gives = o.by === o.from, other = gives ? o.to : o.from, text = el('b', `${o.n} gold, ${o.rate} % interest, ${seasons(o.terms)}`), all = ` (${totalOf(o.n, o.rate, o.terms, S)} to pay back)`;
      papers.append(el('div.paper.new', own ? el('p', who(other), gives ? ' can borrow from you: ' : ' can lend you: ', text, all) : el('p', who(o.by), gives ? ' offers a loan' : ' wants to borrow', other < 0 ? ' on the open market: ' : ': ', text, all), left(o), looks ? '' : own ? tap('', 'Withdraw', () => g.answer(o.id, false), !open) : [tap('.gold', gives ? 'Borrow' : 'Invest', () => g.answer(o.id, true), !open || (!gives && gold < o.n)), other < 0 ? '' : tap('.nay', 'Refuse', () => g.answer(o.id, false), !open)]));
    }
    const running = S.loans.filter(mine).sort((a, b) => (b.to === me) - (a.to === me) || a.next - b.next); if (running.length) papers.append(el('h3', 'Running loans'), ...running.map((l) => loan(l, open))); else if (!shown.length) papers.append(el('p.lead', 'Nobody owes anybody anything yet.'));
    if (!open || !others.length) return; if (!market) { papers.append(el('p.lead', 'Build a Market to make offers of your own.')); return; }
    const pick = (label, list, at, set, name = String) => el('div.pickrow', el('span', label), el('div.pick.mini', list.map((v, i) => press(el('button' + (i === at ? '.on' : ''), name(v)), () => { sound?.ui('tap'); set(i); drawPapers(); })))), send = (k) => g.offer(k, to, n, RATES[rate], TERMS[terms]), whom = [-1, ...others.map((p) => p.id)];
    papers.append(el('div.offer', el('h3', 'New deal'), pick('With', whom, whom.indexOf(to), (i) => { to = whom[i]; }, (p) => (p < 0 ? 'Open market' : S.players[p].name)), pick('Gold', SUMS, sum, (i) => { sum = i; }), pick('Interest', RATES, rate, (i) => { rate = i; }, (v) => v + ' %'), pick('Seasons', TERMS, terms, (i) => { terms = i; }), el('p', 'The borrower gets ', el('b', String(n)), ' now and pays back ', el('b', String(totalOf(n, RATES[rate], TERMS[terms], S))), ` in all, over ${seasons(TERMS[terms])}.`), el('div.row', tap('.gold', `Lend ${n}`, () => send('lend'), gold < n), tap('', `Borrow ${n}`, () => send('borrow')))));
  }

  // ── at the edge of the land: what is due next, and a tap opens the books ──
  const line = el('div.dues'), badge = el('span.n'); let lined = '?'; line.style.display = 'none'; if (!looks) { line.style.pointerEvents = 'auto'; live.append(line); press(line, () => { sound?.ui('tap'); if (!box) api.open(); }); }
  function drawLine() {
    const pays = S.loans.filter((l) => l.to === me).sort((a, b) => a.next - b.next)[0], gets = S.loans.filter((l) => l.from === me).sort((a, b) => a.next - b.next)[0], on = P.alive && !S.over && !!(pays || gets), waiting = S.offers.filter((o) => o.by !== me && (asked(o) || o.from < 0 || o.to < 0)).length; badge.textContent = waiting || ''; const s = !on ? '' : [P.economy, pays && dueOf(pays, S), pays && mmss(pays.next - S.tick), gets && dueOf(gets, S), gets && mmss(gets.next - S.tick), pays && P.res[3] < dueOf(pays, S)].join();
    if (s === lined) return; lined = s; line.style.display = on ? '' : 'none'; live.classList.toggle('owing', on); if (!on) return; const part = (cls, l, sgn, title) => el('span' + cls, { title }, icon('gold'), el('b', sgn + dueOf(l, S)), el('small', mmss(l.next - S.tick))); clear(line).append(grade(P), pays ? part(P.res[3] < dueOf(pays, S) ? '.pays.short' : '.pays', pays, '−', 'Your next payment') : '', gets ? part('.gets', gets, '+', 'The next payment to you') : '');
  }
  // ── somebody asks: a note that can be answered where it stands ──
  let note = null, noted = 0; const later = new Set(), drop = () => { note?.remove(); note = null; noted = 0; live.classList.remove('bidding'); };
  function drawNote() {
    const all = P.alive && !S.over && !box ? S.offers.filter((o) => asked(o) && !later.has(o.id)) : [], o = all[0]; if (!o) { if (note) drop(); return; } const gives = o.by === o.from, poor = !gives && P.res[3] < o.n, key = o.id + (poor ? 'p' : '') + all.length;
    if (key !== noted) { drop(); noted = key; live.classList.add('bidding'); const B = S.players[o.by]; note = el('div.bid.parch', el('div.head', el('span', dot(o.by), el('b', B.name)), grade(B), press(el('button.btn', { title: 'Later', 'aria-label': 'Later' }, icon('no')), () => { sound?.ui('tap'); later.add(o.id); drawNote(); })), el('p', gives ? 'offers you a loan' : 'asks you for a loan'), el('div.sum', icon('gold'), el('b', String(o.n)), el('span', `${o.rate} % interest, ${seasons(o.terms)}`)), el('p.small', gives ? `You pay back ${totalOf(o.n, o.rate, o.terms, S)} in all.` : `You get back ${totalOf(o.n, o.rate, o.terms, S)} in all.`, poor ? el('b.missed', ' You do not have that much gold.') : ''), el('div.row', tap('.gold', gives ? 'Borrow' : 'Invest', () => g.answer(o.id, true), poor), tap('.nay', 'Refuse', () => g.answer(o.id, false))), all.length > 1 ? el('p.small', `More offers are waiting: ${all.length - 1}`) : '', el('div.bleft', el('i'))); note.style.pointerEvents = 'auto'; for (const t of ['pointerdown', 'wheel']) note.addEventListener(t, (e) => e.stopPropagation()); live.append(note); }
    note.querySelector('.bleft i').style.width = Math.max(0, 100 * (o.end - S.tick) / LOAN.wait).toFixed(1) + '%';
  }
  const api = {
    shut, badge, get shown() { return !!box; }, dispose() { shut(); drop(); line.remove(); },
    open() { if (box) { shut(); return; } sign = seen = ''; head = el('div.lead'); books = el('table.tally'); papers = el('div.papers'); box = el('div.states.ledger.parch', el('div.head', el('h2', 'Economy'), press(el('button.btn', { 'aria-label': 'Close' }, icon('no')), shut)), head, el('div.wide', books), papers, el('p.lead', `Payments fall due every ${S.cal.len[0] / TPS} seconds. An offer stands for ${LOAN.wait / TPS} seconds. Nobody can force a realm to pay, but everybody sees who does not.`)); box.style.pointerEvents = 'auto'; for (const t of ['pointerdown', 'wheel']) box.addEventListener(t, (e) => e.stopPropagation()); live.append(box); api.update(); },
    /** Keeps up with what happens. */
    update() { if (box) { drawBooks(); drawPapers(); for (const [c, end] of clocks) { const t = mmss(end - S.tick); if (c.textContent !== t) c.textContent = t; } } if (!looks) { drawLine(); drawNote(); } },
  };
  return api;
}
