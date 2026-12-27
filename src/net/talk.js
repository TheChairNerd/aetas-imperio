// Talking with the others: live voice and short written lines, to everybody or only to your own side.
// Spectators are heard only when one of the players lets them in; until then they write to each other, and may ask.
import { el, press, icon, clear } from '../ui/dom.js';
import { TEAM_CSS } from '../view/shared.js';
import { me, save } from '../store.js';
import { createVoice } from './voice.js';
const QUICK = ['Attack now!', 'Help me!', 'Wait for me', 'I need grain', 'Look at the river', 'Well done!'], CHEER = ['Well done!', 'What a battle!', 'Did you see that?', 'Who will win?'], BONE = '#d8cdb4';

/** note(title, text, more): shows a sheet. safe: the address where the browser allows the microphone. */
export function createTalk(net, { note, safe = '', sound = null }) {
  let cheats = null, stream = null, busy = false, room = null, asked = -1e9, crowds = new Set(), mine = null, side = false, held = false, list = null, box = null, page = null; const mics = new Set(), marks = new Map(), loud = new Map(), past = [];
  const push = () => me.mic === 'push', open = () => !!stream && (!push() || held), seatOf = (pid) => room?.seats.findIndex((s) => s.pid === pid) ?? -1, inTint = (n) => (n >= 0 ? TEAM_CSS[n % 8] : BONE), known = (pid) => room?.seats.find((s) => s.pid === pid) || room?.watchers?.find((w) => w.pid === pid), looks = () => !!room?.watching, /* a spectator whom nobody has let in yet */ dumb = () => looks() && !mine?.heard, alone = () => !room || !mine || looks() || !room.seats.some((s) => s !== mine && !s.ai && s.team === mine.team);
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
  /** more: a button that belongs to the line. */
  function line(m, more = null) { const e = () => el('div', el('b', { style: { color: inTint(m.seat ?? Math.max(0, seatOf(m.from))) } }, m.name + (m.side ? ' (side)' : m.quiet ? ' (spectators)' : m.seat === -1 && m.name ? ' (watching)' : '')), m.text, more?.() || ''); past.push(e); if (past.length > 40) past.shift(); if (list) { list.append(e()); list.scrollTop = 1e6; } if (page) { const x = e(), at = page.querySelector('.lines'); at.append(x); while (at.children.length > 5) at.firstChild.remove(); setTimeout(() => x.remove(), m.ask ? 25000 : 9000); } if (!m.own && m.from !== mine?.pid) sound?.ui('chat'); }
  const letIn = (pid) => { const b = press(el('button.let', { type: 'button' }, 'Let in'), () => { net.send({ t: 'hear', pid, on: true }); b.remove(); }); b.title = 'They can talk with all of you, until somebody takes them out again'; return b; };
  const say = (text) => { text = text.trim(); if (text && page && cheats?.word(text)) { sound?.ui?.('set'); return; } if (text) net.send({ t: 'say', text, to: side && !alone() ? 'team' : 'all' }); }, field = (after) => { const i = el('input', { type: 'text', maxLength: 200, placeholder: 'Say something', autocomplete: 'off', enterKeyHint: 'send' }); i.addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Enter') { say(i.value); i.value = ''; after?.(); } if (e.key === 'Escape') after?.(); }); return i; };
  const toWhom = () => { if (alone()) return ''; const b = press(el('button.btn.lab', side ? 'My side' : 'All'), () => { side = !side; voice.setHeard(heard); b.textContent = side ? 'My side' : 'All'; }); b.title = 'Who hears you'; return b; }, heard = (pid) => !side || alone() || room.seats[seatOf(pid)]?.team === mine.team;
  /** Everybody who watches, one line each. Players let them into the talk or take them out; the host may send them away. */
  function crowd({ drop = false, table = false } = {}) {
    const e = el('div.crowd'), draw = () => {
      clear(e); const list = (room?.watchers || []).filter((w) => !w.away); e.style.display = list.length ? '' : 'none'; if (!list.length) return; e.append(el('small', dumb() && !table ? 'Watching. Until a player lets you in, only the others who watch read what you write.' : 'Watching'));
      for (const w of list) { const act = looks() ? (w.me && !w.heard && !table ? press(el('button.let', { type: 'button' }, 'Ask to talk'), ask) : el('i', w.heard ? 'may talk' : '')) : press(el('button.let' + (w.heard ? '.out' : ''), { type: 'button' }, w.heard ? 'Take out' : 'Let in'), () => net.send({ t: 'hear', pid: w.pid, on: !w.heard })); if (!looks()) act.title = w.heard ? 'Nobody but the other spectators hears them any more' : 'They can talk with all of you'; e.append(el('div', icon('eye'), el('b', w.name + (w.me ? ' (you)' : '')), w.heard && !w.me ? mark(w.pid) : '', act, drop ? press(el('button.x', { type: 'button', 'aria-label': 'Remove' }, '×'), () => net.send({ t: 'drop', pid: w.pid })) : '')); }
    }; e.draw = draw; for (const c of crowds) if (!c.isConnected) crowds.delete(c); setTimeout(() => crowds.add(e), 0); draw(); return e;
  }
  /** A small mark beside somebody's name: glows while they talk, silences them when pressed. */
  function mark(pid) { const e = press(el('button.vox', { type: 'button' }, icon('mic')), () => { voice.mute(pid, !voice.isMuted(pid)); paint(); }); const s = marks.get(pid) || marks.set(pid, new Set()).get(pid); for (const o of s) if (!o.isConnected) s.delete(o); s.add(e); paint(); return e; }
  function closeBox() { box?.remove(); box = null; }
  function openBox() { if (box) { closeBox(); return; } const i = field(closeBox); box = el('div.say.oak', el('div.row', toWhom(), i, press(el('button.btn', { 'aria-label': 'Send' }, icon('ok')), () => { say(i.value); closeBox(); }), press(el('button.btn', { 'aria-label': 'Close' }, icon('no')), closeBox)), crowd(), el('div.row.quick', (looks() ? CHEER : QUICK).map((q) => press(el('button.btn.lab', q), () => { say(q); closeBox(); }))), cheats ? cheats.panel(closeBox) : ''); box.style.pointerEvents = 'auto'; page.parentNode.append(box); if (!document.body.classList.contains('touch')) i.focus(); }
  net.on.say = line;
  return {
    voice, line, crowd, mark, /** m.watch: it is about a spectator; players get a button to let them in. */ news(text, m = {}) { line({ name: '', text, seat: 0, ask: m.ask }, m.watch && !looks() ? () => (room?.watchers?.find((w) => w.pid === m.watch)?.heard ? '' : letIn(m.watch)) : null); },
    /** Who is at the table now. */
    sync(r) { room = r; mine = r.seats.find((s) => s.me) || r.watchers?.find((w) => w.me); if (dumb() && stream) shut(); if (mine) voice.sync(mine.pid, dumb() ? [] : [...r.seats.filter((s) => !s.ai && !s.away), ...(r.watchers || []).filter((w) => w.heard && !w.away)].map((s) => s.pid)); voice.setHeard(heard); for (const c of crowds) if (c.isConnected) c.draw(); else crowds.delete(c); paint(); },
    /** For the lobby: the microphone and the written lines. */
    lobby() { const word = el('span'), b = el('button.long', icon('micoff'), word); b.word = word; wire(b); list = el('div.log'); return el('div.chat', b, list, field()); },
    // in a match
    buttons(top, btn, live, codes = null) { cheats = codes; closeBox(); page = el('div.talk', el('div.who-talks'), el('div.lines')); live.append(page); const b = btn('.mic', 'micoff', 'Microphone', () => {}); const fresh = b.cloneNode(true); top.append(wire(fresh), btn('', 'chat', 'Say something', openBox)); voice.setVolume(me.voices); },
    key(e, down) { if (!down) { if (held && e.key.toLowerCase() === 'b') { held = false; gate(); } return false; } if (e.key === 'Enter' && page) { openBox(); return true; } if (e.key.toLowerCase() === 'b' && !e.repeat) { if (!stream) mic(); else if (push()) { held = true; gate(); } else mic(); return true; } return false; },
    out() { page = null; closeBox(); }, stop() { shut(); voice.stop(); loud.clear(); sound?.duck?.(false); page = null; }, refresh() { voice.setVolume(me.voices); gate(); }, save,
  };
}
