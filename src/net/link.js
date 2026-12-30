// Where the turns of a match come from. A turn is the list of orders for the next two steps of the simulation.
//   next()   the orders of the next turn, or null when it has not come yet
//   behind() how many turns are waiting; pace() how fast to play them
/** A match on this device alone. */
/** orders: what was already ordered when the match was written down. waiting: what has been ordered and not carried out yet. */
export function localLink({ speed = 1, orders = [] } = {}) { let box = [...orders], still = false; return { alone: true, speed, get waiting() { return box.slice(); }, send(c) { box.push(c); }, next() { if (still) return null; const c = box; box = []; return c; }, behind: () => 0, pace() { return this.speed; }, get paused() { return still; }, set paused(v) { still = v; } }; }
