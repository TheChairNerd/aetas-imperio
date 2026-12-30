// Talking with the others: live voice and short written lines, to your allies alone or to everybody. Whom the voice is for and whom the written lines are for are two choices.
// Spectators are heard only when one of the players lets them in; until then they write to each other, and may ask.
import { el, press, icon, clear } from '../ui/dom.js';
import { TEAM_CSS } from '../view/shared.js';
import { me, save } from '../store.js';
import { createVoice } from './voice.js';
/** For allies; the first three also show them the place one is looking at. */
const HERE = ['Attack here!', 'Help me here!', 'Look here!'], ALLIES = [...HERE, 'On my way!', 'Wait for me', 'I need food', 'I need gold', 'Well done!'], OPEN = ['Good luck!', 'Well played!', 'Good game!', 'Shall we make peace?', 'I am coming for you!', 'One moment, please'];
const WAYS = { team: { name: 'Allies', ic: 'shield', hint: 'Write to your allies', note: 'Only your allies read this' }, all: { name: 'Everybody', ic: 'chat', hint: 'Write to everybody', note: 'Everybody reads this, also those who watch' }, bench: { name: 'Spectators', ic: 'eye', hint: 'Write to the other spectators', note: 'Only the others who watch read this' } };
const CHEER = ['Well done!', 'What a battle!', 'Did you see that?', 'Who will win?'], BONE = '#d8cdb4';

/** note(title, text, more): shows a sheet. safe: the address where the browser allows the microphone. */
export function createTalk(net, { note, safe = '', sound = null }) {
  let cheats = null, stream = null, busy = false, room = null, asked = -1e9, crowds = new Set(), mine = null, held = false, list = null, box = null, page = null, land = null, bell = null, unread = 0, lobbyLog = null; const mics = new Set(), marks = new Map(), loud = new Map(), past = [], writers = new Set();
  const push = () => me.mic === 'push', open = () => !!stream && (!push() || held), seatOf = (pid) => room?.seats.findIndex((s) => s.pid === pid) ?? -1, inTint = (n) => (n >= 0 ? TEAM_CSS[n % 16] : BONE), known = (pid) => room?.seats.find((s) => s.pid === pid) || room?.watchers?.find((w) => w.pid === pid), looks = () => !!room?.watching, /* a spectator whom nobody has let in yet */ dumb = () => looks() && !mine?.heard, alone = () => !room || !mine || looks() || !room.seats.some((s) => s !== mine && !s.ai && s.team === mine.team);
  const voice = createVoice({ net, ice: net.ice, onChange: () => paint(), onLevel(pid, v) { for (const e of marks.get(pid) || []) e.style.setProperty('--l', v == null ? 0 : (0.35 + 0.65 * v).toFixed(2)); const was = loud.has(pid); if (v == null) loud.delete(pid); else loud.set(pid, v); if (was !== loud.has(pid)) { sound?.duck?.(loud.size > 0); speakers(); } } }); voice.setVolume(me.voices);
  function paint() {
    if (sound) sound.mic = !!stream; for (const b of mics) { const on = open(); b.classList.toggle('live', on); b.classList.toggle('armed', !!stream && !on); const t = dumb() ? 'Ask the players to let you talk' : !stream ? 'Turn on the microphone' : push() ? 'Hold to talk' : 'Turn off the microphone'; b.title = t; b.setAttribute('aria-label', t); const i = b.querySelector('.ic'); i?.replaceWith(icon(stream ? 'mic' : 'micoff')); if (b.word) b.word.textContent = dumb() ? 'Ask to talk with them' : !stream ? 'Turn on the microphone' : push() ? 'Hold to talk' : 'The others hear you'; }
    for (const [pid, set] of marks) for (const e of set) { const st = voice.status(pid), m = voice.isMuted(pid); e.className = 'vox ' + (m ? 'muted' : st); e.title = m ? 'Silenced. Press to hear them again.' : { direct: 'Voice is linked. Press to silence.', relay: 'Voice is linked through the host. Press to silence.', connecting: 'Linking voice…', none: 'No voice' }[st]; }
  }
  const gate = () => { if (stream) for (const t of stream.getAudioTracks()) t.enabled = open(); paint(); }, shut = () => { if (stream) for (const t of stream.getTracks()) t.stop(); stream = null; voice.setMic(null); paint(); };
  /** A spectator would like to talk: the players see it, and one of them may let them in. */
  function ask() { const t = performance.now(), soon = t - asked < 15000; if (!soon) { asked = t; net.send({ t: 'ask' }); } line({ name: '', text: soon ? 'You have just asked. Give them a moment.' : 'The players see that you would like to talk. One of them can let you in.', seat: -1, own: true }); }
  async function mic() {
    if (dumb()) { ask(); return; } if (busy) return; busy = true; try {
      if (stream) shut(); else { if (!navigator.mediaDevices) { note('Voice', safe ? 'Browsers only hand out the microphone on a safe address. Open the game there and you can talk. The browser will warn once, because the certificate was made at home: choose to continue.' : 'This browser does not hand out the microphone here.', safe ? { text: 'Go to the safe address', act: () => { net.close(); setTimeout(() => { location.href = safe; }, 200); } } : null); busy = false; return; }
        const s = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } }); stream = s; s.getAudioTracks()[0].onended = () => { if (stream === s) shut(); }; voice.setMic(s); gate(); }
    } catch (e) { stream = null; note('Voice', e.name === 'NotAllowedError' ? 'The browser has blocked the microphone. Allow it for this page and press again.' : e.name === 'NotFoundError' ? 'No microphone was found.' : 'The microphone could not be opened.'); } busy = false; paint();
  }
  /** Press to switch, or hold to talk when that is what the player chose. */
  function wire(b) { b.addEventListener('pointerdown', (e) => { if (stream && push()) { held = true; gate(); try { b.setPointerCapture(e.pointerId); } catch { /* fine */ } } }); const up = () => { if (held) { held = false; gate(); } }; b.addEventListener('pointerup', up); b.addEventListener('pointercancel', up); press(b, () => { if (!stream || !push()) mic(); }); mics.add(b); paint(); return b; }
  function speakers() { if (!page) return; const who = page.querySelector('.who-talks'); clear(who); for (const pid of loud.keys()) { const q = known(pid); if (q) who.append(el('div', el('span.dot', { style: { background: inTint(seatOf(pid)) } }), icon('mic'), ' ' + q.name)); } }
  /** Whom one may write to at the moment. A table without allies has only one way, and so has a spectator whom nobody has let in. */
  const ways = () => (looks() ? (dumb() ? ['bench'] : ['all', 'bench']) : alone() ? ['all'] : ['team', 'all']), liked = () => { const l = ways(); return !looks() && l.includes(me.chat) ? me.chat : l[0]; };
  const count = (n) => { unread = n; if (bell) bell.textContent = n ? (n > 9 ? '9+' : n) : ''; };
  /** more: a button that belongs to the line. */
  function line(m, more = null) {
    const way = !m.name ? '' : m.side ? 'team' : m.quiet ? 'bench' : 'all', sign = m.side ? 'Allies' : m.quiet ? 'Spectators' : m.seat === -1 && m.name ? 'Watching' : way && ways().length > 1 ? 'Everybody' : '', at = m.at && land;
    const e = () => { const x = el('div' + (way ? '.' + way : ''), sign ? el('i.whom', sign) : '', el('b', { style: { color: inTint(m.seat ?? Math.max(0, seatOf(m.from))) } }, m.name), el('span', m.text), at ? icon('right') : '', more?.() || ''); if (at) { x.classList.add('spot'); x.title = 'Go there'; press(x, () => land.go(...m.at)); } return x; };
    past.push(e); if (past.length > 40) past.shift(); for (const l of [list, lobbyLog]) if (l?.isConnected) { l.append(e()); l.scrollTop = 1e6; } const other = !m.own && m.from !== mine?.pid; if (page) { const x = e(), l = page.querySelector('.lines'); l.append(x); while (l.children.length > 5) l.firstChild.remove(); setTimeout(() => x.remove(), m.ask ? 25000 : 11000); if (other && m.name && !box) count(unread + 1); } if (at) land.ping(...m.at); if (other) sound?.ui('chat');
  }
  const letIn = (pid) => { const b = press(el('button.let', { type: 'button' }, 'Let in'), () => { net.send({ t: 'hear', pid, on: true }); b.remove(); }); b.title = 'They can talk with all of you, until somebody takes them out again'; return b; };
  const say = (text, way, at = null) => { text = text.trim(); if (text && page && cheats?.word(text)) { sound?.ui?.('set'); return; } if (text) net.send({ t: 'say', text, to: way, ...(at && way === 'team' ? { at: [at.x, at.y] } : {}) }); };
  /** The field for writing, and beside it whom it is for. after(): when something was sent, or it was left. turned(way): another choice. */
  function writer({ after, turned, first = null } = {}) {
    let way = first && ways().includes(first) ? first : liked(); const to = el('div.whoto', { role: 'group' }), i = el('input', { type: 'text', maxLength: 200, autocomplete: 'off', enterKeyHint: 'send' }), send = () => { say(i.value, way); i.value = ''; };
    const draw = () => { const l = ways(); clear(to); to.style.display = l.length > 1 ? '' : 'none'; if (l.length > 1) for (const k of l) { const b = press(el(`button.way.${k}${k === way ? '.on' : ''}`, { type: 'button', 'aria-pressed': String(k === way) }, icon(WAYS[k].ic), WAYS[k].name), () => pick(k)); b.title = WAYS[k].note; to.append(b); } i.placeholder = WAYS[way].hint; i.dataset.to = way; }, pick = (k) => { way = k; if (!looks()) save({ chat: k }); draw(); turned?.(k); };
    i.addEventListener('keydown', (e) => { e.stopPropagation(); const l = ways(); if (e.key === 'Enter') { send(); after?.(); } else if (e.key === 'Escape') after?.(); else if (e.key === 'Tab' && l.length > 1) { e.preventDefault(); pick(l[(l.indexOf(way) + 1) % l.length]); } });
    draw(); return { to, i, send, get way() { return way; }, sync() { const l = ways(); if (!l.includes(way)) { way = liked(); turned?.(way); } draw(); } };
  }
  /** Whom the microphone is for. */
  const nearby = () => me.hears === 'team', heard = (pid) => !nearby() || alone() || room.seats[seatOf(pid)]?.team === mine.team;
  function hearers() { const e = el('div.whoto.hears', { role: 'group' }), draw = () => { clear(e); e.style.display = alone() ? 'none' : ''; e.append(el('span', icon('mic'), 'Your voice')); for (const k of ['team', 'all']) { const on = (k === 'team') === nearby(), b = press(el(`button.way.${k}${on ? '.on' : ''}`, { type: 'button', 'aria-pressed': String(on) }, WAYS[k].name), () => { save({ hears: k }); voice.setHeard(heard); draw(); }); b.title = 'Who hears you'; e.append(b); } }; draw(); return { e, sync: draw }; }
  /** Everybody who watches, one line each. Players let them into the talk or take them out; the host may send them away. */
  function crowd({ drop = false, table = false } = {}) {
    const e = el('div.crowd'), draw = () => {
      const at = e.scrollTop, rank = (w) => (w.me ? 0 : w.asks ? 1 : w.heard ? 2 : w.guest ? 4 : 3), list = (room?.watchers || []).filter((w) => !w.away).sort((a, b) => rank(a) - rank(b)); clear(e); e.style.display = list.length ? '' : 'none'; if (!list.length) return; e.append(el('small', dumb() && !table ? 'Watching. Until a player lets you in, only the others who watch read what you write.' : list.length > 3 ? `${list.length} people are watching` : 'Watching'));
      for (const w of list) { const act = looks() ? (w.me && !w.heard && !table ? press(el('button.let', { type: 'button' }, 'Ask to talk'), ask) : el('i', w.heard ? 'may talk' : '')) : press(el('button.let' + (w.heard ? '.out' : ''), { type: 'button' }, w.heard ? 'Take out' : 'Let in'), () => net.send({ t: 'hear', pid: w.pid, on: !w.heard })); if (!looks()) act.title = w.heard ? 'Nobody but the other spectators hears them any more' : 'They can talk with all of you'; e.append(el('div' + (w.asks && !looks() ? '.asks' : ''), icon(w.asks && !looks() ? 'mic' : 'eye'), el('b', w.name + (w.me ? ' (you)' : ''), w.asks && !looks() ? el('i', ' would like to talk') : ''), w.heard && !w.me ? mark(w.pid) : '', act, drop ? press(el('button.x', { type: 'button', 'aria-label': 'Remove' }, '×'), () => net.send({ t: 'drop', pid: w.pid })) : '')); }
      e.scrollTop = at;
    }; e.draw = draw; for (const c of crowds) if (!c.isConnected) crowds.delete(c); setTimeout(() => crowds.add(e), 0); draw(); return e;
  }
  /** A small mark beside somebody's name: glows while they talk, silences them when pressed. */
  function mark(pid) { const e = press(el('button.vox', { type: 'button' }, icon('mic')), () => { voice.mute(pid, !voice.isMuted(pid)); paint(); }); const s = marks.get(pid) || marks.set(pid, new Set()).get(pid); for (const o of s) if (!o.isConnected) s.delete(o); s.add(e); paint(); return e; }
  function closeBox() { box?.remove(); box = null; list = null; }
  /** first: whom to write to this time, whatever was chosen before. */
  function openBox(first = null) {
    if (box) { closeBox(); return; } const quick = el('div.row.quick'), phrases = (way) => { clear(quick); for (const q of looks() ? CHEER : way === 'team' ? ALLIES : OPEN) { const here = way === 'team' && HERE.includes(q) && land, b = press(el('button.btn.lab', here ? icon('eye') : '', q), () => { say(q, w.way, here ? land.at() : null); closeBox(); }); if (here) b.title = 'Your allies see the place you are looking at'; quick.append(b); } };
    const w = writer({ after: closeBox, turned: phrases, first: typeof first === 'string' ? first : null }), mic = hearers(), shut = press(el('button.btn', { 'aria-label': 'Close' }, icon('no')), closeBox); phrases(w.way); list = el('div.log', past.slice(-30).map((e) => e())); count(0);
    box = el('div.say.oak', el('div.row.head', w.to, ways().length > 1 ? '' : el('b', 'Say something'), shut), list, el('div.row', w.i, press(el('button.btn', { 'aria-label': 'Send' }, icon('ok')), () => { w.send(); closeBox(); })), quick, mic.e, crowd(), cheats ? cheats.panel(closeBox) : ''); box.style.pointerEvents = 'auto'; page.parentNode.append(box); list.scrollTop = 1e6; if (!document.body.classList.contains('touch')) w.i.focus();
  }
  net.on.say = line;
  return {
    voice, line, crowd, mark, /** m.watch: it is about a spectator; players get a button to let them in. */ news(text, m = {}) { line({ name: '', text, seat: 0, ask: m.ask }, m.watch && !looks() ? () => (room?.watchers?.find((w) => w.pid === m.watch)?.heard ? '' : letIn(m.watch)) : null); },
    /** Who is at the table now. */
    sync(r) { room = r; mine = r.seats.find((s) => s.me) || r.watchers?.find((w) => w.me); if (dumb() && stream) shut(); if (mine) voice.sync(mine.pid, dumb() ? [] : [...r.seats.filter((s) => !s.ai && !s.away), ...(r.watchers || []).filter((w) => w.heard && !w.away)].map((s) => s.pid)); voice.setHeard(heard); for (const w of writers) w.sync(); for (const c of crowds) if (c.isConnected) c.draw(); else crowds.delete(c); paint(); },
    /** For the lobby: the microphone and the written lines. */
    lobby() { const word = el('span'), b = el('button.long', icon('micoff'), word); b.word = word; wire(b); const w = writer(), v = hearers(); writers.clear(); writers.add(w); writers.add(v); lobbyLog = el('div.log'); return el('div.chat', b, v.e, lobbyLog, w.to, w.i); },
    // in a match
    /** around: { at(), go(x, y), ping(x, y) } of the land that is being looked at. */
    /** Opens the window for writing, with whatever is in it at the moment. */
    show() { setTimeout(() => { if (page) { closeBox(); openBox(); } }, 0); },
    buttons(top, btn, live, codes = null, around = null) { cheats = codes; land = around; closeBox(); page = el('div.talk', el('div.who-talks'), el('div.lines')); live.append(page); const b = btn('.mic', 'micoff', 'Microphone', () => {}); const fresh = b.cloneNode(true); const speak = btn('', 'chat', 'Say something ( Enter; with Shift to everybody )', () => openBox()); bell = el('span.n'); speak.append(bell); count(0); top.append(wire(fresh), speak); voice.setVolume(me.voices); },
    key(e, down) { if (!down) { if (held && e.key.toLowerCase() === 'b') { held = false; gate(); } return false; } if (e.key === 'Enter' && page) { openBox(e.shiftKey ? 'all' : null); return true; } if (e.key.toLowerCase() === 'b' && !e.repeat) { if (!stream) mic(); else if (push()) { held = true; gate(); } else mic(); return true; } return false; },
    out() { page = land = bell = null; closeBox(); }, stop() { shut(); voice.stop(); loud.clear(); sound?.duck?.(false); page = land = bell = null; }, refresh() { voice.setVolume(me.voices); gate(); }, save,
  };
}
