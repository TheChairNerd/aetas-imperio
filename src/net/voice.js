// Voice chat between the people at an online table, in the waiting room and in the game.
// Three ways for two players to hear each other, tried in this order:
//   1. DIRECT: one audio link straight between the two browsers (WebRTC). Best sound, least delay, costs nothing.
//      The referee only passes the few small notes that set it up (`rtc`), never the sound.
//   2. THROUGH A RELAY OF YOUR OWN (optional): the same direct link, but routed through a TURN server when one is
//      named in VITE_HM_ICE (a JSON list of ICE servers, read when the game is built). Nothing is set by default.
//   3. THROUGH THE REFEREE: when a pair still has no link after a few seconds, each sends the other short pieces of
//      sound over the game's own connection (`vox`). Telephone quality and about half a second behind, but it works
//      wherever the game itself works. Only sent while you are actually speaking.
// A player's setting can force one way: 'auto' (all of the above), 'direct' (never through the referee),
// 'relay' (always through the referee). People are named by the public id the referee gives each seat (`pid`).
const onTap = (f) => { for (const k of ['pointerup', 'keydown']) addEventListener(k, f, { capture: true, passive: true }); }, ICE = [];      // on a home network the devices find each other by themselves, nobody outside is asked; a table on the internet brings its own list
try { const more = JSON.parse(import.meta.env.VITE_HM_ICE || '[]'); if (Array.isArray(more)) ICE.push(...more); } catch { /* not valid JSON: ignored */ }
const RATE = 12000, CHUNK = 2400, WAIT = 7000;          // relay sound: 12 kHz, 0.2 s pieces; how long a direct link gets before the fallback
// 8-bit "mu-law": the old telephone trick, one byte a sample with more detail where the ear needs it
const enc = (f) => { const s = Math.max(-1, Math.min(1, f)), m = Math.log1p(255 * Math.abs(s)) / Math.log(256); return Math.round(((s < 0 ? -m : m) + 1) * 127.5); };
const dec = (b) => { const y = b / 127.5 - 1; return Math.sign(y) * (256 ** Math.abs(y) - 1) / 255; };

/**
 * createVoice({ net, onLevel, onChange })
 *   sync(myPid, pids)   the other people at the table now; links the new ones, drops the ones who left
 *   stop()              leave the table
 *   setMic(stream)      the microphone's stream, or null to stop sending
 *   setVolume(v) · mute(pid, on) · isMuted(pid) · setMode('auto' | 'direct' | 'relay')
 *   status(pid)         'direct' | 'relay' | 'connecting' | 'none'
 * onLevel(pid, level 0..1, or null when silent) drives that person's glow. onChange() fires when a link changes.
 */
export function createVoice({ net, ice = [], onLevel = () => {}, onChange = () => {} }) {
  const peers = new Map();            // pid -> { born, id, pc, audio, el, an, relay: { gain, an, n0, t0 }, lvl, hold, state }
  const muted = new Set(); let heard = () => true;            // heard(pid): may this person hear me? (everybody, or only my side)
  let me = null, mic = null, volume = 1, ac = null, raf = 0, live = false, mode = 'auto';
  let tap = null, seq = 0, pend = [], gate = 0, step = 0, acc = 0, cnt = 0, phase = 0;
  const audio = () => { try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); if (ac.state !== 'running') ac.resume().catch(() => {}); } catch { ac = null; } return ac; };
  onTap(() => { if (!live) return; if (ac && ac.state !== 'running') ac.resume().catch(() => {}); for (const x of peers.values()) if (x.el && x.el.paused && x.el.srcObject) x.el.play().catch(() => {}); });      // whatever the browser held back, or the system stopped
  const send = (to, d) => net.send({ t: 'rtc', to, d });
  const direct = (x) => !!x.pc && x.state === 'connected';
  /** Who has to be reached through the referee right now. */
  const viaReferee = (x) => mode !== 'direct' && !direct(x) && (mode === 'relay' || x.state === 'failed' || performance.now() - x.born > WAIT);
  const level = (an, buf, scale) => { an.getByteTimeDomainData(buf); let sum = 0; for (const b of buf) sum += (b - 128) ** 2; return Math.min(1, Math.sqrt(sum / buf.length) / scale); };

  function hangUp(x) {
    clearTimeout(x.retry); clearTimeout(x.iceT);
    if (x.pc) { try { x.pc.onicecandidate = x.pc.ontrack = x.pc.onconnectionstatechange = null; x.pc.close(); } catch { /* already closed */ } }
    if (x.el) { x.el.pause(); x.el.srcObject = null; }
    x.pc = x.audio = x.el = x.an = null; x.id = null; if (x.state !== 'failed') x.state = 'new';
  }
  function drop(pid) { const x = peers.get(pid); if (!x) return; hangUp(x); if (x.relay) { try { x.relay.gain.disconnect(); } catch { /* gone */ } } peers.delete(pid); onLevel(pid, null); onChange(); }
  // every call carries its own number: an answer or an address that belongs to an earlier, replaced call is ignored
  function call(pid, x, id) {
    hangUp(x); x.state = 'connecting'; x.id = id;
    const pc = x.pc = new RTCPeerConnection({ iceServers: [...ICE, ...ice] }); x.ice = []; x.iceT = 0;
    const flush = () => { x.iceT = 0; if (x.ice.length) send(pid, { k: 'ice', id, d: x.ice.splice(0) }); };      // addresses go out in small batches
    pc.onicecandidate = (e) => { if (e.candidate) { x.ice.push(e.candidate.toJSON()); if (!x.iceT) x.iceT = setTimeout(flush, 250); } else { clearTimeout(x.iceT); flush(); } };
    pc.ontrack = (e) => {
      if (e.track.kind !== 'audio') return;
      const stream = (e.streams && e.streams[0]) || new MediaStream([e.track]);
      // an <audio> element plays it (browsers only run a remote stream that an element is playing); a meter listens beside it
      x.el = x.el || new Audio(); x.el.autoplay = true; x.el.playsInline = true; x.el.srcObject = stream; x.el.volume = muted.has(pid) ? 0 : volume;
      x.el.play().catch(() => {});
      try { if (audio()) { x.an = ac.createAnalyser(); x.an.fftSize = 512; ac.createMediaStreamSource(stream).connect(x.an); } } catch { x.an = null; }
    };
    pc.onconnectionstatechange = () => {
      if (x.pc !== pc) return;
      x.state = pc.connectionState === 'connected' ? 'connected' : pc.connectionState === 'failed' ? 'failed' : 'connecting'; onChange();
      if (pc.connectionState === 'failed' || pc.connectionState === 'disconnected') {
        // keep trying in the background (the referee carries the sound meanwhile); the lower id always makes the call
        clearTimeout(x.retry); x.retry = setTimeout(() => { if (live && peers.get(pid) === x && !direct(x)) link(pid, x); }, pc.connectionState === 'failed' ? 4000 : 8000);
      }
    };
    return pc;
  }
  function tune(x) {       // tuned for talking: small, and it never starves the game's own messages
    const s = x.audio && x.audio.sender; if (!s || !s.getParameters) return;
    try { const p = s.getParameters(); if (!p.encodings || !p.encodings.length) return; for (const e of p.encodings) e.maxBitrate = 32000; s.setParameters(p).catch(() => {}); } catch { /* not yet */ }
  }
  const track = (pid) => (mic && heard(pid) ? mic.getAudioTracks()[0] || null : null);
  async function dial(pid, x) {
    const pc = call(pid, x, Math.random().toString(36).slice(2, 10));
    try {
      x.audio = pc.addTransceiver('audio', { direction: 'sendrecv' }); if (track(pid)) await x.audio.sender.replaceTrack(track(pid));
      const offer = await pc.createOffer(); await pc.setLocalDescription(offer);
      send(pid, { k: 'offer', id: x.id, d: { type: offer.type, sdp: offer.sdp } }); tune(x);
    } catch { if (x.pc === pc) { hangUp(x); x.state = 'failed'; onChange(); } }
  }
  /** The lower id calls; the higher id asks to be called. */
  const link = (pid, x) => { if (mode === 'relay' || typeof RTCPeerConnection === 'undefined') { hangUp(x); x.state = 'failed'; onChange(); return; } if (me < pid) dial(pid, x); else send(pid, { k: 'want' }); };

  async function signal(from, s) {
    const x = peers.get(from); if (!live || !x || !s || typeof s.k !== 'string') return;
    if (mode === 'relay' || typeof RTCPeerConnection === 'undefined') return;
    try {
      if (s.k === 'want') { if (me < from) dial(from, x); return; }
      if (s.k === 'offer') {
        const pc = call(from, x, String(s.id));                // a fresh call replaces a stale one
        await pc.setRemoteDescription(s.d);
        const tr = pc.getTransceivers().find((t) => t.receiver && t.receiver.track && t.receiver.track.kind === 'audio');
        if (tr) { tr.direction = 'sendrecv'; x.audio = tr; if (track(from)) await tr.sender.replaceTrack(track(from)); }
        const ans = await pc.createAnswer(); await pc.setLocalDescription(ans);
        send(from, { k: 'answer', id: x.id, d: { type: ans.type, sdp: ans.sdp } }); tune(x);
      } else if (s.k === 'answer') {
        if (x.pc && x.id === s.id && x.pc.signalingState === 'have-local-offer') await x.pc.setRemoteDescription(s.d);
      } else if (s.k === 'ice') {
        if (x.pc && x.id === s.id) for (const c of Array.isArray(s.d) ? s.d.slice(0, 40) : []) { try { await x.pc.addIceCandidate(c); } catch { /* a late address */ } }
      }
    } catch { /* a broken note from the other side: the retry will sort it out */ }
  }

  // ---- the fallback: sound through the referee ----
  /** Taps the microphone: 12 kHz, 0.2 s pieces, sent only while speaking and only to those with no direct link. */
  function tapMic() {
    if (tap) { try { tap.src.disconnect(); tap.node.disconnect(); tap.mute.disconnect(); } catch { /* gone */ } tap = null; }
    if (!mic || !live || !audio() || !ac.createScriptProcessor) return;
    const src = ac.createMediaStreamSource(mic), node = ac.createScriptProcessor(2048, 1, 1), mute = ac.createGain(); mute.gain.value = 0;
    step = ac.sampleRate / RATE; acc = 0; cnt = 0; pend = [];
    node.onaudioprocess = (e) => {
      const to = []; for (const [pid, x] of peers) if (viaReferee(x) && heard(pid)) to.push(pid);
      if (!to.length) { pend = []; return; }
      const d = e.inputBuffer.getChannelData(0); let peak = 0;
      for (let i = 0; i < d.length; i++) {                     // average the samples that fall into each 12 kHz slot
        acc += d[i]; cnt++; const a = Math.abs(d[i]); if (a > peak) peak = a;
        if (++phase >= step) { pend.push(acc / cnt); acc = 0; cnt = 0; phase -= step; }
      }
      if (peak > 0.02) gate = performance.now() + 500;         // speaking, and for half a second after
      while (pend.length >= CHUNK) {
        const piece = pend.splice(0, CHUNK); if (performance.now() > gate) continue;
        let bin = ''; for (let i = 0; i < CHUNK; i++) bin += String.fromCharCode(enc(piece[i]));
        net.send({ t: 'vox', to: to.slice(0, 7), d: { n: seq++, a: btoa(bin) } });
      }
    };
    src.connect(node); node.connect(mute); mute.connect(ac.destination); tap = { src, node, mute };
  }
  function hear(m) {
    const x = peers.get(m.from); if (!live || !x || typeof m.a !== 'string' || direct(x) || !audio()) return;
    let bin; try { bin = atob(m.a); } catch { return; }
    if (!bin.length || bin.length > CHUNK * 2) return;
    const r = x.relay || (x.relay = { gain: ac.createGain(), an: ac.createAnalyser(), n0: 0, t0: -1 });
    if (r.t0 < 0) { r.an.fftSize = 512; r.gain.connect(ac.destination); r.gain.connect(r.an); }
    r.gain.gain.value = muted.has(m.from) ? 0 : volume;
    const buf = ac.createBuffer(1, bin.length, RATE), ch = buf.getChannelData(0); for (let i = 0; i < bin.length; i++) ch[i] = dec(bin.charCodeAt(i));
    // pieces can arrive out of order: each has its place on a timeline that starts a third of a second after the first one
    const dur = bin.length / RATE; let t = r.t0 + (m.n - r.n0) * dur;
    if (r.t0 < 0 || t < ac.currentTime + 0.02 || t > ac.currentTime + 2) { r.n0 = m.n; r.t0 = ac.currentTime + 0.3; t = r.t0; }
    const s = ac.createBufferSource(); s.buffer = buf; s.connect(r.gain); s.start(t);
    if (!x.heard) { x.heard = true; onChange(); }
  }

  const bufs = new WeakMap(), bufOf = (an) => bufs.get(an) || (bufs.set(an, new Uint8Array(an.fftSize)), bufs.get(an));
  function meter() {
    raf = requestAnimationFrame(meter); const now = performance.now();
    for (const [pid, x] of peers) {
      const an = direct(x) ? x.an : x.relay && x.relay.an;
      if (!an || muted.has(pid)) { if (x.lvl) { x.lvl = 0; onLevel(pid, null); } continue; }
      const v = level(an, bufOf(an), 22); x.lvl = (x.lvl || 0) + (v - (x.lvl || 0)) * (v > (x.lvl || 0) ? 0.6 : 0.12);
      if (x.lvl > 0.08) x.hold = now + 350;
      onLevel(pid, now < (x.hold || 0) ? x.lvl : null);
    }
  }
  net.on.rtc = (m) => signal(m.from, m.d);
  net.on.vox = (m) => { if (m.d && typeof m.d === 'object') hear({ from: m.from, n: +m.d.n || 0, a: m.d.a }); };

  const api = {
    sync(myPid, pids) {
      if (!myPid) return api.stop();
      if (me !== myPid) api.stop();
      me = myPid;
      if (!live) { live = true; cancelAnimationFrame(raf); meter(); tapMic(); }
      const want = new Set(pids.filter((p) => p && p !== me));
      for (const pid of [...peers.keys()]) if (!want.has(pid)) drop(pid);
      for (const pid of want) if (!peers.has(pid)) { const x = { born: performance.now(), state: 'new' }; peers.set(pid, x); link(pid, x); }
      onChange();
    },
    /** Someone came back after losing their connection: call them again. */
    redial(pid) { const x = peers.get(pid); if (live && x && !direct(x)) { x.born = performance.now(); link(pid, x); } },
    stop() { live = false; me = null; cancelAnimationFrame(raf); for (const p of [...peers.keys()]) drop(p); tapMic(); },
    setMic(stream) { mic = stream || null; api.setHeard(heard); tapMic(); },
    /** Who may hear me from now on. */
    setHeard(f) { heard = f; for (const [pid, x] of peers) if (x.audio) { try { x.audio.sender.replaceTrack(track(pid)); tune(x); } catch { /* closed */ } } },
    setVolume(v) { volume = Math.max(0, Math.min(1, v)); for (const [p, x] of peers) { if (x.el) x.el.volume = muted.has(p) ? 0 : volume; if (x.relay) x.relay.gain.gain.value = muted.has(p) ? 0 : volume; } },
    mute(pid, on) { if (on) muted.add(pid); else muted.delete(pid); api.setVolume(volume); onLevel(pid, null); onChange(); },
    isMuted: (pid) => muted.has(pid),
    setMode(m) { m = ['auto', 'direct', 'relay'].includes(m) ? m : 'auto'; if (m === mode) return; mode = m; if (live) for (const [pid, x] of peers) { x.born = performance.now(); link(pid, x); } onChange(); },
    status(pid) { const x = peers.get(pid); return !x ? 'none' : direct(x) ? 'direct' : viaReferee(x) ? 'relay' : mode === 'direct' && x.state === 'failed' ? 'none' : 'connecting'; },
    get live() { return live; },
  };
  return api;
}
