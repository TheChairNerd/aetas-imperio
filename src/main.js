// Opens the house: one stage for the whole visit, a medieval street behind the menus, then the player's own match.
import './ui/style.css';
import { createStage, quality, DEVICE } from './view/stage.js';
import { loadTextures } from './view/textures.js';
import { MODES } from './sim/modes.js';
import { fineness } from './view/houses.js';
import { firstHouses } from './view/town.js';
import { createPortraits } from './view/portraits.js';
import { createMatch } from './match.js';
import { createStreet } from './view/street.js';
import { journeyBar } from './ui/journey.js';
import { createMenus, newBot, newSeed } from './ui/menu.js';
import { localLink } from './net/link.js';
import { createEditor } from './ui/editor.js';
import { joinParty } from './net/lobby.js';
import { REALMS } from './sim/data.js';
import { createSound } from './audio/sound.js';
import { me, save } from './store.js';

const ui = document.getElementById('ui'), world = document.getElementById('world'), canvas = document.getElementById('c'), query = new URLSearchParams(location.search); if (DEVICE.touch) document.body.classList.add('touch');
const fail = (e) => { console.error(e); const t = document.createElement('div'); t.className = 'shade'; t.style.zIndex = 60; t.innerHTML = '<div class="sheet parch"><h2>That did not work</h2><p class="why"></p><button class="long gold">Load again</button></div>'; t.querySelector('.why').textContent = String(e?.message || e); t.querySelector('button').onclick = () => location.reload(); ui.append(t); };
let stage, menus, pictures, sound = createSound({ small: DEVICE.touch }), now = null, back = null, last = performance.now(), frames = 0; if (import.meta.env.DEV) window.sound = sound;

async function boot() {
  const Q = quality(); fineness(Q.level); menus = createMenus({ root: ui, pictures: null, sound: null, look: { low: 'light', mid: 'fine', high: 'richest' }[Q.level] }); const load = menus.loading(); stage = await createStage(canvas, Q); load.set(0.15, 'Unrolling the maps');
  await Promise.all([loadTextures(Q.level), document.fonts?.ready]); load.set(0.5, 'Sweeping the street'); pictures = createPortraits(stage); menus = createMenus({ root: ui, pictures, sound, level: Q.level, look: { low: 'light', mid: 'fine', high: 'richest' }[Q.level] });
  if (query.has('solo')) { load.done(); quick(); } else { await scenery(); load.set(0.95, 'Lighting the lanterns'); await new Promise((r) => setTimeout(r, 60)); load.done(); front(); if (query.has('watch')) friends(query.get('watch'), true); else if (query.has('party')) friends(query.get('party')); else if (query.has('editor')) editor(); } stage.renderer.setAnimationLoop(tick);
}
function tick() { const t = performance.now(), dt = Math.min(0.25, (t - last) / 1000); stage.pace(t - last); last = t; try { (now || back)?.frame(dt); } catch (e) { stage.renderer.setAnimationLoop(null); fail(e); } frames++; }

/** The street behind the menus. Without its pictures the menus still work, on a dark ground. */
let coming = null;
function scenery() { if (back && !back.stopped) return Promise.resolve(back); return (coming ||= createStreet({ stage, sound }).then((s) => { if (now) { s.stop(); return null; } last = performance.now(); Object.assign(window, { street: s, stage }); return (back = s); }, (e) => { console.warn('No street', e); return null; }).finally(() => { coming = null; })); }

function front() { sound.scene('title'); now?.stop(); now = null; const page = menus.title({ solo, friends, editor, foot: `${stage.kind} · ${location.hostname}` }); scenery().then((s) => { if (s && page.isConnected) { page.classList.add('street'); page.append(journeyBar(s, sound)); s.show(page); } }); }
const fresh = () => ({ map: 'twinbanks', size: 'medium', mode: 'conquest', seed: newSeed(), land: null, limit: 150, age: 1, last: 8, winter: null, seats: [{ name: me.name, realm: me.realm, team: 0, ai: null, me: true, boss: true }, newBot(0, 1)] });
let room = null;
function solo() {
  room ||= me.solo ? { ...fresh(), ...me.solo } : fresh(); const mine = room.seats.find((s) => s.me); mine.name = me.name; const draw = () => { save({ solo: { ...room } }); menus.table({ heading: 'Play alone', room, boss: true, act }); };
  const act = { set(p) { Object.assign(room, p); draw(); }, seat(n, p) { Object.assign(room.seats[n], p); if (p.realm && room.seats[n].me) save({ realm: p.realm }); draw(); }, add() { const used = new Set(room.seats.map((s) => s.team)); let t = 0; while (used.has(t)) t++; room.seats.push(newBot(room.seats.length - 1, t)); draw(); }, drop(n) { room.seats.splice(n, 1); draw(); }, leave: front, start() { play(); } }; draw();
}
const setupOf = (r) => ({ seed: r.seed, size: r.size, map: r.map, mode: r.mode, land: r.land, limit: r.limit || 150, age: r.age || 1, last: r.last || 8, winter: r.winter || null, cheats: r.cheats !== false, players: r.seats.map((s) => ({ name: s.name, realm: s.realm, team: s.team, ai: s.ai })) });
function quick() { room = { ...fresh(), seed: +(query.get('seed') || 3), map: query.get('map') || 'twinbanks', mode: query.get('mode') || 'conquest', size: query.get('size') || 'medium', winter: query.get('winter') || null, limit: +(query.get('limit') || 150), age: +(query.get('age') || 1), last: +(query.get('last') || 8) }; if (query.get('realm')) room.seats[0].realm = query.get('realm'); room.seats[1].realm = query.get('foe') || 'korrund'; room.seats[1].ai = query.get('ai') || 'normal'; if (query.has('watch')) room.seats[0].ai = 'normal'; play(); }

/** Brings the families of the realms in play, then opens the match. state: a match that is already running. seat -1: only to watch. share(): how others can come and watch. */
export async function open({ setup, state = null, link, seat, again, againText, leave, talk = null, clock = null, over = null, share = null }) {
  menus.hide(); const load = menus.loading(); load.set(0.05, 'Gathering the realms'); try {
    await firstHouses(setup.players.map((p, i) => ({ realm: p.realm, hue: i, line: p.line, age: state ? state.players[i].charter : Math.max(MODES[setup.mode]?.charter || 1, setup.age || 1), own: i === seat })).sort((a, b) => b.own - a.own), (n, all) => load.set(0.05 + 0.85 * n / all)); load.set(0.95, 'Marking out the land'); await new Promise((r) => setTimeout(r, 30)); back?.stop(); back = null; now?.stop(); const alone = !!link.alone;
    let end = null; now = createMatch({ stage, root: ui, setup, state, link, me: seat, pictures, sound, talk, onmenu(m) { if (alone) link.paused = true; menus.pause({ alone, clock, S: m.S, seat, share: share?.() || null, resume() { link.paused = false; }, resign: seat < 0 || m.S.over || !m.S.players[seat].alive ? null : () => { link.paused = false; m.say({ k: 'resign' }); }, leave }); }, onover(m) { sound.scene(seat < 0 ? 'title' : m.S.over && m.S.over.team === m.S.players[seat].team ? 'won' : 'lost'); over?.(m.S); end?.(); end = menus.end({ S: m.S, seat, again, againText, leave }); } }); now.g.edges = me.edges; sound.scene(now.S.season, setup.players[seat]?.realm); last = performance.now(); Object.assign(window, { match: now, sound }); load.done(); return now;
  } catch (e) { load.done(); fail(e); return null; }
}
const play = () => open({ setup: setupOf(room), link: localLink(), seat: room.seats.findIndex((s) => s.me), again: () => { room.seed = room.land ? room.seed : newSeed(); play(); }, leave: front });
const rest = () => { sound.scene('title'); now?.stop(); now = null; scenery(); }; let party = null;
async function friends(code = '', watch = false) { party = await joinParty({ root: ui, menus, open, rest, front, sound, code: typeof code === 'string' ? code : '', watch: watch === true }); Object.assign(window, { party }); }
async function editor() {
  sound.scene(0, me.realm); menus.hide(); const load = menus.loading(); load.set(0.1, 'Unrolling the map'); await new Promise((r) => setTimeout(r, 30));
  back?.stop(); back = null; now?.stop(); now = createEditor({ stage, root: ui, menus, pictures, sound, show: query.get('editor') || '', acts: { leave: front, play(land) { room = { ...fresh(), land }; const n = land.starts.length; while (room.seats.length < n) room.seats.push(newBot(room.seats.length - 1, room.seats.length)); room.seats[0].name = me.name; const go = () => open({ setup: setupOf(room), link: localLink(), seat: 0, again: go, leave: editor }); go(); } } }); last = performance.now(); Object.assign(window, { editor: now }); load.done();
}
boot().catch(fail);
