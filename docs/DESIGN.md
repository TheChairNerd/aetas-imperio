# Aetas Imperio: design

A medieval real-time strategy game for tablets, phones and PCs on one network. It belongs to the classic gather, build and besiege
genre: the units, the buildings and what they do follow the rules people know from the classics of the genre. Everything that can be seen and heard is our own: the name, the world, the twelve realms and their own troops, the
maps, models, pictures, interface, music and voices. Nothing is taken from another game's files, and no picture or melody of one was
used as a template.

## The idea in one line

Winter is coming round again: the river that protects you today is a road for your enemy in four minutes.

## What makes it its own game

- **The year turns.** Four seasons of 90 seconds. Farms give most in summer and almost nothing in winter, so food has to be stored.
- **Rivers freeze.** In winter the river is a road. When it thaws, whoever is still on the ice is in trouble. Ten seconds of warning.
- **Warmth.** Soldiers far from any fire weaken in winter (never below 40 % health). Halls, castles, towers and Fire Wagons keep them warm.
- **Eight ages.** Camps, Villages, Towns and Crowns, then the Steam, Industrial, Modern and Space Age (`src/sim/later.js`). A host chooses the
  first and the last age of a match.

## The rules

Food, wood, stone, gold. Everything is in `src/sim/data.js` and `src/sim/later.js`: 42 kinds of troops, ships and animals that everybody has, one
troop of its own for every realm, 28 buildings, 177 studies. A troop keeps one place in the army through the ages: line infantry become riflemen,
assault soldiers, then star marines.

- **What needs what:** two different buildings of the present age open the next one. Farms and the Market want a Mill, ranges and stables a
  Barracks, the Siege Workshop a Blacksmith, the Airfield a workshop, the Research Lab a University. The Tech Tree (`src/ui/tree.js`) shows all of it,
  in a match with what is done, what can be had now and what comes later.
- **Plots:** House and camps 2 × 2, military buildings and farms 3 × 3, Town Center, Castle, Market, Siege Workshop and University 4 × 4, Wonder 5 × 5, towers 1 × 1.

- **Winning:** beat everybody, hold all relics for two full years, or keep a finished Wonder standing for a full year (one that is torn down, changes hands or belongs to a fallen realm does not count). **Losing** (`src/sim/fall.js`): a realm with neither Town Center nor villagers, or with nothing left to begin again with, falls at once. Whoever loses the last Town Center, or the last villager with no food for a new one, makes a last stand: two minutes, in which everybody sees that realm's people. The clock stands still only while a new Town Center grows.
- **Who beats whom:** Spearman beats cavalry, cavalry beats archers and engines, Archer beats infantry, Skirmisher beats Archer, camel beats
  Knight, Monk converts, Battering Ram and Trebuchet break buildings, Mangonel and Scorpion break crowds, Petard opens walls.
- **At sea:** Fishing Ship, Transport Ship, Trade Cog, Galley, Fire Ship, Demolition Ship, Cannon Galleon; Dock and Fish Trap.
- **At the shore:** nothing that is built changes where the water ends. Buildings whose corners reach over the water stand on a stone quay that goes down to the bed; docks stand on posts, and the beach under them is only cut away.
- **Also as people know it:** sheep, deer and boar, gates, garrisons and the town bell, formations and stances, patrol, guard, attack
  ground, gifts between allies, trade carts, a market whose prices move with every trade.
- **The computer players** (`src/sim/ai.js`) live inside the match and give the same orders a person gives. They only go for what they can
  reach, trade what they have too much of, and raise a Wonder when a war lasts too long.

## The twelve realms

All invented. Each has two strengths and one troop of its own, trained at the keep: see `REALMS` in `src/sim/data.js`.
`src/blocks/realms.js` says how each of them builds: which region's style it has up to the Steam Age, and which political line from the Industrial Age on. That is
only a look so far; the rules know nothing of politics yet.

## Kinds of game, kinds of land

Seven kinds of game (`src/sim/modes.js`): Conquest, The Long Fire, Great Winter, Truce till the Thaw, Quick March, Guard the King, Full Stores. Boom and Bust was the eighth; since update 51 it is a game type (`rules/types/boom-and-bust.json`), the first of the list. The mode `credit` stays in the code so that old matches, pictures and codes still open.

**The computer players** (`src/sim/ai.js`, their numbers in `src/sim/temper.js`) have a level and a temper. Levels: Beginner (at the door after about 12 to 15 minutes, never with many more soldiers than its rival, goes home again), Gentle (after 10), Steady, Fierce, Ruthless. Tempers: Commander, Raider, Builder, Merchant, Scholar, Avenger, or by chance (drawn from the seed, the same on every device). None gets free goods or works faster. A seat without a temper is a Commander, as everybody was before. The first table on a new device has a Beginner. `node tools/ladder.mjs normal hard`, `… normal:commander normal:raider` measures them against each other.

**Boom and Bust** (`src/sim/credit.js`, `src/ui/ledger.js`; made by dolarsabroso; any type can switch loans on with `economy.credit`): any two realms, friends or foes, can agree on a loan of gold with interest and a number of seasons. An offer needs a
Market, goes to one realm or to the open market, and stands for a minute; the average of the last five deals is the market interest rate. Every season the debtor pays the interest and an equal part of the
rest. What is missing stays on the bill. Each realm one has an honoured deal with takes a quarter off the market's fee, up to three. Economies are judged every half minute: Super Economy (people bring in
10 % more), Healthy, Leveraged, Debt Crisis, Fiscal Bomb (10 % less). A debt ends when either realm falls. The other kinds of game know nothing of this, and show no button for it.
On the screen: a line at the edge with one's rating, the next payment and the next one coming in, each with its clock; a note that can be answered where it stands when somebody makes an offer; the Economy
window with everybody's books, also from the Market. Spectators see the rating and the debt of every realm in the list of players, and all loans in the same window. `test/credit.test.js`.
28 kinds of land (`src/sim/map.js`): open country, woods, passes, rings, coasts, islands, marsh, cliffs, walled towns, four tropical ones and one without any Town Center
to begin with, in five sizes from Small to Giant (at most 336 x 336 tiles, `WIDEST`). Each has a climate (temperate, south, desert, steppe, jungle, tropic, marsh, north) that decides trees, ground and light. The host also chooses the most people a realm may have and how hard the winter is: harsh, mild, extremely mild (some frost, leaves stay on the trees, no ice) or none. South, desert, jungle and tropic never have one (`WARM`): it stays green, and the year has a "cool season" instead (`WARMTH`). `test/winter.test.js`. A land is made from a seed; the short code in the lobby holds
kind, size and seed, so the same land can be played again. 
**Up to sixteen players** (`MOST` in `src/sim/seats.js`), as four sides of four, eight pairs or each for themselves, on every kind of land. Whoever comes next in the list does not live next door, allies do.
Sixteen computers cost 1.5 ms a step after seven minutes and up to 5 ms after twelve, of the 50 ms there are: ways are only worked out where somebody walks (`src/sim/path.js`). `test/crowd.test.js`.

### The map editor

`src/ui/editor.js`, `things.js`, `spade.js`. One slim bar holds ten chapters (look round, ground, heights, water, nature, resources, buildings, people, scenery, starting places, clear), the pictures
of the open chapter and its settings; a small pill on top holds undo, name, music, season, weapons and play. On phones the bar sits at the edge, and a second tap on a chapter folds the pictures away.

- **Brushes** are round or square, from one tile to a wide sweep. They raise, lower, level, smooth and cut cliffs; height is counted in 25 steps a tile (`lift`), six are one terrace.
- **Everything can be mirrored** for two, three or four sides, so that the land is fair.
- **Natural pieces** (`src/sim/nature.js`, `src/view/nature.js`): eleven kinds of rock up to arches and waterfalls, and 26 plants of every climate, each with its own size and direction. Rock is in the way of people and buildings,
  plants are not. The bodies come from `tools/art/wildstone.py` and `wildpack.py`. `test/nature.test.js`.
- **The edge of the land** shows the layers of the earth, as if it had been cut out.
- **The proving ground** (`?proving`, `src/ui/proving.js`): every weapon and every explosion on a small town with woods, as often as one likes.

### Very deep water

`DEEP` in `map.js`. It lies in the open sea of the ocean lands and can be painted. It never freezes, no fish trap stands in it, and submarines are heard from less far away there.

### Reed marshes

Where a river spreads out (`REEDS` in `map.js`: Twin Banks, Frost Ring, Broad Isle, The Meres, Salt Marsh, Rainwood) soldiers and ships share the same ground.
People on foot go at 0.66 of their pace, riders, carts and engines at 0.45, ships at 0.6. Nothing can be built there. In a harsh winter it freezes with the river:
a road for people, and ships stand still. Every such map also keeps a way across that is dry or a plain ford. `test/reeds.test.js` holds all this.

## Railways

From the Steam Age on villagers lay track from one market to another (`src/sim/rail.js`): at least twelve tiles apart, one's own or an ally's. A goods train then runs by itself and pays at every stop, far more than a trade
cart and faster with every age (3.6 to 12 tiles a second). The track goes through woods, over slopes and with a bridge over narrow rivers, but not over cliffs or wide water. One broken piece stops the train, and a train that
is just there is lost; it runs again 25 seconds after the repair. Computers build railways too. `test/rail.test.js`.

## The story of a match

`S.annals` (`src/sim/fall.js`) keeps score, goods gathered, army strength (what the living soldiers cost, in tens), villagers and victories of every realm, every 15 seconds; when there are too many lines, every second
one goes and the step doubles, so a match of any length stays below 128. New ages, Wonders, missiles, revolutions and falls are kept with their time. `src/ui/graph.js` draws them at the end of a match and,
for spectators, at any time from the menu. While a friend of a fallen player still fights, that player sees of the other side only the score. `test/graph.test.js`.

**Recordings** (update 52). Every match is recorded on the device where it is played or watched, unless somebody turns that off (`tapes` in `src/store.js`). A recording holds no pictures: the setup, the orders turn by
turn, and for every person a track of where they looked, where their pointer was, what it pressed and whom they had chosen, ten times a second (`src/net/tape.js`). The simulation makes the same match out of it again, so a recording plays only in a game with the same rules (`__RULES__`).

| Part | Where |
|---|---|
| What a recording is made of, as a file (`.aetas`) and back; a stranger's file is looked at closely (`sound`) | `src/net/tape.js` |
| Writes it down while the match runs, half a minute at a time; goes on after the page was loaded anew | `src/net/record.js`, `src/ui/trace.js` |
| Keeps it on the device (IndexedDB), for five days, or for good with a star | `src/net/shelf.js` |
| Hands out the recorded turns at any speed and from any moment; a helper beside the page plays ahead and keeps a picture every minute | `src/net/reel.js`, `src/net/ahead.js` |
| The bar with the time, everybody's eyes and pointers | `src/ui/replay.js`, `eye.mimic` in `src/view/stage.js` |
| The list, on the first page: those of this device, those of everybody, those with a star | `src/ui/tapes.js` |
| Those of everybody: brings one there, fetches one | `src/net/gallery.js`, `server/films.js` |

At a table every device writes its own track and hands it to the referee piece by piece. Nobody gets any of it while the match is on, or it would show where the others look. When the match is over, every device asks once for the
tracks of the others and for the turns it has missed (`reel`, `reels` in `server/referee.js`), so that everybody ends with the same recording. If the referee goes away in the middle, the devices hand their pieces to the next one.

To go back in time the view has to forget: felled trees stand again (`nature.grow`), buildings are put up anew and the ground loses its tracks (`land.untread`). The exact pictures are taken only at turns that carry `look`, because there all
devices forget the ways they remember; alone, the recorder adds one every 200 turns.

**Those of everybody.** A match that was played on the internet goes to the meeting place when it is over: the keeper of the table brings it, the others look half a minute later whether that was done. It lies in a private bucket under `reels/`,
which the bucket itself empties after five days. In the admin console whoever runs the place can give it a star: then the file moves to `kept/`, where nothing expires. Without its star again it has the rest of its five days, at least one.
A recording that was deleted there is not taken a second time. Everybody can watch them, as they could watch the match itself; no chat and no voices are in it. `?film=<word>` opens one.

An old recording needs the old game. The build writes the page a second time as `at-<rules>.html`; old pages and their files stay on the website, so a recording from an older version opens there.

Measured: a restless pointer and view take 50 to 90 KB for a player and hour. Four people for an hour: 0.3 MB. Sixteen for two hours: up to 3 MB, of which the orders are 157 KB (23 a minute for each).

## A truce at the beginning

`truce` in the setup, in seconds (update 52): so long nobody can attack anybody, as in Truce till the Thaw, but with every kind of game. The table offers 5 to 45 minutes next to the age in which the match begins. The dial counts down, and
the last minute is announced.

## Submarines, bombers and missiles

`src/sim/state.js` and `src/sim/sim.js`, `test/weapons.test.js`, `test/deep.test.js`.

- **Submarine** (Industrial Age): under water only those with ears find it, warships and shipyards nearby, with Sonar from further away, and a Radar within 13 tiles, which gives the alarm. It has to come up before it fires.
- **Nuclear Submarine** (Modern Age, a study at the Dock): loads six small nukes at a dock for 200 wood and 420 gold. They reach 15 tiles and come down scattered, and it only launches from water that others can reach.
- **Missile Base:** its nuke reaches 45 tiles.
- **Ten seconds** (`COUNT`) lie between every order to launch and the launch. Everybody reads the countdown. Whoever gave the order can take it back, and whoever brings the base or the boat down has stopped it; the missiles are lost with it.
- **Bomber** (Modern Age): two thermobaric bombs, three in the Space Age, then home to the airfield. They reach people inside houses and burn the woods around.
- **Blast doors** are there for Defcon. Behind them a building does nothing, but only a tenth of every hit and an eighth of every nuke gets through.
- **Explosions** (`src/view/`): filmed from a simulation, with their depth kept, so that smoke stands round trees and houses and takes the light of the place.

## Touch first

- One finger drags the land, two fingers pinch and turn the view (with a mouse: Alt and the wheel). A compass button turns it back. Tap selects, tap again on ground or a target gives the order.
- Hold, then drag: a selection box. Double tap: every troop of that kind on screen.
- Command buttons sit in the corners at thumb height, as in Conquest on the big iPad.
- Every mode (placing a building, rally point) has a visible Done / Cancel button. Nothing depends on Esc or a right click.
- Mouse and keyboard keep the habits of the genre: right click orders, drag boxes, Ctrl+number groups.

### On a phone

The land comes first; everything else sits in two slim bars at the edges. Held sideways: a bar left (stores, clock, idle, army, select) and
a bar right (menu, voice, talk, map, build). Held upright: stores and menu on top, the buttons at the bottom under the thumbs.

- Each button is an icon with one small word. A panel (build, orders, map, ranking) opens only when tapped, one at a time, and closes when the land is touched.
- A chosen building opens its own panel at once. While a finger moves the land, open panels fade.
- The map button is a small live map; it blinks red when something of yours is under attack.
- The map editor has the same bars; its tools are a strip to swipe.
- Tablets and computers keep the corner layout. The switch is made in `src/ui/hud.js` (`small`) and at the end of `src/ui/style.css`: up to 600 px wide upright, up to 500 px high sideways.

## How it is built

| Part | Rule |
|---|---|
| `src/sim` | The match itself. No three.js, no DOM, no clock, no `Math.random`, no `Math.sin`: only + - * / and square root, which give the same bits on every device. 20 steps a second. |
| `src/view` | Draws the match. Reads the simulation, never writes to it. three.js WebGPURenderer, which falls back to WebGL2. |
| `src/ui` | Touch, mouse, buttons. Turns gestures into commands. |
| `src/net`, `server` | Lockstep: the LAN server collects commands and hands everyone the same numbered turn. A player who drops out gets the list of turns and catches up; meanwhile a computer plays for them. On the internet the same referee runs in the browser of the player who keeps the table (`src/net/online.js`); the others hold one WebRTC line to it, or go through the meeting place (`server/meet.js`) when that fails. If the keeper goes away, another device takes over with its own list of turns. Devices with other rules (`__RULES__`, a sum over `src/sim`) are turned away. |
| `tools` | Art, models and music made on the local GPU. |

## How the pictures are made

- **Buildings** (`src/blocks/`): built by code while the match runs, about 13,000 triangles and 20 ms each, in a worker (`worker.js`). `kit.js` makes the shapes, `parts.js` the
  shared pieces and the colours of each region, `old.js` ages 1 to 4, `steam.js` the Steam Age, `late.js` ages 5 to 8, `politics.js` and `regimes.js` how the lines build,
  `homes.js` houses that differ, `pieces.js` walls and gates, `dress.js` the things in the yards, `props.js` the scenery, `ruin.js` what breaks and falls. `index.js` lists them.
- **Their surfaces** (`skins.js`, `livery.js`, `tools/art/textures.py`): every paint knows what it is made of and finds one of 20 photographed surfaces. Wear, moss, rust, soot, bars and rooms behind
  the windows, snow and damage are worked out in the material (`src/view/blocks.js`). `air.js` measures how much sky every point sees. The owner's colour is on roofs, cloths and flags.
- **In a match** `src/view/mason.js` has them built, `town.js` sets them down, with streets between them, ghosts, scaffolds, damage and collapse; `scenery.js` strews
  ruins, boulders, boats and old battlefields over the land and sets lamps along the streets. Scenery is only for the eye: nobody walks into it.

Everything else is modelled in detail once, lit in Blender, and the light and detail are baked onto light bodies. They stay real 3D models, not flat pictures.

- **The older finished buildings**, still to be seen in the editor (`tools/art/designs.py`, `workshop.py`, `bake.py`, `finish.py`): sun and shade are baked in, because buildings and sun never move.
- **Buildings of the other ages, and the great houses of the Middle Ages** (`town.py` → picture model → TRELLIS.2 → `townbake.py` → `finish.py`): drawn from
  our own words, made solid, then baked onto the same light bodies with the same sun. `public/models/ages.json` lists what each set has.
- **Walls, gates and fields of the later ages** (`laterwalls.py`, through `bake.py`): built from plain shapes, because long rows of small pieces have to fit each other exactly.
- **Figures made by hand** (sample: the Rifles): `tools/art/wardrobe.py` dresses a real CC0 body: clothes are cut from its own skin and dropped as cloth, leather, metal and hair are built piece by piece (`tools/art/tailor.py`), then `castbake.py` and `folkpack.py` make the light body of the game. `armoury.py` adds the parts they share (mail, scales, plate, fur, beards, cloaks, hoods, helmets); `wardrobe_old.py` holds the troops only one people has, `wardrobe_care.py` the chaplain, the medics and the hover bike's rider, `wardrobe_tale.py` the four heroes of the campaign.
- **Machines and ships made by hand**: `tools/art/yard.py` builds every piece twice, in detail for the picture and with a few flat faces for the game, so that edges stay straight; `machines.py` says what is built (trucks, hover bike, fighter, dreadnought, frigate, landing craft, drop ship, battle cruiser).
- **Explosions**: `tools/art/boom.py` works out hot gas, soot and dust in a box of air on the graphics card and photographs it 32 times from the height of the game's camera: how it is lit from five sides, how thick, how hot, and where it moves next. `src/view/blast.js` lights it with the game's own sun and melts one picture into the next along that movement.
- **Masters**: the drawings and the detailed models lie in `art/` (about a gigabyte, not part of the game and not in the repository); the scripts that drew them and made them solid in `tools/art/make`. `castall.py` bakes the figures again, `townbake.py` the buildings.
- **Loading**: a match starts as soon as the buildings of its first minutes are there (`firstHouses` in `src/view/town.js`). The rest comes in while people play, and whatever
  somebody builds comes at once; a scaffold stands in until then. Ships and later armies fetch their sheets when the first one is needed.
- **Streets**: the ground around buildings and the ways between them follow the age: trodden earth, cobbles, concrete, pavement with asphalt, deck plates (`street` in `src/view/land.js`).
- **Ore, stone and crags** (`town.py` → `orebake.py`).
- **People, riders, beasts and machines** (`cast.py` → picture model → TRELLIS.2 → `rig.py`, `castbake.py` with the recipes in `host.py` → `folkpack.py`): one body and one
  set of joints wears everything from a peasant's tunic to powered armour. Paint, the shade of the hollows and the fine relief are baked; the sun is
  worked out live, because people turn. Joints move on the graphics card. Older engines and ships still come from `folk.py` and `herd.py`.
- **Machines** in `host.py`: `camo` lays soft patches of paint over them and leaves the player's colour in bands; `legs` lets a machine walk (`strider`), `rotor` and `prop` turn on the
  graphics card. A drawing must show no badge or lettering: the picture model likes to invent them, and some look like real ones. Look at every drawing before it is made solid.
- **What becomes a good solid**: broad simple shapes. Pipes, ladders and wires turn into crumpled clutter once a model is thinned out, so the words in `town.py` ask for none.
- **Trees** (`sh tools/art/plants.sh`: `grow.cjs` → `woods.py` → `woodpack.py`): 30 trees and 8 bushes for temperate lands, 27 plants of the rain forest (`SETS` in `grow.cjs`: giants, figs, palms, tree ferns, bamboo, lianas) and 40 of the desert (acacias, mesquites, dates, Joshua trees, quiver trees, and cacti, agaves and scrub that people walk over: `dryPlant` in `woods.js`), all grown with our own tree generator. Every climate can have a sheet of its own; a match loads only the one it needs (`loadWoods` in `textures.js`). In the game each one is a
  picture on a relief that has real depth, photographed from eight sides: only the side the camera looks from is loaded, the next one when somebody turns the view. Measured against light 3D trees: 160 times fewer triangles
  and about a tenth of the drawing time, for more picture memory. Tried on soldiers and buildings as well: soldiers looked melted and
  buildings cost nothing to begin with, so both stay 3D (`impostors.html` shows the trial, `lab.html` the numbers).
- **Round trees** (`around.py` → `aroundpack.py`, `src/view/round.js`; `?trees=flat` shows the reliefs as before): the octahedral method, kept to what the game's camera can see. Every tree of the woods in
  all lands is photographed from 6 sides at 4 heights (18 to 66 degrees above the ground) instead of from a whole half sphere. Every tree is seen from its own side and height, three photographs are blended,
  and it shades itself, because one row of photographs was taken from where the sun stands. In winter the bare branches of the reliefs take over; thin plants that stand in the open show one photograph, not a blend.
  Shadows are thrown from the depths of the same photographs, so crowns that grow into each other shade each other along their leaves and not along a straight line; it costs no measurable time.
  A match loads the set of its own land only (`TEX.round`), at most 1.5 seconds are waited for it, and crowns that come later take the place of the reliefs. 4 sides show streaks, 12 look hardly better than 6.
  Measured by turns on an RTX 5090 at 2560 x 1440, best quality: 2.11 to 2.19 ms a picture against 2.09 to 2.44 ms with the reliefs. 56 MB more on the card (14 MB on Light), 7.5 to 10 MB to load for a land (2 to 3 MB on phones).
- **Light** (`src/view/finish.js`): one curve over the whole picture lifts the shadows a little and turns them blue, warms the lights, and a soft glow lies round what is really bright (not on low quality).
- **One paint for the land** (`src/view/paint.js`): bare, stony, light and crusted places are worked out once from the map. Ground, cliffs, grass and loose stones all read the same paint, so they belong together.
- **The interface of each age** (`src/ui/ages.js`, `ages.css`, `tools/art/frames.py`): `data-age` on the interface chooses frames, colours and letters, from rough wood to a screen of light in the colour of the government.
- **The street** on the title screen (`streetkit.py`, `street.py`, `signs.py` → `streetpack.py pack`): rendered once as separate light from
  sun, sky and lamps, laid on a relief. So hour and season can change over it, and the people walking there are the game's own.
- **The journey** behind the menu: the same lane in thirteen streets, from the village over three lands, the Steam Age and the three governments to the
  colony, and back with the end of the world. `src/view/epochs.js` is the timetable (which street, hour, season, people and caption; no drawing),
  `src/view/street.js` shows it, `src/ui/journey.js` is the bar with the ages and the choice. The next street loads while the present one stands; then a front
  comes down the lane, takes the old street apart brick by brick and raises the new one behind it. A fifth picture per street says where snow lies and
  what is a leaf. Devices that ask for less motion get a soft fade instead; the bar has a switch. The houses are built by the game's own block kit
  (`epochblocks.mjs`) and dressed in Blender (`epochs*.py`, `epochkit.py`, `facades.py`): `sh tools/art/epochs.sh`, then `streetpack.py epochs`.
  For a look: `?street=spc_ws` stays in one street, `?hour=19` and `?season=winter` fix the light, `?motion=full` or `calm` the change.
- The player's colour is a mask in the picture, so one bake serves all eight sides.
- **Greens**: leaves in life are olive, never emerald. `TONES` in `grow.cjs` holds the colours of real leaves, `dye()` changes them from branch to branch and from old leaves to young ones, `woods.js` from tree to tree and from one stretch of land to the next; `tame()` in `shared.js` does the same for grass and herbs.
- **The sea** (`src/view/water.js`, `waves.js`): a short film of real waves (a sum of thousands, worked out once at the start) in two sizes, so the pattern is never seen. Water swallows red light first: that makes shallows turquoise and depths blue. Breakers with lace run up the beach, sun and sky are mirrored; on strong devices also woods, cliffs, buildings and ships (`MIRROR`, a second small picture from below, left out when the machine is tired). `tools/art/sea.py` makes the foam.
- **Cliffs** (`src/view/cliff.js`): one body of layered rock per outcrop, cut out of a solid with ledges, cracks and overhangs, with fallen blocks at the foot. `tools/art/rock.py` prepares its photograph; `ROCKS` gives every climate its stone. Only for the eye: who may walk where is still decided by the tile.
- **Packed pictures** (`src/view/squeeze.js`, `packer.js`): the files are small WebP pictures; on the player's device helpers repack them into what its graphics card reads directly (BC7 on computers, ASTC on tablets and phones). That takes a quarter of the memory. Facings (`exact`) stay unpacked, because packing makes surfaces look grainy. `?plain` turns it off, for comparing.
- **Memory:** whatever only one match needs is given back when it ends (`dispose` in `view.js`, `stop` in `street.js`). A new picture made for a
  match has to be freed there too, or a tablet gives up after a few matches.
- After adding new files to `public`, restart the dev server.

## How the sound is made

Every instrument is calculated (`tools/audio/instruments.py`) and packed into one sheet of single notes. `src/audio/score.js` holds the pieces as
text, `band.js` plays them live: each season has its own piece, each realm family its own instruments, and fighting brings the war music.
The people's voices are original lines spoken by preset voices (`tools/audio/people.py`).
The later ages have a second orchestra (`tools/audio/later.py`), their own pieces (`src/audio/later.js`: two for peace and one for war in each age) and their own voices
(`tools/audio/people_later.py`), from factory hands to troopers in sealed suits. All of it is fetched only when a match reaches the fifth age. `listen.html` plays every piece, instrument and noise on its own.

## Voice between friends

Straight from device to device (WebRTC); if that fails, through the party server. The browser allows the microphone only on the https address.

## Watching a match

Anybody may watch any match that is being played on the internet; nobody has to be asked. "Play with friends" lists them all, the most watched first. Up to sixteen
people for each match, from the start or in the middle of it; four of the places are kept for friends who have the code.

- **The list.** While a match runs, the browser that keeps the table shows it at the meeting place (`show`): the players' names, the land, the kind of game, how long it has
  been going, how many watch. Whatever nobody has shown for two minutes disappears (`src/ui/live.js`, `browse` in `src/net/online.js`).
- **The code** leads straight to a friend's table, and it is needed for a seat there. The list never gives it away: a match has a second word of eight letters, its eye, which is
  good for watching and for nothing else (`?watch=EYE`). The referee asks for the code before it gives anybody a seat (`guarded`).
- **No fuss.** Strangers come and go without a word for each of them; now and then the players read how many there are. Whom the host sends away stays away.

- **After a defeat** (`watchOn()` in `src/match.js`): whoever falls or gives up stays and looks on. While allies are still fighting they see what their side sees, afterwards the whole land. Not in the campaign.
- **Open tables** stand in the same list until they begin, with their free seats, and anybody may sit down; the host can choose "Only with the code". Whom the host sends away cannot come back from the list.

- **Coming late.** Every device plays the same match, so one of the players' devices can hand over a picture of it (`src/net/snap.js`, 40 to 100 KB). The referee
  orders it with a turn (`{ k: 'look' }`) that everybody plays, because at that moment every device has to forget the ways it remembered; otherwise the copy
  would walk differently a little later. A match younger than half a minute is simply played from the start. If a device does not answer, the next one is asked.
  Players who load the page again get such a picture too, with the whole log beside it, because their device may have to keep the table one day. Which land they had seen is kept on their own device.
- **The screen** (`src/ui/watch.js`): all players with score, people, soldiers and stores; everything is in sight, or only what one player sees. No orders: the referee
  ignores them too.
- **Talking** is the one thing that needs a player's yes. A spectator hears no player and is heard by nobody but the other spectators until a player lets them in, and any player can take them out again. They can ask. The referee
  holds back both their written lines and their voice. Between matches they can sit down and play, and a player can stand up and only watch.

## Falling behind, leaving, coming back

- **Behind the others** (`hurry()` in `src/match.js`, `src/ui/cover.js`): more than three seconds behind, a device plays all that is missing as fast as it can, behind a cover with a bar. Nothing is drawn, nothing sounds and no order counts until it is where the others are; only the menu stays within reach.
- **Whoever leaves** is played for by a computer: at once when they leave by the menu, after five seconds when the line is gone (`AWAY` in `server/referee.js`; over the internet it takes up to 16 seconds more until a silent line counts as gone). It marches nowhere in the first minute. The stances of the soldiers are remembered and come back with the player.
- **Nothing is played again**: the referee keeps a picture of the match every twenty seconds (`MARK`), and each device keeps its own (`src/net/kept.js`). Loading the page again takes about five seconds, however long the match
  has been going, and a device that slept half a minute has caught up after one. A host who was alone finds the match as it was.
- **The way back**: the first page shows "Return to your match" for two hours (`table` in `src/store.js`). The player hears how long the computer has played.
- **Going AFK** (`src/ui/afk.js`, order `afk` in `src/sim/sim.js`): from the menu of a running match, online or alone. Either a computer plays, or the realm stands still: nobody gives orders, people go on with what they are doing
  and defend themselves. The others see `AFK (AI)` or `AFK` beside the name, computer players carry `AI`, and everybody is told. It ends only with the button "I am back", also when the line breaks in between.
  What happens when the line breaks without a word is a setting of each player (`gone`), sent to the referee when they sit down. Not in the campaign. `test/afk.test.js`.
- When the last person leaves, the match ends: it lives in the browsers of those who play.
- **Alone** (`src/keep.js`): a chapter of the campaign or a match against computers is kept on the device every ten seconds, when the game goes out of sight and when it is left. It also survives a new version: a few seconds are tried on a copy first, and if the new rules cannot go on with it, the campaign falls back to the start of the scene. The buttons are "Go on with your story" and "Go on with your match". `test/keep.test.js`.

## Choosing with a box

`boxed()` in `src/match.js`. What counts is the body where it is drawn (`view.bodyOf`): ships on the water, planes in the air. Fighters come before workers, workers before traders and fishing boats, then the King, animals last. With Shift, more of the kind that is chosen already come first.
Those who would be taken wear their rings while the box is drawn, and its first corner stays on its spot of the land when the picture moves.

## Workers and traders

- A worker who finds the tree taken goes to the nearest free one, and to the nearest of the same goods when a place is used up (`pick()` in `src/sim/sim.js`). Berries are followed by meat, then by a free field. `test/work.test.js`.
- Traders whose market is gone go on to the next one of the same owner or of an ally. Without a way through they wait, try again, and the player is told. `test/trade.test.js`.

## How soldiers behave by themselves

An order to go somewhere comes before every stance: nobody stops on the way to fight, and the stance counts again on arrival. The button Advance (or Ctrl and a right click, or a long press on the land) makes them fight on the way.

`eager()` in `src/sim/sim.js` says how far somebody looks for a fight of their own accord: attack: as far as they see; defend: four tiles, and back to the place afterwards;
stand: only what is in reach; peace: never. At peace a fight is dropped at once, also in the middle of a march or when they are hit; only an attack ordered
afterwards counts, and it ends with that one enemy. On a touch screen people at peace attack only when the finger is right on somebody. `test/stance.test.js` tries every stance with every kind of unit.

## The codes for trying things out

They are hidden. Pressing 9 three times brings them out, and hides them again; on a phone or tablet three quick taps on the clock do it. With friends they only work when the host allows them at the table.
While the game is being tested, new tables allow them from the start (`TESTING` in `server/referee.js`; set it to false to end that), and everybody at the table reads who used one.

They also hold a nuke and a thermobaric bomb out of the clear sky, on any place one taps.

## The arbiter and the song

For the owner of the site, from the admin console: whoever shows its pass at the meeting place (`server/meet.js`) can watch any match as its arbiter (`src/ui/helm.js`): goods, soldiers, healing, quick work, an age, both bombs, stopping the
clock, letting somebody win or taking them out. The referee turns each of these into an order of the match, so that every device does the same. The players read of it, unless the arbiter turns that off. When the arbiter goes, a
stopped clock runs again. A song dropped on a match in the console is heard by everybody there; the files lie in a private bucket that empties itself after a day (`server/songs.js`). `test/god.test.js`, `test/owner.test.js`.
`node server/meet-here.js` does the same on one's own computer.

## Talking, giving up, and where the sides begin

- Chat (`src/net/talk.js`): to one's own side, to everybody, or among spectators. The referee passes a line only to those who may read it, and stops anybody who writes more than eight lines in ten seconds.
- Spectators get the news of the match (`src/ui/tidings.js`): all, only the important ones, or none; the camera can follow the action.
- Spectators may rise until the whole land is in the picture, whatever the shape of the screen (`eye.whole` in `src/view/stage.js`); players may go up to 64 tiles. From 50 tiles on, dots in the players' colours show everybody, and squares the great buildings (`fx.dot`).
- Resigning: the realm falls, no computer takes over, everybody is told, and whoever resigned may look on.
- Allies begin side by side, on one island where the land is made of islands (`src/sim/seats.js`); the host may choose "Anywhere" instead.

## The Radar

What an Outpost becomes in the Modern Age (`src/ui/radar.js`). Its beam goes round in six seconds, 42 tiles far, 58 in the Space Age. Enemies it passes over glow on the map as dots
that fade until it comes by again: where and how many, never what. Radars of allies count too. It warns when eight or more soldiers are near one's own buildings.
Apart from the submarines it hears, it only looks at the match and is not part of the rules.

## Open games update themselves

Every build has a mark (`__BUILD__`) and writes it into `version.json`. Open games look there every two minutes and when somebody comes back to the page (`src/fresh.js`). **Every open page loads the new version by
itself**; a page is polite for a few seconds (somebody types, a dialog is open), no longer than 15. Only a match that is still being played goes on to its end (30 seconds at most are left for the numbers afterwards).
Spectators load it too and come back to the match, unless the new version has other rules (`rules` in `version.json`): then the match would shut them out, and they stay until it is over. The editor writes the land down first
and comes back to the same place; when this device has no room for it, the page stays. A table meets again with the same code. `tools/publish.py` sends `version.json` last, when everything else is there, and sends nothing
while matches are being played online (`now` = all the same); `tools/cloud.py deploy` does the same.

## One part that fails does not end the match

What only one device sees or hears must never stop a match that others are playing too. The sound guards itself (`src/audio/sound.js`): a noise that goes wrong stays silent. In `src/match.js`, `part()` does the same for the news, the picture and the panel: the match goes on without that part, and the console says once what it was. Only when the picture or the panel has failed ninety times in a row does the sheet "That did not work" come up. It names the build, the file and the line in small letters, so a photo of it is enough to find the place. The rules themselves (`step`) are not guarded: a fault there is the same on every device and has to be seen.

This was learned from a match with twelve people: on lands without winter the birds had no list for the fourth season, and the match ended for everybody who had the sound on.

## Light to load, light to hold

- **In the menu** only the street, the smoke and the letters are waited for. The program of a match (`src/play.js`) and its pictures come in while somebody looks round (`ahead()` in `src/main.js`; not when the device asks to
  save data). When a match opens, pictures, houses and trees come at the same time, and only the trees of its climate (`loadWoods`, `dropWoods`).
- **Helpers** (`src/view/packer.js`) fetch and combine the pictures (`sheets.js`) and pack them for the graphics card (`squeeze.js`): colours as BC7 or ASTC, exact numbers such as facings as two pairs (BC5 or EAC). Such a
  picture has twice the leaves; shaders read it with `exactly()`. The film of the waves and the square of leaves are worked out there too (`reckon.js`). Once a picture lies on the card, the page forgets its copy.
  `?plain` turns packing off, `?pack=astc` forces the formats of phones.
- **Phones** (Light and Lightest) fetch pictures of half the size from `public/tex/s/`. Run `tools/art/halves.py` whenever something in `public/tex/` changes.
- **Before the first picture** everything is prepared at the same time (`view.warm()`): shaders, shadows, mirror. Without it the card made one after another, and the match stood still.
- **In play** the shadows are drawn in one picture and the mirror of the water in the next, on machines without time to spare. Little pictures and the small map are painted without waiting for the card.
- **On the way**: files are packed with brotli (`tools/brotli.mjs`), and every family of files has marks of its own in its addresses (`vite.config.js`, `src/files.js`), so a change of one picture does not make everybody fetch all again.

Measured on one fast PC, before and after: ready in the menu 2.8 / 1.7 s after 30 / 4.5 MB; from "Begin" to a match that runs smoothly 6.8 / 2.6 s; a late match holds 554 / 163 MB in the page and 588 / 448 MB on the card;
a match on Light at the size of a phone fetches 41 / 21 MB, on Lightest 34 / 17 MB.

## The long way round

When two browsers find no direct line, their messages go through the meeting place, and that is nearly the whole bill. The first word goes out at once, everything said in the next fifth of a second together; notes for several
guests go in one call (`many`, where the meeting place says that it knows it). 15 seconds, one and four minutes later such a line looks for the direct way again and changes over without losing a word (`climb`, `cross` in
`src/net/online.js`). A host with three guests: 6 calls a second instead of 19.5.

## Four levels of graphics

Lightest, Light, Fine and Richest (`quality()` in `src/view/stage.js`; `?q=min|low|mid|high`). **Lightest** is Light with every costly thing left out (`Q.least`): no shadow map but soft spots under people and
buildings, plain light, simple ground and water, small textures, reliefs only at coarse grids. It always draws with WebGL 2, as Light does on computers: on weak chips that was faster than WebGPU by a third.
Measured on the chip built into a processor (two cores of RDNA 2) at 1920 x 1080 on an open land: Lightest 9.6 ms a picture, Light 24.2, Richest 50.8. Without any graphics chip, 960 x 540: Lightest 57 ms.

**The check** (`src/device.js`) runs at the first start, unless a level was chosen by hand: it draws a small known picture and runs a small known sum, about 80 ms, and takes the best level that should stay under 18 ms
a picture on this screen. Phones get Light at most and tablets Fine at most, because none has been measured yet. The result is kept (`hm-machine`) and looked at again when the machine or its screen has changed.
A notice names the level, with a button to the settings. If a match still runs below 30 pictures a second at the lowest sharpness for twelve seconds, the game offers the next lighter level; the page loads once more and the
match goes on, also online (`carry` in `src/net/lobby.js`: whoever keeps a table without another person takes the running match along). `test/device.test.js`.

**Miniature look** (`src/view/finish.js`, `me.macro`): above and below the middle the picture goes softly out of focus, as in a close-up of a model. Off, A little or Strong, on Fine and Richest. Everything is sharp while somebody
builds, aims or paints. Half a millisecond a picture on the chip built into a processor.

**From far up** (`eye.span`): whatever would be two or three dots high is left out, first small stones and carts, then ferns, bushes and plain rocks, and rock faces are joined into larger bodies on wide lands. The widest land with
sixteen players, all of it in the picture: 13 to 15 ms on Richest (before: 70), 6 to 7 on Light (before: 38 to 45), on a fast PC.

## Pictures on http and https

WebGPU exists only on https or localhost. On plain `http://192.168…` tablets use WebGL2, so the look must hold up on both.

## Choosing a land

The setup page draws every land in miniature with the game's own generator and the same seed (`src/ui/sketch.js`), so the picture shows exactly the land that will be played.

## Checking it

- `npm test`: the rules, the same match on every device, the party server.
- `node tools/league.mjs 96 conquest 60 normal` lets the computer play 96 matches against itself and counts who wins, by realm, land and
  seat (`all` instead of `conquest`: every kind of game; `MAP=longshore` picks lands). Two minutes.
- `gallery.html`: every unit, building and land in one grid. `look.html`: one model up close.
