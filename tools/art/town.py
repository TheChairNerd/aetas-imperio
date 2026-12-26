"""The buildings of the first age and of the four after the Middle Ages, as pictures: drawn from words by a local picture model, then made solid (solid.py) and
baked onto a light body (townbake.py). Whatever carries the player's colour is painted in one strong blue. The words are ours; nothing refers to another work."""
BLUE = 'plain strong pure blue'
VIEW = ('Photograph of a hyper-realistic museum architecture model of {}. {} Isometric three-quarter view from above with one corner towards the viewer. One single complete building on a thin flat square ground plate exactly as wide as it is deep; the building fills the plate almost to its edges. '
        'Realistic proportions, small doors and windows, real materials with fine texture and subtle even natural weathering, clean swept ground, not a cartoon, not a toy. Plain light grey background, centred with empty space all around, soft even overcast daylight, no cast shadow, no people, no animals, no text, no letters, no surrounding landscape.')
AGE = {
    'dark': 'Early medieval, 8th century: rough timber posts, wattle and daub walls, thick straw thatch roofs, raw logs, woven fences, bare trodden brown earth ground, a few cloth pieces in ' + BLUE + '.',
    'steam': 'Victorian, 1870s: red brick with pale sandstone corners and window frames, steep blue-grey slate roofs, tall chimneys, cast iron details, arched windows with warm light, awnings and flags in ' + BLUE + '.',
    'iron': 'Industrial age, 1925: warm red-brown brick with pale stone bands, corrugated iron and flat tar roofs, big gridded factory windows, one or two thick smoke stacks, painted doors, broad plain bands and awnings in ' + BLUE + '. Broad clean simple shapes: no pipes, no water tanks, no wires, no flags, no lettering.',
    'glass': 'Modern, 2015: white concrete, large panes of tinted glass, brushed steel, flat roofs with ventilation units and solar panels, neat small green hedges, stripes, doors and canopies in ' + BLUE + '.',
    'space': 'Far future frontier colony: chunky prefabricated modules of thick worn gun-metal and off-white armour plates bolted together, rounded bevelled edges, landing struts, vents, cables, warm orange window lights, yellow-black warning edges, big panels painted in ' + BLUE + '.',
}
S = {
    'dark': {
        'hall': 'the great hall of a small village: three long steep thatched timber halls joined around a small trodden earth yard, the middle one tallest with crossed carved gable beams, open thatched porches, a bell on a post, firewood, barrels, on bare trodden earth',
        'cottage': 'a small round-cornered peasant hut with one door and a steep thatched roof, a stack of firewood and a small vegetable patch',
        'cottage2': 'a small low rectangular peasant hut with turf and thatch on the roof, a wattle fence, a drying rack with fish and a barrel',
        'granary': 'a small wooden watermill-like corn mill hut with thatched roof and a small sail wheel on the front, sacks of grain and baskets',
        'sawpit': 'an open lumber shelter: four log posts with a thatched roof over stacked logs, a chopping block with an axe, a big log on trestles',
        'delving': 'an open mining shelter: log posts with a thatched roof, a heap of grey stone blocks, a wooden cart with golden ore, pickaxes',
        'yard': 'a military training yard: a long low thatched timber house along two sides of a square fenced sand yard, with straw training dummies, a rack of spears and round shields in the yard',
        'harbour': 'a small wooden fishing dock: a square log platform on piles with a thatched boat house, nets, ropes, barrels and a small wooden crane',
        'outpost': 'a tall slender wooden lookout tower of four raw logs with a ladder and a small thatched platform on top, with a small flag',
    },
    'steam': {
        'hall': 'a grand Victorian city hall that fills the whole square plot: four wings around a tall central clock tower with a green copper top, a columned entrance with stairs, dormer windows, flags',
        'cottage': 'a pair of narrow brick terrace houses with bay windows, two chimneys, small front steps and an iron fence',
        'cottage2': 'a single corner brick house with a small shop on the ground floor with a striped awning, a chimney and a tiny back yard',
        'granary': 'a brick steam flour mill with a small tower, a wooden hoist, a chimney, sacks and barrels',
        'sawpit': 'a brick and timber steam sawmill with an open side, a big round saw blade with a log, a small boiler with a chimney, stacked planks',
        'delving': 'a small mine pit head: a wooden and iron winding tower with a big wheel, a brick engine shed, rails with an ore cart, heaps of stone and coal',
        'yard': 'a brick army barracks with a fortified gatehouse and two small corner turrets around a square drill yard with sandbags and a flagpole',
        'butts': 'a shooting range: a long brick pavilion with an iron veranda along one side of a square sand yard with round targets and sandbags',
        'stable': 'a brick cavalry stable with arched stable doors along two sides of a cobbled yard, a small clock turret, hay bales and a water trough',
        'forge': 'a brick iron foundry with a big glowing furnace opening, two tall chimneys, a big anvil on a block and a stack of iron bars in the yard, no crane',
        'workyard': 'a brick arsenal workshop with a saw-tooth glass roof, a wide open gate with a big cannon barrel inside, two cannons on carriages, a pyramid of cannon balls and big wheels in the yard, no crane',
        'market': 'a Victorian covered market on a square plot: a big wide brick market hall with a smooth slate roof and a small closed clock turret on the ridge fills the back half of the square plot, big round arched doorways with striped awnings, and the front half is a paved market place with four market stalls under striped cloth roofs, crates and barrels of goods; closed simple shapes, no glass roof, no iron frames',
        'abbey': 'a gothic revival brick church with a steep slate roof, a tall pointed spire, a round window and buttresses',
        'college': 'a Victorian university: a sandstone and brick building with a big domed library in the middle, columns, tall windows and a small lawn',
        'harbour': 'a shipyard on a square stone quay on piles: a brick warehouse with a big doorway, a short sturdy steam crane with a thick solid closed iron arm, crates and a slipway, no lattice work',
        'keep': 'a massive Victorian star-shaped coastal fortress filling the whole square plot: thick low granite and brick walls, round corner bastions with big cannons, a strong central tower with a flag',
        'outpost': 'a tall slender Victorian brick lookout tower with an iron balcony and a lantern at the top',
        'tower': 'a stout round Victorian brick and granite gun tower with small rifle windows, battlements and a flag',
        'guntower': 'a square granite and brick gun battery tower with one big black iron cannon on a turntable on top behind a parapet',
        'plant': 'a Victorian steam power station: a tall brick engine house with arched windows, two huge brick chimneys, a boiler house, copper pipes, a coal heap',
        'beacon': 'a gigantic Victorian world exhibition palace of glass and white iron with a huge central dome, four corner towers with golden tops, flags, stairs and fountains',
    },
    'iron': {
        'hall': 'a monumental art deco city hall of the 1920s that fills the whole square plot: stepped stone blocks rising to a square central tower with a clock, tall vertical windows, bronze doors, long flags',
        'cottage': 'a three-storey brick workers tenement house with an iron fire escape, a water tank on the flat roof and washing lines',
        'cottage2': 'a small industrial age brick duplex with a tar roof, a chimney, a coal shed and a porch',
        'granary': 'an old grain mill: a brick mill house with a corrugated iron roof, and beside it two big simple round grain silos of smooth painted steel with plain cone roofs, one broad blue band around each silo, a sack store with a small ramp; clean simple shapes, no pipes, no ladders, no wires, no railings',
        'sawpit': 'an old saw mill: a long brick hall with a big plain rusty corrugated iron roof and one side wide open, inside it a big round saw blade with a thick log, one plain square brick chimney, and beside the hall two neat big stacks of thick planks and one stack of logs; clean simple shapes, no pipes, no conveyor belts, no ladders, no wires, no flags, no signs, no vehicles',
        'delving': 'a mine with a riveted steel winding tower with two wheels, a corrugated iron shed, an ore conveyor and rail carts',
        'yard': 'an army barracks of 1916: brown brick blocks and two curved corrugated iron huts around a square yard with sandbag walls, barbed wire and a flagpole',
        'butts': 'a rifle range of 1916: sandbag trenches and a timber roofed firing line along a square yard with targets on frames, a small iron watch hut',
        'stable': 'a motor pool garage of the 1920s: a wide brick hall with three big rolling doors, a fuel pump, oil drums, tyres and tools in the yard',
        'forge': 'an arms factory of the 1920s: a dark brick hall with a saw-tooth roof, two thick smoke stacks, a molten steel ladle glowing inside an open door, stacks of shells',
        'workyard': 'a tank factory of the 1920s: a big brick and steel hall with a saw-tooth roof and a wide open gate, one finished olive tank rolling out of the gate, a stack of thick steel plates in the yard, large factory windows, no crane',
        'market': 'a department store and stock exchange of the 1920s with art deco columns, big shop windows with awnings, crates and a small market square',
        'abbey': 'a brick hospital of the 1920s with three storeys, a glazed veranda, a plain green cross sign on a white round plate over the entrance, a small garden',
        'college': 'a technical university of the 1920s: an art deco stone building with an observatory dome on the roof, tall windows and stairs',
        'harbour': 'a shipyard of the 1920s on a square concrete quay on piles: one tall sturdy dockside crane with thick solid closed steel beams, a big corrugated iron shed and a few crates, no lattice work, no chains',
        'keep': 'a colossal reinforced concrete fortress of the 1930s filling the whole square plot: thick sloped walls with narrow slits, four gun turrets on the corners, a stepped central command block with a mast',
        'outpost': 'a tall slender observation tower of smooth riveted steel plates standing on a small square brick base, a round glazed lookout cabin on top with a big searchlight and a red lamp, no lattice work, no cables',
        'tower': 'a stout round bunker tower like a huge drum, entirely of bare smooth pale concrete, two rings of small dark gun slits, a thick overhanging flat round concrete roof slab like a lid, one steel door and a broad painted band around the drum, a neat ring of sandbags at the foot; no windows, no chimneys, no awnings, no brick at all',
        'guntower': 'a square concrete gun battery tower with a rotating armoured steel turret with one long gun on top',
        'plant': 'a coal power station of the 1920s: a huge dark brick turbine hall with tall windows, three tall thick smoke stacks in a row on the roof and a big black heap of coal beside the wall',
        'airfield': 'a small airfield of the 1920s: a curved-roof wooden aircraft hangar with open doors along one side of a flat square grass and concrete apron, a small control tower, fuel drums, no wind sock',
        'beacon': 'a gigantic art deco skyscraper of the 1930s with stepped sides, golden ornaments and a tall shining steel spire, on a broad square base with stairs and statues',
    },
    'glass': {
        'hall': 'a grand modern civic centre that fills the whole square plot: a wide white concrete and glass complex with a round central glass atrium dome, a slim tower, flags, stairs and small trees',
        'cottage': 'a modern four-storey apartment block with balconies, a flat roof with solar panels and a small entrance canopy',
        'cottage2': 'a modern two-storey white family house with big windows, a garage, a flat roof with solar panels and a hedge',
        'granary': 'a modern food plant: three shining stainless steel silos beside a white hall with a loading dock',
        'sawpit': 'a modern timber plant: a white and wooden hall with an open side, a robot saw, neat stacks of planks and logs, a small yellow loader',
        'delving': 'a modern quarry plant: a steel conveyor and crusher tower, a small white control cabin, heaps of ore, a yellow excavator',
        'yard': 'a modern army base: two olive and white barrack blocks around a square asphalt yard with concrete blast walls, an obstacle course and a flagpole',
        'butts': 'a modern indoor and outdoor shooting range: a low concrete building with a glass front and a covered firing line with electronic targets in a square yard',
        'stable': 'a modern vehicle depot: a wide steel hall with four roller doors, a fuel station, tyres, barriers and floodlights',
        'forge': 'a modern arms laboratory factory: a white hall with blue-lit windows, exhaust stacks, a loading dock and stacked grey weapon crates',
        'workyard': 'a modern tank works: a huge steel hall with a big open gate, one finished modern tank standing in front of the gate, concrete barriers and steel plates in the yard, no crane',
        'market': 'a modern shopping and trade centre with a curved glass roof, big blank advertising screens glowing softly, market stalls with canopies and shipping containers behind',
        'abbey': 'a modern hospital: a white block with glass front, a helicopter landing pad on the roof, a plain green cross on a white square sign, an entrance canopy',
        'college': 'a modern university campus building: curved glass and wood fronts around a small square court with trees, a round lecture hall',
        'harbour': 'a modern naval dock on a square concrete quay on piles: one sturdy yellow dockside crane with thick smooth closed beams and no lattice work, a white control building, shipping containers and bollards',
        'keep': 'a massive modern military command bunker filling the whole square plot: heavy angular concrete walls, four corner gun turrets, a raised central command block with radar domes and antennas, blast doors',
        'outpost': 'a tall slender modern radar tower with a white round dome on top, antennas and a small cabin',
        'tower': 'a modern concrete guard tower with bullet-proof tinted glass on top, floodlights and a gun slit level',
        'guntower': 'a modern square concrete tower with a missile launcher with four square tubes on a rotating mount on top and a small radar',
        'plant': 'a nuclear power station: one big white hyperbolic cooling tower beside a domed white reactor building, pipes and transformers',
        'airfield': 'a modern air base: a wide steel hangar with open doors along one side of a flat square asphalt apron with a round helicopter landing circle, a glass control tower, a radar dish',
        'lab': 'a modern research laboratory: a sleek white and glass building with a big satellite dish on the roof, a glass sphere, pipes and a small court',
        'beacon': 'a gigantic modern spiralling glass skyscraper with a garden on every floor and a shining needle at the top, on a broad square plaza with pools and trees',
    },
    'space': {
        'hall': 'the massive command hub of a space colony that fills the whole square plot: a huge low armoured drum of thick plates on four big landing struts, a raised control bridge with glowing windows, big loading ramps, antennas and thruster nozzles',
        'cottage': 'a small colony habitat: a rounded armoured living capsule half sunk in the ground with a round hatch, a glowing window, an air unit and a small antenna',
        'cottage2': 'two stacked colony habitat containers with a ladder, round windows with warm light, a water tank and vents',
        'granary': 'a colony food works: two glass cylinders glowing with green algae between thick metal pump modules and pipes',
        'sawpit': 'a colony matter mill: a chunky machine module with an open mouth with glowing saw rings, a robot arm and stacked planks and beams',
        'delving': 'a colony refinery: a thick drilling rig module with a big drill, tanks, pipes and containers with glowing golden crystals and grey rock',
        'yard': 'a colony barracks: a chunky armoured block with a wide blast door with a ramp, a troop lift, weapon lockers, a second smaller module bolted to its side and a small square landing deck',
        'butts': 'a colony firing range: an armoured shed open along one side with glowing round holographic targets on a square metal deck',
        'stable': 'a colony vehicle bay: a big armoured garage with a wide open blast door, a ramp, robot arms, fuel cells and a crane on the roof',
        'forge': 'a colony armoury: a thick round-edged smelter module with a glowing orange furnace, exhaust vents, robot arms and racks of armour plates',
        'workyard': 'a colony machine works: a huge armoured assembly hall with a gantry crane, a half-built walking machine leg inside the open gate, welding lights and cable reels',
        'market': 'a colony trade post: a landing deck with stacked cargo containers, small stalls with glowing signs without letters, a cargo crane and a holographic globe',
        'abbey': 'a colony medical station: rounded white armoured domes with a plain green cross lamp, tubes with glowing green liquid and an entrance ramp',
        'college': 'a colony academy: a ring-shaped armoured building around a big glass dome with a glowing hologram of a planet, antennas and stairs',
        'harbour': 'a space dock on a square metal platform on thick legs: a big curved launch cradle, mooring arms, fuel tanks, a control cabin and warning lights',
        'keep': 'a colossal space citadel filling the whole square plot: tall sloped armoured walls, four huge corner gun turrets, a glowing energy core in a central tower, shield generators and blast gates',
        'outpost': 'a tall slender sensor mast on a tripod with a rotating dish, glowing rings and a small generator at the foot',
        'tower': 'a chunky armoured turret tower with a twin gun head, glowing sight and a sandbag-like base of armour blocks',
        'guntower': 'a thick armoured pillar with a big beam cannon with glowing coils on a rotating mount on top',
        'plant': 'a colony fusion core: a glowing blue-white reactor ring held by four thick armoured arms on a square metal deck, coolant tanks and thick cables',
        'airfield': 'a colony launch pad: a square armoured landing deck with a glowing round landing circle, a control tower, fuel arms, blast shields and lights along the edges',
        'lab': 'a colony science module: an armoured block with a big spherical chamber with glowing purple light, dish antennas, tubes and vents',
        'beacon': 'a gigantic gate to the stars: a colossal upright shining metal ring with a glowing blue-white field in it, on a stepped square armoured base with four glowing pylons',
    },
}
# The Middle Ages: the great houses of every family, richer with every age (2 early, 3 high, 4 late): timber2-hall, timber3-hall ... What has no picture of its own keeps the older design (designs.py).
FAMILY = {
    # the materials are those of designs.py, word for word, so that both kinds of building can stand in one street
    'timber': 'northern forest country: very steep roofs of dark grey-brown weathered wooden shingles with crossed beams at the gable ends, walls of dark brown timber planks and logs, a base of rough grey field stone; no plaster, no red tiles, no brick',
    'river': 'low river country: steep roofs of warm terracotta red clay pantiles, walls of dark oak timber framing filled with cream plaster, a base and towers of rough pale grey field stone; no brick, no slate, no grey roofs',
    'coast': 'warm southern coast: low roofs of terracotta orange barrel tiles, white-washed walls, pale limestone corners, round arches; no brick',
    'felt': 'steppe country: roofs of stitched cream white felt cloth laid over dark red painted timber ridge beams with crossed ends, walls and posts of dark red carved wood, a base of rough pale grey field stone; no brick, no tiles',
}
TIME = {
    2: 'Early Middle Ages, 12th century: mostly timber on a low stone base, simple and sturdy', 3: 'High Middle Ages, 13th century: strong stone ground floors, towers with pointed roofs, tidy courtyards',
    4: 'Late Middle Ages, around 1500: rich and proud, finely carved stone, tall glazed windows, many turrets, gilded finials, long banners',
}
GREAT = {
    'hall': {2: 'a wide town centre that fills the whole square plot: a long two-storey meeting hall at the back, two open timber market arcades on posts along both sides of a square paved yard, a bell in a small roof turret, a stone well, barrels and carts',
             3: 'a wide fortified town centre that fills the whole square plot: a tall stone and timber hall with a square bell tower at the back, two covered arcades with stone pillars around a square paved yard, a stone well, banners',
             4: 'a splendid wide town centre that fills the whole square plot: a great carved stone hall with a tall richly decorated bell tower and four corner turrets, two arcades with vaulted stone arches around a square patterned paved yard with a fountain, long banners'},
    'market': {3: 'a medieval market square that fills the whole square plot: a covered market hall on posts at the back and a dozen stalls with striped awnings in two rows, crates of fruit, sacks, cloth bales, pots and a hand cart on paved ground'},
    'workyard': {3: 'a medieval siege workshop that fills the whole square plot: a large open timber hall with a high gate at the back, a half-built catapult, big wooden wheels, stacked beams, a treadwheel crane and a smithy corner in a square yard'},
    'college': {3: 'a medieval university that fills the whole square plot: four wings with a cloister arcade around a square garden court, a tall library with big pointed windows, a round stair tower with a small observatory on top'},
}
AGE.update({f'{f}{t}': f'{TIME[t]}. Style of the {FAMILY[f]}. Awnings, banners and shutters in {BLUE}.' for f in FAMILY for t in TIME})
S.update({f'{f}{t}': {k: L[t] for k, L in GREAT.items() if t in L} for f in FAMILY for t in TIME})
# What lies about on the land: ore, stone and cliffs (orebake.py).
ROCK = 'Photograph of a hyper-realistic museum diorama piece: {}. Isometric three-quarter view from above. Real stone with fine texture, cracks and a few tiny tufts of moss, not a cartoon. One single compact group, nothing else, no plate under it. Plain light grey background, centred with empty space all around, soft even overcast daylight, no cast shadow, no text.'
LAND = {
    'ore-gold1': 'a low heap of rugged dark brown boulders richly veined and studded with bright shining natural gold nuggets and thick gold seams', 'ore-gold2': 'three low jagged brown rocks cracked open, full of gleaming solid yellow gold inside, small loose gold nuggets around them',
    'ore-stone1': 'a low heap of clean light grey granite boulders and roughly split square stone blocks', 'ore-stone2': 'three low angular light grey limestone boulders with fresh pale broken faces and a few smaller split stones',
    'ore-crag1': 'a steep rugged grey-brown rock outcrop with layered horizontal ledges, sharp broken edges and grass tufts on top', 'ore-crag2': 'a broad rugged weathered grey cliff boulder of bare rock with deep vertical cracks, broken ledges and an uneven jagged pointed top, without any grass or moss', 'ore-crag3': 'a tall jagged group of three grey rock pillars grown together, with rubble at the foot',
}
ALL = {f'{a}-{k}': VIEW.format(t, AGE[a]) for a, L in S.items() for k, t in L.items()}
ALL.update({k: ROCK.format(t) for k, t in LAND.items()})
# A great house of the Middle Ages is drawn twice: first freely (ALL), then clad anew (CLAD) in the materials of its family, with two pictures of our own Blender houses beside it as the sample.
CLAD = {f'{f}{t}-hall': f'Keep the building of picture 1 exactly: the same shape, the same towers, wings, arcades, courtyard, well, same square ground plate, same camera, same plain light grey background. Change only its materials, to those of the houses in picture 2 and picture 3: {m}. Roof covering, roof colour, walls, timber and stone look exactly as on the houses in pictures 2 and 3. Awnings and banners stay {BLUE}. No houses of picture 2 or 3 appear, no text.' for f, m in FAMILY.items() for t in TIME}
