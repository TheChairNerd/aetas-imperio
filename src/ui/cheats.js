// Help for trying the game out: a window with buttons and typed words. Every wish goes through the simulation as an order ('cheat'),
// so it also works between several devices, where the host has allowed it.
import { el, press, icon, clear } from './dom.js';
import { UNITS, BUILDINGS, RES, CHARTERS } from '../sim/data.js';
import { KINDS, lineName } from '../sim/state.js';

export const ARMY = { 1: ['hewer', 'hewer', 'warden'], 2: ['hewer', 'warden', 'fowler', 'fowler', 'outrider'], 3: ['hewer', 'warden', 'fowler', 'ironrider', 'own', 'skirmisher'], 4: ['hewer', 'warden', 'fowler', 'ironrider', 'own', 'gunner', 'bombard', 'friar'], 5: ['trooper', 'trooper', 'grenadier', 'marksman', 'raider', 'charger', 'fieldgun', 'friar'], 6: ['trooper', 'trooper', 'grenadier', 'marksman', 'rover', 'tank', 'carrier', 'fieldgun', 'flyer'], 7: ['trooper', 'trooper', 'grenadier', 'marksman', 'tank', 'tank', 'carrier', 'fieldgun', 'flyer', 'bomber'], 8: ['trooper', 'trooper', 'grenadier', 'marksman', 'rover', 'tank', 'carrier', 'fieldgun', 'flyer', 'bomber'] };

export function createCheats({ S, me, view, g, link, name, face, note }) {
  const P = S.players[me], send = (what, more = {}) => g.cheat({ what, ...more }), foe = () => S.players.find((p) => p.team !== P.team && p.alive), here = () => { const at = view.eye.ground(innerWidth / 2, innerHeight * 0.45); return at || { x: S.N / 2, y: S.N / 2 }; };
  const drop = (type, n, to = me) => { const t = type === 'own' ? 'own_' + S.players[to].realm : type, at = here(); if (UNITS[t]) send('units', { type: t, n, x: at.x, y: at.y, to }); };
  const army = (n, to = me) => { const list = ARMY[S.players[to].charter] || ARMY[4]; list.forEach((t, i) => { const k = Math.floor(n / list.length) + (i < n % list.length ? 1 : 0); if (k) drop(t, k, to); }); };
  const raise = (type, to = me) => { const at = here(); send('house', { type, x: at.x, y: at.y, to }); }, fits = (k, c) => !BUILDINGS[k].ownOf && (BUILDINGS[k].charter || 1) <= c && c <= (BUILDINGS[k].until ?? 99);
  /** One of everything the age has, houses and fields more often. */
  const town = (to = me) => { const c = S.players[to].charter; for (const k of Object.keys(BUILDINGS)) if (fits(k, c) && !BUILDINGS[k].wall && !BUILDINGS[k].gate && !BUILDINGS[k].track) for (let i = { cottage: 6, field: 4 }[k] || 1; i; i--) raise(k, to); };
  /** A Missile Base if there is none, and a missile in it. */
  const arm = () => { if (!S.ents.some((b) => b.p === me && b.type === 'missiles' && b.done)) raise('missiles'); send('nuke'); };
  const pace = (v) => { if (link.alone) link.speed = v; };
  /** Understands a typed word; false when it is nothing of ours, so that it can be sent as a message. */
  function word(text) {
    let t = text.trim().toLowerCase().replace(/\s+/g, ' '); const [a, b] = t.split(' '), n = Math.max(1, Math.min(1e6, parseInt(b, 10) || 0)), r = { food: 0, wood: 1, stone: 2, gold: 3, all: -1, goods: -1 }[a]; if (r !== undefined) { send('goods', { res: r, n: b ? n : 1000 }); return true; }
    if (a === 'age') { send('age', { n: b ? n : 0 }); return true; } if (['techs', 'studies'].includes(a)) { send('techs'); return true; } if (a === 'quick') { send('quick'); return true; } if (a === 'map') { view.reveal = !view.reveal; note('map', view.reveal); return true; } if (a === 'peace') { send('hush'); return true; } if (a === 'win' || a === 'heal' || a === 'finish') { send(a); return true; } if (a === 'resign') { g.resign?.(); return true; }
    if (t === 'nuke') { g.sky('skynuke'); return true; } if (t === 'bomb' || t === 'thermobaric') { g.sky('skybomb'); return true; } if (a === 'missile') { arm(); return true; } if (KINDS.includes(a)) { send('line', { line: a }); return true; }
    if (a === 'speed') { pace(Math.max(0.25, Math.min(16, parseFloat(b) || 1))); return true; } if (a === 'army') { army(Math.min(60, b ? n : 20)); return true; } if (t === 'town') { town(); return true; } if (a === 'enemy') { const f = foe(); if (f) army(Math.min(60, b ? n : 10), f.id); return true; }
    const kind = a === 'own' ? 'own' : Object.keys(UNITS).find((k) => !UNITS[k].ownOf && [k, name(k).toLowerCase(), name(k).toLowerCase() + 's'].includes(b && parseInt(b, 10) ? a : t)); if (kind) { drop(kind, Math.min(60, parseInt(b, 10) || 1)); return true; } const house = Object.keys(BUILDINGS).find((k) => !BUILDINGS[k].ownOf && [k, name(k).toLowerCase()].includes(t)); if (house) { raise(house); return true; } return false;
  }
  function panel(done) {
    const box = el('div.cheats'); let page = 0, side = me, many = 5; const chip = (ic, text, f, on = false) => press(el('button.btn.lab' + (on ? '.on' : ''), icon(ic), ' ' + text), () => { f(); draw(); });
    function draw() {
      clear(box); box.append(el('div.tabs', ['Goods and time', 'People', 'Buildings'].map((t, i) => press(el('button.btn.lab' + (i === page ? '.on' : ''), t), () => { page = i; draw(); }))));
      if (!page) { const speeds = [0.5, 1, 2, 4, 8], next = CHARTERS[P.charter + 1]; box.append(
        el('div.row.quick', chip('sack', '+1000 of all', () => send('goods', { res: -1, n: 1000 })), chip('sack', '+10 000', () => send('goods', { res: -1, n: 10000 })), RES.map((r, i) => chip(r, '+1000', () => send('goods', { res: i, n: 1000 })))),
        el('div.row.quick', next ? chip('star', next.name, () => send('age')) : '', chip('book', 'All studies', () => send('techs')), chip('clock', 'Fast work', () => { send('quick'); }, !!P.quick), chip('build', 'Finish buildings', () => send('finish')), chip('plus', 'Heal everybody', () => send('heal'))),
        el('div.row.quick', chip('target', 'Show the land', () => { view.reveal = !view.reveal; }, view.reveal), chip('dove', 'Computers sleep', () => send('hush'), !!S.hush), chip('raze', 'Remove chosen', () => { for (const e of g.sel()) send('slay', { id: e.id }); }), chip('trophy', 'Win', () => { send('win'); done(); })), P.charter > 5 ? el('div.row.quick', el('span', 'Rule'), KINDS.map((k) => chip('scales', lineName(k, P.charter), () => send('line', { line: k }), P.line === k))) : '', el('div.row.quick', el('span', 'From the sky'), chip('nuke', 'Nuke', () => { done(); g.sky('skynuke'); }), chip('fire', 'Thermobaric bomb', () => { done(); g.sky('skybomb'); }), P.charter > 6 ? chip('target', 'Missile ready', arm) : ''), link.alone ? el('div.row.quick', el('span', 'Speed'), speeds.map((v) => chip('play', '×' + v, () => pace(v), link.speed === v))) : ''); return; }
      const f = foe(), whose = [chip('folk', 'For me', () => { side = me; }, side === me), f ? chip('sword', 'For ' + f.name, () => { side = f.id; }, side === f.id) : '']; if (page === 2) { const c = S.players[side].charter, list = Object.keys(BUILDINGS).filter((k) => !BUILDINGS[k].ownOf); box.append(el('div.row.quick', chip('home', 'A whole town', () => town(side)), ...whose), el('div.faces', [...list.filter((k) => fits(k, c)), ...list.filter((k) => !fits(k, c))].map((k) => { const b = press(el('button' + (fits(k, c) ? '' : '.late'), face(k, side), el('small', name(k, side))), () => raise(k, side)); b.style.touchAction = 'pan-y'; return b; }))); return; }
      box.append(el('div.row.quick', chip('army', 'Army of 20', () => army(20, side)), chip('army', 'Army of 50', () => army(50, side)), ...whose, [1, 5, 20].map((n) => chip('plus', String(n), () => { many = n; }, many === n))));
      /* who belongs to this age comes first */ const c = S.players[side].charter, late = (k) => ((UNITS[k].charter || 1) > c ? UNITS[k].charter : c > (UNITS[k].until ?? 99) ? 20 : 0); box.append(el('div.faces', Object.keys(UNITS).filter((k) => !UNITS[k].hero && (!UNITS[k].ownOf || UNITS[k].ownOf === S.players[side].realm)).sort((a, b) => late(a) - late(b)).map((k) => { const b = press(el('button' + (late(k) ? '.late' : ''), face(k, side), el('small', name(k, side))), () => drop(k, many, side)); b.style.touchAction = 'pan-y'; return b; })));
    } draw(); return box;
  }
  return { word, panel };
}
