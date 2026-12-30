// The voices of your people (made by tools/audio/people.py): a short answer when chosen or sent, and the herald with the news.
import { loadSheet } from './band.js';
const RIDE = ['ride1', 'ride2'], SEA = ['ship1', 'ship2'], CREW = ['crew1'], BOW = ['bow1', 'bow2'];
const WHO = { folk: ['folk1', 'folk2'], guard: ['foot1', 'foot2'], foot: ['foot2', 'foot1'], bow: BOW, skirm: BOW, gun: ['foot1', 'foot2'], blast: ['foot1'], rider: RIDE, heavy: ['ride2', 'ride1'], mount: RIDE, camel: ['ride2', 'ride1'], bolt: CREW, ram: CREW, stone: CREW, mango: CREW, cannon: CREW, engine: CREW, friar: ['monk1'], cart: ['cart1'], crown: ['king1'], boat: SEA, ship: SEA, burner: SEA, burster: SEA };
/** From the fifth age on other people answer (tools/audio/people_later.py): by what they are and by the age. */
const RIFLE = ['rifle1', 'rifle2'], SQUAD = ['squad1', 'squad2'], VAC = ['vac1', 'vac2'], line = (age) => (age < 7 ? RIFLE : age < 8 ? SQUAD : VAC);
const LATER = { settler: (a) => (a < 7 ? ['hand1', 'hand2'] : ['tech1', 'tech2']), trooper: line, grenadier: line, marksman: line, rover: line, tank: () => ['armor1'], carrier: () => ['armor1'], fieldgun: (a) => (a < 7 ? ['gunc1'] : ['armor1']), bomber: () => ['wing1', 'wing2'], flyer: () => ['wing1', 'wing2'], friar: (a) => (a < 6 ? null : ['doc1']), trader: (a) => (a < 6 ? null : ['haul1']) };
/** Each kind of country speaks a shade higher or lower. */
const SHADE = { river: 1, timber: 0.965, coast: 1.025, felt: 0.985 };

export async function createPeople(ctx, out, rate, name = 'people') {
  const sheet = await loadSheet(name, rate), all = {}; for (const k of Object.keys(sheet)) (all[k.replace(/\d+$/, '')] ||= []).push(k); const said = {}, news = []; let age = 0, now = null, until = 0, quiet = 0, shade = 1, taps = 0, lastUnit = 0;
  function speak(set, { v = 0.8, r = 1, herald = false } = {}) {
    const l = all[set]; if (!l || ctx.state !== 'running') return false; const t = ctx.currentTime, fresh = l.filter((k) => k !== said[set]), k = (fresh.length ? fresh : l)[Math.floor(Math.random() * (fresh.length || l.length))]; said[set] = said.last = k; if (now) { try { now.g.gain.setTargetAtTime(0.0001, t, 0.03); now.s.stop(t + 0.15); } catch { /* it had finished */ } }
    const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = sheet[k]; s.playbackRate.value = r; g.gain.value = v; s.connect(g).connect(out); s.start(t + 0.02); now = { s, g, herald }; until = t + s.buffer.duration / r + 0.1; s.onended = () => g.disconnect(); return true;
  }
  const free = () => ctx.currentTime >= until || !now?.herald, who = (e) => { const f = age > 4 && all.hand1_pick && (e.sea ? () => ['steam1'] : LATER[e.type]), l = (f && f(age)) || (e.sea ? SEA : null) || WHO[e.cls] || WHO.folk; return l[e.id % l.length]; }, tone = (e) => shade * (0.975 + (e.id * 7 % 11) * 0.005);
  return {
    set age(n) { age = n; }, /** The voices of the later ages. */ add(more) { Object.assign(sheet, more); for (const k of Object.keys(more)) (all[k.replace(/\d+$/, '')] ||= []).push(k); }, has: (w) => !!all[w + '_pick'], get last() { return said.last; },
    set look(k) { shade = SHADE[k] || 1; },
    pick(e) { const t = ctx.currentTime; if (!free() || t < quiet) return; taps = e.id === lastUnit ? taps + 1 : 0; lastUnit = e.id; if (taps > 0 && Math.random() < 0.5) return; quiet = t + 1.1; speak(who(e) + '_pick', { v: 0.62, r: tone(e) }); },
    ack(e, what) { const t = ctx.currentTime; if (!free() || t < quiet - 0.4) return; quiet = t + 1.5; const w = who(e); speak(all[`${w}_${what}`] ? `${w}_${what}` : `${w}_go`, { v: 0.66, r: tone(e) }); },
    /** News for everybody: said one after the other, the old ones dropped. */
    tell(what) { const t = ctx.currentTime; if ((said['at' + what] || -99) > t - 20) return; said['at' + what] = t; news.push({ what, t }); if (news.length > 2) news.shift(); },
    tick() { const t = ctx.currentTime; while (news.length && t - news[0].t > 6) news.shift(); if (news.length && (t >= until || !now?.herald)) speak((age > 6 && all.net_attacked ? 'net_' : 'her_') + news.shift().what, { v: 0.95, herald: true }); },
  };
}
