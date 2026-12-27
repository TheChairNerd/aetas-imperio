// The screen of a spectator: who plays and how they are doing, the map, and talking. No orders. On a phone it uses the same bars as the
// screen of a player: at the sides while the phone lies, at the top and bottom while it stands.
import { el, clear, press, icon } from './dom.js';
import { TEAM, TEAM_CSS } from '../view/shared.js';
import { lookOf } from '../view/troops.js';
import { UNITS, BUILDINGS, CHARTERS, SEASONS, RES, TPS, TECHS } from '../sim/data.js';
import { stat, soldier, score } from '../sim/sim.js';
import { yearAt } from '../sim/modes.js';
import { lineName, NUKES } from '../sim/state.js';
import { TECH_ICON, nameOf, doing } from './words.js';
import { seasonRing, createChart } from './parts.js';
import { K } from '../sim/map.js';

const LOOKS = { [K.TREE]: ['Trees', 'wood'], [K.BERRY]: ['Forage bushes', 'food'], [K.STONE]: ['Stone', 'stone'], [K.SILVER]: ['Gold', 'gold'], [K.MEAT]: ['Meat', 'food'], [K.FISH]: ['Fish', 'food'] }, ROMAN = ['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII'], mmss = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`, short = (v) => (v >= 1e4 ? Math.floor(v / 1e3) + 'k' : String(Math.floor(v)));

export function createWatch({ root, S, view, g, pictures, sound }) {
  const live = el('div.hud.looking'); root.append(live); live.style.cssText = 'position:absolute;inset:0;pointer-events:none'; const put = (e) => { e.style.pointerEvents ||= 'auto'; live.append(e); return e; }, tag = (b, t) => { b.append(el('span.tag', t)); return b; };
  const click = (e, f, hold) => press(e, (v) => { sound?.ui('tap'); f(v); }, hold), btn = (cls, ic, label, f) => click(el('button.btn' + cls, { title: label, 'aria-label': label }, icon(ic)), f), nm = (p) => S.players[p]?.name || 'Somebody', css = (p) => TEAM_CSS[p % 8];
  const small = matchMedia('(max-width: 600px) and (orientation: portrait), (max-height: 500px) and (orientation: landscape)'), stands = matchMedia('(orientation: portrait)'), rails = [put(el('div.rail.a')), put(el('div.rail.b'))]; let phone = false, mapOpen = false, shown = true, lens = -1;

  // ── the year, news, corner buttons ──
  const { ring, turn } = seasonRing(S), sName = el('b', 'Spring'), sNote = el('small', ''), dial = put(el('div.dial.oak', ring, el('div', sName, sNote))), news = put(el('div.news')), top = put(el('div.top'));
  if (g.talk) g.talk.buttons(top, btn, live, null); const talks = [...top.children]; if (g.talk) { tag(talks[0], 'Voice'); tag(talks[1], 'Talk'); }
  const listB = tag(btn('', 'trophy', 'The players', () => showList(!shown)), 'Players'), menuB = tag(btn('', 'menu', 'Menu', () => g.menu()), 'Menu'), compass = btn('.compass', 'compass', 'Turn the view back ( twist with two fingers, or Alt + wheel )', () => g.eye.straight()); compass.style.display = 'none';
  function say(text, { bad = false, good = false, at = null, ms = 6000, ic = null, p = -1 } = {}) { for (const o of [...news.children]) if (o.textContent.trim() === text) o.remove(); const m = el('div' + (bad ? '.bad' : good ? '.good' : ''), p >= 0 ? el('span.dot', { style: { background: css(p) } }) : '', ic ? icon(ic) : '', ' ' + text); if (at) { press(m, () => g.eye.glide(at.x, at.y)); map.pings.push({ ...at, at: performance.now(), c: '#ffe08a' }); g.lastNews = at; } news.append(m); while (news.children.length > (phone ? 2 : 4)) news.firstChild.remove(); setTimeout(() => m.remove(), ms); }

  // ── the map ──
  const map = createChart({ S, view, done: () => { if (phone) showMap(false); } }), frame = put(el('div.map', map.chart)), tiny = el('canvas', { width: 72, height: 72 }), mapB = tag(click(el('button.btn.mapb', { title: 'Map', 'aria-label': 'Map' }, el('span.tiny', tiny)), () => showMap(!mapOpen)), 'Map'); frame.style.pointerEvents = 'none';
  function showMap(on) { mapOpen = on; frame.classList.toggle('open', on); live.classList.toggle('mapping', on); mapB.classList.toggle('on', on); if (on) { mapClock = 1; if (phone) showList(false); } }

  // ── the players: how they are doing, and a look through their eyes ──
  const list = put(el('div.folks.oak')), rows = new Map(), all = click(el('button.eyes', icon('eye'), el('span', 'See everything')), () => through(-1));
  const cell = (ic, title) => { const b = el('b', ''); return [el('span', { title }, icon(ic), b), b]; };
  { list.append(el('div.headline', el('b', 'Watching'), all)); const sides = new Map(); for (const p of S.players) (sides.get(p.team) || sides.set(p.team, []).get(p.team)).push(p); const many = [...sides.values()].some((l) => l.length > 1); let k = 0;
    for (const l of sides.values()) { if (many) list.append(el('div.side-of', 'Side ' + ++k)); for (const p of l) { const age = el('i.age', ''), [folkE, folk] = cell('folk', 'People and room for them'), [menE, men] = cell('sword', 'Soldiers'), [topE, points] = cell('trophy', 'Score'), goods = RES.map((r) => cell(r, r[0].toUpperCase() + r.slice(1))), name = el('b.nm', p.name), row = click(el('button.one', { title: 'See with their eyes' }, el('span.dot', { style: { background: css(p.id) } }), name, age, el('span.nums', topE, folkE, menE), el('span.nums.goods', goods.map(([e]) => e))), () => { through(lens === p.id ? -1 : p.id); if (phone) showList(false); }); list.append(row); rows.set(p.id, { p, row, age, folk, men, points, goods: goods.map(([, b]) => b) }); } } }
  /** p: whose eyes to see with, or -1 for everything. */
  function through(p) { lens = p; view.through(p); all.classList.toggle('on', p < 0); for (const [i, r] of rows) r.row.classList.toggle('on', i === p); if (p >= 0) { const h = S.ents.find((e) => e.p === p && e.type === 'hall' && e.hp > 0) || S.ents.find((e) => e.p === p && e.hp > 0); if (h) g.eye.glide(h.x, h.y + 1); } mapClock = 1; }
  function showList(on) { shown = on; list.style.display = on ? '' : 'none'; listB.classList.toggle('on', on); if (on && mapOpen) showMap(false); }
  function count() { const men = new Map(); for (const e of S.ents) if (e.unit && e.p >= 0 && e.hp > 0 && soldier(e)) men.set(e.p, (men.get(e.p) || 0) + 1); for (const { p, row, age, folk, men: m, points, goods } of rows.values()) { row.classList.toggle('gone', !p.alive); age.textContent = p.alive ? ROMAN[p.charter] : 'out'; age.title = p.alive ? CHARTERS[p.charter].name + (p.charter > 4 && p.line ? ', ' + lineName(p.line, p.charter) : '') : 'This realm has fallen'; folk.textContent = `${p.pop}/${p.cap}`; m.textContent = men.get(p.id) || 0; points.textContent = score(S, p.id); goods.forEach((b, i) => { b.textContent = short(p.res[i]); }); } }

  // ── what was tapped ──
  const who = put(el('div.who.oak')); who.style.display = 'none'; let sign = '', tick = null;
  const name = (id, p) => (UNITS[id] || BUILDINGS[id] ? nameOf(S, p, id) : id), pic = (type, p, id = 0) => (UNITS[type] ? pictures.unit(type, p < 0 ? null : TEAM[p % 8], p < 0 ? type : lookOf(type, stat(S, p, type).tier, S.players[p].charter, id)) : pictures.house(type, S.players[p].realm, S.players[p].hue ?? p, S.players[p].charter, S.players[p].line)), face = (type, p, id = 0) => { const im = el('img', { alt: '', draggable: false }); pic(type, p, id).then((u) => { if (u) im.src = u; }); return el('div.face', im); };
  function drawWho() {
    const e = g.sel()[0], n = g.node, s = e ? `${e.id}/${e.p}/${e.done ? 1 : 0}/${S.players[e.p]?.charter}/${(!e.unit && e.queue ? e.queue : []).map((q) => q.type || q.tech || q.nuke).join()}` : n != null && S.nodeK[n] ? 'n' + n : ''; if (s !== sign) {
      sign = s; tick = null; clear(who); who.style.display = s ? '' : 'none'; if (!s) return; const shut = click(el('button.btn.shut', { 'aria-label': 'Let go' }, icon('no')), () => g.select([])), line = el('p');
      if (!e) { const [title, what] = LOOKS[S.nodeK[n]] || LOOKS[K.TREE]; who.append(el('div.face.good', icon(what)), el('div', el('h3', title), line), shut); tick = () => { line.textContent = `${Math.ceil(S.nodeA[n])} ${what} left`; }; tick(); return; }
      const f = face(e.type, e.p, e.id), hp = el('i'), box = el('div', el('h3', name(e.type, e.p) + (e.p < 0 ? '' : ' of ' + nm(e.p))), line); f.append(hp); who.append(f, box, shut); let bar = null; if (!e.unit && (!e.done || e.queue?.length)) { bar = el('i'); if (e.done) box.append(el('div.queue', e.queue.slice(0, 6).map((q) => (q.type ? face(q.type, e.p) : el('div.face', { style: { display: 'grid', placeItems: 'center', fontSize: '1.5em' }, title: q.nuke ? NUKES[q.nuke].name : q.tech === 'charter' ? CHARTERS[S.players[e.p].charter + 1]?.name : TECHS[q.tech]?.name }, icon(q.nuke ? 'nuke' : TECH_ICON[q.tech] || 'star')))))); box.append(el('div.bar', bar)); }
      tick = () => { const full = stat(S, e.p, e.type).hp; hp.style.setProperty('--f', Math.max(0, Math.min(1, e.hp / full)).toFixed(3)); line.textContent = `${Math.max(0, Math.ceil(e.hp))} / ${full}` + (e.unit && e.cls !== 'beast' && doing(e) ? '  ·  ' + doing(e) : !e.unit && !e.done ? '  ·  Being built' : e.guests?.length ? `  ·  ${e.guests.length} inside` : ''); if (bar) bar.style.width = (e.done ? 1 - (e.queue[0]?.left ?? 0) / (e.queue[0]?.all ?? 1) : e.progress) * 100 + '%'; };
    } tick?.();
  }

  // ── what happens ──
  const last = new Map(), seldom = (k, s) => { if (S.tick - (last.get(k) ?? -99999) < s * TPS) return false; last.set(k, S.tick); return true; };
  function told(events) {
    for (const e of events) { const at = e.x != null ? { x: e.x, y: e.y } : null, p = e.p; switch (e.k) {
      case 'attacked': if (p >= 0 && seldom('a' + p, 25)) say(`${nm(p)} is under attack`, { at, ic: 'sword', p }); break;
      case 'charter': say(`${nm(p)} has reached the ${CHARTERS[e.charter].name}`, { ic: 'star', p, at }); sound?.ui('grand'); break;
      case 'beacon': say(`${nm(p)} has raised a Wonder: one year to hold it`, { at, ic: 'star', p, ms: 12000 }); sound?.ui('bell'); break;
      case 'blessed': say(`Side ${S.players.find((q) => q.team === e.team)?.name || ''} holds every relic`.replace('Side ', ''), { ic: 'star', ms: 12000 }); sound?.ui('bell'); break;
      case 'relic': if (e.home) say(`${nm(p)} has brought home a relic`, { at, ic: 'star', p }); break;
      case 'govern': if (S.ents.length && S.players[p].charter > 4) say(`${nm(p)} chose ${lineName(e.line, S.players[p].charter)}`, { ic: 'scales', p }); break;
      case 'revolt': say(`Revolution in the realm of ${nm(p)}`, { ic: 'scales', p }); sound?.ui('bell'); break;
      case 'launch': say(`${nm(p)} has launched a missile!`, { bad: true, at, ic: 'nuke', p, ms: 9000 }); sound?.ui('alarm'); break;
      case 'nuke': map.pings.push({ x: e.x, y: e.y, at: performance.now(), c: '#ffb347' }); break;
      case 'cheat': say(`${nm(p)} used a code: ${e.what}${e.n ? ' ' + e.n : ''}`, { ic: 'star', p, ms: 3000 }); break;
      case 'truce': say('The truce is over', { bad: true, ic: 'sword' }); sound?.ui('bell'); break;
      case 'freeze': say('The rivers are frozen: troops can cross', { ic: 'winter' }); break;
      case 'defeat': say(`${nm(p)} has fallen`, { bad: true, p, ms: 9000 }); break;
    } }
  }
  let clock = 0, mapClock = 1, listClock = 1;
  function update(dt) {
    clock += dt; mapClock += dt; listClock += dt; if (mapClock > 0.2) { mapClock = 0; map.draw(phone ? tiny : null); } if (clock < 0.12) return; clock = 0; if (listClock > 0.5 && shown) { listClock = 0; count(); } drawWho();
    const s = Math.floor(yearAt(S.cal, S.tick)), left = S.cal.from[s] + S.cal.len[s] - S.tick % S.cal.year; turn(); sName.textContent = SEASONS[s]; sNote.textContent = phone ? mmss(left / TPS) : `Year ${S.year} · ${mmss(S.tick / TPS)} played`; const twist = g.eye.turned; compass.style.display = Math.abs(twist) > 0.03 ? '' : 'none'; compass.firstChild.style.transform = `rotate(${twist}rad)`;
  }
  /** Puts every button where this screen wants it. */
  function arrange() {
    phone = small.matches; const high = stands.matches; live.classList.toggle('phone', phone); live.classList.toggle('stands', phone && high); live.classList.toggle('lies', phone && !high); const [a, b] = rails; for (const r of rails) for (const i of r.querySelectorAll('.gap')) i.remove(); showMap(false); showList(!phone);
    if (!phone) { rails[0].after(dial); top.append(compass, ...talks, listB, menuB); } else { a.append(...(high ? [dial, el('i.gap'), menuB] : [dial, el('i.gap'), listB])); b.append(...(high ? [listB, mapB, ...talks] : [menuB, ...talks, el('i.gap'), mapB])); live.append(compass); }
  }
  const world = document.getElementById('world'), touchLand = () => { if (!phone) return; if (mapOpen) showMap(false); if (shown) showList(false); }; world?.addEventListener('pointerdown', touchLand); small.addEventListener('change', arrange); stands.addEventListener('change', arrange); arrange(); through(-1); count();
  return {
    update, told, say, through, el: live, get lens() { return lens; },
    /** Number keys look through a player's eyes, 0 or E sees everything, Tab opens the list. */
    key(e) { const k = e.key.toLowerCase(), n = +e.key; if (k === '0' || k === 'e') { through(-1); return true; } if (n >= 1 && n <= S.players.length) { through(lens === n - 1 ? -1 : n - 1); return true; } if (e.key === 'Tab') { showList(!shown); return true; } if (k === 'm' && phone) { showMap(!mapOpen); return true; } return false; },
    dispose() { live.remove(); small.removeEventListener('change', arrange); stands.removeEventListener('change', arrange); world?.removeEventListener('pointerdown', touchLand); },
  };
}
