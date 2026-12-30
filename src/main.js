// Opens the house: one stage for the whole visit, a medieval street behind the menus, then the player's own match.
import './ui/style.css';
import './ui/ages.css';
import { createStage, quality, chosen, DEVICE } from './view/stage.js';
import { examine, lighter } from './device.js';
import { loadTextures, loadWoods, dropWoods, bookOf, loadSmoke, sizes, layOut } from './view/textures.js';
import { MAPS } from './sim/map.js'; import { MOST } from './sim/seats.js';
import { MODES } from './sim/modes.js';
import { createStreet } from './view/street.js';
import { journeyBar } from './ui/journey.js';
import { createMenus, newBot, newSeed } from './ui/menu.js';
import { localLink } from './net/link.js';
import { createKeeper, peek, take, forget } from './keep.js';
import { REALMS } from './sim/data.js';
import { createSound } from './audio/sound.js';
import { me, save } from './store.js';
import { speak, wanted, missing } from './ui/tongue.js';
import { createFresh, BUILD, LAWS } from './fresh.js';
import { createTapes } from './ui/tapes.js';
import { el, press, icon } from './ui/dom.js';

const ui = document.getElementById('ui'), world = document.getElementById('world'), canvas = document.getElementById('c'), query = new URLSearchParams(location.search); if (DEVICE.touch) document.body.classList.add('touch');
const fail = (e) => { console.error(e); const t = document.createElement('div'); t.className = 'shade'; t.style.zIndex = 60; t.innerHTML = '<div class="sheet parch"><h2>That did not work</h2><p class="why"></p><p class="faultat"></p><button class="long gold">Load again</button></div>'; t.querySelector('.why').textContent = String(e?.message || e); /* a picture of this sheet then says where it was */ const at = /([\w.-]+\.js)[^:\s]*:(\d+):(\d+)/.exec(String(e?.stack || '')); t.querySelector('.faultat').textContent = at ? `${BUILD.slice(0, 6)} ${at[1]}:${at[2]}:${at[3]}` : ''; t.querySelector('button').onclick = () => location.reload(); ui.append(t); };
let stage, menus, sound = createSound({ small: DEVICE.touch }), now = null, back = null, last = performance.now(), frames = 0; if (import.meta.env.DEV) window.sound = sound;

// ── what only a match needs: its program, its pictures, its figures. The menus stand without them; they come in while somebody looks at the street ──
let P = null, fetching = null, goods = null, portraits = null, arrived = false;
const program = () => (P ? Promise.resolve(P) : (fetching ||= import('./play.js').then((m) => { m.fineness(stage.Q.level); return (P = m); }, (e) => { fetching = null; throw e; })));
const supplies = (told = null) => (goods ||= Promise.all([program(), loadTextures()]).then(() => { arrived = true; }, (e) => { goods = null; throw e; }));
/** Little pictures of units and houses: whoever asks for one waits until there is something to take it of. */
const pictures = Object.fromEntries(['unit', 'thing', 'nature', 'house'].map((k) => [k, async (...a) => { await supplies(); return (portraits ||= P.createPortraits(stage))[k](...a); }]));
/** Before a match, the editor or a table opens. load: the sheet with the bar, when there is one already. */
async function stocked(load = null) { if (arrived) return; const own = load || menus.loading(); own.set(0.08, 'Unrolling the maps'); let k = 0.08; const t = setInterval(() => own.set(k += (0.5 - k) * 0.06, 'Unrolling the maps'), 200); try { await supplies(); } finally { clearInterval(t); if (!load) own.done(); } }
const calmly = () => new Promise((r) => (typeof requestIdleCallback === 'function' ? requestIdleCallback(r, { timeout: 400 }) : setTimeout(r, 60)));
/** One after the other, so that the street never stutters; and not at all for whoever saves their data, until they want to play. */
async function ahead() { if (navigator.connection?.saveData) return; try { await supplies(); if (now || opening) return; const calm = () => calmly().then(() => !now && !opening); await layOut(stage.renderer, calm); if (!now && !opening) await loadWoods(''); /* most lands grow these trees */ if (!now && !opening) await layOut(stage.renderer, calm); } catch (e) { console.warn('later:', e); } }

// ── a new version of the game: loads by itself in the menus and at a table, and waits while somebody plays ──
let touched = performance.now(), typed = -1e9, opening = false, warming = false, ended = null; for (const k of ['pointerdown', 'wheel', 'keydown']) addEventListener(k, (e) => { touched = performance.now(); if (k === 'keydown' && /INPUT|TEXTAREA/.test(e.target?.tagName)) typed = touched; }, { passive: true, capture: true });
const pill = (text, ms, sign = 'star', more = []) => { ui.querySelector('.fresh')?.remove(); const e = el('div.fresh.oak' + (more.length ? '.asks' : ''), icon(sign), el('span', text), ...more.map(([word, act]) => press(el('button.long.gold', word), () => { e.remove(); act(); }))); press(e, () => e.remove()); ui.append(e); setTimeout(() => e.remove(), ms); };
const update = createFresh({
  /** Everybody has to load it. Only a match that is still being played goes on to its end; and who looks on there stays when the new rules would shut them out. Elsewhere the page is polite for a few seconds, no longer. */
  free({ waited = 0, same = false } = {}) {
    const quiet = performance.now() - touched, at = party && !party.closed ? party : null, seen = (q) => !!ui.querySelector(q); if (opening || warming || !menus) return null;
    if (now?.link) { if (!now.S?.over && !now.story?.over) return same ? at?.glance() || null : null; if (ended?.of !== now) ended = { of: now, at: performance.now() }; if (!at?.called && quiet < 8000 && performance.now() - ended.at < 30000) return null; /* a look at the numbers */ return at ? at.pack() : { page: now.story ? 'tale' : 'title' }; }
    if (now) return quiet < 3000 && waited < 60000 ? null : now.pack?.() || null;      // the editor and the proving ground: nothing is lost
    if (waited < 15000) { if (performance.now() - typed < 4000 || seen('.pages')) return null; if (at) return at.pack(); if ([...ui.querySelectorAll('.shade')].some((e) => e.style.zIndex >= 30 && !e.querySelector('.door')) && quiet < 20000) return null; if (quiet < 1500) return null; } else if (at) return at.pack(); return { page: seen('.door') ? 'friends' : seen('.camp') ? 'tale' : seen('.setup') ? 'solo' : 'title' };
  },
  note() { pill('A new version of the game is ready. It loads by itself in a moment, or as soon as your match is over.', 12000); }, leave() { menus.over('A new version', () => el('p.waits', { style: { margin: '4px 0', maxWidth: '420px' } }, 'The new version of the game is loading. In a moment you are back where you were.')); },
}); if (import.meta.env.DEV) { Object.assign(window, { update }); if (query.has('tune')) import('./ui/tune.js').then((t) => t.tuner()); }
/** Back to where this page was before it loaded the new version. */
function resume(b) { if (b.page === 'editor') { editor(b.at); return; } if (b.page === 'proving') { proving(b.land || null); return; } if (b.page === 'again') { pill(told(), 7000, 'eye'); if (b.table) { friends(b.table.code, false, b.table); return; } const u = unfinished(); if (u) u.act(); return; } pill('The game is up to date.', 5000); if (b.page === 'table') friends(b.code || '', !!b.watch, b); else if (b.page === 'friends') friends(); else if (b.page === 'tale') campaign(); else if (b.page === 'solo') solo(); else if (b.page === 'play' && b.room) { room = b.room; play(); } }

// ── the pictures: chosen by looking at the machine, unless the player has chosen ──
const LOOK = { flat: 'simplest', min: 'lightest', low: 'light', mid: 'fine', high: 'richest' }, GRAPHICS = { flat: 'Graphics: Simplest', min: 'Graphics: Lightest', low: 'Graphics: Light', mid: 'Graphics: Fine', high: 'Graphics: Richest' }; let machine = null;
const told = () => `${GRAPHICS[machine?.level] || GRAPHICS.mid}. This level fits this device best.`;
/** Says once what the look at the machine has brought. */
function tellMachine() { if (machine?.fresh) { machine.fresh = false; pill(`${told()} You can change it in the settings.`, 14000, 'eye', now ? [] : [['Settings', () => menus.settings()]]); } }
/** Too slow in the middle of a match, although everything has been tried: a lighter level, now or from the next visit on. */
let heavy = 0; function breathe(dt) {
  if (!machine || !now?.S || now.S.over || now.chasing) { heavy = 0; return; } heavy = stage.panting ? heavy + dt : 0; if (heavy < 12) return; heavy = -1e9; const next = lighter(); if (!next) return; machine.level = next; const here = !query.has('solo') && !query.has('watch');
  pill(here ? 'The pictures are too heavy for this device. Lighter ones are ready: the game loads once more, and your match goes on.' : 'The pictures are too heavy for this device. The next time the game loads they are lighter.', 20000, 'eye', here ? [['Make them lighter', () => update.again({ page: 'again', table: party && !party.closed ? party.carry() : null })]] : []);
}

async function boot() {
  if (!me.tongue && ['es', 'en'].includes(query.get('lang'))) save({ tongue: query.get('lang') }); /* a link in one language: it stays, also when the address changes */ await speak(wanted()).catch((e) => console.warn('language:', e)); if (import.meta.env.DEV) window.untold = missing;
  if (chosen() === 'auto') { machine = examine(DEVICE); console.info('device:', machine.name || 'unknown', machine.cost, machine.brain, machine.level); } const Q = quality(chosen(), machine?.level), look = LOOK[Q.name]; sizes(Q.level, Q.least, Q.flat); menus = createMenus({ root: ui, pictures: null, sound: null, look }); const load = menus.loading(); stage = await createStage(canvas, Q); load.set(0.15, 'Unrolling the maps');
  const back = update.taken(), direct = query.has('solo') && !back; await Promise.all([direct ? stocked(load) : loadSmoke(), document.fonts?.ready]); load.set(0.5, 'Sweeping the street'); menus = createMenus({ root: ui, pictures, sound, level: Q.level, look, check: () => examine(DEVICE, true) });
  if (!OLD) update.start(); if (direct) { load.done(); quick(); } else { await scenery(); load.set(0.95, 'Lighting the lanterns'); await new Promise((r) => setTimeout(r, 60)); load.done(); if (!OLD || !query.has('tape')) front(); ahead(); if (back) resume(back); else if (query.has('tape')) replay(query.get('tape'), front); else if (query.has('film')) film(query.get('film')); else if (query.has('watch')) friends(query.get('watch'), true); else if (query.has('party')) friends(query.get('party')); else if (query.has('own')) ownTable(query.get('own')); else if (query.has('proving')) proving(); else if (query.has('editor')) editor(); else if (query.has('campaign')) campaign(query.get('campaign'), +(query.get('step') || 0)); } stage.renderer.setAnimationLoop(tick); setTimeout(tellMachine, 1200);
}
function tick() { const t = performance.now(), dt = Math.min(0.25, (t - last) / 1000); if (!now?.chasing) stage.pace(t - last); /* while it catches up, slow pictures say nothing about the screen */ last = t; try { if (!warming) (now || back)?.frame(dt); } catch (e) { stage.renderer.setAnimationLoop(null); fail(e); } frames++; breathe(dt); }

/** The street behind the menus. Without its pictures the menus still work, on a dark ground. */
let coming = null;
function scenery() { if (back && !back.stopped) return Promise.resolve(back); return (coming ||= createStreet({ stage, sound }).then((s) => { if (now) { s.stop(); return null; } last = performance.now(); Object.assign(window, { street: s, stage }); return (back = s); }, (e) => { console.warn('No street', e); return null; }).finally(() => { coming = null; })); }

/** What this player has not finished: a match with friends first, because it goes on without them; then whatever they played last, alone. */
function unfinished() {
  if (me.table && Date.now() - me.table.at < 2 * 3600e3) return { note: 'Your match goes on. A computer keeps your seat.', word: 'Return to your match', act: () => friends(me.table.code) }; const t = peek('tale'), s = peek('solo');
  if (t && !(s?.at > t.at)) return { note: `Your story is waiting: ${t.title}`, word: 'Go on with your story', act: () => campaign('', 0, true) }; return s ? { note: 'Your match is waiting where you left it.', word: 'Go on with your match', act: goOn } : null;
}
function front() { if (OLD) { location.replace('./'); return; } sound.scene('title'); now?.stop(); now = null; const page = menus.title({ tale: () => campaign(), solo, friends, editor, films, back: unfinished(), foot: `${stage.kind} · ${location.hostname}` }); scenery().then((s) => { if (s && page.isConnected) { page.classList.add('street'); page.append(journeyBar(s, sound)); s.show(page); } if (arrived) setTimeout(() => { if (!now && !opening) loadWoods('').then(() => { if (!now && !opening) dropWoods(''); }, () => {}); }, 2500); }); }
const fresh = () => ({ map: 'twinbanks', size: 'medium', mode: 'conquest', own: null, seed: newSeed(), land: null, limit: 150, age: 1, last: 8, truce: 0, winter: null, spots: 'teams', seats: [{ name: me.name, realm: me.realm, team: 0, ai: null, me: true, boss: true }, newBot(0, 1)] });
let room = null;
function solo() {
  if (!room && !me.solo) { room = fresh(); room.seats[1].ai = 'novice'; /* whoever sits down here for the first time begins against somebody easy */ } room ||= { ...fresh(), ...me.solo }; const mine = room.seats.find((s) => s.me); mine.name = me.name; const draw = () => { save({ solo: { ...room } }); menus.table({ heading: 'Play alone', room, boss: true, act }); };
  const more = () => { const used = new Set(room.seats.map((s) => s.team)); let t = 0; while (used.has(t)) t++; room.seats.push(newBot(room.seats.length - 1, t, room.seats)); };
  const act = { set(p) { Object.assign(room, p.mode ? { own: null } : {}, p); draw(); }, seat(n, p) { Object.assign(room.seats[n], p); if (p.realm && room.seats[n].me) save({ realm: p.realm }); draw(); }, add() { more(); draw(); }, drop(n) { room.seats.splice(n, 1); draw(); }, fill(n) { while (room.seats.length < n) more(); for (let i = room.seats.length - 1; i > 0 && room.seats.length > n; i--) if (room.seats[i].ai) room.seats.splice(i, 1); draw(); }, sides(k) { room.seats.forEach((s, i) => { s.team = k ? i % k : i; }); draw(); }, leave: front, start() { play(); } }; draw();
  const now = !room.own && MODES[room.mode]?.now; if (now) import('./ui/kinds.js').then((k) => act.set({ mode: 'conquest', own: k.typeOf(now) })); /* remembered from before it became a game type of its own */
}
const setupOf = (r) => ({ seed: r.seed, size: r.size, map: r.map, mode: r.mode, ...(r.own ? { own: r.own } : {}), land: r.land, limit: r.limit || 150, age: r.age || 1, last: r.last || 8, ...(r.truce ? { truce: r.truce } : {}), winter: r.winter || null, spots: r.spots || 'teams', cheats: r.cheats !== false, players: r.seats.map((s) => ({ name: s.name, realm: s.realm, team: s.team, ai: s.ai, ...(s.ai && s.temper ? { temper: s.temper } : {}) })) });
async function quick() { room = { ...fresh(), seed: +(query.get('seed') || 3), map: query.get('map') || 'twinbanks', mode: query.get('mode') || 'conquest', size: query.get('size') || 'medium', winter: query.get('winter') || null, spots: query.get('spots') || 'teams', limit: +(query.get('limit') || 150), age: +(query.get('age') || 1), last: +(query.get('last') || 8), truce: +(query.get('truce') || 0) }; if (query.get('realm')) room.seats[0].realm = query.get('realm'); room.seats[1].realm = query.get('foe') || 'korrund'; room.seats[1].ai = query.get('ai') || 'normal'; /* a full table, for trying out */ const many = Math.min(MOST, +(query.get('players') || 2)), sides = +(query.get('sides') || 0); while (room.seats.length < many) room.seats.push({ ...newBot(room.seats.length - 1, room.seats.length), ai: query.get('ai') || 'normal' }); for (const s of room.seats.slice(1)) s.temper = query.get('temper') || 'commander'; if (sides) room.seats.forEach((s, i) => { s.team = i % sides; }); if (query.has('watch')) room.seats[0].ai = 'normal'; if (query.has('own')) room.own = (await import('./ui/kinds.js')).typeOf(query.get('own')); play(); }
/** The workshop sends somebody here to play a game type: the table for a match alone, with that type on it. */
async function ownTable(id) { const doc = (await import('./ui/kinds.js')).typeOf(id); if (!doc) { front(); pill('This device does not have that kind of game.', 7000); return; } room = me.solo ? { ...fresh(), ...me.solo, seed: newSeed() } : fresh(); room.own = doc; if (MODES[room.mode]?.now) room.mode = 'conquest'; solo(); }

/** Brings the families of the realms in play, then opens the match. state: a match that is already running. seat -1: only to watch. share(): how others can come and watch. */
/** hold: { slot, head } when this match is to be kept on this device (src/keep.js). screen: what the device knew when it was kept. */
export async function open({ setup, state = null, screen = null, hold = null, link, seat, again, againText, leave, talk = null, clock = null, over = null, share = null, story = null, more = [], record = null, film = null }) {
  opening = true; menus.hide(); const load = menus.loading(); load.set(0.05, 'Gathering the realms'); try {
    const from = arrived ? 0.05 : 0.5, ready = arrived, pics = stocked(load); /* pictures, houses and trees come at the same time */ const homes = program().then(() => P.firstHouses(setup.players.map((p, i) => ({ realm: p.realm, hue: i, line: p.line, age: state ? state.players[i].charter : Math.max(setup.own ? setup.own.start?.age || 1 : MODES[setup.mode]?.charter || 1, setup.age || 1), own: i === seat })).sort((a, b) => b.own - a.own), (n, all) => { if (ready || arrived) load.set(from + (0.9 - from) * n / all, 'Gathering the realms'); })), both = Promise.all([pics, homes]); const air = state ? state.air : setup.land ? setup.land.air : MAPS[setup.map]?.air, trees = loadWoods(air, both.catch(() => {})); trees.catch(() => {}); await both; load.set(0.95, 'Marking out the land'); await trees; await new Promise((r) => setTimeout(r, 30)); back?.stop(); back = null; now?.stop(); dropWoods(air); const alone = !!link.alone;
    let end = null, gave = false; let keeper = null; now = P.createMatch({ stage, root: ui, setup, state, screen, link, me: seat, pictures, sound, talk, story, record: story || link.tape || me.tapes === false || (query.has('solo') && !query.has('tape')) ? null : record || {}, onscene: (S) => { end?.(); sound.scene(S.season, setup.players[0]?.realm); }, onmenu(m) { if (alone) link.paused = true; keeper?.keep(); menus.pause({ more: setup.own ? [['Rules of this match', () => m.g.rules(), 'book'], ...more] : more, alone, clock, S: m.S, seat, share: share?.() || null, resume() { link.paused = false; }, out: seat >= 0 && !m.S.players[seat].alive, resign: story || seat < 0 || m.S.over || !m.S.players[seat].alive ? null : () => { gave = true; link.paused = false; m.say({ k: 'resign' }); }, leave, afk: story || seat < 0 || m.S.over || !m.S.players[seat].alive || m.S.players[seat].afk ? null : (ai) => { link.paused = false; m.say({ k: 'afk', on: true, ai }); } }); }, onover(m) { sound.scene(seat < 0 ? 'title' : m.S.over && m.S.over.team === m.S.players[seat].team ? 'won' : 'lost'); over?.(m.S); end?.(); end = menus.end({ S: m.S, seat, gave, again: link.tape ? () => m.reel.jump(0) : again, againText: link.tape ? 'Watch again' : againText, leave, film: m.tape && m.S.over ? { ready: m.tape.ready, watch: film || ((id) => replay(id, front)) } : null }); } }); if (hold) { const m = now, stop = m.stop; keeper = createKeeper(hold.slot, m, { setup, head: hold.head, ends: () => !!m.story?.over || (seat >= 0 && !m.S.players[seat].alive), full() { m.hud?.say('There is no room left on this device: your progress is not kept.', { bad: true, ms: 9000 }); } }); m.stop = () => { keeper.stop(); stop(); }; } sound.scene(now.S.season, setup.players[seat]?.realm); warming = true; try { await Promise.race([now.view.warm(), new Promise((r) => setTimeout(r, 9000))]); } catch (e) { console.warn('warm:', e); } finally { warming = false; } last = performance.now(); Object.assign(window, { match: now, sound, stage }); load.done(); return now;
  } catch (e) { load.done(); fail(e); return null; } finally { opening = false; }
}
// ── recordings ──
/** This page is an older version of the game, kept for the recordings that were made with it (vite.config.js): it shows one, and goes back to the game of today. */
const OLD = /\/at-\w+\.html$/.test(location.pathname), versions = new Map(), older = (rules) => `./at-${rules}.html`;
/** Is that version still there? Only on a website, where the old files stay. */
const can = (rules) => { if (!BUILD || !/^\w{6,24}$/.test(rules)) return Promise.resolve(false); if (!versions.has(rules)) versions.set(rules, fetch(older(rules), { cache: 'no-store' }).then(async (r) => r.ok && (await r.text()).includes(`content="${rules}"`), () => false)); return versions.get(rules); };
const tapes = createTapes({ over: (...a) => menus.over(...a), sound, rules: LAWS, can, play: (id) => replay(id, () => { front(); if (!OLD) tapes.open(); }) });
/** On the first page, also when there is none yet: somebody may have been sent one as a file. */
const films = () => press(el('button.long.tofilms', icon('film'), 'Recorded matches'), () => { sound.ui('tap'); tapes.open(); });
/** A link to one of those of everybody. */
async function film(id) { try { const { fetchFilm } = await import('./net/gallery.js'); replay((await fetchFilm(id)).id, front); } catch (e) { console.warn(e); pill(e.why ? e.message : 'This recording is damaged.', 9000, 'film'); } }
/** Shows a recording. leave(): where to go afterwards. */
async function replay(id, leave) {
  const { take } = await import('./net/shelf.js'), { reelLink, begin } = await import('./net/reel.js'), no = (text) => { leave(); pill(text, 9000, 'film'); }; let t = null; try { t = await take(id); } catch (e) { console.warn(e); } if (!t) { no('This recording is not there any more.'); return; }
  if (t.rules !== LAWS) { if (!OLD && await can(t.rules)) location.assign(older(t.rules) + '?tape=' + encodeURIComponent(id)); else no('This recording was made with an older version of the game, which is not there any more.'); return; }
  let link, state; try { link = reelLink(t); state = await begin(t, link.tape); } catch (e) { console.warn(e); no('This recording is damaged.'); return; } await open({ setup: t.setup, state, link, seat: -1, leave });
}
/** A match against computers. from: one that was kept. */
const alone = (from = null) => open({ setup: from?.setup || setupOf(room), state: from?.state || null, screen: from?.screen || null, link: localLink({ orders: from?.orders }), seat: room.seats.findIndex((s) => s.me), again: () => { room.seed = room.land ? room.seed : newSeed(); play(); }, leave: front, hold: query.has('solo') ? null : { slot: 'solo', head: () => ({ room }) } });
function play() {
  if (update.go({ page: 'play', room })) return; const q = query.has('solo') ? null : peek('solo'); if (!q || q.tick < 5 * 60 * 20) { alone(); return; }
  menus.over('You have a match that is not finished', (shut) => el('div.col', { style: { width: 'min(420px, 80vw)' } }, el('p', { style: { margin: '0 0 4px' } }, `You played it for ${Math.round(q.tick / 1200)} minutes. A new match takes its place.`), menus.long('Go on with that match', () => { shut(); goOn(); }, '.gold', 'play'), menus.long('Begin the new one', () => { shut(); alone(); }, '', 'sword')));
}
async function goOn() { const q = await take('solo'); if (!q) { forget('solo'); front(); pill('That match cannot go on: it belongs to an older version of the game.', 7000); return; } room = q.room; alone(q); }
/** The campaigns: their menu, and one chapter after another. id: a chapter to open at once, step: for trying things out. */
let tales = null;
async function campaign(id = '', step = 0, last = false) {
  const [{ createCampaign, keeper, kept, latest, finished, choice, chose }, { createStory }, { allChapters }] = await Promise.all([import('./ui/campaign.js'), import('./ui/story.js'), import('./campaign/index.js')]);
  tales ||= createCampaign({ root: ui, menus, sound, back: Object.assign(() => { sound.story(''); front(); }, { menu: () => { sound.story(''); rest(); campaign(); } }), begin });
  async function begin(chapter, from = null) {
    menus.hide(); sound.story(chapter.id); const saved = from; if (saved) tell(saved); else if (query.has('quick')) tell(null); else tales.pages(chapter.before, () => tell(null));
    async function tell(q) {
      const setup = q?.setup || chapter.setup({ line: choice(), name: me.name }), link = localLink({ orders: q?.orders }), again = () => { link.paused = false; kept(chapter.id).then((k) => begin(chapter, k)); };
      await open({ setup, state: q?.state || null, screen: q?.screen || null, hold: { slot: 'tale', head: () => ({ chapter: chapter.id, title: chapter.title }) }, link, seat: 0, leave: tales_menu, more: [['Begin this part again', again, 'again'], ['Begin the chapter again', () => begin(chapter), 'left']], story: (match) => createStory({ match, chapter, sound, step: q?.step || 0, vars: q?.vars || null, mid: q?.mid || null, keep: keeper(chapter, setup), won(D) { if (D.c.v.line) chose(D.c.v.line); finished(chapter.id); sound.scene('won'); tales.pages(chapter.after, () => { sound.scene('title'); now?.stop(); now = null; scenery(); tales.finish(chapter); }); }, lost(text) { sound.scene('lost'); link.paused = true; tales.fail(chapter, text, again); } }) });
      if (now) Object.assign(window, { tale: now.story });
    }
  }
  function tales_menu() { sound.story(''); rest(); tales.menu(); }
  const ch = id && allChapters().find((q) => q.chapter.id === id)?.chapter; if (ch) begin(ch, step ? { step, vars: {} } : null); else if (last) { const q = await latest(), c = q && allChapters().find((k) => k.chapter.id === q.chapter)?.chapter; if (c) begin(c, q); else { forget('tale'); tales.menu(); } } else tales.menu();
}
const rest = () => { sound.scene('title'); now?.stop(); now = null; scenery(); }; let party = null;
async function friends(code = '', watch = false, back = null) { update.look(); if (!P) { const load = menus.loading(); load.set(0.5, 'Unrolling the maps'); try { await program(); } finally { load.done(); } } party = await P.joinParty({ root: ui, menus, open, rest, front, sound, films: replay, fresh: update, back: back?.page || back?.tries ? back : null, enter: friends, code: typeof code === 'string' ? code : '', watch: watch === true }); Object.assign(window, { party }); }
async function editor(at = null) {
  sound.scene(0, me.realm); menus.hide(); const load = menus.loading(); load.set(0.1, 'Unrolling the map'); await stocked(load); if (!bookOf('')) await loadWoods(''); await new Promise((r) => setTimeout(r, 30));
  back?.stop(); back = null; now?.stop(); now = P.createEditor({ stage, root: ui, menus, pictures, sound, show: query.get('editor') || '', at: at?.d ? at : null, acts: { leave: front, again: (at) => update.again({ page: 'editor', at }), proving, play(land) { room = { ...fresh(), land }; const n = land.starts.length; while (room.seats.length < n) room.seats.push(newBot(room.seats.length - 1, room.seats.length)); room.seats[0].name = me.name; const go = () => open({ setup: setupOf(room), link: localLink(), seat: 0, again: go, leave: editor }); go(); } } }); last = performance.now(); Object.assign(window, { editor: now }); load.done();
}
/** The proving ground: all weapons to try out, on its own land or on one from the editor. */
async function proving(land = null) {
  sound.scene(0, me.realm); menus.hide(); const load = menus.loading(); load.set(0.1, 'Building eight towns'); try {
    await stocked(load); const all = P.provingSeats(land).slice(0, land ? Math.max(2, land.starts.length) : 8); await Promise.all([P.firstHouses(all, (n, of) => load.set(0.1 + 0.8 * n / of)), loadWoods(land?.air || '')]); load.set(0.95, 'Bringing the powder'); await new Promise((r) => setTimeout(r, 30));
    back?.stop(); back = null; now?.stop(); dropWoods(land?.air || ''); now = P.createProving({ stage, root: ui, menus, pictures, sound, land, acts: { leave: editor } }); now.pack = () => ({ page: 'proving', land }); last = performance.now(); load.done();
  } catch (e) { load.done(); fail(e); }
}
boot().catch(fail);
