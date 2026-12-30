# Aetas Imperio: how to make a game type

A game type is one JSON document. It says what players begin with, what is different from an ordinary match, what happens during it, how it is won and lost, what is on the screen for it, and what the computer players go for. The game reads the document and plays it. For most ideas that is enough, without a line of code; whoever wants more puts a program into it, as nodes or as code (15). Nothing in a type can do harm to anybody's device.

Aetas Imperio is a real-time strategy game: every player has villagers who gather food, wood, stone and gold, raises buildings, trains soldiers, and goes through eight ages. A match is for 1 to 16 players on sides (teams). Everything not mentioned in the document stays as in an ordinary match.

## 1. How to work

- Say in one sentence what the game is about and how it is won. If that is hard, the idea is not ready.
- Choose what is counted (counters), where it happens (places), and what changes the counters (rules).
- Give it a way to win, and something that ends every match at some time.
- Tell the players: `note` for the list, `screen.goal` for the beginning of the match, `say` for what happens.
- Check it: the workshop page and the MCP tool `check_type` read it, look whether it can be won, ask the computer players what they would do, and let them play three whole matches.
- Read it back in plain words (`explain_type`): what stands there is what the game will do.
- Everything a player reads can be a plain text, or `{ "en": "…", "es": "…" }`. The game is played in English and Spanish: give both.

## 2. The smallest document

```
{
  "v": 1,
  "id": "rich-man",
  "name": { "en": "Rich Man", "es": "Rico" },
  "note": { "en": "Whoever has 3000 gold in store wins.", "es": "Gana quien tenga 3000 de oro." },
  "win": [{ "if": [{ "what": "goods", "of": "gold", "n": 3000 }] }]
}
```

## 3. All parts of the document

| Part | What it is |
| --- | --- |
| `v` | Always 1. |
| `id` | Small letters, digits and hyphens, at most 32. |
| `name` | At most 40 letters. |
| `note` | One or two sentences for the list, at most 400 letters. |
| `by` | Who made it, at most 24 letters. |
| `icon` | A sign, see 12. |
| `colour` | Like `#d9a22e`. |
| `start` | The beginning, see 4. |
| `economy` | How fast work goes, see 9. `credit: true` brings loans, interest and debts; `credit: "code"` leaves them to the program, see 15. |
| `bans` | A list of units, buildings, studies or groups nobody has. |
| `changes` | Stronger, weaker, cheaper, see 9. |
| `places` | Places on the land, see 7. At most 8. |
| `counters` | What is counted, see 8. At most 16. |
| `rules` | What happens, see 10. At most 60. |
| `usual` | Which of the usual ways to win and lose stay, see 11. Without it: `halls`, `wonder` and `relics`. |
| `win`, `lose` | Lists of `{ "if": [conditions], "how": text }`. All conditions of one entry have to be true; any entry is enough. They are asked for every player once a second: a player who fulfils `win` wins with their whole side, a player who fulfils `lose` is out. At most 8 each. |
| `end` | `{ "at": seconds, "by": measure, "low": true, "how": text }`: when time is up, the side with the most (with `low`, the least) wins. `by` is a measure like `{ "what": "score" }`, or just the id of a counter. |
| `screen` | `goal`: the sentence shown at the beginning, at most 200 letters. `buttons`: see 13. |
| `ai` | What the computer players do, see 14. Without it they work it out from the rules. |
| `code` | A program, as nodes or as code, see 15. |

At most 60000 letters in all. What is not known is left out with a remark; what is wrong is reported with its place, like `rules[2].do[0].n`.

## 4. The beginning: start

| Part | What it is |
| --- | --- |
| `goods` | `{ "food": 200, "wood": 200, "stone": 100, "gold": 100 }`, each 0 to 100000. |
| `folk` | How many villagers, 0 to 40. |
| `hall` | `false`: no Town Center at the beginning. |
| `units`, `houses` | Lists of `{ "of": id, "n": how many }`, at most 12 entries. |
| `room` | Room for so many units without houses, 0 to 200. |
| `age`, `last` | The first and the last age, 1 to 8: 1 Age of Camps, 2 Age of Villages, 3 Age of Towns, 4 Age of Crowns, 5 Steam Age, 6 Industrial Age, 7 Modern Age, 8 Space Age. Without them the table decides. |
| `truce` | Nobody can attack for so many seconds, or `"thaw"`: until the first spring is over. |
| `seasons` | Four numbers: the seconds of spring, summer, autumn, winter (20 to 1800). Usual are 90 each. |
| `season` | One season that never ends. Then no year passes. |
| `harsh` | `true`: rivers freeze in winter, and soldiers far from a fire get weaker. |
| `relics`, `animals` | `false`: there are none on the land. |
| `together` | `true`: all players are on one side, against the horde or the clock. Works for a single player too. |

## 5. Measures and conditions

A measure is something the game can count: `{ "what": "units", "of": "cavalry", "who": "foe" }`. A condition compares it: `{ "what": "units", "of": "cavalry", "is": ">=", "n": 10 }`.

| what | What it counts | Also takes |
| --- | --- | --- |
| `goods` | goods in store | `of`: food, wood, stone, gold or all |
| `gathered` | goods gathered since the beginning |  |
| `units` | living units | `of`: units: an id, a group, or a list of them (may be missing); `place`: the id of a place (may be missing) |
| `buildings` | finished buildings | `of`: buildings: an id, a group, or a list (may be missing); `place`: the id of a place (may be missing) |
| `kills` | enemy units killed | `of`: units: an id, a group, or a list of them (may be missing) |
| `razed` | enemy buildings destroyed | `of`: buildings: an id, a group, or a list (may be missing) |
| `lost` | own units and buildings lost | `of`: units or buildings: id, group or list (may be missing) |
| `age` | the age, 1 to 8 |  |
| `tech` | 1 when a study is known | `of`: studies: an id or a list |
| `techs` | how many studies are known |  |
| `relics` | relics brought home |  |
| `score` | the score of the list of players |  |
| `holds` | places held by the side | `place`: the id of a place (may be missing) |
| `counter` | a counter of this game type | `of`: the id of a counter |
| `alive` | players still in the match |  |
| `income` | gold and goods brought in during the last season (only with loans) |  |
| `debt` | gold owed to others (only with loans) |  |
| `lent` | gold others owe (only with loans) |  |
| `time` | seconds since the beginning | no `who`: it is the same for everybody |
| `year` | the year, 1 for the first | no `who`: it is the same for everybody |
| `season` | the season: 1 spring, 2 summer, 3 autumn, 4 winter | no `who`: it is the same for everybody |
| `chance` | happens in n of a hundred cases | no `who`: it is the same for everybody |

- `is`: `>=` at least, `>` more than, `<=` at most, `<` less than, `=` exactly, `!=` not. Without it: `>=`.
- `n` is a number. Instead of it, `than` compares with another measure: `{ "what": "score", "is": "<", "than": { "what": "score", "who": "foe", "times": 0.5 } }` is “less than half the score of the strongest enemy”.
- Where a number is asked for, a measure can stand as well, with `times` and `plus`: `{ "what": "counter", "of": "wave", "times": 2, "plus": 3 }`.
- Several conditions in a list all have to be true. `{ "any": [ … ] }` is true when one of them is, `{ "not": { … } }` when it is not. At most two of these inside each other, at most 10 in a list.
- When several players are asked for (`side`, `foes`, `all`), their numbers are added up; for `age` and `tech` the highest counts.
- `units` and `buildings` with `place` only count what stands at that place.

## 6. Who and where

| who | Who that is |
| --- | --- |
| `me` | the player the rule runs for |
| `side` | their whole side, with themselves |
| `allies` | their side, without themselves |
| `foes` | all their enemies together |
| `foe` | the one enemy that is furthest ahead |
| `rival` | the other one of the event: who was killed, who fell |
| `all` | everybody |
| `horde` | the horde, which belongs to nobody |

Without `who` it is always `me`. A rule with `"for": "match"` has no “me”: use `all`. `rival` only exists for events with somebody else in them. The `horde` belongs to nobody and attacks everybody; it can only be given units, strength and health, and one can only count its units.

| at | Where that is |
| --- | --- |
| `home` | at the Town Center of the player, or where they began |
| `here` | where the button was used, or where the event happened |
| `middle` | in the middle of the land |
| `edge` | somewhere at the edge of the land, from where one can walk to the player |
| `foe` | at the home of the enemy that is furthest ahead |
| `place:id` | at a place of this document; when it has several spots, at one of them |

## 7. Places

`{ "id": "hill", "name": { "en": "Hill", "es": "Colina" }, "at": "around", "n": 3, "far": 0.45, "r": 5, "look": "flag" }`

| Part | What it is |
| --- | --- |
| `at` | `middle`; `homes`: one before every Town Center; `around`: `n` spots around the middle; `anywhere`: `n` spots anywhere, away from the homes and from each other; or `[x, y]`, two numbers from 0 to 1. |
| `n` | How many, for `around` and `anywhere`: 1 to 12. At most 24 spots in the whole document. |
| `far` | For `around`: how far from the middle, 0.1 to 0.9. |
| `r` | How wide, in fields: 2 to 12. |
| `look` | `fire` a great fire, `flag` a flag in the colour of whoever holds it, `ring` only a ring on the ground, `none` nothing to see. |
| `by` | Which units can take it. Without it: every fighter. |
| `keeps` | `true`: it stays theirs when they leave, until another side takes it. |

A place is held by the side whose fighters stand there alone. When two sides are there it is held by nobody, unless `keeps` is on: then it stays with the side that had it.

## 8. Counters

`{ "id": "points", "name": { "en": "Points", "es": "Puntos" }, "of": "side", "show": "bar", "goal": 600 }`

| Part | What it is |
| --- | --- |
| `of` | `player`: one for each player (usual); `side`: one for each side; `match`: a single one. |
| `start` | What it begins with. Without it: 0. |
| `pace` | It changes by itself by so much every second. A clock that runs down: `"start": 600, "pace": -1, "least": 0`. |
| `when` | Conditions: `pace` only works while they are true. |
| `least`, `most` | It never goes below or above. |
| `show` | `number` (usual), `bar`, `clock`, or `hide`. |
| `goal` | What a bar needs to be full; shown beside a number. It does not win by itself: that takes an entry in `win`. |
| `icon` | A sign, see 12. |
| `bad` | `true`: a high number is bad. |

## 9. The economy, changes and boosts

`economy` multiplies for everybody and the whole match: `{ "gold": 2, "build": 1.5 }`, each 0 to 10. `work` is everything villagers gather. The others:

| key | What it is |
| --- | --- |
| `food` | how fast food comes in |
| `wood` | how fast wood comes in |
| `stone` | how fast stone comes in |
| `gold` | how fast gold comes in |
| `build` | how fast is built |
| `study` | how fast is studied |
| `train` | how fast soldiers are trained |
| `villagers` | how fast villagers are trained |

`changes` changes units and buildings for everybody and the whole match: `{ "of": "cavalry", "key": "speed", "mul": 1.3 }` or `{ "of": "towers", "key": "range", "add": 2 }`. The keys:

| key | What it is |
| --- | --- |
| `hp` | health |
| `atk` | attack |
| `speed` | speed |
| `range` | range |
| `rate` | seconds between two blows |
| `melee` | armour against blows |
| `pierce` | armour against shots |
| `sight` | sight |
| `cost` | price (only mul) |
| `time` | seconds to train or build (only mul) |

The action `boost` does the same during the match, for some players, and for a time when `secs` is given: `{ "do": "boost", "of": "soldiers", "key": "atk", "mul": 1.5, "secs": 30 }`. With `"of": "economy"` it takes the keys of the economy.

## 10. Rules

`{ "on": "kill", "of": "cavalry", "if": [ … ], "do": [{ "do": "goods", "gold": 20 }], "wait": 10 }`

| on | When it happens | Also takes |
| --- | --- | --- |
| `start` | when the match begins |  |
| `every` | again and again | `secs`: seconds, 1 to 14400 |
| `at` | once, at a time | `secs`: seconds, 1 to 14400 |
| `true` | when the conditions become true |  |
| `kill` | when I kill a unit (there is a `rival`) | `of`: units: an id, a group, or a list of them (may be missing) |
| `raze` | when I destroy a building (there is a `rival`) | `of`: buildings: an id, a group, or a list (may be missing) |
| `lose` | when I lose a unit or a building (there is a `rival`) | `of`: units or buildings: id, group or list (may be missing) |
| `train` | when I train a unit | `of`: units: an id, a group, or a list of them (may be missing) |
| `build` | when I finish a building | `of`: buildings: an id, a group, or a list (may be missing) |
| `study` | when I learn a study | `of`: studies: an id or a list (may be missing) |
| `age` | when I reach a new age |  |
| `season` | when a season begins | `of`: spring, summer, autumn, winter (may be missing) |
| `fall` | when an enemy is out of the match (there is a `rival`) |  |
| `relic` | when I bring a relic home |  |
| `take` | when my side takes a place | `place`: the id of a place (may be missing) |
| `leave` | when my side loses a place | `place`: the id of a place (may be missing) |

- `for`: `player` for every player, who is then “me”; `side` once for every side; “me” is then the first of them who is still in the match; `match` once for the whole match, without a “me”. Only `start`, `every`, `at`, `true` and `season` can run for a side or the match; `fall` also for a side.
- **A counter of a side needs `"for": "side"`** in a rule with `every`: otherwise it is raised once for every player, and bigger sides count faster.
- `true` happens at the moment the conditions become true, and again when they have been false in between. `once`: only one time. `wait`: at most once in so many seconds.
- `note` is for whoever reads the document.
- Rules are worked through from top to bottom, at most 12 actions each.

| do | What it does | Takes |
| --- | --- | --- |
| `add` | add to a counter | `counter`: the id of a counter; `n`: a number, or a measure (5); `who`: who, see 6 (may be missing) |
| `set` | set a counter | `counter`: the id of a counter; `n`: a number, or a measure (5); `who`: who, see 6 (may be missing) |
| `goods` | give goods, or take them | `food`: a number, or a measure (5) (may be missing); `wood`: a number, or a measure (5) (may be missing); `stone`: a number, or a measure (5) (may be missing); `gold`: a number, or a measure (5) (may be missing); `who`: who, see 6 (may be missing) |
| `units` | let units appear | `of`: one unit id, or `unique`; `n`: a number, or a measure (5) (may be missing); `at`: where, see 6 (may be missing); `who`: who, see 6 (may be missing); `march`: true or false (may be missing) |
| `house` | let a finished building appear | `of`: one building id; `n`: a number, or a measure (5) (may be missing); `at`: where, see 6 (may be missing); `who`: who, see 6 (may be missing) |
| `age` | one age further, or to age n | `n`: a number, or a measure (5) (may be missing); `who`: who, see 6 (may be missing) |
| `tech` | give studies | `of`: studies: an id or a list; `who`: who, see 6 (may be missing) |
| `say` | tell the players something | `text`: a text, at most 160 letters; `who`: who, see 6 (may be missing); `mood`: `good` or `bad` (may be missing) |
| `boost` | make things stronger or weaker, for a time or for good | `of`: `"economy"`, or units and buildings; `key`: see 9; `mul`: a number (may be missing); `add`: a number (may be missing); `secs`: seconds, 1 to 14400 (may be missing); `who`: who, see 6 (may be missing) |
| `heal` | heal units and buildings | `of`: units or buildings: id, group or list (may be missing); `part`: a number (may be missing); `who`: who, see 6 (may be missing) |
| `strike` | a bomb out of the sky | `kind`: `thermo` or `nuke` (may be missing); `at`: where, see 6 (may be missing) |
| `reveal` | show the whole land for a time | `secs`: seconds, 1 to 14400; `who`: who, see 6 (may be missing) |
| `truce` | begin or end a truce | `on`: true or false |
| `ban` | take something away | `of`: anything: units, buildings, studies, groups; `who`: who, see 6 (may be missing) |
| `allow` | allow something again | `of`: anything: units, buildings, studies, groups; `who`: who, see 6 (may be missing) |
| `fall` | this player has lost | `who`: who, see 6 (may be missing) |
| `win` | this side has won | `who`: who, see 6 (may be missing) |

- `goods` with a number below 0 takes away, never more than there is.
- `units`: at most 60 at once. With `"march": true` they march on the strongest enemy. With `"who": "horde"` they belong to the horde and attack whoever is nearest.
- `heal`: `part` is the share of the health that comes back, 0 to 1.
- `strike`: `thermo` is a thermobaric bomb, `nuke` a nuclear one. Both hit friend and enemy.
- Say `"at": "here"` only in events that have a place, and for buttons with `"at": "land"`.

## 11. The usual ways: usual

| Id | What it means |
| --- | --- |
| `halls` | whoever loses the last Town Center has two minutes to raise another, or is out |
| `people` | whoever has neither units nor buildings is out |
| `wonder` | a Wonder that stands for a year wins |
| `relics` | all relics under one roof for two years win |
| `king` | every realm has a King; whoever loses theirs is out |

An empty list `[]` switches all of them off. Then `win` or `end` has to end the match.

## 12. Signs

`icon` is one of: grain, timber, stone, silver, folk, sword, shield, lasso, idle, army, home, menu, chat, mic, micoff, march, advance, hold, stop, back, rally, raze, build, ok, no, again, undo, redo, spring, summer, autumn, winter, cold, chime, bell, star, eye, clock, heart, scales, plus, minus, arrow, left, right, down, dice, gear, pause, play, copy, full, gold, sack, horse, coat, arrows, boot, wheel, fish, anchor, book, target, brick, turret, fire, pick, compass, dove, patrol, guard, getin, getout, gift, trophy, skull, formline, formblock, formloose, formwings, music, musicoff, rail, lift, land, move, graph, dive, bunker, surface, nuke, film, mouse, up, hand, ground, hills, drop, tree, bench, bin, brush, flag, crown, hill, bolt, tower, food, wood.

## 13. Buttons on the screen

`{ "id": "arms", "name": { "en": "Call to arms", "es": "A las armas" }, "note": "…", "icon": "sword", "cost": { "gold": 150 }, "wait": 120, "times": 3, "if": [ … ], "do": [ … ] }`

At most 8. `cost` is what it costs, `wait` the seconds until it can be used again, `times` how often in a match, `if` when it can be used at all. With `"at": "land"` the player points at a spot, and the actions can use `"at": "here"`. The computer players use buttons too.

## 14. The computer players: ai

They read the rules and work out what to go for: they hold places that count, train or build what is needed to win, save up for what has to be gathered, use the buttons, and guard what must not fall. Often that is enough. To tell them yourself:

`"ai": { "goals": [{ "do": "hold", "place": "hill", "weight": 3 }, { "do": "fight", "weight": 1 }], "style": { "army": 1.4 } }`

| do | What they do | Takes |
| --- | --- | --- |
| `hold` | go to a place and stay there | `place`: the id of a place (may be missing) |
| `train` | have so many units | `of`: units: an id, a group, or a list of them; `n`: how many |
| `raise` | have so many buildings | `of`: buildings: an id, a group, or a list; `n`: how many |
| `stock` | heap up goods | `of`: food, wood, stone, gold or all; `n`: how many |
| `fight` | kill, wherever enemies are |  |
| `storm` | destroy buildings | `of`: buildings: an id, a group, or a list (may be missing) |
| `study` | learn | `of`: studies: an id or a list |
| `advance` | reach age n | ; `n`: the age |
| `relics` | bring relics home |  |
| `press` | use a button as soon as it can | `of`: the id of a button |
| `guard` | stay at home and defend it |  |

- `weight`, 0 to 10: how important it is, usually 1. `if`: conditions, the goal only counts while they are true. At most 12 goals.
- When `goals` is given, they no longer work anything out themselves: name everything they need.
- `style`: `folk` how many villagers (1 is usual, 0 to 4), `army` how many soldiers (0.1 to 6), `calm` no attack before so many seconds.

## 15. A program: nodes or code

What the rules above cannot say, a program can: interest, auctions, taxes, bargains, quests, computer players with a mind of their own. A type may have both, or be made of a program alone.

A program is written as **nodes** that are joined with wires, or as **code**. Both are the same: every node is a function, every sheet of nodes can be turned into code and back, and in the match both run as one program. For an AI, code is the easier way; on the page one touch turns it into nodes, and so does the tool `turn_code`.

```
"code": {
  "vars": [{ "id": "saved", "of": "player", "start": 0 }, { "id": "percent", "start": 5 }],
  "sheets": [{ "id": "bank", "name": { "en": "Bank", "es": "Banco" }, "text": "on start {\n  …\n}" }]
}
```

- `vars`: what the program remembers. With `"of": "player"` every player has one of their own: `saved[me]`. `start` is a number, a text, true, false, a list or a record. At most 40.
- `sheets`: at most 24, in any order; a function of one sheet can be called from all others. With `text` a sheet is code, with `nodes` and `wires` it is a graph.
- A note above an event or a function (a line with `//`) is shown to people: as the note of its node, and in the plain words of the type. Write one.

A whole program, “The Bank”, for the two variables above:

```
// What the money of a player brings in one minute
function gain(p) {
  return floor(saved[p] * percent / 100);
}

// Shows everybody their own bank book
function book(p) {
  panel(p, words("Bank", "Banco"), [
    line(words("Saved: ", "Guardado: ") + saved[p] + " / 3000"),
    line(words("Put in 100 gold", "Meter 100 de oro"), words("Save", "Guardar"), 100)
  ]);
}

on start {
  book(me);
}

// A line of the window is used: value is what that line carries
on row {
  if (goods("gold", me) < value) {
    say(words("Not enough gold", "Falta oro"), me, "bad");
    return;
  }
  give(me, 0, 0, 0, -value);
  saved[me] += value;
  book(me);
}

on every(secs: 60) {
  saved[me] += gain(me);
  book(me);
}

// Computer players save what they can spare
on think {
  if (goods("gold", me) > 400) {
    give(me, 0, 0, 0, -200);
    saved[me] += 200;
  }
}

on wins(if: saved[me] >= 3000, how: words("with the bank", "con el banco")) {
}
```

### The language

It looks like JavaScript, and is much smaller.

- A sheet holds events, `on kill(of: "cavalry", wait: 10) { … }`, and functions, `function gain(p) { return … ; }`. Nothing else stands outside of them.
- Inside: `let a = …;` · `if (…) { … } else { … }` · `for (const one of list) { … }` · `while (…) { … }` · `return`, `break`, `continue` · `a = …`, `+=`, `-=`, `*=`, `/=`, `++`, `--` · calls. Braces are always needed.
- Values: numbers, texts in quotation marks, `true`, `false`, `null`, lists `[1, 2]`, records `{ x: 1, y: 2 }`. `list[0]`, `record.x`. `+ - * / %`, `== != < <= > >=`, `&& || ! ??`, `a ? b : c`.
- Instead of the methods of lists there are functions: `keep(list, one => one > 3)`, `sum(list, one => one.owed)`, `sort`, `best`, `change`, `push`, `size`.
- `me` is the player an event is about. A player is a number. `nameOf(p)` gives the name.
- An event runs once for every player who is still there. With `for: "match"` it runs once for all and knows no `me`, with `for: "side"` once for each side. Every event takes `once: true`, `wait: seconds` and `if: condition`.
- `words("English", "Español")` is a text that everybody reads in their own language. It can be put together with others: `words("Saved: ", "Guardado: ") + 12`.
- What stands in the `{ }` of `wait`, `ask` and `askNumber` happens later; it still knows the values from before. The lines behind it run at once.
- Counters, places and buttons of the document are used by their id: `add("glory", 1)`, `holds("hill")`, `on button(of: "riders") { … }`. A button may leave out `do` when the program has such an event.
- There is no way out of the match: no pages, no files, no clock but `time()`, no chance but `random`, `chance` and `pick`. Everybody’s device works out the same.
- One run takes at most 20000 steps, a list holds 600 things. Whatever goes beyond that is stopped and reported; the match goes on.

### Loans as a program

`"economy": { "credit": true }` switches on the loans as the game has them. `"economy": { "credit": "code" }` leaves all decisions to the program: the game keeps the books and shows the Economy window, and the program says what interest costs (`interest`), what is due (`payment`), collects it (`on payday`), rates the realms (`on books`), and decides what computer players lend and borrow (`on think`, `on offer`). “Boom and Bust” (`boom-and-bust`) is made that way, in nodes: take it as the pattern.

### Nodes in the document

```
{ "id": "main", "name": "Main",
  "nodes": [
    { "id": "a", "do": "on kill", "set": { "of": "cavalry" }, "x": 0, "y": 0, "note": "Whoever kills a rider gets a reward" },
    { "id": "b", "do": "give", "set": { "gold": 20 }, "x": 300, "y": 0 }
  ],
  "wires": [["a", "next", "b", "run"], ["a", "me", "b", "who"]] }
```

- `do`: `on …` an event, `function` a function of your own (`set.name`, `set.in`: a list of names), the name of any function, or a part of the language: `if`, `for`, `while`, `let`, `:=`, `return`, `break`, `continue`, `=`, `{}`, `//`.
- `set`: what stands in the fields, by the names of the function’s values. `{ "fx": "price * 2" }` is a formula. A node `=` has its formula in `fx`, `:=` changes `to`, `{}` holds lines of `code`.
- `wires`: `[from, port, to, port]`. White ones lead to the port `run` and say what happens next: from `next`, or from `yes`, `no`, `do`, `later`. All others carry a value, from `value` or from what an event knows, into a field.
- At most 500 nodes in all. Faults name their node: `code/main/b`, or their line: `code/bank#12`.

### Events

| on | When | It knows | Settings |
| --- | --- | --- | --- |
| `start` | The match begins. | `me` | `for: for?` |
| `every` | Again and again. Every so many seconds. | `me` | `secs: secs`, `for: for?` |
| `at` | At a time. Once, after so many seconds. | `me` | `secs: secs`, `for: for?` |
| `becomes` | Something becomes true. Looks once a second, and runs when the condition was not true before. | `me` | `if`, `for: for?` |
| `kill` | I kill a unit. | `me`, `rival`, `what`, `x`, `y` | `of: units?` |
| `raze` | I destroy a building. | `me`, `rival`, `what`, `x`, `y` | `of: houses?` |
| `lose` | I lose something. A unit or a building. | `me`, `rival`, `what`, `x`, `y` | `of: things?` |
| `train` | I train a unit. | `me`, `what`, `x`, `y` | `of: units?` |
| `build` | I finish a building. | `me`, `what`, `x`, `y` | `of: houses?` |
| `study` | I learn a study. | `me`, `what` | `of: techs?` |
| `age` | I reach a new age. | `me`, `x`, `y` |  |
| `season` | A season begins. | `me` | `of: season?`, `for: for?` |
| `fall` | An enemy is out. | `me`, `rival` | `for: for?` |
| `relic` | I bring a relic home. | `me`, `x`, `y` |  |
| `take` | My side takes a place. | `me`, `x`, `y` | `place: place?` |
| `leave` | My side loses a place. | `me`, `x`, `y` | `place: place?` |
| `button` | A button is used. One of the buttons under “On the screen”. | `me`, `x`, `y` | `of: button` |
| `row` | A line of my window is used. Somebody has pressed the button of a line that panel() has shown. value is what that line carries. | `me`, `value` |  |
| `think` | A computer player thinks. Several times in a minute, for every computer player: me. | `me` |  |
| `books` | The incomes are counted. Every half minute, once for the match, after what was due has been paid. Only with loans. |  |  |
| `payday` | Payments are due. due is the list of all loans whose payment is due now. Only with loans. | `due` |  |
| `offer` | Somebody makes an offer. me is who makes it. Only with loans. | `me`, `offer` |  |
| `repaid` | A loan is paid back early. All at once, by the player’s own wish. me is who paid. Only with loans. | `me`, `loan` |  |
| `signed` | A loan is agreed. me is who borrows. Only with loans. | `me`, `loan` |  |
| `wins` | A way to win. Looks once a second: whoever the condition is true for has won. | `me` | `if`, `how: text?` |
| `loses` | A way to lose. Looks once a second: whoever the condition is true for is out. | `me` | `if`, `how: text?` |

### Later

| Call | What it does |
| --- | --- |
| `wait(secs: secs) { … }` | Wait. The part in { } happens after so many seconds. What comes behind it happens at once. |
| `ask(p: player = me, text: text, secs: secs = 20, computer: yesno = false) { … }` | Ask a player. Shows a question with yes and no. Without an answer in time it means no. computer: what a computer player answers. |
| `askNumber(p: player = me, text: text, least: number = 0, most: number = 100, step: number = 1, secs: secs = 30, computer: value = null) as n { … }` | Ask for a number. Shows a question with a slider. The answer has the name behind “as”. computer: the number a computer player gives, null for none. |

### Functions the game asks for

| Write | What it is for |
| --- | --- |
| `function interest(loan)` | What a loan costs in one season, in gold. The Economy window shows it too. |
| `function payment(loan)` | What is due for a loan at the next payment. The Economy window shows it too. |
| `function marketFee(p, fee)` | What the Market of player p keeps: fee is the usual share, for example 0.3. |
| `function workRate(p)` | How much the villagers of player p bring in: 1 is the usual. |

### The match and its players

| Call | What it does |
| --- | --- |
| `time() → number` | Seconds played. |
| `ticks() → number` | Steps played. The match counts 20 steps in a second. |
| `year() → number` | The year. 1 for the first. |
| `season() → number` | The season. 1 spring, 2 summer, 3 autumn, 4 winter. |
| `seasonSecs() → number` | Length of a season. In seconds. |
| `players() → list` | All players. The list of everybody who is still in the match. |
| `enemies(p: player = me) → list` | Enemies of a player. A list. |
| `friends(p: player = me) → list` | Friends of a player. A list, without the player. |
| `isEnemy(a: player = me, b: player) → yesno` | Are they enemies? No during a truce. |
| `isComputer(p: player = me) → yesno` | Is it a computer player? |
| `strongest(p: player = me) → player` | The strongest enemy. Nothing when there is none. |
| `nameOf(p: player = me) → text` | Name of a player. |
| `side(p: player = me) → number` | Side of a player. A number: friends have the same one. |
| `score(who: who = me) → number` | Score. |
| `age(who: who = me) → number` | Age. 1 to 8. |
| `knows(of: techs, who: who = me) → yesno` | Is a study known? |
| `studies(who: who = me) → number` | Number of studies. |
| `relics(who: who = me) → number` | Relics at home. |
| `alive(who: who = me) → number` | Players left. |
| `giveAge(n: number = null, who: who = me)` | Give an age. Without a number: one further. |
| `teach(of: techs, who: who = me)` | Give a study. |
| `ban(of: any, who: who = me)` | Take something away. Nobody can build, train or learn it any more. |
| `allow(of: any, who: who = me)` | Allow something again. |
| `truce(on: yesno = true)` | Begin or end a truce. |
| `win(who: who = me, how: text? = null)` | Somebody has won. Their whole side wins. |
| `lose(who: who = me)` | Somebody is out. |

### Goods

| Call | What it does |
| --- | --- |
| `goods(good: goodall = "gold", who: who = me) → number` | Goods in store. |
| `gathered(who: who = me) → number` | Goods gathered. Since the beginning. |
| `give(who: who = me, food: number = 0, wood: number = 0, stone: number = 0, gold: number = 0)` | Give goods. Less than nothing takes them away. |
| `transfer(from: player = me, to: player, n: number, good: good = "gold") → number` | Move goods. From one player to another, as far as the first one has them. Gives back how much it was. |

### Units and buildings

| Call | What it does |
| --- | --- |
| `units(of: units = "units", who: who = me, place: place? = null) → number` | Number of units. |
| `buildings(of: houses = "buildings", who: who = me, place: place? = null) → number` | Number of buildings. Only finished ones. |
| `kills(of: units = "units", who: who = me) → number` | Units killed. |
| `razed(of: houses = "buildings", who: who = me) → number` | Buildings destroyed. |
| `lost(of: things = null, who: who = me) → number` | Units and buildings lost. |
| `unitsOf(p: player = me, of: things = "units") → list` | Units of a player. A list. Buildings too, when you ask for them. |
| `unitsNear(x: number, y: number, r: number = 8, of: things = "units") → list` | Units near a spot. A list of everybody’s, up to r fields away. |
| `kindOf(u: one) → text` | Kind of a unit. Its id, for example "hewer". |
| `isKind(u: one, of: things) → yesno` | Is it one of these? |
| `ownerOf(u: one) → player` | Owner of a unit. |
| `healthOf(u: one) → number` | Health of a unit. 0 when it is dead. |
| `spotOf(u: one) → record` | Where a unit is. A record with x and y. |
| `homeOf(p: player = me) → record` | Home of a player. A record with x and y: the Town Center, or where they began. |
| `landSize() → number` | Size of the land. How many fields it is wide. |
| `spawn(of: unit, n: number = 1, at: at = "home", who: who = me, march: yesno = false)` | Let units appear. march: they go for the strongest enemy. |
| `raise(of: house, n: number = 1, at: at = "home", who: who = me)` | Let a building appear. It is finished at once. |
| `boost(of: boost, key: boostkey, mul: number = 1, add: number = 0, secs: number = 0, who: who = me)` | Make stronger or weaker. mul: times, add: more or less. secs 0: for good. of "economy" takes food, wood, stone, gold, build, study, train, villagers. |
| `heal(of: things = null, part: number = 1, who: who = me)` | Heal. part: 1 is their whole health, 0.5 half of it. |
| `send(list: units, x: number, y: number, fight: yesno = true)` | Send units somewhere. They fight whoever stands in their way. |
| `strike(kind: bomb = "thermo", at: at = "foe")` | A bomb out of the sky. |

### Places and counters

| Call | What it does |
| --- | --- |
| `holds(place: place? = null, who: who = me) → number` | Places held. How many spots of a place the side of this player holds. |
| `spotsOf(place: place) → list` | Spots of a place. A list of records with x and y. |
| `counter(id: counter, who: who = me) → number` | A counter. |
| `add(id: counter, n: number = 1, who: who = me)` | Add to a counter. |
| `set(id: counter, n: number = 0, who: who = me)` | Set a counter. |

### Loans

| Call | What it does |
| --- | --- |
| `loans() → list` | All loans. A list. A loan has from, to, n, owed, rate, left, late, next: owed, rate, left and late can be changed. |
| `offers() → list` | All offers. A list. An offer has by, from, to, n, rate, terms. from or to is -1 on the open market. |
| `income(who: who = me) → number` | Income of the last season. All goods that were gathered. |
| `debt(who: who = me) → number` | Debts. Everything a player still owes. |
| `lent(who: who = me) → number` | Money lent. Everything others still owe a player. |
| `goingRate(usual: number = 10) → number` | What gold costs. The interest of the last five deals, on average. usual: when there was none yet. |
| `partners(p: player = me) → number` | Number of partners. Realms with which a player has a loan that is honoured. |
| `missed(p: player = me) → number` | Payments missed. |
| `setMissed(p: player = me, n: number)` | Set the payments missed. |
| `economy(p: player = me) → text` | State of an economy. super, solid, lever, crisis or bomb. |
| `setEconomy(p: player = me, state: state)` | Set the state of an economy. Everybody sees it as a rating: super AAA, solid A, lever B, crisis C, bomb D. |
| `collect(loan: loan, n: number) → number` | Collect a payment. Moves gold from the debtor to the lender, as far as it goes, and gives back how much it was. What is owed stays as it is: change loan.owed yourself. |
| `report(loan: loan, what: news = "paid", n: number)` | Report a payment. Both sides read about it: paid, late or settled. |
| `lend(p: player = me, to: anyone = -1, n: number, rate: number, terms: number) → yesno` | Offer a loan. to -1: on the open market. The player needs a Market. |
| `borrow(p: player = me, to: anyone = -1, n: number, rate: number, terms: number) → yesno` | Ask for a loan. to -1: on the open market. The player needs a Market. |
| `answer(p: player = me, offer: offer, yes: yesno = true) → yesno` | Answer an offer. |
| `repay(p: player = me, loan: loan) → yesno` | Pay a loan back. All of it, when the player has the gold. |

### What computer players do

| Call | What it does |
| --- | --- |
| `train(p: player = me, of: unit) → yesno` | Train a unit. In the first building that can, when the player can pay. |
| `build(p: player = me, of: house) → yesno` | Build something. A villager goes there, when the player can pay. |
| `research(p: player = me, of: tech) → yesno` | Learn a study. |
| `attack(p: player = me, foe: player) → number` | Attack a player. All soldiers go for their home. Gives back how many they are. |
| `trade(p: player = me, give: good, get: good) → yesno` | Trade at the Market. A hundred of one good for another. |
| `useButton(p: player = me, of: button) → yesno` | Use a button. As if the player had pressed it. |

### On the screen

| Call | What it does |
| --- | --- |
| `say(text: text, who: who = me, mood: mood? = null)` | Tell something. |
| `panel(p: player = me, title: text, lines: list)` | Show a window. A small window of its own on the screen of a player. It stays until it is shown anew or closed. The lines come from line(). |
| `closePanel(p: player = me)` | Close the window. |
| `line(text: text, button: text = "", value: value = null) → record` | A line for a window. With a button when it has a text for one. value is what the event “A line of my window is used” gets. |
| `words(en: text, es: text) → text` | A text in two languages. Everybody reads their own. |
| `clock(secs: number) → text` | Seconds as a clock. 200 becomes 3:20. |
| `reveal(secs: secs, who: who = me)` | Show the whole land. |

### numbers

| Call | What it does |
| --- | --- |
| `min(a: number, b: number) → number` | The smaller one. |
| `max(a: number, b: number) → number` | The larger one. |
| `clamp(n: number, least: number, most: number) → number` | Keep between. |
| `floor(n: number) → number` | Round down. |
| `ceil(n: number) → number` | Round up. |
| `round(n: number) → number` | Round. |
| `abs(n: number) → number` | Without the sign. |
| `sqrt(n: number) → number` | Square root. |
| `random(least: number = 1, most: number = 6) → number` | A random whole number. From least to most, both included. Every use rolls anew: keep it in a value when you need it twice. |
| `chance(n: number = 50) → yesno` | With a chance. True in n of a hundred cases. |

### lists

| Call | What it does |
| --- | --- |
| `size(list: list) → number` | Length of a list. |
| `contains(list: list, one: value) → yesno` | Is it in the list? |
| `keep(list: list, f: f) → list` | Keep those that fit. For example one => one.to == me |
| `sum(list: list, f: f) → number` | Add up. For example one => one.owed |
| `best(list: list, f: f) → value` | The one with the most. Nothing when the list is empty. |
| `change(list: list, f: f) → list` | Make something of each. A new list, for example one => one * 2 |
| `sort(list: list, f: f) → list` | Sort. The smallest first. |
| `pick(list: list) → value` | One by chance. Nothing when the list is empty. |
| `push(list: list, one: value)` | Put into a list. At the end. |
| `drop(list: list, one: value)` | Take out of a list. |

### What the words behind the colons mean

A `?` behind one of them: it may be left out.

| Type | What it is |
| --- | --- |
| `player` | a player, such as `me` |
| `anyone` | a player, or -1: the open market |
| `who` | a player, a list of players, or a word of 6 like `"enemies"` |
| `number` | a number |
| `secs` | seconds, 1 to 14400 |
| `yesno` | `true` or `false` |
| `text` | a text, or `words("…", "…")` |
| `value` | anything |
| `list` | a list |
| `f` | what is done with each one: `one => one * 2` |
| `one` | one unit or building, as `unitsOf()` gives it |
| `units` | a list of units, or one |
| `unit` | one unit id |
| `house` | one building id |
| `houses` | a building id, a group, or a list |
| `things` | units or buildings: id, group or list |
| `tech` | one study |
| `techs` | a study, or a list |
| `any` | units, buildings, studies, groups |
| `good` | `"food"`, `"wood"`, `"stone"` or `"gold"` |
| `goodall` | a good, or `"all"` |
| `at` | `"home"`, `"place:id"`, another word of 6, or `{ x, y }` |
| `place` | the id of a place |
| `counter` | the id of a counter |
| `button` | the id of a button |
| `boost` | `"economy"`, or units and buildings |
| `boostkey` | a key of 9 |
| `season` | `"spring"`, `"summer"`, `"autumn"`, `"winter"` |
| `mood` | `"good"` or `"bad"` |
| `bomb` | `"thermo"` or `"nuke"` |
| `state` | `"super"`, `"solid"`, `"lever"`, `"crisis"`, `"bomb"` |
| `news` | `"paid"`, `"late"` or `"settled"` |
| `loan` | a loan, see `loans()` |
| `offer` | an offer, see `offers()` |
| `record` | a record: `{ x, y }` |
| `for` | `"player"`, `"side"` or `"match"` |

## 16. What often goes wrong

- A bar or a `goal` alone does not win. Add `win` with the same number.
- A counter nobody changes. Every counter needs `pace`, or a rule with `add` or `set`.
- No end. Add `end`, or keep `halls` in `usual`, or make sure the counter of `win` always grows for somebody.
- Too long. A match people like lasts 15 to 40 minutes. A point a second for one of three places makes about 900 points in 20 minutes.
- Too much at once. Two mechanics that work together are better than six.
- The names on the screen and the ids are different things: in rules always write the id. The game also understands the English names of units, buildings and studies.
- A program that computer players do not understand. They know what a rule or a button does, also when it is written as code, but not what a new idea is good for: tell them with `on think`, or with `goals`.
- A horde that comes too early: before the fourth minute nobody has soldiers.

## 17. All ids

### Groups

| Id | What belongs to it |
| --- | --- |
| `units` | everybody |
| `soldiers` | every fighter |
| `villagers` | those who gather and build |
| `infantry` | on foot with sword or spear, and the soldiers of the later ages |
| `archers` | bows, crossbows and hand guns |
| `cavalry` | on horse, camel or motorcycle |
| `siege` | rams, catapults, cannons and field guns |
| `tanks` | tanks and armoured cars |
| `ships` | everything that swims |
| `aircraft` | everything that flies |
| `monks` | monks, chaplains and medics |
| `traders` | trade carts and trade ships |
| `unique` | the special unit of each people |
| `heroes` | the heroes of the campaign |
| `animals` | sheep, deer and boars |
| `buildings` | everything that is built |
| `towers` | towers and outposts |
| `walls` | walls, palisades and gates |
| `farms` | farms and fish traps |
| `camps` | where goods are brought |
| `military` | where soldiers are trained |

### Units

| Id | Name | From age | Price | Health | Attack | Range |
| --- | --- | --- | --- | --- | --- | --- |
| `settler` | Villager | 1 | 50 food | 38 | 3 |  |
| `hewer` | Militia | 1 | 60 food, 20 gold | 60 | 7 |  |
| `regent` | King | 1 |  | 90 |  |  |
| `fishboat` | Fishing Ship | 1 | 75 wood | 60 |  |  |
| `cog` | Transport Ship | 1 | 125 wood | 140 |  |  |
| `sheep` | Sheep | 1 |  | 7 |  |  |
| `deer` | Deer | 1 |  | 9 |  |  |
| `boar` | Wild Boar | 1 |  | 75 | 4 |  |
| `warden` | Spearman | 2 | 35 food, 25 wood | 58 | 5 | 0.2 |
| `fowler` | Archer | 2 | 25 wood, 45 gold | 38 | 6 | 5.5 |
| `skirmisher` | Skirmisher | 2 | 25 food, 35 wood | 42 | 4 | 5 |
| `outrider` | Scout Cavalry | 2 | 80 food | 68 | 5 |  |
| `firewagon` | Fire Wagon | 2 | 30 food, 90 wood | 80 |  |  |
| `trader` | Trade Cart | 2 | 100 wood, 50 gold | 75 |  |  |
| `tradecog` | Trade Cog | 2 | 100 wood, 50 gold | 90 |  |  |
| `galley` | Galley | 2 | 90 wood, 30 gold | 125 | 7 | 5.5 |
| `fireboat` | Fire Galley | 2 | 75 wood, 45 gold | 108 | 4 | 1.4 |
| `demoship` | Demolition Raft | 2 | 70 wood, 50 gold | 50 | 48 |  |
| `horsebow` | Cavalry Archer | 3 | 40 wood, 60 gold | 74 | 7 | 4.5 |
| `ironrider` | Knight | 3 | 60 food, 75 gold | 128 | 13 |  |
| `tusker` | Battle Elephant | 3 | 110 food, 75 gold | 260 | 15 |  |
| `camel` | Camel Rider | 3 | 55 food, 60 gold | 116 | 8 |  |
| `boltcart` | Scorpion | 3 | 75 wood, 75 gold | 60 | 20 | 6.5 |
| `breaker` | Battering Ram | 3 | 160 wood, 75 gold | 210 | 5 | 0.1 |
| `mangonel` | Mangonel | 3 | 160 wood, 135 gold | 66 | 34 | 7.5 |
| `petard` | Petard | 3 | 65 food, 20 gold | 48 | 24 |  |
| `friar` | Monk | 3 | 100 gold | 34 |  |  |
| `gunner` | Hand Cannoneer | 4 | 45 food, 55 gold | 58 | 21 | 6 |
| `bombard` | Bombard Cannon | 4 | 225 wood, 225 gold | 80 | 42 | 11 |
| `stonecaster` | Trebuchet | 4 | 200 wood, 200 gold | 110 | 60 | 14 |
| `gunship` | Cannon Galleon | 4 | 200 wood, 150 gold | 140 | 40 | 12 |
| `trooper` | Line Infantry | 5 | 55 food, 30 gold | 74 | 14 | 5.5 |
| `grenadier` | Grenadier | 5 | 65 food, 45 gold | 88 | 21 | 4 |
| `marksman` | Rifles | 5 | 30 wood, 70 gold | 50 | 22 | 7.5 |
| `raider` | Dragoon | 5 | 90 food, 40 gold | 135 | 14 |  |
| `charger` | Cuirassier | 5 | 70 food, 95 gold | 215 | 22 |  |
| `fieldgun` | Field Gun | 5 | 170 wood, 140 gold | 95 | 46 | 9.5 |
| `ironclad` | Ironclad | 5 | 210 wood, 150 gold | 330 | 34 | 8 |
| `rover` | Motorcycle | 6 | 40 food, 40 wood, 50 gold | 150 | 9 | 4.5 |
| `tank` | Tank | 6 | 120 wood, 140 gold | 330 | 40 | 5 |
| `carrier` | Armoured Car | 6 | 110 wood, 80 gold | 230 | 8 | 5.2 |
| `flyer` | Biplane | 6 | 60 food, 110 wood, 100 gold | 130 | 13 | 3.2 |
| `submarine` | Submarine | 6 | 170 wood, 190 gold | 200 | 56 | 5.5 |
| `bomber` | Bomber | 7 | 220 wood, 260 gold | 230 | 135 | 0.6 |

The special unit of each people is `unique`: every player gets their own.

Heroes: `alfred` King Alfred, `guthrum` Guthrum, `lezo` Blas de Lezo, `dunant` Henry Dunant, `albert` King Albert, `cogge` Karel Cogge, `petrov` Stanislav Petrov, `captain` The Captain.

### Buildings

| Id | Name | From age | Price | Health |
| --- | --- | --- | --- | --- |
| `cottage` | House | 1 | 30 wood | 420 |
| `granary` | Mill | 1 | 100 wood | 460 |
| `sawpit` | Lumber Camp | 1 | 100 wood | 420 |
| `delving` | Mining Camp | 1 | 100 wood | 420 |
| `field` | Farm | 1 | 60 wood | 120 |
| `yard` | Barracks | 1 | 160 wood | 900 |
| `outpost` | Outpost | 1 | 25 wood, 5 stone | 380 |
| `palisade` | Palisade Wall | 1 | 3 wood | 230 |
| `picket` | Palisade Gate | 1 | 25 wood | 300 |
| `harbour` | Dock | 1 | 150 wood | 1000 |
| `butts` | Archery Range | 2 | 160 wood | 850 |
| `stable` | Stable | 2 | 160 wood | 900 |
| `forge` | Blacksmith | 2 | 150 wood | 800 |
| `market` | Market | 2 | 165 wood | 800 |
| `tower` | Watch Tower | 2 | 35 wood, 120 stone | 700 |
| `wall` | Stone Wall | 2 | 5 stone | 900 |
| `gate` | Gate | 2 | 30 stone | 1000 |
| `fishtrap` | Fish Trap | 2 | 100 wood | 60 |
| `hall` | Town Center | 3 | 275 wood, 100 stone | 1800 |
| `workyard` | Siege Workshop | 3 | 200 wood | 900 |
| `abbey` | Monastery | 3 | 175 wood | 1100 |
| `college` | University | 3 | 200 wood | 1100 |
| `keep` | Castle | 3 | 600 stone | 4000 |
| `guntower` | Bombard Tower | 4 | 125 stone, 100 gold | 1500 |
| `beacon` | Wonder | 4 | 800 food, 800 wood, 800 stone, 800 gold | 3000 |
| `plant` | Power Plant | 5 | 250 wood, 100 stone | 1300 |
| `airfield` | Airfield | 6 | 260 wood, 100 gold | 1400 |
| `lab` | Research Lab | 7 | 220 wood, 240 gold | 1300 |
| `missiles` | Missile Base | 7 | 300 wood, 200 stone, 100 gold | 1500 |

### Studies

| Id | Name | From age | What it does |
| --- | --- | --- | --- |
| `charter` | New Charter | 1 |  |
| `padded` | Padded Jackets | 1 | Villagers live longer when raiders come |
| `satchels` | Satchels | 2 | Villagers carry more and walk faster |
| `watch` | Night Watch | 2 | Buildings see further |
| `plough` | Ox Teams | 2 | Farms give more before they must be sown again |
| `twosaw` | Two-Man Saws | 2 | Wood comes in faster |
| `pans` | Washing Pans | 2 | Gold comes in faster |
| `picks` | Steel Picks | 2 | Stone comes in faster |
| `edge1` | Whetted Edges | 2 | Hand weapons hit harder |
| `mail1` | Ring Shirts | 2 | Infantry is better protected |
| `bard1` | Horse Quilts | 2 | Cavalry is better protected |
| `pad1` | Stuffed Coats | 2 | Archers are better protected |
| `fletch1` | Goose Feathers | 2 | Arrows fly further and hit harder, from walls and ships too |
| `foot2` | Man-at-Arms | 2 | Every militiaman becomes a man-at-arms |
| `supplies` | Supply Wagons | 2 | Swordsmen cost a fifth less |
| `trails` | Pathfinders | 2 | Infantry sees further |
| `breeding` | Studbook | 2 | Everybody in the saddle can take more |
| `barrows` | Pack Frames | 3 | Villagers carry much more and walk faster still |
| `patrol` | Beat Riders | 3 | Buildings see further still |
| `rotation` | Three Fields | 3 | Farms give much more, and faster |
| `sledges` | Log Sledges | 3 | Wood comes in faster still |
| `shafts` | Timbered Shafts | 3 | Gold comes in faster still |
| `windlass` | Windlass | 3 | Stone comes in faster still |
| `edge2` | Folded Steel | 3 | Hand weapons hit harder still |
| `mail2` | Riveted Mail | 3 | Infantry is better protected still |
| `bard2` | Horse Mail | 3 | Cavalry is better protected still |
| `pad2` | Boiled Leather | 3 | Archers are better protected still |
| `fletch2` | Needle Points | 3 | Arrows fly further and hit harder still |
| `foot3` | Long Swordsman | 3 | Every man-at-arms becomes a long swordsman |
| `guard2` | Pikeman | 3 | Every spearman becomes a pikeman |
| `arson` | Pitch Torches | 3 | Infantry does more harm to buildings |
| `boots` | Marching Boots | 3 | Infantry walks faster |
| `bow2` | Crossbowman | 3 | Every archer becomes a crossbowman |
| `skirm2` | Elite Skirmisher | 3 | Every skirmisher is better at it |
| `thumb` | Quick Draw | 3 | Archers shoot faster |
| `rider2` | Light Cavalry | 3 | Every scout becomes light cavalry |
| `shoes` | Iron Shoes | 3 | Everybody in the saddle is faster |
| `axles` | Greased Axles | 3 | Trade carts and cogs are faster |
| `coinage` | Fair Coins | 3 | Less is lost when you send goods to a friend |
| `ship2` | War Galley | 3 | Every galley becomes a war galley |
| `burner1` | Fire Ship | 3 | Every fire galley becomes a fire ship |
| `demo1` | Demolition Ship | 3 | Every raft becomes a demolition ship |
| `nets` | Drift Nets | 3 | More fish in less time |
| `hulls` | Double Planking | 3 | Ships are sturdier |
| `sandals` | Pilgrim Sandals | 3 | Monks walk faster |
| `herbs` | Physic Garden | 3 | Monks live longer |
| `mercy` | Open Doors | 3 | Monks can win over engines and buildings |
| `atone` | Second Vows | 3 | Monks can win over other monks |
| `heresy` | No Way Back | 3 | Your people would rather die than change sides |
| `physic` | Infirmary | 3 | Everybody inside a building heals three times as fast |
| `lead` | Leading the Mark | 3 | Arrows no longer miss those who run |
| `mortar` | Lime Mortar | 3 | Buildings are sturdier |
| `walls2` | Fortified Wall | 3 | Stone walls and gates hold much longer |
| `towers2` | Guard Tower | 3 | Every watch tower becomes a guard tower |
| `loops` | Arrow Loops | 3 | More of those inside can shoot |
| `heated` | Glowing Shot | 3 | Towers and castles set ships on fire |
| `pits` | Pitch Holes | 3 | Towers and castles reach those who stand at their foot |
| `crane` | Treadwheel Crane | 3 | Everything is built faster |
| `cellars` | Marl and Clover | 4 | The best soil there is. In a harsh winter farms give more too |
| `gangs` | Timber Gangs | 4 | Nobody fells a wood sooner |
| `edge3` | Crucible Steel | 4 | The best blades of the time |
| `mail3` | Full Harness | 4 | Infantry in the best armour there is |
| `bard3` | Horse Harness | 4 | Horse and rider under steel |
| `pad3` | Studded Brigandines | 4 | The lightest good armour there is |
| `fletch3` | Arm Guards | 4 | The last and longest shots |
| `foot4` | Champion | 4 | Every long swordsman becomes a champion |
| `guard3` | Halberdier | 4 | Every pikeman becomes a halberdier |
| `bow3` | Arbalester | 4 | Every crossbowman becomes an arbalester |
| `mount2` | Heavy Cavalry Archer | 4 | Every cavalry archer rides in armour |
| `rider3` | Hussar | 4 | Every light rider becomes a hussar |
| `heavy2` | Cavalier | 4 | Every knight becomes a cavalier |
| `heavy3` | Paladin | 4 | Every cavalier becomes a paladin |
| `camel2` | Heavy Camel Rider | 4 | Every camel rider is harder to stop |
| `tusk2` | Elite Battle Elephant | 4 | Every battle elephant is bigger and harder |
| `parthian` | Parting Shots | 4 | Cavalry archers are harder to hit and hit harder |
| `ram2` | Capped Ram | 4 | Every ram gets an iron head |
| `ram3` | Siege Ram | 4 | Every ram is bigger and holds more people |
| `mango2` | Onager | 4 | Mangonels throw further and can fell trees |
| `mango3` | Siege Onager | 4 | Every onager throws more and further |
| `bolt2` | Heavy Scorpion | 4 | Every scorpion shoots heavier bolts |
| `banking` | Letters of Credit | 4 | Nothing is lost when you send goods to a friend |
| `guilds` | Guild Seals | 4 | Buying and selling cost less |
| `ship3` | Galleon | 4 | Every war galley becomes a galleon |
| `demo2` | Heavy Demolition Ship | 4 | They take half a fleet with them |
| `wrights` | Master Shipwrights | 4 | Every ship costs a fifth less |
| `burner2` | Fast Fire Ship | 4 | Every fire ship burns hotter and sails faster |
| `slips` | Dry Slips | 4 | Ships are faster, and a transport holds more |
| `psalter` | Painted Psalter | 4 | Monks are ready to preach again sooner |
| `vows` | High Pulpits | 4 | Monks are heard from further away |
| `creed` | One Creed | 4 | Your people are much harder to win over |
| `pillars` | Buttresses | 4 | Buildings are sturdier still |
| `towers3` | Keep | 4 | Every guard tower becomes a keep |
| `gunworks` | Gun Towers | 4 | Opens the bombard tower |
| `winches` | Geared Winches | 4 | Engines reach further and break buildings sooner |
| `powder` | Black Powder | 4 | Opens cannons and guns, and arrows burn |
| `elite` | Elite | 4 | The troops of your realm become its best |
| `lore` | Lore | 4 | What only your realm knows |
| `hoards` | Timber Hoards | 4 | Castles are sturdier |
| `sapping` | Sappers | 4 | Villagers tear down buildings |
| `drill` | Muster Rolls | 4 | Troops are trained a third faster |
| `roads` | Paved Roads | 5 | Villagers carry more and walk faster |
| `guano` | Fertilizer | 5 | Farms give more, and longer |
| `steamsaw` | Steam Saws | 5 | Wood comes in faster |
| `dynamite` | Dynamite | 5 | Gold and stone come in faster |
| `caliber1` | Smokeless Powder | 5 | Guns hit harder |
| `vest1` | Greatcoats | 5 | Soldiers are better protected |
| `screws` | Screw Propellers | 5 | Every ship is faster |
| `battery` | Gun Battery | 5 | Every bombard tower becomes a gun battery that shoots faster |
| `stocks` | Stock Exchange | 5 | Buying and selling cost almost nothing |
| `surgery` | Field Surgery | 5 | Medics heal twice as fast |
| `steam` | Steam Power | 5 | Everything is built and trained faster |
| `trooper2` | Rifleman | 6 | Every line soldier becomes a rifleman, who shoots faster and further |
| `grenadier2` | Machine Gunner | 6 | Every grenadier becomes a machine gunner |
| `marksman2` | Marksman | 6 | Every rifles company becomes marksmen |
| `fieldgun2` | Howitzer | 6 | Every field gun becomes a howitzer |
| `ironclad2` | Dreadnought | 6 | Every ironclad becomes a dreadnought |
| `radio` | Radio | 6 | Buildings see much further |
| `tractor` | Tractors | 6 | Farms give much more |
| `chainsaw` | Chain Saws | 6 | Wood comes in faster still |
| `drills` | Power Drills | 6 | Gold and stone come in faster still |
| `caliber2` | Steel Cores | 6 | Guns hit harder still |
| `vest2` | Steel Helmets | 6 | Soldiers are better protected still |
| `plate1` | Rolled Armour | 6 | Vehicles, ships and aircraft are better protected |
| `rations` | Tinned Rations | 6 | Soldiers walk faster |
| `optics` | Telescopic Sights | 6 | Guns on foot reach further |
| `fuses` | Timed Fuses | 6 | Shells burst wider |
| `concrete` | Concrete | 6 | Buildings are much sturdier |
| `walls3` | Concrete Wall | 6 | Walls and gates hold much longer |
| `electric` | Electric Light | 6 | People study and work after dark |
| `trooper3` | Assault Soldier | 7 | Every rifleman becomes an assault soldier, who shoots in bursts |
| `grenadier3` | Rocket Soldier | 7 | Every machine gunner becomes a rocket soldier: the answer to tanks |
| `marksman3` | Sniper | 7 | Every marksman becomes a sniper |
| `rover2` | Jeep | 7 | Every motorcycle becomes a jeep |
| `tank2` | Battle Tank | 7 | Every tank becomes a battle tank, faster and harder |
| `carrier2` | Fighting Vehicle | 7 | Every armoured car becomes a fighting vehicle |
| `fieldgun3` | Rocket Artillery | 7 | Every howitzer becomes rocket artillery |
| `flyer2` | Helicopter | 7 | Every biplane becomes a helicopter with rockets |
| `ironclad3` | Missile Frigate | 7 | Every dreadnought becomes a missile frigate |
| `submarine2` | Nuclear Submarine | 7 | Every submarine becomes a nuclear submarine: faster, harder to hear, and with room for six small nukes, which are loaded at the dock |
| `sprinkler` | Drip Irrigation | 7 | Not a drop is lost |
| `harvester` | Tree Harvesters | 7 | One machine, one tree, one minute |
| `excavator` | Excavators | 7 | Whole hills are carried away |
| `caliber3` | Smart Rounds | 7 | Bullets that know where they are going |
| `vest3` | Ceramic Plates | 7 | Plates that stop a rifle |
| `plate2` | Composite Armour | 7 | Vehicles, ships and aircraft are better protected still |
| `engines` | Stronger Engines | 7 | Vehicles are faster |
| `burners` | Afterburners | 7 | Aircraft are faster |
| `sonar` | Sonar | 7 | Trawlers find more fish, warships see further and hear submarines from far away |
| `steelframe` | Steel Frames | 7 | Buildings are sturdier, and go up faster |
| `rocketry` | Missile Battery | 7 | Every gun battery becomes a missile battery that reaches further |
| `network` | World Network | 7 | Trade brings half as much again |
| `antibiotics` | Antibiotics | 7 | Medics heal faster still, and soldiers get up again |
| `atom` | Atomic Power | 7 | All work goes faster |
| `computers` | Computers | 7 | Studies take a quarter less time |
| `satellites` | Satellites | 7 | You see the whole land |
| `trooper4` | Star Marine | 8 | Every assault soldier becomes a star marine in powered armour |
| `grenadier4` | Furnace Trooper | 8 | Every rocket soldier becomes a furnace trooper |
| `marksman4` | Rail Gunner | 8 | Every sniper becomes a rail gunner |
| `rover3` | Hover Bike | 8 | Every jeep becomes a hover bike |
| `tank3` | Siege Tank | 8 | Every battle tank becomes a siege tank with a longer reach |
| `carrier3` | Walker | 8 | Every fighting vehicle becomes a walker |
| `fieldgun4` | Pulse Cannon | 8 | Every rocket battery becomes a pulse cannon |
| `flyer3` | Star Fighter | 8 | Every helicopter becomes a star fighter |
| `bomber2` | Ghost Bomber | 8 | Every bomber becomes a ghost bomber: faster, harder to bring down, and with a third bomb |
| `ironclad4` | Star Cruiser | 8 | Every missile frigate becomes a star cruiser |
| `hydro` | Hydroponics | 8 | Food grows in every season, without soil |
| `grown` | Grown Timber | 8 | Wood that grows in planks |
| `asteroid` | Deep Core Mining | 8 | The richest veins lie deepest |
| `caliber4` | Charged Coils | 8 | No powder at all, only speed |
| `vest4` | Powered Suits | 8 | Armour that carries itself |
| `plate3` | Ablative Armour | 8 | It burns away, and the crew does not |
| `targeting` | Air Targeting | 8 | Aircraft hit harder and from further away |
| `alloy` | Memory Alloys | 8 | Walls that remember their shape |
| `lasers` | Laser Turret | 8 | Every missile battery becomes a laser turret |
| `walls4` | Alloy Wall | 8 | Walls and gates hold longer still |
| `fusion` | Fusion | 8 | As much power as anybody could want |
| `robots` | Work Robots | 8 | Villagers carry far more and are trained faster |
| `shields` | Force Shields | 8 | Troops that are not being shot at mend themselves |
| `nanites` | Repair Nanites | 8 | Buildings mend themselves |

## 18. Two whole examples

Three hills bring points:

```
{
 "v": 1,
 "id": "three-hills",
 "name": {
  "en": "Three Hills",
  "es": "Tres colinas"
 },
 "note": {
  "en": "Three hills lie around the middle. Every second, each hill your side holds alone is worth a point. 900 points win.",
  "es": "Hay tres colinas alrededor del centro. Cada segundo, cada colina que tu bando ocupe en solitario vale un punto. Con 900 puntos se gana."
 },
 "icon": "flag",
 "colour": "#d9a22e",
 "start": {
  "goods": {
   "food": 400,
   "wood": 400,
   "stone": 200,
   "gold": 200
  },
  "folk": 6
 },
 "places": [
  {
   "id": "hill",
   "name": {
    "en": "Hill",
    "es": "Colina"
   },
   "at": "around",
   "n": 3,
   "far": 0.42,
   "r": 5,
   "look": "flag"
  }
 ],
 "counters": [
  {
   "id": "glory",
   "name": {
    "en": "Glory",
    "es": "Gloria"
   },
   "of": "side",
   "show": "bar",
   "goal": 900,
   "icon": "star"
  }
 ],
 "rules": [
  {
   "on": "every",
   "secs": 1,
   "for": "side",
   "if": [
    {
     "what": "holds",
     "place": "hill"
    }
   ],
   "do": [
    {
     "do": "add",
     "counter": "glory",
     "n": {
      "what": "holds",
      "place": "hill"
     }
    }
   ],
   "note": "One point a second for every hill"
  },
  {
   "on": "true",
   "if": [
    {
     "what": "counter",
     "of": "glory",
     "n": 700
    }
   ],
   "for": "side",
   "once": true,
   "do": [
    {
     "do": "say",
     "text": {
      "en": "One side is close to winning: take a hill from them!",
      "es": "Un bando está a punto de ganar: ¡quítenle una colina!"
     },
     "who": "all",
     "mood": "bad"
    }
   ]
  }
 ],
 "usual": [
  "halls"
 ],
 "win": [
  {
   "if": [
    {
     "what": "counter",
     "of": "glory",
     "n": 900
    }
   ],
   "how": {
    "en": "The hills belong to them",
    "es": "Las colinas son suyas"
   }
  }
 ],
 "screen": {
  "goal": {
   "en": "Hold the hills: every hill brings a point a second. 900 points win.",
   "es": "Ocupen las colinas: cada una da un punto por segundo. Con 900 puntos se gana."
  }
 },
 "ai": {
  "goals": [
   {
    "do": "hold",
    "place": "hill",
    "weight": 3
   },
   {
    "do": "fight",
    "weight": 1
   }
  ],
  "style": {
   "army": 1.4
  }
 }
}
```

All together against the horde until dawn:

```
{
 "v": 1,
 "id": "long-night",
 "name": {
  "en": "The Long Night",
  "es": "La larga noche"
 },
 "note": {
  "en": "All against the horde: it comes every ninety seconds, and every time there are more of them. Stand until the twentieth minute.",
  "es": "Todos contra la horda: llega cada noventa segundos, y cada vez son más. Resistan hasta el minuto veinte."
 },
 "icon": "sword",
 "colour": "#8a3b2e",
 "start": {
  "goods": {
   "food": 600,
   "wood": 700,
   "stone": 500,
   "gold": 300
  },
  "folk": 8,
  "truce": 60,
  "together": true
 },
 "counters": [
  {
   "id": "wave",
   "name": {
    "en": "Wave",
    "es": "Oleada"
   },
   "of": "match",
   "icon": "sword"
  },
  {
   "id": "dawn",
   "name": {
    "en": "Dawn",
    "es": "Amanecer"
   },
   "of": "match",
   "start": 1200,
   "pace": -1,
   "least": 0,
   "show": "clock",
   "icon": "clock"
  }
 ],
 "rules": [
  {
   "on": "every",
   "secs": 90,
   "for": "match",
   "do": [
    {
     "do": "add",
     "counter": "wave",
     "n": 1
    },
    {
     "do": "say",
     "text": {
      "en": "The horde is coming!",
      "es": "¡Viene la horda!"
     },
     "mood": "bad"
    }
   ]
  },
  {
   "on": "every",
   "secs": 90,
   "do": [
    {
     "do": "units",
     "of": "hewer",
     "who": "horde",
     "at": "edge",
     "n": {
      "what": "counter",
      "of": "wave",
      "times": 1.2,
      "plus": 1
     }
    }
   ]
  },
  {
   "on": "every",
   "secs": 90,
   "if": [
    {
     "what": "counter",
     "of": "wave",
     "n": 4
    }
   ],
   "do": [
    {
     "do": "units",
     "of": "fowler",
     "who": "horde",
     "at": "edge",
     "n": {
      "what": "counter",
      "of": "wave",
      "times": 0.5
     }
    }
   ]
  },
  {
   "on": "every",
   "secs": 270,
   "if": [
    {
     "what": "counter",
     "of": "wave",
     "n": 6
    }
   ],
   "do": [
    {
     "do": "units",
     "of": "breaker",
     "who": "horde",
     "at": "edge",
     "n": 2
    }
   ]
  },
  {
   "on": "kill",
   "of": "soldiers",
   "do": [
    {
     "do": "goods",
     "gold": 10
    }
   ],
   "note": "Ten gold for every one of them"
  }
 ],
 "usual": [
  "halls"
 ],
 "win": [
  {
   "if": [
    {
     "what": "time",
     "n": 1200
    }
   ],
   "how": {
    "en": "The night is over, and you are still here",
    "es": "La noche ha terminado, y siguen aquí"
   }
  }
 ],
 "screen": {
  "goal": {
   "en": "Stand together until dawn. Walls, towers, and nobody alone.",
   "es": "Resistan juntos hasta el amanecer. Murallas, torres, y nadie solo."
  },
  "buttons": [
   {
    "id": "alarm",
    "name": {
     "en": "Call to arms",
     "es": "A las armas"
    },
    "note": {
     "en": "Everybody who fights strikes a third harder for thirty seconds.",
     "es": "Todos los que luchan golpean un tercio más fuerte durante treinta segundos."
    },
    "icon": "bell",
    "cost": {
     "gold": 150
    },
    "wait": 120,
    "do": [
     {
      "do": "boost",
      "of": "soldiers",
      "key": "atk",
      "mul": 1.34,
      "secs": 30
     }
    ]
   }
  ]
 },
 "ai": {
  "goals": [
   {
    "do": "guard",
    "weight": 4
   },
   {
    "do": "raise",
    "of": "tower",
    "n": 4
   },
   {
    "do": "press",
    "of": "alarm",
    "if": [
     {
      "what": "units",
      "of": "soldiers",
      "who": "horde",
      "n": 10
     }
    ]
   }
  ],
  "style": {
   "army": 1.6
  }
 }
}
```
