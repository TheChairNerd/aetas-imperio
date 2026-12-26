"""The cast of Aetas Imperio as pictures: a blank man or woman (Blender Studio's Human Base Meshes, CC0, rendered from the front) is dressed by a
local picture model, and beasts, engines and ships are drawn from words alone. solid.py then turns every picture into a 3D body.
Whatever carries the player's colour is painted in one strong blue, so that it can be found again later.
The words are ours; nothing refers to another work."""
BLUE = 'plain strong pure blue'
STAND = ('Dress this person as {}. Keep exactly the same standing pose and body proportions, the arms held well away from the body, legs slightly apart, empty open hands, plain light grey background, '
         'the full body from the top of the head to the feet in the picture, front view. Photorealistic, soft even studio light, no shadow on the ground, no weapons, nothing in the hands.')
THING = ('Product photograph of {}. One single object, complete and centred, seen in three-quarter view from the front right and slightly from above, plain light grey background, soft even studio light, no shadow on the ground, no people, no text. Photorealistic, highly detailed.')
BEAST = ('Photograph of {}. One single animal, the whole body in the picture, standing square and still on straight legs with all four legs clearly apart, head up, seen in three-quarter view from the front right, plain light grey background, soft even studio light, no shadow on the ground, nobody on it. Photorealistic, highly detailed.')

MEN = {
    # the Middle Ages
    'villager': f'a medieval peasant farmer man: loose knee-length tunic in {BLUE} wool with a cream linen shirt under it, sleeves rolled up to the elbow, rope belt with a leather pouch, brown woollen hose, leather ankle shoes, a wide straw hat, short beard',
    'militia': f'a medieval village militiaman: simple padded cloth jacket in {BLUE}, wide leather belt, leather skull cap, brown woollen hose, worn leather boots, short beard',
    'manatarms': f'a medieval man-at-arms: chain mail shirt with long sleeves under a sleeveless knee-length surcoat in {BLUE} cloth, leather belt, steel nasal helmet with mail around the neck, leather gloves, leather boots',
    'swordsman': f'a medieval long swordsman of the 14th century: steel breastplate over chain mail, thigh-length surcoat skirt in {BLUE} cloth, steel shoulder plates, steel arm guards, open-faced steel bascinet helmet with mail neck, steel knee plates, leather boots',
    'champion': f'a medieval champion knight on foot of the 15th century: full polished steel plate armour, closed steel helmet with visor and a small {BLUE} plume, a {BLUE} cloth tabard with golden trim over the breastplate, steel gauntlets and steel shoes',
    'spearman': f'a medieval foot soldier of the 14th century: quilted padded gambeson coat to mid thigh in {BLUE} cloth, brown leather belt with a pouch, chain mail collar, steel kettle hat helmet, woollen hose, worn leather ankle boots, leather gloves, short beard',
    'halberdier': f'a halberdier of the late 15th century: steel breastplate and shoulder plates over a puffed doublet in {BLUE} and cream striped cloth, puffed knee breeches in {BLUE}, steel open helmet with a brim, white stockings, leather shoes, moustache',
    'archer': f'a medieval archer: hooded short cape and thigh-length tunic in {BLUE} wool with the hood up, brown leather jerkin over the tunic, leather arm guards, a leather quiver of arrows on the back, green-brown hose, high leather boots',
    'arbalester': f'a medieval crossbowman of the 15th century: quilted sleeveless coat in {BLUE} cloth over a chain mail shirt, steel kettle hat helmet, leather belt with a quiver of short bolts at the hip, leather gloves, brown hose, leather boots',
    'skirmisher': f'a medieval light skirmisher: short sleeveless leather jerkin over a {BLUE} linen tunic, bare forearms, a headband, light brown trousers with cloth wrappings below the knee, leather shoes, lean and young',
    'handgunner': f'a handgunner of the 15th century: thick quilted coat in {BLUE} cloth, leather bandolier with small wooden powder flasks across the chest, steel sallet helmet, leather apron over the thighs, leather gloves, black boots',
    'petard': f'a medieval sapper: sleeveless leather apron over a soot-stained {BLUE} tunic, a small wooden powder keg strapped to the back with leather straps, leather hood, thick leather gloves, brown trousers, heavy boots',
    'monk': f'a medieval monk: long hooded woollen habit in brown down to the ankles with a broad {BLUE} scapular cloth hanging down the front and back, rope belt, wooden rosary, hood down, shaved crown of the head, sandals',
    'king': f'a medieval king: long rich velvet robe in {BLUE} with golden embroidery, broad white ermine fur collar over the shoulders, golden crown, golden chain, grey beard, brown leather shoes',
    'scout': f'a medieval light horseman: short tunic in {BLUE} wool, brown leather vest, leather belt, tight trousers, tall riding boots, a fur-trimmed cap, leather gloves',
    'hussar': f'a medieval light cavalryman of the 15th century: chain mail shirt under a short coat in {BLUE} cloth, steel helmet with neck guard, tight trousers, tall leather riding boots with spurs, leather gloves',
    'knight': f'a medieval knight of the 13th century: full chain mail on arms and legs, a knee-length surcoat in {BLUE} cloth with golden trim, a closed flat-topped steel great helm with a brass cross, steel knee plates, leather belt',
    'paladin': f'a rich medieval paladin knight of the 15th century: full polished steel plate armour with golden edges, a {BLUE} cloth half cape on the back and a {BLUE} tabard, closed steel helmet with visor and a tall {BLUE} plume, gauntlets',
    'horsearcher': f'a steppe horse archer of the middle ages: knee-length wrapped kaftan in {BLUE} silk with golden borders, small lamellar leather breastplate, pointed fur-trimmed steel helmet, wide trousers, soft tall boots, a quiver at the belt',
    'camelrider': f'a medieval desert camel rider: long flowing robe in {BLUE} with cream under-robe, chain mail shirt showing at the chest, cream turban wrapped around a pointed steel helmet, broad cloth sash, loose trousers, soft leather boots',
    'mahout': f'a medieval Indian elephant rider: quilted knee-length coat in {BLUE} with golden dots, small round steel breastplate, red and gold turban, cloth sash, loose cream trousers, bare forearms with golden bracelets, leather shoes, black moustache',
    # the troops only one realm has
    'dykeguard': f'a very broad medieval guardsman: heavy steel scale armour coat to the knees, {BLUE} cloth sash and shoulder cape, large steel helmet with cheek plates, steel arm guards, thick boots, long blond beard',
    'stonebreaker': f'a strong medieval mason warrior: thick leather apron over chain mail, {BLUE} cloth sleeves and hood lowered on the shoulders, bare strong forearms with leather bracers, iron cap, heavy boots, full red beard',
    'harbourbolt': f'a medieval Italian mercenary crossbowman: short doublet and hose split in {BLUE} and white, steel breastplate, wide red leather belt, small steel helmet with a feather, leather gloves, pointed leather shoes',
    'icewalker': f'a northern winter warrior of the 10th century: thick wolf fur cloak over the shoulders, {BLUE} woollen tunic, leather lamellar vest, conical steel helmet with fur, fur-wrapped boots, braided blond beard',
    'boarknight': f'a medieval knight in dark blackened steel plate armour, a boar tusk crest on the closed helmet, brown fur over the shoulders, a {BLUE} cloth surcoat skirt, steel gauntlets',
    'sunspear': f'a medieval West African royal guard warrior: quilted cotton armour coat with golden sun patterns in {BLUE} and gold, golden breast disc, golden arm rings, a plain round golden cap helmet, loose cream trousers, leather sandals, dark skin',
    'longbowman': f'a medieval longbow archer in a long green-brown hooded cloak over a {BLUE} tunic, leather shoulder guard, quiver of long arrows at the hip, leather arm guard, high boots, brown beard',
    'axethrower': f'a medieval mountain axe warrior: {BLUE} checked woollen kilt with a broad leather belt, bare muscular chest with a leather harness and a fur shoulder piece, long hair, moustache, steel arm rings, fur boots',
    'silverknight': f'a slender medieval knight in bright silver scale armour with long scale skirt, a {BLUE} silk cloak, a smooth pointed silver helmet without any plume, silver arm guards, elegant',
    # the Victorian Age
    'v_worker': f'a British factory worker of the 1870s: {BLUE} work waistcoat over a cream collarless shirt with rolled sleeves, flat cap, brown wool trousers with braces, neckerchief, heavy leather boots, moustache',
    'v_redcoat': f'a line infantryman of the 1860s: buttoned military tunic in {BLUE} wool with white cross belts, brass buttons and white cuffs, tall dark shako cap with a brass plate, dark grey trousers with a red stripe, black boots, backpack',
    'v_grenadier': f'a grenadier guard of the 1850s: short waist-length {BLUE} military jacket with golden epaulettes, a low round dark brown fur cap that is no taller than a woollen cap, white cross belts with a brown leather grenade pouch, white trousers, black knee-high boots, large moustache',
    'v_rifles': f'a sharpshooter of the 1850s: dark green rifleman jacket with {BLUE} collar, cuffs and sash, black leather belts, a low dark cap with a green plume, dark trousers, black boots',
    'v_dragoon': f'a dragoon cavalryman of the 1850s: {BLUE} double-breasted jacket with white facings, brass helmet with a black horsehair crest, white riding breeches, tall black riding boots, white gauntlets',
    'v_cuirassier': f'a cuirassier of the 1860s, a man whose face with a moustache is clearly visible: shining steel cuirass breastplate over a {BLUE} tunic with red epaulettes, a round polished steel cap helmet with a low brass ridge, worn above the eyebrows, no visor, no plume, white riding breeches, very tall black boots, white gauntlets',
    'v_chaplain': f'a Victorian field surgeon of the 1860s: long {BLUE} frock coat, white apron, white arm band with a plain green cross, round glasses, side whiskers, dark trousers, black shoes, small leather doctor bag on a strap over the shoulder',
    # the Industrial Age
    'i_worker': f'an industrial worker of the 1920s: {BLUE} denim dungarees over a grey work shirt with rolled sleeves, flat cap, leather gloves, heavy boots, tool belt, stubble',
    'i_rifleman': f'an infantryman of 1916: khaki wool uniform with a broad {BLUE} arm band, {BLUE} shoulder straps and {BLUE} scarf, flat brodie steel helmet painted {BLUE}, leather belt with ammunition pouches, puttees around the calves, brown boots, small backpack',
    'i_gunner': f'a machine gunner of 1917: heavy long greatcoat in grey wool with {BLUE} collar and a broad {BLUE} belt, steel helmet with a deep neck guard painted {BLUE}, ammunition belts across the chest, leather gloves, black boots',
    'i_marksman': f'a sniper of 1917: burlap camouflage hooded smock in brown and green with a {BLUE} scarf and {BLUE} arm bands, field cap, leather straps, puttees, brown boots',
    'i_medic': f'an army medic of 1917: khaki uniform, white arm bands with plain green crosses, a steel helmet with a plain green cross on white, {BLUE} scarf and {BLUE} belt, canvas medical bags on both hips, boots',
    'i_biker': f'a motorcycle dispatch rider of the 1920s: long brown leather coat with a {BLUE} scarf, leather flying helmet with goggles, {BLUE} arm band, leather gauntlets, breeches, tall laced boots',
    # the Modern Age
    'm_worker': f'a modern construction worker: high-visibility vest in {BLUE} with silver reflective stripes over a grey sweater, white hard hat, work gloves, grey cargo trousers, steel-toe boots',
    'm_soldier': f'a modern soldier: camouflage combat uniform in grey and tan, tactical plate carrier vest in {BLUE}, modern combat helmet in {BLUE} with goggles, knee pads, gloves, combat boots, backpack',
    'm_rocket': f'a modern anti-tank soldier: olive combat uniform, heavy tactical vest in {BLUE} with rocket tubes on the back, combat helmet in {BLUE} with headset, knee pads, gloves, combat boots',
    'm_sniper': f'a modern sniper: a plain solid olive green cloth hood and a short closed shoulder cape down to the elbows, no net and no holes, tactical vest and scarf in {BLUE}, dark trousers with thigh holster, combat boots, gloves',
    'm_medic': f'a modern combat medic: grey combat uniform, white vest with a plain green cross, helmet in {BLUE} with a plain green cross on white, {BLUE} arm bands, medical backpack, blue nitrile gloves, combat boots',
    # the Space Age
    's_worker': f"a frontier space engineer in a bulky work exoskeleton: thick {BLUE} painted steel plates on chest, shoulders and thighs over a grey padded suit, yellow and black warning stripes, open round visor helmet showing the man's face with a lamp on top, tool belt, heavy boots, worn industrial frontier look, scratched paint, rivets, exposed hydraulic hoses",
    's_marine': f'a frontier space infantryman in chunky powered armour: broad boxy chest plate and squared layered shoulder plates in {BLUE} with bare steel edges, a round diving-helmet with a wide amber glass visor, thick ribbed grey joints, a backpack with two exhaust pipes, big square steel boots, worn industrial frontier look, scratched paint, rivets, exposed hydraulic hoses',
    's_plasma': f'a frontier furnace trooper in a riveted boiler-like pressure suit: one big round barrel-shaped {BLUE} steel torso with a welded hatch and a pressure gauge in the middle, no shoulder pads, thick ribbed grey rubber sleeves and trousers, small bare steel bell-shaped diving helmet with three round portholes, two yellow fuel bottles on the back, plain unmarked plates without any emblem, badge, wings or eagle, heavy grey rubber boots, worn industrial mining look, scratched paint, hydraulic hoses',
    's_rail': f'a covert space sharpshooter: tight dark grey padded suit with small {BLUE} armour plates on the chest, shoulders and shins, a helmet with one large round optical lens over the right eye, a breathing mask, a short whole {BLUE} cloth cape down to the waist with a straight hem, slim boots, worn industrial frontier look, scratched paint, rivets, exposed hydraulic hoses',
    's_medic': f'a frontier space medic: rounded white powered armour with {BLUE} shoulder plates and a large plain green cross painted on the chest, helmet with a wide clear visor showing the face, small medical tank backpack, white square boots, worn industrial frontier look, scratched paint, rivets, exposed hydraulic hoses',
}
WOMEN = {
    'villagerf': f'a medieval peasant woman: long skirt to the calf in {BLUE} wool, cream linen blouse with rolled sleeves, brown laced leather bodice, white linen head scarf, brown hair, leather belt with a pouch, simple leather shoes, friendly face with natural skin',
    'v_workerf': f'a working woman of the 1870s: long {BLUE} cotton dress with a cream apron, sleeves rolled up, a shawl, hair in a bun under a straw bonnet, leather boots, friendly face with natural skin',
    'i_workerf': f'a factory woman of the 1920s: {BLUE} work overalls with rolled sleeves over a cream shirt, a red head scarf tied around the hair, leather gloves, brown boots, friendly face with natural skin',
    'm_workerf': f'a modern woman engineer: {BLUE} work jacket with silver reflective stripes, white hard hat, dark hair in a ponytail, grey cargo trousers, work gloves, boots, friendly face with natural skin',
    's_workerf': f'a woman frontier space engineer in a bulky work exoskeleton: thick {BLUE} painted steel plates on chest, shoulders and thighs over a grey padded suit, yellow and black warning stripes, open round visor helmet showing her face with a lamp on top, tool belt, heavy boots, worn industrial frontier look, scratched paint, rivets, exposed hydraulic hoses',
}
BEASTS = {
    'horse': f'a strong bay riding horse with a black mane and tail, a brown leather saddle on a {BLUE} saddle blanket, leather bridle',
    'warhorse': f'a heavy grey war horse wearing a full cloth caparison in {BLUE} with golden trim that covers neck and hindquarters down to the knees, steel head armour, war saddle',
    'camel': f'a dromedary camel with one hump, a wooden saddle on a {BLUE} woven blanket with golden tassels, bridle with tassels',
    'elephant': f'a large Asian war elephant with long tusks, a big embroidered {BLUE} cloth with golden borders over its back and sides, a {BLUE} and gold head cover, golden tusk rings, a small wooden seat platform on its back',
    'sheep': 'a white woolly sheep with a dark face', 'deer': 'a red deer stag with antlers', 'boar': 'a wild boar with dark bristles and tusks', 'wolf': 'a grey wolf',
}
THINGS = {
    # Victorian
    'v_fieldgun': f'a field cannon of the 1860s: black iron barrel on a wooden carriage painted {BLUE} with two large spoked wheels',
    'v_ironclad': f'a complete ironclad steam warship of the 1870s, a compact toy-like ship model: {BLUE} painted hull with riveted armour plates, two gun turrets, one black funnel, two short masts, wooden deck',
    'v_steamer': f'a complete small paddle steamer cargo ship of the 1860s, a compact ship model: {BLUE} painted hull, wooden deck with crates, one short thick black funnel, and in the middle of each side of the hull a big round closed white paddle box, a half circle housing flush against the hull that hides the wheel; no visible wheels, no spokes, no ropes',
    # Industrial
    'i_tank': f'a riveted heavy tank of 1917 with tracks running all around its rhomboid hull, painted {BLUE} with rust and mud, gun sponsons at the sides',
    'i_armoredcar': f'an armoured car of the 1920s: riveted steel body painted {BLUE}, small round turret with a machine gun, spoked wheels with thick tyres',
    'i_howitzer': f'a heavy howitzer of 1916: thick short steel barrel raised upwards on a riveted steel carriage painted {BLUE}, two steel spoked wheels, gun shield',
    'i_motorcycle': f'a dispatch rider of the 1920s sitting upright astride a military motorcycle without a sidecar, both hands on the handle bars, brown leather coat, leather helmet with goggles, {BLUE} scarf; the motorcycle has a tank and mudguards painted {BLUE}, a round headlamp, no badge',
    'i_truck': f'an old cargo truck of the 1920s painted {BLUE}, canvas cover over the cargo bed, round headlamps, wooden crates',
    'i_dreadnought': f'a complete battleship of 1910, a compact ship model: grey steel hull with a broad {BLUE} stripe and {BLUE} turrets, three gun turrets with twin barrels, two funnels, bridge tower and mast',
    'i_biplane': f'a biplane fighter aircraft of 1917 painted {BLUE}, two wings one above the other with struts, wooden propeller, open cockpit, small wheels',
    # Modern
    'm_tank': f'a modern main battle tank, angular composite armour turret with a long gun, tracks with side skirts, painted {BLUE} and grey',
    'm_ifv': f'a modern eight-wheeled armoured fighting vehicle with a small turret and autocannon, painted {BLUE} and grey',
    'm_rocketartillery': f'a modern rocket artillery truck: six-wheeled armoured military truck painted {BLUE} and grey with a raised box of rocket launch tubes on its back, plain flat front without any badge, emblem or lettering',
    'm_jeep': f'a modern light military open off-road vehicle with a driver in helmet at the wheel and a second soldier standing behind a mounted machine gun on a roll bar, painted {BLUE} and grey, large off-road tyres, plain front grille without any badge, emblem or lettering',
    'm_truck': f'a modern cargo truck with a {BLUE} cab and a shipping container on the back',
    'm_frigate': f'a complete modern stealth missile frigate, a compact ship model: angular grey steel superstructure, {BLUE} hull stripe and {BLUE} deck panels, one gun turret, missile launchers, radar mast, helicopter deck',
    'm_lander': f'a complete modern landing craft ship, a compact ship model: grey steel hull with a {BLUE} stripe, bow ramp, open cargo deck, small bridge at the back',
    'm_helicopter': f'a modern attack helicopter painted {BLUE} and grey with four main rotor blades, stub wings with rocket pods, tail rotor',
    # Space
    's_hovertank': f'a heavy frontier siege tank of the far future: broad low hull on four wide tracked feet in {BLUE} painted steel with yellow and black warning stripes, big boxy turret with two short thick cannons side by side, folded steel support legs at the sides, worn industrial frontier look, scratched paint, rivets, exposed hydraulic hoses',
    's_walker': f'a two-legged frontier combat walker machine as tall as a house: blocky {BLUE} painted steel cockpit body with an amber glass canopy, two multi-barrel gun arms, two missile boxes on the shoulders, thick piston legs with broad steel feet, worn industrial frontier look, scratched paint, rivets, exposed hydraulic hoses',
    's_pulse': f'a frontier siege gun vehicle of the far future: heavy tracked carriage in {BLUE} painted steel braced on four folded-out steel legs, one very long thick cannon pointing upwards, ammunition drum, warning stripes, worn industrial frontier look, scratched paint, rivets, exposed hydraulic hoses',
    's_hoverbike': f'an armoured rider with a closed helmet sitting astride a fast frontier hover bike of the far future without wheels, both hands on the handle bars: long narrow nose with a gun in the middle, two round lift fans, {BLUE} painted steel panels, saddle and handle bars, worn industrial frontier look, scratched paint, rivets, exposed hydraulic hoses',
    's_truck': f'a frontier ore hauler of the far future: blocky {BLUE} painted steel cab, open cargo bed filled with glowing blue-green crystals, six huge rubber wheels, warning stripes, worn industrial frontier look, scratched paint, rivets, exposed hydraulic hoses',
    's_cruiser': f'a complete heavy frontier battle cruiser spaceship, a compact ship model: long hammer-headed steel hull with {BLUE} painted armour plates, gun turrets along the sides, big engine block at the back with orange glowing nozzles, bridge tower, worn industrial frontier look, scratched paint, rivets, exposed hydraulic hoses',
    's_fighter': f'a frontier space fighter craft that stands on landing legs: stubby {BLUE} painted steel fuselage, amber glass canopy, two swept wings with big turbine engines that tilt, missile racks, worn industrial frontier look, scratched paint, rivets, exposed hydraulic hoses',
    's_dropship': f'a complete frontier drop ship spacecraft, a compact ship model: broad boxy {BLUE} painted steel hull with a loading ramp at the front, four big round engine pods on the sides, landing legs, warning stripes, worn industrial frontier look, scratched paint, rivets, exposed hydraulic hoses',
    # what they carry
    'g_musket': 'a military percussion musket of the 1860s with a wooden stock and a fixed bayonet, seen exactly from the side, pointing to the right',
    'g_rifle': 'a bolt-action infantry rifle of 1914 with a wooden stock, seen exactly from the side, pointing to the right',
    'g_machinegun': 'a hand-held automatic rifle of 1918 with a long steel barrel, a thick ventilated barrel jacket, a big straight box magazine below and a wooden shoulder stock, no tripod, no legs, the whole weapon in view with wide empty margins on both sides, seen exactly from the side, pointing to the right',
    'g_assault': 'a modern black assault rifle with a black shoulder stock, a short scope and a curved magazine, the whole weapon from stock to muzzle in view with wide empty margins on both sides, seen exactly from the side, pointing to the right',
    'g_sniper': 'a modern long sniper rifle with a tan shoulder stock, a large scope and a folded bipod, black and tan, the whole weapon from stock to muzzle in view with wide empty margins on both sides, seen exactly from the side, pointing to the right',
    'g_launcher': 'a modern shoulder-fired rocket launcher tube in olive green with a loaded rocket tip and a grip, seen exactly from the side, pointing to the right',
    'g_plasma': 'a futuristic heavy plasma rifle in white and dark metal with glowing cyan coils, seen exactly from the side, pointing to the right',
    'g_rail': 'a futuristic very long slim rail gun rifle in black metal with a glowing cyan line along the barrel, seen exactly from the side, pointing to the right',
}
ALL = {**{k: ('man-front.png', STAND.format(v)) for k, v in MEN.items()}, **{k: ('woman-front.png', STAND.format(v)) for k, v in WOMEN.items()}, **{k: (None, BEAST.format(v)) for k, v in BEASTS.items()}, **{k: (None, THING.format(v)) for k, v in THINGS.items()}}
