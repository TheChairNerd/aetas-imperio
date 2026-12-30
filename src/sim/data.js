// Every number of the game. Costs are [food, wood, stone, gold]; distances are tiles, times are seconds. The ages after the fourth are in later.js.
import { later } from './later.js';
export const TPS = 20, SEASON = 90 * TPS, MAX_POP = 150, WARN = 10 * TPS;
export const RES = ['food', 'wood', 'stone', 'gold'];
export const SEASONS = ['Spring', 'Summer', 'Autumn', 'Winter'], WARMTH = ['Spring', 'Summer', 'Late summer', 'Cool season'];      // the second: where there is no winter
export const FIELD_YIELD = [0.9, 1.25, 1.05, 0.25];      // only where the winter is harsh; elsewhere a farm gives the same all year
export const START = [220, 220, 200, 100];

export const CHARTERS = [
  null, { name: 'Age of Camps' },
  { name: 'Age of Villages', cost: [450, 0, 0, 0], time: 70 },
  { name: 'Age of Towns', cost: [750, 0, 0, 200], time: 90 },
  { name: 'Age of Crowns', cost: [950, 0, 0, 600], time: 110 },
];
/** The next age only opens to a realm that has built two different things of its present one. The castle counts for two, and so do the great works of the later ages. */
export const PROOF = [null, ['yard', 'granary', 'sawpit', 'delving', 'harbour'], ['butts', 'stable', 'forge', 'market'], ['abbey', 'college', 'workyard', 'keep']];

// How hard a kind of troop hits another. '*' = everything not listed, otherwise 1; engine = every engine not listed by itself.
export const VS = {
  guard: { rider: 2.9, heavy: 2.6, camel: 2.2, mount: 1.8, build: 0.5 }, foot: { guard: 1.6, skirm: 1.4, build: 1.5 },
  bow: { foot: 1.6, guard: 1.6, build: 0.2, engine: 0.35 }, skirm: { bow: 2.7, gun: 2.1, mount: 2.2, guard: 1.7, foot: 0.8, heavy: 0.6, build: 0.2, engine: 0.3 },
  mount: { foot: 1.4, guard: 1.3, build: 0.25, engine: 0.45 }, gun: { foot: 1.7, guard: 1.6, build: 0.5, engine: 0.6 },
  rider: { bow: 1.5, skirm: 1.5, gun: 1.3, friar: 2.5, engine: 2.0, folk: 1.4, build: 0.5 }, heavy: { bow: 1.4, skirm: 1.4, gun: 1.3, foot: 1.3, engine: 1.6, build: 0.6 }, camel: { rider: 2.1, heavy: 2.1, mount: 1.9, camel: 1.7, build: 0.5 },
  bolt: { foot: 1.4, guard: 1.4, bow: 1.2, build: 0.3, engine: 0.6 }, ram: { build: 9, engine: 1.2, '*': 0.3 }, mango: { build: 1.1, engine: 1.7 }, stone: { build: 4.5, '*': 0.8 }, cannon: { build: 4.2, engine: 2.4, ship: 2, burner: 2 }, blast: { build: 18, '*': 0.8 },
  folk: { build: 0.6 }, build: { ship: 1.3 }, fort: { ship: 1.3 }, ship: { build: 0.7, burner: 0.7, burster: 1.3 }, burner: { ship: 2.6, boat: 2.6, cart: 2, cannon: 2.2, build: 0.6 }, burster: { build: 3, burner: 1.5 },
  friar: {}, cart: {}, crown: {}, boat: {}, beast: {}, engine: {},
};
/** How much harder class a hits thing d. */
export const versus = (a, d) => { const v = VS[a]; return v ? v[d.cls] ?? (d.engine ? v.engine : undefined) ?? v['*'] ?? 1 : 1; };

const U = (name, cls, charter, hp, atk, rate, range, speed, melee, pierce, cost, time, more = {}) => ({ name, cls, charter, hp, atk, rate, range, speed, melee, pierce, cost, time, pop: 1, sight: 7, radius: 0.28, ...more });
// names: what the unit is called after each improvement. only: the realms that can train it.
const TUSKS = ['tirrash', 'ombari', 'meshet'], CAMELS = ['vessany', 'oyuun', 'tirrash', 'ombari', 'meshet', 'lindrel'], PLATE = ['aldermark', 'korrund', 'hallin', 'sarevo', 'quenlow', 'jorvane'];
export const UNITS = {
  settler: U('Villager', 'folk', 1, 38, 3, 1.6, 0, 1.2, 0, 0, [50, 0, 0, 0], 17, { sight: 6 }),
  hewer: U('Militia', 'foot', 1, 60, 7, 1.8, 0, 1.12, 0, 1, [60, 0, 0, 20], 17, { names: ['Militia', 'Man-at-Arms', 'Long Swordsman', 'Champion'] }),
  warden: U('Spearman', 'guard', 2, 58, 5, 1.8, 0.2, 1.12, 0, 0, [35, 25, 0, 0], 16, { names: ['Spearman', 'Pikeman', 'Halberdier'] }),
  fowler: U('Archer', 'bow', 2, 38, 6, 1.75, 5.5, 1.12, 0, 0, [0, 25, 0, 45], 20, { sight: 8, names: ['Archer', 'Crossbowman', 'Arbalester'] }),
  skirmisher: U('Skirmisher', 'skirm', 2, 42, 4, 2.1, 5, 1.14, 0, 3, [25, 35, 0, 0], 18, { sight: 8, min: 0.8, names: ['Skirmisher', 'Elite Skirmisher'] }),
  horsebow: U('Cavalry Archer', 'mount', 3, 74, 7, 1.9, 4.5, 1.7, 0, 1, [0, 40, 0, 60], 28, { sight: 8, radius: 0.4, names: ['Cavalry Archer', 'Heavy Cavalry Archer'] }),
  gunner: U('Hand Cannoneer', 'gun', 4, 58, 21, 3.3, 6, 1.05, 1, 0, [45, 0, 0, 55], 28, { sight: 8, tech: 'powder' }),
  outrider: U('Scout Cavalry', 'rider', 2, 68, 5, 1.8, 0, 2.0, 0, 2, [80, 0, 0, 0], 22, { sight: 9, radius: 0.4, stubborn: 0.5, names: ['Scout Cavalry', 'Light Cavalry', 'Hussar'] }),
  ironrider: U('Knight', 'heavy', 3, 128, 13, 1.9, 0, 1.7, 2, 2, [60, 0, 0, 75], 30, { radius: 0.42, names: ['Knight', 'Cavalier', 'Paladin'] }),
  tusker: U('Battle Elephant', 'heavy', 3, 260, 15, 2.1, 0, 0.92, 1, 3, [110, 0, 0, 75], 34, { radius: 0.62, pop: 2, only: TUSKS, stubborn: -0.3, names: ['Battle Elephant', 'Elite Battle Elephant'] }),
  camel: U('Camel Rider', 'camel', 3, 116, 8, 1.9, 0, 1.72, 0, 0, [55, 0, 0, 60], 24, { radius: 0.42, only: CAMELS, names: ['Camel Rider', 'Heavy Camel Rider'] }),
  boltcart: U('Scorpion', 'bolt', 3, 60, 20, 4.0, 6.5, 0.8, 0, 5, [0, 75, 0, 75], 32, { radius: 0.5, min: 1.2, pop: 1, engine: true, names: ['Scorpion', 'Heavy Scorpion'] }),
  breaker: U('Battering Ram', 'ram', 3, 210, 5, 3.4, 0.1, 0.72, -2, 90, [0, 160, 0, 75], 34, { radius: 0.55, engine: true, room: 4, names: ['Battering Ram', 'Capped Ram', 'Siege Ram'] }),
  mangonel: U('Mangonel', 'mango', 3, 66, 34, 6.0, 7.5, 0.72, 0, 6, [0, 160, 0, 135], 42, { radius: 0.55, splash: 1.2, min: 2.6, engine: true, names: ['Mangonel', 'Onager'] }),
  bombard: U('Bombard Cannon', 'cannon', 4, 80, 42, 6.5, 11, 0.7, 1, 5, [0, 225, 0, 225], 48, { radius: 0.55, splash: 0.6, min: 3, engine: true, sight: 11, tech: 'powder' }),
  stonecaster: U('Trebuchet', 'stone', 4, 110, 60, 9.0, 14, 0.75, 1, 8, [0, 200, 0, 200], 48, { radius: 0.6, splash: 0.7, min: 4, sight: 13, engine: true, packs: 60 }),
  petard: U('Petard', 'blast', 3, 48, 24, 1, 0, 1.12, 0, 2, [65, 0, 0, 20], 22, { burst: 1.3 }),
  firewagon: U('Fire Wagon', 'engine', 2, 80, 0, 1, 0, 1.05, 0, 3, [30, 90, 0, 0], 26, { radius: 0.5, warm: 6, heal: 1.2, engine: true, harsh: true }),
  friar: U('Monk', 'friar', 3, 34, 0, 1, 0, 0.95, 0, 0, [0, 0, 0, 100], 34, { sight: 9, preach: 7, mend: 2.4 }),
  trader: U('Trade Cart', 'cart', 2, 75, 0, 1, 0, 1.3, 0, 1, [0, 100, 0, 50], 32, { radius: 0.5 }),
  regent: U('King', 'crown', 1, 90, 0, 1, 0, 1.35, 1, 2, [0, 0, 0, 0], 1, { pop: 0, sight: 7 }),
  fishboat: U('Fishing Ship', 'boat', 1, 60, 0, 1, 0, 1.25, 0, 3, [0, 75, 0, 0], 26, { sea: true, radius: 0.5 }),
  cog: U('Transport Ship', 'boat', 1, 140, 0, 1, 0, 1.6, 0, 6, [0, 125, 0, 0], 34, { sea: true, radius: 0.7, room: 12 }),
  tradecog: U('Trade Cog', 'cart', 2, 90, 0, 1, 0, 1.6, 0, 5, [0, 100, 0, 50], 32, { sea: true, radius: 0.6 }),
  galley: U('Galley', 'ship', 2, 125, 7, 2.0, 5.5, 1.7, 0, 5, [0, 90, 0, 30], 32, { sea: true, radius: 0.7, sight: 9, names: ['Galley', 'War Galley', 'Galleon'] }),
  fireboat: U('Fire Galley', 'burner', 2, 108, 4, 0.5, 1.4, 1.85, 0, 5, [0, 75, 0, 45], 32, { sea: true, radius: 0.6, names: ['Fire Galley', 'Fire Ship', 'Fast Fire Ship'] }),
  demoship: U('Demolition Raft', 'burster', 2, 50, 48, 1, 0, 1.8, 0, 3, [0, 70, 0, 50], 30, { sea: true, radius: 0.6, burst: 1.7, names: ['Demolition Raft', 'Demolition Ship', 'Heavy Demolition Ship'] }),
  gunship: U('Cannon Galleon', 'cannon', 4, 140, 40, 7.5, 12, 1.3, 0, 7, [0, 200, 0, 150], 48, { sea: true, radius: 0.75, splash: 0.6, min: 3, sight: 12, tech: 'powder' }),
  // The people a campaign is about (src/campaign). Nobody can train them; they recover by themselves when they are left in peace.
  alfred: U('King Alfred', 'foot', 1, 230, 12, 1.7, 0, 1.3, 2, 3, [0, 0, 0, 0], 1, { hero: true, sight: 9, radius: 0.3 }),
  guthrum: U('Guthrum', 'foot', 1, 300, 13, 1.8, 0, 1.25, 2, 3, [0, 0, 0, 0], 1, { hero: true, base: 'regent', sight: 8, radius: 0.32 }),
  lezo: U('Blas de Lezo', 'gun', 1, 240, 24, 2.6, 5.5, 0.95, 2, 3, [0, 0, 0, 0], 1, { hero: true, sight: 10 }),
  dunant: U('Henry Dunant', 'friar', 1, 160, 0, 1, 0, 1.35, 1, 2, [0, 0, 0, 0], 1, { hero: true, sight: 9, preach: 0, mend: 5 }),
  albert: U('King Albert', 'rifle', 1, 260, 18, 2.2, 6, 1.25, 1, 3, [0, 0, 0, 0], 1, { hero: true, base: 'trooper', sight: 10, fires: ['bullet'] }),
  cogge: U('Karel Cogge', 'crown', 1, 140, 0, 1, 0, 1.2, 1, 3, [0, 0, 0, 0], 1, { hero: true, base: 'settler', sight: 7, pop: 0 }),
  petrov: U('Stanislav Petrov', 'crown', 1, 140, 0, 1, 0, 1.3, 1, 3, [0, 0, 0, 0], 1, { hero: true, sight: 8, pop: 0 }),
  captain: U('The Captain', 'rifle', 1, 460, 26, 1.6, 6.5, 1.35, 3, 5, [0, 0, 0, 0], 1, { hero: true, base: 'trooper', sight: 10, fires: ['plasma'] }),
  sheep: U('Sheep', 'beast', 1, 7, 0, 1, 0, 0.8, 0, 0, [0, 0, 0, 0], 1, { pop: 0, sight: 3, food: 110, radius: 0.25 }),
  deer: U('Deer', 'beast', 1, 9, 0, 1, 0, 1.9, 0, 0, [0, 0, 0, 0], 1, { pop: 0, sight: 3, food: 140, radius: 0.3 }),
  boar: U('Wild Boar', 'beast', 1, 75, 4, 1.7, 0, 1.3, 0, 0, [0, 0, 0, 0], 1, { pop: 0, sight: 3, food: 330, radius: 0.35 }),
};

const B = (name, size, charter, hp, cost, time, more = {}) => ({ name, size, charter, hp, cost, time, cls: 'build', melee: 2, pierce: 8, sight: 6, ...more });
// after: the building a realm must have first.
export const BUILDINGS = {
  hall: B('Town Center', 4, 3, 1800, [0, 275, 100, 0], 110, { pop: 8, drop: [0, 1, 2, 3], trains: ['settler'], techs: ['charter', 'padded', 'satchels', 'barrows', 'watch', 'patrol'], room: 15, warm: 10, sight: 10, atk: 6, range: 6, rate: 2 }),
  cottage: B('House', 2, 1, 420, [0, 30, 0, 0], 16, { pop: 5 }),
  granary: B('Mill', 2, 1, 460, [0, 100, 0, 0], 26, { drop: [0], techs: ['plough', 'rotation', 'cellars'] }),
  sawpit: B('Lumber Camp', 2, 1, 420, [0, 100, 0, 0], 24, { drop: [1], techs: ['twosaw', 'sledges', 'gangs'] }),
  delving: B('Mining Camp', 2, 1, 420, [0, 100, 0, 0], 24, { drop: [2, 3], techs: ['pans', 'shafts', 'picks', 'windlass'] }),
  field: B('Farm', 3, 1, 120, [0, 60, 0, 0], 11, { after: 'granary', flat: true, melee: 0, pierce: 0 }),
  yard: B('Barracks', 3, 1, 900, [0, 160, 0, 0], 38, { trains: ['hewer', 'warden'], techs: ['foot2', 'foot3', 'foot4', 'guard2', 'guard3', 'supplies', 'boots', 'trails', 'arson'] }),
  butts: B('Archery Range', 3, 2, 850, [0, 160, 0, 0], 38, { after: 'yard', trains: ['fowler', 'skirmisher', 'horsebow', 'gunner'], techs: ['bow2', 'bow3', 'skirm2', 'mount2', 'thumb', 'parthian'] }),
  stable: B('Stable', 3, 2, 900, [0, 160, 0, 0], 40, { after: 'yard', trains: ['outrider', 'ironrider', 'camel', 'tusker'], techs: ['rider2', 'rider3', 'heavy2', 'heavy3', 'camel2', 'tusk2', 'breeding', 'shoes'] }),
  forge: B('Blacksmith', 3, 2, 800, [0, 150, 0, 0], 36, { techs: ['edge1', 'mail1', 'bard1', 'pad1', 'fletch1', 'edge2', 'mail2', 'bard2', 'pad2', 'fletch2', 'edge3', 'mail3', 'bard3', 'pad3', 'fletch3'] }),
  market: B('Market', 4, 2, 800, [0, 165, 0, 0], 38, { after: 'granary', market: true, trains: ['trader'], techs: ['axles', 'coinage', 'banking', 'guilds'] }),
  workyard: B('Siege Workshop', 4, 3, 900, [0, 200, 0, 0], 46, { after: 'forge', trains: ['breaker', 'mangonel', 'boltcart', 'bombard', 'firewagon'], techs: ['ram2', 'ram3', 'mango2', 'mango3', 'bolt2'] }),
  outpost: B('Outpost', 1, 1, 380, [0, 25, 5, 0], 12, { sight: 11, melee: 0 }),
  tower: B('Watch Tower', 1, 2, 700, [0, 35, 120, 0], 40, { atk: 7, range: 7, rate: 1.8, min: 0.6, sight: 10, warm: 5, melee: 4, room: 5, names: ['Watch Tower', 'Guard Tower', 'Keep'] }),
  guntower: B('Bombard Tower', 1, 4, 1500, [0, 0, 125, 100], 60, { atk: 46, range: 8, rate: 6, min: 0.6, sight: 10, melee: 5, pierce: 11, shot: 'cannon', shots: ['cannon', 'cannon', 'missile', 'missile'], splash: 0.5, tech: 'gunworks' }),
  wall: B('Stone Wall', 1, 2, 900, [0, 0, 5, 0], 7, { wall: true, melee: 6, pierce: 12, sight: 2, names: ['Stone Wall', 'Fortified Wall'] }),
  gate: B('Gate', 1, 2, 1000, [0, 0, 30, 0], 16, { wall: true, gate: true, melee: 5, pierce: 12, sight: 4 }),
  palisade: B('Palisade Wall', 1, 1, 230, [0, 3, 0, 0], 4, { wall: true, wood: true, melee: 1, pierce: 8, sight: 2 }),
  picket: B('Palisade Gate', 1, 1, 300, [0, 25, 0, 0], 10, { wall: true, gate: true, wood: true, melee: 1, pierce: 8, sight: 3 }),
  abbey: B('Monastery', 3, 3, 1100, [0, 175, 0, 0], 40, { trains: ['friar'], techs: ['sandals', 'herbs', 'mercy', 'atone', 'physic', 'heresy', 'psalter', 'vows', 'creed'], room: 10, onlyFriars: true }),
  college: B('University', 4, 3, 1100, [0, 200, 0, 0], 46, { techs: ['lead', 'mortar', 'walls2', 'towers2', 'loops', 'crane', 'pits', 'powder', 'pillars', 'towers3', 'winches', 'heated', 'gunworks'] }),
  harbour: B('Dock', 3, 1, 1000, [0, 150, 0, 0], 34, { shore: true, drop: [0], trains: ['fishboat', 'cog', 'tradecog', 'galley', 'fireboat', 'demoship', 'gunship'], techs: ['ship2', 'ship3', 'burner1', 'burner2', 'demo1', 'demo2', 'nets', 'hulls', 'slips', 'wrights'] }),
  fishtrap: B('Fish Trap', 1, 2, 60, [0, 100, 0, 0], 34, { afloat: true, melee: 0, pierce: 0 }),
  keep: B('Castle', 4, 3, 4000, [0, 0, 600, 0], 140, { pop: 20, atk: 11, range: 8, rate: 1.6, min: 0.6, volley: 4, sight: 11, warm: 10, melee: 8, pierce: 12, room: 20, /* it keeps up with the times by itself: see AGED in sim.js */ aged: true, shot: 'fort', fires: ['build', 'bullet', 'bullet', 'rocket', 'plasma'], trains: ['own', 'petard', 'stonecaster'], techs: ['elite', 'lore', 'hoards', 'sapping', 'drill'] }),
  beacon: B('Wonder', 5, 4, 3000, [800, 800, 800, 800], 280, { beacon: true, warm: 14, sight: 14 }),
};
export const BUILD_ORDER = ['cottage', 'field', 'granary', 'sawpit', 'delving', 'harbour', 'yard', 'butts', 'stable', 'forge', 'market', 'workyard', 'abbey', 'college', 'rail', 'outpost', 'palisade', 'picket', 'tower', 'wall', 'gate', 'guntower', 'hall', 'keep', 'plant', 'airfield', 'lab', 'missiles', 'beacon', 'fishtrap'];

// on: eco | all | own | a kind of troop | a single troop | build. mul multiplies, add adds.
const m = (on, key, mul, add = 0) => ({ on, key, mul, add });
/** A better kind of the same unit: everybody who already serves changes with it. */
const rise = (unit, name, charter, cost, time, needs, hp, atk, note, more = []) => ({ name, unit, charter, cost, time, needs, mods: [m(unit, 'hp', hp), m(unit, 'atk', 1, atk), m(unit, 'tier', 1, 1), ...more], note });
const HAND = ['guard', 'foot', 'rider', 'heavy', 'camel'], SHOT = ['bow', 'skirm', 'mount', 'ship'], ARMOUR = (k, a, b) => k.flatMap((c) => [m(c, 'melee', 1, a), m(c, 'pierce', 1, b)]);
export const TECHS = {
  charter: { name: 'New Charter' },
  padded: { name: 'Padded Jackets', charter: 1, cost: [0, 0, 0, 50], time: 20, mods: [m('settler', 'hp', 1, 16), m('settler', 'melee', 1, 1), m('settler', 'pierce', 1, 1)], note: 'Villagers live longer when raiders come' },
  satchels: { name: 'Satchels', charter: 2, cost: [120, 50, 0, 0], time: 34, mods: [m('eco', 'carry', 1, 4), m('settler', 'speed', 1.1)], note: 'Villagers carry more and walk faster' },
  barrows: { name: 'Pack Frames', charter: 3, cost: [220, 140, 0, 0], time: 44, needs: 'satchels', mods: [m('eco', 'carry', 1, 6), m('settler', 'speed', 1.1)], note: 'Villagers carry much more and walk faster still' },
  watch: { name: 'Night Watch', charter: 2, cost: [70, 0, 0, 0], time: 22, mods: [m('build', 'sight', 1, 3)], note: 'Buildings see further' },
  patrol: { name: 'Beat Riders', charter: 3, cost: [150, 0, 0, 50], time: 30, needs: 'watch', mods: [m('build', 'sight', 1, 3)], note: 'Buildings see further still' },
  plough: { name: 'Ox Teams', charter: 2, cost: [70, 80, 0, 0], time: 24, mods: [m('eco', 'grain', 1.1), m('eco', 'harvest', 1, 90)], note: 'Farms give more before they must be sown again' },
  rotation: { name: 'Three Fields', charter: 3, cost: [120, 150, 0, 0], time: 36, needs: 'plough', mods: [m('eco', 'grain', 1.1), m('eco', 'harvest', 1, 130)], note: 'Farms give much more, and faster' },
  cellars: { name: 'Marl and Clover', charter: 4, cost: [220, 240, 0, 0], time: 44, needs: 'rotation', mods: [m('eco', 'harvest', 1, 190), m('eco', 'winter', 1, 0.3)], note: 'The best soil there is. In a harsh winter farms give more too' },
  twosaw: { name: 'Two-Man Saws', charter: 2, cost: [90, 50, 0, 0], time: 24, mods: [m('eco', 'timber', 1.2)], note: 'Wood comes in faster' },
  sledges: { name: 'Log Sledges', charter: 3, cost: [140, 100, 0, 0], time: 36, needs: 'twosaw', mods: [m('eco', 'timber', 1.18)], note: 'Wood comes in faster still' },
  gangs: { name: 'Timber Gangs', charter: 4, cost: [260, 180, 0, 0], time: 48, needs: 'sledges', mods: [m('eco', 'timber', 1.12)], note: 'Nobody fells a wood sooner' },
  pans: { name: 'Washing Pans', charter: 2, cost: [90, 70, 0, 0], time: 24, mods: [m('eco', 'silver', 1.16)], note: 'Gold comes in faster' },
  shafts: { name: 'Timbered Shafts', charter: 3, cost: [180, 140, 0, 0], time: 38, needs: 'pans', mods: [m('eco', 'silver', 1.16)], note: 'Gold comes in faster still' },
  picks: { name: 'Steel Picks', charter: 2, cost: [90, 70, 0, 0], time: 24, mods: [m('eco', 'stone', 1.16)], note: 'Stone comes in faster' },
  windlass: { name: 'Windlass', charter: 3, cost: [180, 140, 0, 0], time: 38, needs: 'picks', mods: [m('eco', 'stone', 1.16)], note: 'Stone comes in faster still' },

  edge1: { name: 'Whetted Edges', charter: 2, cost: [140, 0, 0, 0], time: 32, mods: HAND.map((k) => m(k, 'atk', 1, 1)), note: 'Hand weapons hit harder' },
  edge2: { name: 'Folded Steel', charter: 3, cost: [210, 0, 0, 110], time: 44, needs: 'edge1', mods: HAND.map((k) => m(k, 'atk', 1, 1)), note: 'Hand weapons hit harder still' },
  edge3: { name: 'Crucible Steel', charter: 4, cost: [270, 0, 0, 220], time: 56, needs: 'edge2', mods: HAND.map((k) => m(k, 'atk', 1, 2)), note: 'The best blades of the time' },
  mail1: { name: 'Ring Shirts', charter: 2, cost: [100, 0, 0, 0], time: 30, mods: ARMOUR(['guard', 'foot'], 1, 1), note: 'Infantry is better protected' },
  mail2: { name: 'Riveted Mail', charter: 3, cost: [200, 0, 0, 100], time: 42, needs: 'mail1', mods: ARMOUR(['guard', 'foot'], 1, 1), note: 'Infantry is better protected still' },
  mail3: { name: 'Full Harness', charter: 4, cost: [300, 0, 0, 150], time: 54, needs: 'mail2', mods: ARMOUR(['guard', 'foot'], 1, 2), note: 'Infantry in the best armour there is' },
  bard1: { name: 'Horse Quilts', charter: 2, cost: [140, 0, 0, 0], time: 32, mods: ARMOUR(['rider', 'heavy', 'camel'], 1, 1), note: 'Cavalry is better protected' },
  bard2: { name: 'Horse Mail', charter: 3, cost: [240, 0, 0, 140], time: 44, needs: 'bard1', mods: ARMOUR(['rider', 'heavy', 'camel'], 1, 1), note: 'Cavalry is better protected still' },
  bard3: { name: 'Horse Harness', charter: 4, cost: [340, 0, 0, 190], time: 56, needs: 'bard2', mods: ARMOUR(['rider', 'heavy', 'camel'], 1, 2), note: 'Horse and rider under steel' },
  pad1: { name: 'Stuffed Coats', charter: 2, cost: [90, 0, 0, 0], time: 28, mods: ARMOUR(['bow', 'skirm', 'mount', 'gun'], 1, 1), note: 'Archers are better protected' },
  pad2: { name: 'Boiled Leather', charter: 3, cost: [140, 0, 0, 140], time: 40, needs: 'pad1', mods: ARMOUR(['bow', 'skirm', 'mount', 'gun'], 1, 1), note: 'Archers are better protected still' },
  pad3: { name: 'Studded Brigandines', charter: 4, cost: [230, 0, 0, 230], time: 52, needs: 'pad2', mods: ARMOUR(['bow', 'skirm', 'mount', 'gun'], 1, 2), note: 'The lightest good armour there is' },
  fletch1: { name: 'Goose Feathers', charter: 2, cost: [90, 0, 0, 50], time: 28, mods: [...SHOT.flatMap((k) => [m(k, 'atk', 1, 1), m(k, 'range', 1, 0.4)]), ...['hall', 'tower', 'keep'].flatMap((k) => [m(k, 'atk', 1, 1), m(k, 'range', 1, 0.4)])], note: 'Arrows fly further and hit harder, from walls and ships too' },
  fletch2: { name: 'Needle Points', charter: 3, cost: [180, 0, 0, 90], time: 40, needs: 'fletch1', mods: [...SHOT.flatMap((k) => [m(k, 'atk', 1, 1), m(k, 'range', 1, 0.4)]), ...['hall', 'tower', 'keep'].flatMap((k) => [m(k, 'atk', 1, 1), m(k, 'range', 1, 0.4)])], note: 'Arrows fly further and hit harder still' },
  fletch3: { name: 'Arm Guards', charter: 4, cost: [280, 0, 0, 190], time: 52, needs: 'fletch2', mods: [...SHOT.flatMap((k) => [m(k, 'atk', 1, 1), m(k, 'range', 1, 0.4)]), ...['hall', 'tower', 'keep'].flatMap((k) => [m(k, 'atk', 1, 1), m(k, 'range', 1, 0.4)])], note: 'The last and longest shots' },

  foot2: rise('hewer', 'Man-at-Arms', 2, [110, 0, 0, 40], 30, undefined, 1.14, 2, 'Every militiaman becomes a man-at-arms', [m('hewer', 'speed', 1.03)]),
  foot3: rise('hewer', 'Long Swordsman', 3, [210, 0, 0, 65], 38, 'foot2', 1.2, 3, 'Every man-at-arms becomes a long swordsman'),
  foot4: rise('hewer', 'Champion', 4, [460, 0, 0, 220], 56, 'foot3', 1.2, 4, 'Every long swordsman becomes a champion', [m('hewer', 'melee', 1, 1)]),
  guard2: rise('warden', 'Pikeman', 3, [200, 0, 0, 80], 34, undefined, 1.2, 2, 'Every spearman becomes a pikeman'),
  guard3: rise('warden', 'Halberdier', 4, [300, 0, 0, 280], 48, 'guard2', 1.15, 3, 'Every pikeman becomes a halberdier'),
  supplies: { name: 'Supply Wagons', charter: 2, cost: [80, 0, 0, 60], time: 26, mods: [m('eco', 'cost_hewer', 0.8)], note: 'Swordsmen cost a fifth less' },
  arson: { name: 'Pitch Torches', charter: 3, cost: [140, 0, 0, 60], time: 26, mods: [m('eco', 'arson', 1, 3)], note: 'Infantry does more harm to buildings' },
  boots: { name: 'Marching Boots', charter: 3, cost: [110, 0, 0, 0], time: 26, mods: [m('guard', 'speed', 1.1), m('foot', 'speed', 1.1)], note: 'Infantry walks faster' },
  trails: { name: 'Pathfinders', charter: 2, cost: [60, 0, 0, 0], time: 20, mods: [m('guard', 'sight', 1, 2), m('foot', 'sight', 1, 2)], note: 'Infantry sees further' },
  bow2: rise('fowler', 'Crossbowman', 3, [120, 0, 0, 80], 34, undefined, 1.16, 2, 'Every archer becomes a crossbowman'),
  bow3: rise('fowler', 'Arbalester', 4, [300, 0, 0, 260], 50, 'bow2', 1.15, 2, 'Every crossbowman becomes an arbalester'),
  skirm2: rise('skirmisher', 'Elite Skirmisher', 3, [0, 200, 0, 100], 34, undefined, 1.18, 1, 'Every skirmisher is better at it', [m('skirmisher', 'pierce', 1, 1)]),
  mount2: rise('horsebow', 'Heavy Cavalry Archer', 4, [420, 0, 0, 300], 54, undefined, 1.25, 2, 'Every cavalry archer rides in armour', [m('horsebow', 'melee', 1, 1)]),
  thumb: { name: 'Quick Draw', charter: 3, cost: [260, 220, 0, 0], time: 38, mods: [m('bow', 'rate', 0.86), m('mount', 'rate', 0.9)], note: 'Archers shoot faster' },
  rider2: rise('outrider', 'Light Cavalry', 3, [150, 0, 0, 50], 34, undefined, 1.25, 2, 'Every scout becomes light cavalry'),
  rider3: rise('outrider', 'Hussar', 4, [420, 0, 0, 420], 50, 'rider2', 1.22, 1, 'Every light rider becomes a hussar'),
  heavy2: rise('ironrider', 'Cavalier', 4, [280, 0, 0, 280], 50, undefined, 1.16, 2, 'Every knight becomes a cavalier'),
  heavy3: { ...rise('ironrider', 'Paladin', 4, [760, 0, 0, 520], 70, 'heavy2', 1.28, 2, 'Every cavalier becomes a paladin', [m('ironrider', 'pierce', 1, 1)]), only: PLATE },
  camel2: { ...rise('camel', 'Heavy Camel Rider', 4, [320, 0, 0, 300], 52, undefined, 1.22, 2, 'Every camel rider is harder to stop'), only: CAMELS },
  tusk2: { ...rise('tusker', 'Elite Battle Elephant', 4, [900, 0, 0, 600], 66, undefined, 1.25, 4, 'Every battle elephant is bigger and harder', [m('tusker', 'pierce', 1, 1)]), only: TUSKS },
  parthian: { name: 'Parting Shots', charter: 4, cost: [200, 0, 0, 250], time: 44, mods: [m('mount', 'melee', 1, 1), m('mount', 'pierce', 1, 2), m('mount', 'atk', 1, 1)], note: 'Cavalry archers are harder to hit and hit harder' },
  breeding: { name: 'Studbook', charter: 2, cost: [140, 0, 0, 90], time: 32, mods: ['rider', 'heavy', 'camel', 'mount'].map((k) => m(k, 'hp', 1, 18)), note: 'Everybody in the saddle can take more' },
  shoes: { name: 'Iron Shoes', charter: 3, cost: [220, 0, 0, 0], time: 30, mods: ['rider', 'heavy', 'camel', 'mount'].map((k) => m(k, 'speed', 1.09)), note: 'Everybody in the saddle is faster' },
  ram2: rise('breaker', 'Capped Ram', 4, [260, 0, 0, 0], 40, undefined, 1.18, 1, 'Every ram gets an iron head'),
  ram3: rise('breaker', 'Siege Ram', 4, [700, 0, 0, 0], 56, 'ram2', 1.28, 2, 'Every ram is bigger and holds more people', [m('breaker', 'room', 1, 2)]),
  mango2: rise('mangonel', 'Onager', 4, [700, 0, 0, 420], 56, undefined, 1.2, 9, 'Mangonels throw further and can fell trees', [m('mangonel', 'range', 1, 1)]),
  mango3: rise('mangonel', 'Siege Onager', 4, [1000, 0, 0, 700], 70, 'mango2', 1.2, 12, 'Every onager throws more and further', [m('mangonel', 'range', 1, 0.5)]),
  bolt2: rise('boltcart', 'Heavy Scorpion', 4, [800, 0, 0, 500], 56, undefined, 1.25, 5, 'Every scorpion shoots heavier bolts'),

  axles: { name: 'Greased Axles', charter: 3, cost: [180, 0, 0, 180], time: 32, mods: [m('cart', 'speed', 1.4)], note: 'Trade carts and cogs are faster' },
  coinage: { name: 'Fair Coins', charter: 3, cost: [160, 0, 0, 80], time: 28, mods: [m('eco', 'gift', 0.6)], note: 'Less is lost when you send goods to a friend' },
  banking: { name: 'Letters of Credit', charter: 4, cost: [240, 0, 0, 160], time: 36, needs: 'coinage', mods: [m('eco', 'gift', 0)], note: 'Nothing is lost when you send goods to a friend' },
  guilds: { name: 'Guild Seals', charter: 4, cost: [220, 0, 0, 160], time: 34, mods: [m('eco', 'fee', 0.6)], note: 'Buying and selling cost less' },
  ship2: rise('galley', 'War Galley', 3, [210, 0, 0, 80], 36, undefined, 1.14, 2, 'Every galley becomes a war galley'),
  ship3: rise('galley', 'Galleon', 4, [370, 0, 0, 290], 54, 'ship2', 1.22, 2, 'Every war galley becomes a galleon'),
  burner1: rise('fireboat', 'Fire Ship', 3, [170, 0, 0, 90], 36, undefined, 1.16, 1, 'Every fire galley becomes a fire ship', [m('fireboat', 'speed', 1.05), m('fireboat', 'pierce', 1, 1)]),
  demo1: rise('demoship', 'Demolition Ship', 3, [150, 0, 0, 110], 34, undefined, 1.3, 14, 'Every raft becomes a demolition ship', [m('demoship', 'burst', 1, 0.2)]),
  demo2: rise('demoship', 'Heavy Demolition Ship', 4, [220, 0, 0, 260], 44, 'demo1', 1.2, 24, 'They take half a fleet with them', [m('demoship', 'burst', 1, 0.3)]),
  wrights: { name: 'Master Shipwrights', charter: 4, cost: [600, 0, 0, 180], time: 48, mods: [m('eco', 'cost_ship', 0.8)], note: 'Every ship costs a fifth less' },
  burner2: rise('fireboat', 'Fast Fire Ship', 4, [260, 0, 0, 240], 46, 'burner1', 1.18, 1, 'Every fire ship burns hotter and sails faster', [m('fireboat', 'speed', 1.06)]),
  nets: { name: 'Drift Nets', charter: 3, cost: [140, 180, 0, 0], time: 30, mods: [m('eco', 'fish', 1.3)], note: 'More fish in less time' },
  hulls: { name: 'Double Planking', charter: 3, cost: [230, 0, 0, 140], time: 36, mods: ['ship', 'burner', 'boat', 'burster', 'gunship', 'tradecog'].flatMap((k) => [m(k, 'hp', 1.12), m(k, 'pierce', 1, 1)]), note: 'Ships are sturdier' },
  slips: { name: 'Dry Slips', charter: 4, cost: [480, 0, 0, 280], time: 46, needs: 'hulls', mods: [...['ship', 'burner', 'boat', 'burster', 'gunship', 'tradecog'].map((k) => m(k, 'speed', 1.14)), m('cog', 'room', 1, 5)], note: 'Ships are faster, and a transport holds more' },
  sandals: { name: 'Pilgrim Sandals', charter: 3, cost: [0, 0, 0, 120], time: 28, mods: [m('friar', 'speed', 1.18)], note: 'Monks walk faster' },
  herbs: { name: 'Physic Garden', charter: 3, cost: [0, 0, 0, 110], time: 28, mods: [m('friar', 'hp', 1.5)], note: 'Monks live longer' },
  mercy: { name: 'Open Doors', charter: 3, cost: [0, 0, 0, 400], time: 44, mods: [m('eco', 'mercy', 1, 1)], note: 'Monks can win over engines and buildings' },
  atone: { name: 'Second Vows', charter: 3, cost: [0, 0, 0, 260], time: 38, mods: [m('eco', 'atone', 1, 1)], note: 'Monks can win over other monks' },
  heresy: { name: 'No Way Back', charter: 3, cost: [0, 0, 0, 700], time: 50, mods: [m('eco', 'heresy', 1, 1)], note: 'Your people would rather die than change sides' },
  physic: { name: 'Infirmary', charter: 3, cost: [0, 0, 0, 160], time: 30, mods: [m('eco', 'nurse', 3)], note: 'Everybody inside a building heals three times as fast' },
  psalter: { name: 'Painted Psalter', charter: 4, cost: [0, 0, 0, 120], time: 34, mods: [m('eco', 'faith', 1.5)], note: 'Monks are ready to preach again sooner' },
  vows: { name: 'High Pulpits', charter: 4, cost: [0, 0, 0, 200], time: 40, mods: [m('friar', 'preach', 1, 2)], note: 'Monks are heard from further away' },
  creed: { name: 'One Creed', charter: 4, cost: [600, 0, 0, 500], time: 50, mods: [m('eco', 'creed', 1, 1)], note: 'Your people are much harder to win over' },
  lead: { name: 'Leading the Mark', charter: 3, cost: [0, 260, 0, 160], time: 40, mods: [m('eco', 'lead', 1, 1)], note: 'Arrows no longer miss those who run' },
  mortar: { name: 'Lime Mortar', charter: 3, cost: [160, 0, 130, 0], time: 42, mods: [m('build', 'hp', 1.12), m('build', 'melee', 1, 1), m('build', 'pierce', 1, 1)], note: 'Buildings are sturdier' },
  pillars: { name: 'Buttresses', charter: 4, cost: [280, 0, 180, 0], time: 52, needs: 'mortar', mods: [m('build', 'hp', 1.14), m('build', 'melee', 1, 1), m('build', 'pierce', 1, 1)], note: 'Buildings are sturdier still' },
  walls2: { name: 'Fortified Wall', charter: 3, cost: [180, 0, 90, 0], time: 36, mods: [m('wall', 'hp', 1.65), m('wall', 'tier', 1, 1), m('gate', 'hp', 1.5)], note: 'Stone walls and gates hold much longer' },
  towers2: { name: 'Guard Tower', charter: 3, cost: [100, 220, 0, 0], time: 36, mods: [m('tower', 'hp', 1.4), m('tower', 'atk', 1, 2), m('tower', 'tier', 1, 1)], note: 'Every watch tower becomes a guard tower' },
  towers3: { name: 'Keep', charter: 4, cost: [480, 320, 0, 0], time: 52, needs: 'towers2', mods: [m('tower', 'hp', 1.45), m('tower', 'atk', 1, 2), m('tower', 'range', 1, 0.5), m('tower', 'tier', 1, 1)], note: 'Every guard tower becomes a keep' },
  loops: { name: 'Arrow Loops', charter: 3, cost: [220, 220, 0, 0], time: 34, mods: [m('eco', 'arrows', 1, 5)], note: 'More of those inside can shoot' },
  heated: { name: 'Glowing Shot', charter: 3, cost: [260, 0, 0, 80], time: 34, mods: [m('eco', 'heated', 1, 1)], note: 'Towers and castles set ships on fire' },
  gunworks: { name: 'Gun Towers', charter: 4, cost: [500, 260, 0, 0], time: 50, needs: 'powder', mods: [], note: 'Opens the bombard tower' },
  pits: { name: 'Pitch Holes', charter: 3, cost: [180, 0, 90, 0], time: 30, mods: [m('eco', 'pits', 1, 1)], note: 'Towers and castles reach those who stand at their foot' },
  crane: { name: 'Treadwheel Crane', charter: 3, cost: [280, 180, 0, 0], time: 38, mods: [m('eco', 'build', 1.22)], note: 'Everything is built faster' },
  winches: { name: 'Geared Winches', charter: 4, cost: [0, 480, 0, 560], time: 50, mods: [...['mango', 'bolt', 'bombard', 'stone'].map((k) => m(k, 'range', 1, 1)), m('eco', 'siege', 1.2)], note: 'Engines reach further and break buildings sooner' },
  powder: { name: 'Black Powder', charter: 4, cost: [280, 0, 0, 200], time: 46, mods: [...SHOT.map((k) => m(k, 'atk', 1, 1)), ...['hall', 'tower', 'keep'].map((k) => m(k, 'atk', 1, 1))], note: 'Opens cannons and guns, and arrows burn' },
  elite: { name: 'Elite', charter: 4, cost: [700, 0, 0, 500], time: 56, mods: [m('own', 'hp', 1.22), m('own', 'atk', 1, 3), m('own', 'tier', 1, 1)], note: 'The troops of your realm become its best' },
  lore: { name: 'Lore', charter: 4, cost: [400, 0, 0, 400], time: 50, note: 'What only your realm knows' },
  hoards: { name: 'Timber Hoards', charter: 4, cost: [0, 380, 380, 0], time: 50, mods: [m('keep', 'hp', 1.22)], note: 'Castles are sturdier' },
  sapping: { name: 'Sappers', charter: 4, cost: [380, 0, 0, 200], time: 34, mods: [m('eco', 'sap', 1, 14)], note: 'Villagers tear down buildings' },
  drill: { name: 'Muster Rolls', charter: 4, cost: [150, 0, 0, 150], time: 44, mods: [m('eco', 'train', 1.33)], note: 'Troops are trained a third faster' },
};

// Twelve invented realms. look = which family of buildings they use. own = the troop only they have, lore = the study only they have.
const own = (base, name, note, more) => ({ base, name, note, ...more }), lore = (name, note, ...mods) => ({ name, note, mods });
export const REALMS = {
  aldermark: { name: 'Aldermark', look: 'river', note: 'River farmers behind good dykes', perks: ['Farms give a tenth more', 'Houses hold two more'], mods: [m('eco', 'field', 1.1), m('eco', 'cottage', 1, 2)], own: own('warden', 'Dykeguard', 'A wall of a man behind a door-sized shield', { hp: 95, pierce: 4, atk: 7, speed: 0.98, cost: [60, 25, 0, 20] }), lore: lore('Dyke Rights', 'Farms last half as long again, and spearmen hit harder', m('eco', 'harvest', 1.5), m('guard', 'atk', 1, 2)) },
  korrund: { name: 'Korrund', look: 'timber', note: 'Masons of the high passes', perks: ['Stone comes in a quarter faster', 'Buildings are a sixth sturdier'], mods: [m('eco', 'stone', 1.25), m('build', 'hp', 1.16)], own: own('hewer', 'Stonebreaker', 'Swings a mason\'s maul at gates and shields', { hp: 88, atk: 13, rate: 2.2, speed: 1.02, cost: [70, 0, 0, 45] }), lore: lore('Deep Footings', 'Towers and castles are a quarter sturdier and hit harder', m('tower', 'hp', 1.25), m('keep', 'hp', 1.25), m('tower', 'atk', 1, 3), m('keep', 'atk', 1, 3)) },
  vessany: { name: 'Vessany', look: 'coast', note: 'Counting-houses and white harbours', perks: ['The market keeps a smaller share', 'Gold comes in a fifth faster'], mods: [m('eco', 'fee', 0.5), m('eco', 'silver', 1.2)], own: own('fowler', 'Harbour Bolt', 'A paid crossbow: slow, and very hard', { atk: 12, rate: 3.1, hp: 42, range: 5.5, cost: [0, 45, 0, 60] }), lore: lore('Sworn Contracts', 'Harbour bolts shoot faster, and ships are a fifth sturdier', m('own_vessany', 'rate', 0.85), m('ship', 'hp', 1.2), m('burner', 'hp', 1.2)) },
  oyuun: { name: 'Oyuun', look: 'felt', note: 'Riders of the open grass', perks: ['Cavalry is a tenth faster', 'Stables cost half'], mods: [...['rider', 'heavy', 'mount', 'camel'].map((k) => m(k, 'speed', 1.1)), m('eco', 'cost_stable', 0.5)], own: own('horsebow', 'Reed Bow', 'Shoots from the saddle and is gone', { range: 4.5, atk: 7, rate: 1.7, hp: 70, speed: 1.85, cost: [60, 25, 0, 50] }), lore: lore('Spare Horses', 'Everybody in the saddle can take much more', m('rider', 'hp', 1, 22), m('mount', 'hp', 1, 16), m('heavy', 'hp', 1, 16)) },
  hallin: { name: 'Hallin', look: 'timber', note: 'People of the long winter', perks: ['Infantry is a twelfth faster, and never freezes', 'Wood comes in a tenth faster'], mods: [m('eco', 'hardy', 1, 1), m('foot', 'speed', 1.08), m('guard', 'speed', 1.08), m('eco', 'timber', 1.1)], own: own('hewer', 'Ice Walker', 'Fast on foot, and faster on a frozen river', { speed: 1.42, hp: 70, atk: 9, ice: 1.35, cost: [65, 0, 0, 30] }), lore: lore('Winter Blood', 'Infantry and ships are a sixth tougher', m('foot', 'hp', 1.16), m('guard', 'hp', 1.16), m('ship', 'hp', 1.16)) },
  tirrash: { name: 'Tirrash', look: 'river', note: 'Brick towns and patient engineers', perks: ['Engines cost a fifth less', 'Towers shoot further'], mods: [m('eco', 'cost_engine', 0.8), m('tower', 'range', 1, 0.6)], own: own('boltcart', 'Hail Cart', 'Many small bolts instead of one large one', { atk: 9, rate: 1.9, range: 6, hp: 70, cost: [0, 100, 0, 90] }), lore: lore('Counterweights', 'Mangonels and trebuchets throw further and harder', m('mango', 'range', 1, 1), m('stone', 'range', 1, 1.5), m('mango', 'atk', 1, 6), m('stone', 'atk', 1, 12)) },
  sarevo: { name: 'Sarevo', look: 'timber', note: 'Forest lords with deep stables', perks: ['Knights are an eighth tougher', 'Lumber camps cost half'], mods: [m('heavy', 'hp', 1.12), m('eco', 'cost_sawpit', 0.5)], own: own('ironrider', 'Boar Knight', 'Comes out of the trees and does not stop', { hp: 165, atk: 15, speed: 1.6, cost: [85, 0, 0, 100] }), lore: lore('Boar Feasts', 'Knights hit harder and hold more against arrows', m('heavy', 'atk', 1, 2), m('heavy', 'pierce', 1, 1)) },
  ombari: { name: 'Ombari', look: 'coast', note: 'Gold-cloth kings of the warm shore', perks: ['Villagers are trained a sixth faster', 'Infantry costs a tenth less'], mods: [m('eco', 'settler', 1.17), m('eco', 'cost_foot', 0.9)], own: own('warden', 'Sun Spear', 'Throws first, then closes', { range: 3, atk: 7, hp: 64, speed: 1.2, cost: [55, 40, 0, 10] }), lore: lore('Cloth of Gold', 'Camels and sun spears are a fifth tougher, and trade carts faster', m('camel', 'hp', 1.2), m('own_ombari', 'hp', 1.2), m('cart', 'speed', 1.2)) },
  quenlow: { name: 'Quenlow', look: 'river', note: 'Yeomen, hedges and good yew', perks: ['Archers reach half a tile further', 'Archery ranges cost half'], mods: [m('bow', 'range', 1, 0.5), m('eco', 'cost_butts', 0.5)], own: own('fowler', 'Hedge Archer', 'Outshoots everybody who has to walk up to it', { range: 6.5, atk: 7, hp: 40, rate: 2.1, cost: [0, 45, 0, 45] }), lore: lore('Butt Sundays', 'Archers shoot a tenth faster and further', m('bow', 'rate', 0.9), m('bow', 'range', 1, 0.5)) },
  meshet: { name: 'Meshet', look: 'coast', note: 'Scholars of the dry hills', perks: ['Studies take a quarter less time', 'New charters cost a tenth less'], mods: [m('eco', 'study', 1.33), m('eco', 'cost_charter', 0.9)], own: own('firewagon', 'Star Wagon', 'Heals everybody around it', { warm: 9, heal: 2.4, hp: 110, harsh: false, cost: [40, 110, 0, 40] }), lore: lore('House of Stars', 'Camels hit harder, monks are heard further, cannons shoot faster', m('camel', 'atk', 1, 3), m('friar', 'preach', 1, 1), m('cannon', 'rate', 0.85)) },
  jorvane: { name: 'Jorvane', look: 'timber', note: 'Sworn companies and loud halls', perks: ['Infantry is a tenth tougher', 'Troops are trained a tenth faster'], mods: [m('foot', 'hp', 1.1), m('guard', 'hp', 1.1), m('eco', 'train', 1.1)], own: own('hewer', 'Oathsworn', 'Hits harder the more it is hurt', { hp: 82, atk: 10, fury: 0.8, cost: [75, 0, 0, 45] }), lore: lore('Oath Rings', 'Infantry strikes an eighth faster', m('foot', 'rate', 0.88), m('guard', 'rate', 0.88)) },
  lindrel: { name: 'Lindrel', look: 'felt', note: 'Shepherd clans of the wind', perks: ['Villagers carry three more', 'Buildings go up a fifth faster'], mods: [m('eco', 'carry', 1, 3), m('eco', 'build', 1.2)], own: own('outrider', 'Wind Lance', 'One long charge, then away', { hp: 84, atk: 11, rate: 2.2, speed: 2.15, cost: [85, 0, 0, 50] }), lore: lore('Shared Herds', 'Light cavalry and wind lances hit harder and shrug off arrows', m('rider', 'atk', 1, 2), m('rider', 'pierce', 1, 2)) },
};
later({ U, B, m, rise, UNITS, BUILDINGS, TECHS, VS, CHARTERS, PROOF });
for (const [id, r] of Object.entries(REALMS)) { const { base, note, name, ...rest } = r.own; UNITS['own_' + id] = { ...UNITS[base], charter: 3, time: UNITS[base].time + 4, ...rest, name, names: [name, 'Elite ' + name], note, base, ownOf: id, until: 4 }; }

export const ECO = { grain: 1, timber: 1, stone: 1, silver: 1, field: 1, winter: 0, harvest: 300, fish: 1, faith: 1, creed: 0, mercy: 0, lead: 0, arrows: 5, pits: 0, siege: 1, sap: 0, carry: 12, build: 1, train: 1, settler: 1, study: 1, fee: 1, gift: 1, haul: 1, nurse: 1, hardy: 0, cottage: 0, arson: 0, atone: 0, heresy: 0, heated: 0, eyes: 0, mend: 0, grow: 0 };
export const RATE = [0.82, 0.78, 0.68, 0.70];   // what one villager brings in a second, before walking
export const NODE_RES = [-1, 1, 0, 2, 3, 0, 0];       // tree, berries, stone, gold, meat, fish
export const NODE_AMOUNT = [0, 110, 140, 320, 380, 0, 260];
export const NODE_RATE = [1, 1, 1, 1, 1, 1.25, 0.95];
