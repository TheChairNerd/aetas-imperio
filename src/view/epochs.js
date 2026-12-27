// The journey the title makes: which street stands behind the menu, how long, at what hour and season, who walks there, and what comes next.
// Nothing here draws anything; street.js does. A year runs from 0 (deep winter) over 0.25 (spring), 0.5 (summer) and 0.75 (autumn) to 1.

/** The six stops. The first two are lands, the last three have a government; the Steam Age belongs to nobody yet. */
export const STOPS = [{ age: 3, kind: 'land' }, { age: 4, kind: 'land' }, { age: 5, kind: '' }, { age: 6, kind: 'line', pre: 'ind_' }, { age: 7, kind: 'line', pre: 'mod_' }, { age: 8, kind: 'line', pre: 'spc_' }];
export const LANDS = { eu: ['medieval', 'Europe'], as: ['asia', 'Asia'], me: ['bazaar', 'Africa and Middle East'] };
/**
 * hours, year: from when to when while one looks at it. who: walkers and how many of them. guard: who stands at the far gate. drive: what rolls through, how big, and how far
 * to the side. fly: what crosses the sky. flame: 1 where fire burns, 0 where current flows. mist, sky: the air of the place. least: lamps that never go out.
 */
export const STREETS = {
  medieval: { hours: [18.7, 20.6], year: [0.93, 1.05], flame: 1, who: [['settler', 10], ['friar', 1.3], ['hewer', 1.3], ['outrider', 0.9], ['trader', 0.8], ['warden', 0.8]], guard: 'hewer', note: 'Everyone knows their place. Nobody likes it.' },
  asia: { hours: [16.6, 19.4], year: [0.21, 0.32], flame: 1, who: [['settler', 10], ['warden.1', 1], ['own_oyuun', 1], ['horsebow', 0.8], ['fowler.1', 1], ['trader', 0.7]], guard: 'warden.2', note: 'The tea is older than the tax.' },
  bazaar: { hours: [15.6, 18.9], year: [0.46, 0.58], flame: 1, who: [['settler', 9], ['camel', 1.6], ['friar', 1], ['gunner', 1], ['tusker', 0.5], ['trader', 0.6]], guard: 'gunner', note: 'Every price is only an opening.' },
  steam: { hours: [16.4, 18.9], year: [0.69, 0.86], flame: 1, who: [['settler.5', 10], ['trooper', 1.6], ['marksman', 0.7], ['raider', 1], ['trader', 0.6]], guard: 'trooper', fly: ['flyer'], note: 'Progress has arrived. It was late.' },
  ind_fm: { hours: [19.2, 21.4], year: [0.90, 1.02], flame: 0, who: [['settler.6', 12], ['trooper.1', 0.8]], guard: 'trooper.1', fly: ['flyer'], note: 'Everything has its price. The street is on offer.' },
  ind_ws: { hours: [7.4, 10], year: [1.02, 1.26], flame: 0, who: [['settler.6', 12], ['trooper.1', 0.5]], guard: 'settler.6', fly: ['flyer'], note: 'The tram runs every ten minutes. There was a vote.' },
  ind_co: { hours: [15.2, 17.6], year: [0.94, 1.08], flame: 0, mist: 0.0035, who: [['settler.6', 8], ['trooper.1', 3], ['grenadier.1', 1]], guard: 'trooper.1', drive: ['charger.1'], fly: ['flyer'], note: 'The queue is moving. Officially.' },
  mod_fm: { hours: [18.9, 21.5], year: [0.30, 0.48], flame: 0, who: [['settler.6', 6], ['settler.7', 6], ['trooper.2', 0.5]], guard: 'trooper.2', fly: ['flyer.1'], note: 'You may vote again in four years. Coffee in four minutes.' },
  mod_ws: { hours: [14, 17.2], year: [0.24, 0.42], flame: 0, who: [['settler.6', 8], ['settler.7', 5]], guard: 'settler.7', fly: ['flyer.1'], note: 'Take a book. Leave a complaint.' },
  mod_co: { hours: [5.6, 8.2], year: [0.80, 0.98], flame: 0, mist: 0.006, who: [['settler.6', 3], ['settler.7', 4], ['trooper.2', 3], ['marksman.2', 1]], guard: 'grenadier.2', drive: ['charger.2', 'raider.2'], fly: ['flyer.1'], note: 'Nothing to see here. Everything is seen.' },
  spc_fm: { hours: [17.4, 19.9], year: [0.40, 0.55], flame: 0, alien: 1, sky: [[0.95, 0.80, 0.85], [1.12, 0.96, 0.78]], who: [['settler.8', 11], ['trooper.3', 1]], guard: 'trooper.3', drive: ['raider.2'], fly: ['ship'], note: 'The first breath is free.' },
  spc_ws: { hours: [8.6, 11.2], year: [0.33, 0.54], flame: 0, alien: 1, sky: [[0.75, 1.02, 1.05], [0.92, 1.05, 0.98]], who: [['settler.8', 12]], guard: 'settler.8', fly: ['ship'], note: 'Pick some. Leave some.' },
  spc_co: { hours: [18.9, 21.2], year: [0.92, 1.06], flame: 0, alien: 1, mist: 0.0045, sky: [[1.25, 0.78, 0.72], [1.2, 0.80, 0.68]], who: [['settler.8', 6], ['trooper.3', 3], ['grenadier.3', 1]], guard: 'grenadier.3', drive: ['charger.3', 'carrier.2'], fly: ['ship'], note: 'Sector 07 is content. The forms confirm it.' },
};
/** Which land or government a street belongs to. */
export const sideOf = (street) => (street[3] === '_' ? street.slice(4) : Object.keys(LANDS).find((k) => LANDS[k][0] === street) || '');

const wrap = (y) => ((y % 1) + 1) % 1, up = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); }, hill = (a, b, c, d, x) => up(a, b, x) * (1 - up(c, d, x));
/** What the time of the year does: how much snow lies, how golden the leaves are, how much blossom, and what is in the air. */
export function season(year) {
  const y = wrap(year), w = wrap(y + 0.5); /* winter in one piece: 0.5 is midwinter */
  return { snow: hill(0.36, 0.46, 0.56, 0.67, w), gold: y > 0.4 ? up(0.64, 0.74, y) : 1 - up(0.06, 0.16, y), bloom: hill(0.17, 0.24, 0.31, 0.40, y), flakes: hill(0.34, 0.42, 0.55, 0.63, w), petals: hill(0.20, 0.25, 0.33, 0.40, y), leaves: hill(0.68, 0.74, 0.86, 0.91, y), motes: hill(0.24, 0.36, 0.62, 0.72, y) };
}

export const STAY = 21, CHANGE = 7.5, END = 9;
/**
 * The clock of the journey. ready(name) says whether a street can be shown; until then the present one stays.
 * lines: the order in which the governments take their turn; a choice of the player holds until the next end of the world.
 */
export function createJourney({ ready = () => true, rnd = Math.random, still = false, hold = '', start = {} } = {}) {
  const lines = ['fm', 'ws', 'co'].sort(() => rnd() - 0.5), stopOf = (n) => Math.max(0, STOPS.findIndex((s) => s.pre && n.startsWith(s.pre)) + 1 || (n === 'steam' ? 3 : n === 'medieval' ? 1 : 2)) - 1;
  let stop = hold ? stopOf(hold) : 0, street = hold || 'medieval', loop = 0, t = 0, stay = STAY, line = hold && sideOf(hold) in { fm: 1, ws: 1, co: 1 } ? sideOf(hold) : lines[0], land = rnd() < 0.5 ? 'as' : 'me', next = null, turn = null, asked = false;
  const own = (n) => ({ ...STREETS[n], ...(start[n] || {}) }), at = (i) => (STOPS[i].pre ? STOPS[i].pre + line : i === 2 ? 'steam' : i === 0 ? 'medieval' : LANDS[street === LANDS[land][0] ? (land === 'as' ? 'me' : 'as') : land][0]);
  const plan = () => { const i = (stop + 1) % STOPS.length, end = i === 0; return { stop: i, street: at(i), line, end }; };
  const J = {
    get street() { return street; }, get still() { return still; }, set still(v) { still = v; }, get stop() { return stop; }, get line() { return line; }, get loop() { return loop; }, get turn() { return turn; }, get next() { return next; },
    /** What stands there, or is on its way: for the words on the page. */
    get shows() { return turn || { stop, street }; },
    /** Jumps to a stop of the journey. */
    go(i) { if (hold) hold = ''; if ((turn || next || { stop }).stop === i && (turn || next)) return; if (i === stop && !turn) { next = null; asked = false; t = 0; return; } next = { stop: i, street: i === 1 && turn?.stop === 1 ? turn.street : at(i), line }; asked = true; },
    /** Chooses a land or a government. Whoever changes a government starts a revolution. */
    pick(k) {
      hold = ''; const here = J.shows.stop, S = STOPS[here]; if (S.kind === 'land' && LANDS[k]) { if (LANDS[k][0] === J.shows.street) return; next = { stop: here, street: LANDS[k][0], line }; if (k !== 'eu') land = k; asked = true; }
      else if (S.kind === 'line' && ['fm', 'ws', 'co'].includes(k)) { if (k === line && J.shows.street === S.pre + k) return; line = k; next = { stop: here, street: S.pre + k, line, revolt: true }; asked = true; }
    },
    /** dt seconds later. Answers with the hour, the time of the year and how far a change has come. */
    tick(dt) {
      t += dt; const A = own(street);
      if (!turn) {
        next ||= hold ? null : plan(); const q = Math.min(1, t / STAY), hour = A.hours[0] + (A.hours[1] - A.hours[0]) * q, year = A.year[0] + (A.year[1] - A.year[0]) * q;
        if (next && next.street === street) { stop = next.stop; next = null; asked = false; } else if (next && (asked ? t > 0.4 : t >= stay) && ready(next.street)) { turn = { ...next, from: street, h0: hour, y0: year, calm: still, time: still ? 2.4 : next.end ? END : CHANGE }; next = null; asked = false; t = 0; }
        if (!turn) return { hour, year, k: 0, turn };
      }
      const B = own(turn.street), k = Math.min(1, t / turn.time), e = turn.calm ? 1 : k * k * (3 - 2 * k), days = turn.end ? 24 : 48; let h1 = B.hours[0], y1 = B.year[0]; if (!turn.calm) { while (h1 < turn.h0) h1 += 24; h1 += days - 24; while (y1 < turn.y0 - 0.02) y1 += 1; }
      const was = turn, out = { hour: turn.h0 + (h1 - turn.h0) * e, year: turn.y0 + (y1 - turn.y0) * e, k, turn: was };
      if (k >= 1) { if (was.end) { loop++; lines.push(...lines.splice(lines.indexOf(line), 1)); line = lines[0]; land = land === 'as' ? 'me' : 'as'; } street = was.street; stop = was.stop; turn = null; t = 0; out.done = was; }
      return out;
    },
  };
  return J;
}
