// The screen of a spectator: who plays and how they are doing, the map, and talking. No orders. On a phone it uses the same bars as the
// screen of a player: at the sides while the phone lies, at the top and bottom while it stands.
import { createDress } from './ages.js';
import { el, clear, press, icon } from './dom.js';
import { TEAM, TEAM_CSS } from '../view/shared.js';
import { lookOf } from '../view/troops.js';
import { UNITS, BUILDINGS, CHARTERS, RES, TPS, TECHS } from '../sim/data.js';
import { stat, soldier, score, BLESSED } from '../sim/sim.js';
import { yearAt } from '../sim/modes.js';
import { lineName, NUKES } from '../sim/state.js';
import { TECH_ICON, nameOf, doing } from './words.js';
import { seasonRing, seasonsOf, createChart, peaceText } from './parts.js';
import { tagOf } from './afk.js';
import { K } from '../sim/map.js';
import { me, save } from '../store.js';
import { createTidings } from './tidings.js';
import { createHelm } from './helm.js';
import { createChimes } from './chime.js';
import { createTags } from './tags.js';
import { createLedger } from './ledger.js';
import { createOwnPlay } from './ownplay.js';
import { STATES, health } from '../sim/credit.js';

const LOOKS = { [K.TREE]: ['Trees', 'wood'], [K.BERRY]: ['Forage bushes', 'food'], [K.STONE]: ['Stone', 'stone'], [K.SILVER]: ['Gold', 'gold'], [K.MEAT]: ['Meat', 'food'], [K.FISH]: ['Fish', 'food'] }, ROMAN = ['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII'], mmss = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`, short = (v) => (v >= 1e4 ? Math.floor(v / 1e3) + 'k' : String(Math.floor(v)));

/** side: a player who has fallen while friends of theirs still fight: they see and learn only what that side does. */
export function createWatch({ root, S, view, g, pictures, sound, link = {}, side = -1 }) {
  const live = el('div.hud.looking'); root.append(live); live.style.cssText = 'position:absolute;inset:0;pointer-events:none'; const dress = createDress(live), put = (e) => { e.style.pointerEvents ||= 'auto'; live.append(e); return e; }, tag = (b, t) => { b.append(el('span.tag', t)); return b; };
  const click = (e, f, hold) => press(e, (v) => { sound?.ui('tap'); f(v); }, hold), btn = (cls, ic, label, f) => click(el('button.btn' + cls, { title: label, 'aria-label': label }, icon(ic)), f), nm = (p) => S.players[p]?.name || 'Somebody', css = (p) => TEAM_CSS[p % 16];
  const small = matchMedia('(max-width: 600px) and (orientation: portrait), (max-height: 500px) and (orientation: landscape)'), stands = matchMedia('(orientation: portrait)'), rails = [put(el('div.rail.a')), put(el('div.rail.b'))]; let phone = false, mapOpen = false, shown = true, lens = -1;

  // ── the year, news, corner buttons ──
  const { ring, turn } = seasonRing(S), sName = el('b', 'Spring'), sNote = el('small', ''), fate = el('div.fated'), dial = put(el('div.dial.oak', ring, el('div', sName, sNote))), news = put(el('div.news')), top = put(el('div.top'));
  fate.style.display = 'none'; news.before(fate); if (g.talk) g.talk.buttons(top, btn, live, null); const talks = [...top.children]; if (g.talk) { tag(talks[0], 'Voice'); tag(talks[1], 'Talk'); }
  const ledger = S.rule.credit ? createLedger({ S, me: -1, g, live, sound }) : null; if (ledger) talks.push(tag(btn('', 'gold', 'Economy: loans, debts and free trade', () => ledger.open()), 'Economy'));
  const listB = tag(btn('', 'trophy', 'The players', () => showList(!shown)), 'Players'), menuB = tag(btn('', 'menu', 'Menu', () => g.menu()), 'Menu'), compass = btn('.compass', 'compass', 'Turn the view back ( twist with two fingers, or Alt + wheel )', () => g.eye.straight()); compass.style.display = 'none';
  // whoever runs the place gets one button more (helm.js), and a line that tells what the next tap does
  const helm = createHelm({ S, g, link, css, sound, close: () => steer(false) }), godB = tag(btn('.gold', 'scales', 'Help, strike, settle', () => steer(!helm.isOpen)), 'Arbiter'), aim = put(el('div.place.oak')), aimT = el('h3'), aimP = el('p'); godB.style.display = aim.style.display = 'none'; aim.append(btn('.nay', 'no', 'Leave it', () => { g.mode = null; }), el('div', aimT, aimP)); put(helm.box); let aimed = '';
  function steer(on) { helm.open(on); godB.classList.toggle('on', on); if (on && phone) { showList(false); showMap(false); } }
  function drawAim() { const m = g.mode || ''; if (m === aimed) return; aimed = m; aim.style.display = m ? '' : 'none'; if (m && phone) steer(false); aimT.textContent = m === 'skynuke' ? 'Nuke from the sky' : 'Thermobaric bomb'; aimP.textContent = m === 'skynuke' ? 'Tap anywhere on the land. Five seconds later it comes down there, on friend and foe.' : 'Tap anywhere on the land. It falls at once, on friend and foe.'; }
  function say(text, { bad = false, good = false, at = null, ms = 6000, ic = null, p = -1, big = false } = {}) { for (const o of [...news.children]) if (o.said === text) o.remove(); const m = el('div' + (bad ? '.bad' : good ? '.good' : ''), p >= 0 ? el('span.dot', { style: { background: css(p) } }) : '', ic ? icon(ic) : '', ' ' + text, at ? icon('right', 'go') : ''); m.said = text; m.big = big; if (at) m.title = 'Go there ( space )'; if (at) { press(m, () => g.eye.glide(at.x, at.y)); g.lastNews = at; } news.append(m); while (news.children.length > (phone ? 2 : 4)) ([...news.children].slice(0, -1).find((o) => !o.big) || news.firstChild).remove(); setTimeout(() => m.remove(), ms); }

  // ── the map ──
  const map = createChart({ S, view, done: () => { if (phone) showMap(false); } }), frame = put(el('div.map', map.chart)), tiny = el('canvas', { width: 72, height: 72 }), mapB = tag(click(el('button.btn.mapb', { title: 'Map', 'aria-label': 'Map' }, el('span.tiny', tiny)), () => showMap(!mapOpen)), 'Map'); frame.style.pointerEvents = 'none';
  function showMap(on) { mapOpen = on; frame.classList.toggle('open', on); live.classList.toggle('mapping', on); mapB.classList.toggle('on', on); if (on) { mapClock = 1; if (phone) { showList(false); steer(false); } } }

  // ── the players: how they are doing, and a look through their eyes ──
  const list = put(el('div.folks.oak')), rows = new Map(), all = click(el('button.eyes', icon('eye'), el('span', 'See everything')), () => through(-1));
  const cell = (ic, title) => { const b = el('b', ''); return [el('span', { title }, icon(ic), b), b]; };
  { list.append(el('div.headline', el('b', 'Watching'), all)); const sides = new Map(); for (const p of S.players) (sides.get(p.team) || sides.set(p.team, []).get(p.team)).push(p); const many = [...sides.values()].some((l) => l.length > 1); let k = 0;
    for (const l of sides.values()) { if (many) list.append(el('div.side-of', 'Side ' + ++k)); for (const p of l) { const age = el('i.age', ''), [folkE, folk] = cell('folk', 'People and room for them'), [menE, men] = cell('sword', 'Soldiers'), [topE, points] = cell('trophy', 'Score'), goods = RES.map((r) => cell(r, r[0].toUpperCase() + r.slice(1))), mark = el('i.byname'), rated = el('b.grade'), owed = el('small.owes', { title: 'Debt' }), name = el('b.nm', p.name, mark), row = click(el('button.one', { title: 'See with their eyes' }, el('span.dot', { style: { background: css(p.id) } }), name, age, el('span.nums', topE, folkE, menE, S.rule.credit ? el('span.credit', rated, owed) : ''), el('span.nums.goods', goods.map(([e]) => e))), () => { if (side < 0) through(lens === p.id ? -1 : p.id); else if (p.team === side) visit(p.id); if (phone) showList(false); }); if (side >= 0 && p.team !== side) row.classList.add('veiled'); list.append(row); rows.set(p.id, { p, rated, owed, mark, row, age, folk, men, points, goods: goods.map(([, b]) => b) }); } } }
  /** p: whose eyes to see with, or -1 for everything. */
  const visit = (p) => { const h = S.ents.find((e) => e.p === p && e.type === 'hall' && e.hp > 0) || S.ents.find((e) => e.p === p && e.hp > 0); if (h) g.eye.glide(h.x, h.y + 1); };
  function through(p) { if (side >= 0) { all.style.display = 'none'; return; } lens = p; view.through(p); /* a recording shows what they saw themselves (replay.js) */ const taken = g.reel?.follow(p); all.classList.toggle('on', p < 0); for (const [i, r] of rows) r.row.classList.toggle('on', i === p); if (p >= 0 && !taken) visit(p); mapClock = 1; }
  function showList(on) { shown = on; list.style.display = on ? '' : 'none'; listB.classList.toggle('on', on); if (on && mapOpen) showMap(false); if (on && phone) steer(false); }
  function count() { const men = new Map(); for (const e of S.ents) if (e.unit && e.p >= 0 && e.hp > 0 && soldier(e)) men.set(e.p, (men.get(e.p) || 0) + 1); for (const { p, rated, owed, mark, row, age, folk, men: m, points, goods } of rows.values()) { row.classList.toggle('gone', !p.alive); if (S.rule.credit) { rated.className = ['grade', p.economy].join(' '); rated.textContent = STATES[p.economy].rating; rated.title = STATES[p.economy].name; const { debt } = health(S, p.id); owed.textContent = debt ? `−${short(debt)}` : ''; rated.style.display = owed.style.display = p.alive ? '' : 'none'; } const tag = tagOf(p); if (mark.dataset.tag !== tag) { mark.dataset.tag = tag; mark.textContent = tag; mark.style.display = tag ? '' : 'none'; mark.classList.toggle('off', !!p.afk); } age.textContent = p.alive ? ROMAN[p.charter] : 'out'; age.title = p.alive ? CHARTERS[p.charter].name + (p.charter > 4 && p.line ? ', ' + lineName(p.line, p.charter) : '') : 'This realm has fallen'; folk.textContent = `${p.pop}/${p.cap}`; m.textContent = men.get(p.id) || 0; points.textContent = score(S, p.id); goods.forEach((b, i) => { b.textContent = short(p.res[i]); }); } }

  // ── what was tapped ──
  const who = put(el('div.who.oak')); who.style.display = 'none'; let sign = '', tick = null;
  const name = (id, p) => (UNITS[id] || BUILDINGS[id] ? nameOf(S, p, id) : id), pic = (type, p, id = 0) => (UNITS[type] ? pictures.unit(type, p < 0 ? null : TEAM[p % 16], p < 0 ? type : lookOf(type, stat(S, p, type).tier, S.players[p].charter, id)) : pictures.house(type, S.players[p].realm, S.players[p].hue ?? p, S.players[p].charter, S.players[p].line)), face = (type, p, id = 0) => { const im = el('img', { alt: '', draggable: false }); pic(type, p, id).then((u) => { if (u) im.src = u; }); return el('div.face', im); };
  function drawWho() {
    const e = g.sel()[0], n = g.node, s = e ? `${e.id}/${e.p}/${e.done ? 1 : 0}/${S.players[e.p]?.charter}/${(!e.unit && e.queue ? e.queue : []).map((q) => q.type || q.tech || q.nuke).join()}` : n != null && S.nodeK[n] ? 'n' + n : ''; if (s !== sign) {
      sign = s; tick = null; clear(who); who.style.display = s ? '' : 'none'; if (!s) return; const shut = click(el('button.btn.shut', { 'aria-label': 'Let go' }, icon('no')), () => g.select([])), line = el('p');
      if (!e) { const [title, what] = LOOKS[S.nodeK[n]] || LOOKS[K.TREE]; who.append(el('div.face.good', icon(what)), el('div', el('h3', title), line), shut); tick = () => { line.textContent = `${Math.ceil(S.nodeA[n])} ${what} left`; }; tick(); return; }
      const f = face(e.type, e.p, e.id), hp = el('i'), box = el('div', el('h3', name(e.type, e.p) + (e.p < 0 ? '' : ' of ' + nm(e.p))), line); f.append(hp); who.append(f, box, shut); let bar = null; if (!e.unit && (!e.done || e.queue?.length)) { bar = el('i'); if (e.done) box.append(el('div.queue', e.queue.slice(0, 6).map((q) => (q.type ? face(q.type, e.p) : el('div.face', { style: { display: 'grid', placeItems: 'center', fontSize: '1.5em' }, title: q.nuke ? NUKES[q.nuke].name : q.tech === 'charter' ? CHARTERS[S.players[e.p].charter + 1]?.name : TECHS[q.tech]?.name }, icon(q.nuke ? 'nuke' : TECH_ICON[q.tech] || 'star')))))); box.append(el('div.bar', bar)); }
      tick = () => { const full = stat(S, e.p, e.type).hp; hp.style.setProperty('--f', Math.max(0, Math.min(1, e.hp / full)).toFixed(3)); line.textContent = `${Math.max(0, Math.ceil(e.hp))} / ${full}` + (e.unit && e.cls !== 'beast' && doing(e) ? '  ·  ' + doing(e) : !e.unit && !e.done ? '  ·  Being built' : e.guests?.length ? `  ·  ${e.guests.length} inside` : ''); if (bar) bar.style.width = (e.done ? 1 - (e.queue[0]?.left ?? 0) / (e.queue[0]?.all ?? 1) : e.progress) * 100 + '%'; };
    } tick?.();
  }

  // ── what happens ──
  // All of it, only what nobody should miss, or nothing; and the view may go along by itself while nobody touches the land.
  const hear = createTidings(S); let touched = -1e9, went = -1e9; const level = () => (['big', 'none'].includes(me.alerts) ? me.alerts : 'all');
  const chimes = createChimes({ S, view, g, live, pings: map.pings, sound }), tags = createTags({ S, view, live });
  const kind = S.own && !S.tale ? createOwnPlay({ S, me: -1, g, view, live, put, say, sound, rules: () => g.rules() }) : null;
  function told(events) {
    if (kind) for (const e of events) if (e.k === 'own' && (level() === 'all' || (level() === 'big' && ['say', 'come'].includes(e.w)))) kind.told(e);
    for (const e of events) if (e.k === 'chime' && (side < 0 || e.all || S.players[e.p].team === side)) { chimes.add(e); say(e.all ? `${nm(e.p)} marks a place for everybody` : `${nm(e.p)} marks a place for their allies`, { at: { x: e.x, y: e.y }, ic: 'chime', p: e.p }); }
    for (const m of hear(events)) {
      if (side >= 0 && m.at && S.players[m.p]?.team !== side && !view.seen(m.at.x, m.at.y)) continue; /* news from where nobody of the side is */
      if (m.at && m.act) { map.pings.push({ ...m.at, at: performance.now(), c: m.p >= 0 ? css(m.p) : '#ffe08a' }); if (me.follow && !g.reel?.following) { const t = performance.now(); if (t - touched > 5000 && t - went > (m.big ? 4000 : 9000)) { went = t; g.eye.glide(m.at.x, m.at.y); } } }
      if (level() === 'none' || (level() === 'big' && !m.big)) continue; say(m.text, m); if (m.ui) sound?.ui(m.ui);
    }
  }
  const alerts = el('div.alerts'), LEVELS = { all: 'All', big: 'Important', none: 'None' }; function drawAlerts() {
    clear(alerts).append(el('span', icon('bell'), 'Alerts'), el('div.pick.mini', Object.entries(LEVELS).map(([k, t]) => click(el('button' + (k === level() ? '.on' : ''), { 'aria-pressed': String(k === level()) }, t), () => { save({ alerts: k }); drawAlerts(); }))), click(el('button.eyes' + (me.follow ? '.on' : ''), { title: 'The view goes to battles by itself, until you touch the land', 'aria-pressed': String(!!me.follow) }, icon('sword'), el('span', 'Follow the action')), () => { save({ follow: !me.follow }); went = touched = -1e9; drawAlerts(); }));
  } list.append(alerts); drawAlerts();
  let clock = 0, mapClock = 1, listClock = 1;
  function update(dt) {
    chimes.update(); tags.update(dt); kind?.names(); clock += dt; mapClock += dt; listClock += dt; if (mapClock > 0.2) { mapClock = 0; map.draw(phone ? tiny : null); } if (clock < 0.12) return; clock = 0; kind?.update(); if (link.god) { if (godB.style.display) { godB.style.display = ''; steer(true); } helm.draw(); } drawAim(); { let far = null; for (const p of S.players) if (p.alive && (!far || p.charter > far.charter)) far = p; if (far) dress.wear(far.charter, far.line); } /* who watches sees the look of whoever is furthest */ if (listClock > 0.5 && shown) { listClock = 0; count(); } drawWho(); ledger?.update();
    const s = Math.floor(yearAt(S.cal, S.tick)), left = S.cal.from[s] + S.cal.len[s] - S.tick % S.cal.year; turn(); sName.textContent = seasonsOf(S)[s]; sNote.textContent = phone ? mmss(left / TPS) : `Year ${S.year} · ${mmss(S.tick / TPS)} played`; const end = ending(); fate.style.display = end ? '' : 'none'; if (end) fate.textContent = end; const twist = g.eye.turned; compass.style.display = Math.abs(twist) > 0.03 ? '' : 'none'; compass.firstChild.style.transform = `rotate(${twist}rad)`;
  }
  /** A Wonder, the relics or the Long Fire: who wins when nobody does anything, and when. */
  function ending() {
    const side = (t) => S.players.filter((q) => q.team === t).map((q) => q.name).join(' + '), w = S.ents.filter((e) => e.type === 'beacon' && e.done && e.hp > 0).sort((a, b) => a.lit - b.lit)[0], last = S.players.filter((q) => q.alive && q.last).sort((a, b) => a.last.left - b.last.left)[0]; if (S.over) return ''; if (last) return `${nm(last.id)} falls in ${mmss(last.last.left)}`; if (w) return `Wonder of ${nm(w.p)}: ${mmss(Math.max(0, S.cal.year - (S.tick - w.lit)) / TPS)}`; if (S.blessed) return `Relics of ${side(S.blessed.team)}: ${mmss(Math.max(0, S.cal.year * BLESSED - (S.tick - S.blessed.at)) / TPS)}`;
    if (S.rule.hold) { const [t, v] = Object.entries(S.hold).sort((a, b) => b[1] - a[1])[0] || []; if (v) return `The fire of ${side(+t)}: ${mmss(Math.max(0, S.rule.hold - v))}`; } return S.truce ? peaceText(S) : '';
  }
  /** Puts every button where this screen wants it. */
  function arrange() {
    phone = small.matches; const high = stands.matches; live.classList.toggle('phone', phone); live.classList.toggle('stands', phone && high); live.classList.toggle('lies', phone && !high); const [a, b] = rails; for (const r of rails) for (const i of r.querySelectorAll('.gap')) i.remove(); showMap(false); showList(!phone); if (phone) steer(false);
    if (!phone) { rails[0].after(dial); top.append(compass, godB, ...talks, listB, menuB); } else { a.append(...(high ? [dial, godB, el('i.gap'), menuB] : [dial, godB, el('i.gap'), listB])); b.append(...(high ? [listB, mapB, ...talks] : [menuB, ...talks, el('i.gap'), mapB])); live.append(compass); }
  }
  const world = document.getElementById('world'), touchLand = () => { touched = performance.now(); if (!phone) return; if (mapOpen) showMap(false); if (shown) showList(false); if (helm.isOpen) steer(false); }; world?.addEventListener('pointerdown', touchLand); world?.addEventListener('wheel', touchLand, { passive: true }); small.addEventListener('change', arrange); stands.addEventListener('change', arrange); arrange(); through(-1); count();
  return {
    update, told, say, through, chimes, el: live, /** What this player saw is in the recording. */ traced(p) { const r = rows.get(p)?.row; if (r && !r.classList.contains('traced')) { r.classList.add('traced'); r.querySelector('.nm').append(icon('eye')); r.title = 'See what they saw'; } }, get lens() { return lens; },
    /** Number keys look through a player's eyes, 0 or E sees everything, Tab opens the list. */
    key(e) { const k = e.key.toLowerCase(), n = +e.key; if (k === '0' || k === 'e') { through(-1); return true; } if (n >= 1 && n <= S.players.length) { through(lens === n - 1 ? -1 : n - 1); return true; } if (e.key === 'Tab') { showList(!shown); return true; } if (k === 'm' && phone) { showMap(!mapOpen); return true; } return false; },
    dispose() { kind?.end(); dress.end(); live.remove(); small.removeEventListener('change', arrange); stands.removeEventListener('change', arrange); world?.removeEventListener('pointerdown', touchLand); world?.removeEventListener('wheel', touchLand); },
  };
}
