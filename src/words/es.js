// Spanish. Left of the bar what the game says in English, right of it what the player reads; {} and {1} are explained in src/ui/tongue.js.
// The player is addressed as "tú", everybody together as "ustedes". The words of the campaign are in es-tale.js.
import { table } from '../ui/tongue.js';
import { TALE, SPOKEN } from './es-tale.js';
import { LINES } from '../campaign/script.js';

const HOUSE = `
## who and what: buildings
Town Center|Centro Urbano
Railway|Ferrocarril
Railway Bridge|Puente ferroviario
City Hall|Ayuntamiento
Civic Center|Centro Cívico
Colony Hub|Núcleo de la Colonia
House|Casa
Terrace House|Casa Adosada
Apartments|Apartamentos
Habitat|Hábitat
Mill|Molino
Silo|Silo
Nutrient Works|Planta de Nutrientes
Lumber Camp|Campamento Maderero
Sawmill|Aserradero
Mining Camp|Campamento Minero
Mine|Mina
Farm|Granja
Greenhouse|Invernadero
Barracks|Cuartel
Archery Range|Campo de Tiro con Arco
Shooting Range|Campo de Tiro
Stable|Establo
Motor Pool|Parque Móvil
Vehicle Bay|Hangar de Vehículos
Blacksmith|Herrería
Foundry|Fundición
Arms Factory|Fábrica de Armas
Arsenal|Arsenal
Market|Mercado
Siege Workshop|Taller de Asedio
Tank Works|Fábrica de Tanques
Machine Bay|Hangar de Máquinas
Outpost|Puesto de Avanzada
Watch Tower|Torre de Vigía
Guard Tower|Torre de Guardia
Keep|Torreón
Bombard Tower|Torre de Bombarda
Stone Wall|Muralla de Piedra
Fortified Wall|Muralla Fortificada
Concrete Wall|Muro de Hormigón
Alloy Wall|Muro de Aleación
Gate|Puerta
Palisade|Empalizada
Palisade Wall|Empalizada
Palisade Gate|Puerta de Empalizada
Monastery|Monasterio
University|Universidad
Hospital|Hospital
Dock|Muelle
Shipyard|Astillero
Space Dock|Muelle Espacial
Fish Trap|Trampa para Peces
Castle|Castillo
Fortress|Fortaleza
Command Bunker|Búnker de Mando
Citadel|Ciudadela
Wonder|Maravilla
Power Plant|Central Eléctrica
Nuclear Plant|Central Nuclear
Fusion Plant|Planta de Fusión
Airfield|Aeródromo
Launch Pad|Plataforma de Lanzamiento
Research Lab|Laboratorio
Missile Base|Base de Misiles
Radio Mast|Torre de Radio
Radar|Radar
Gun Battery|Batería de Cañones
Missile Battery|Batería de Misiles
Laser Turret|Torreta Láser
## the same houses under the three governments
Chamber of Commerce|Cámara de Comercio
Parliament|Parlamento
Corporate Headquarters|Sede Corporativa
Town Hall|Alcaldía
Civic Centre|Centro Cívico
Garden Dome|Cúpula Jardín
Workers' Hall|Casa del Trabajador
State Palace|Palacio de Estado
Directorate|Directorio
Tenement|Inquilinato
Condominium|Condominio
Living Pods|Cápsulas de Vivienda
Council Flats|Vivienda Pública
Eco Flats|Ecoviviendas
Garden Tower|Torre Jardín
Workers' Block|Bloque Obrero
Panel Block|Bloque de Paneles
Sector Block|Bloque de Sector
Department Store|Grandes Almacenes
Fulfilment Centre|Centro de Distribución
Co-op|Cooperativa
Organic Market|Mercado Orgánico
Commons|Bienes Comunes
State Shop|Tienda del Estado
Ration Store|Despacho de Raciones
Requisition Depot|Depósito de Requisa
Bank|Banco
Flagship Store|Tienda Insignia
Data Bank|Banco de Datos
Public Hospital|Hospital Público
Health Centre|Centro de Salud
Healing Garden|Jardín Curativo
House of Culture|Casa de la Cultura
Ministry of Information|Ministerio de Información
Doctrine Hall|Sala de Doctrina
Private Garrison|Guarnición Privada
Contractor Base|Base de Contratistas
Corporate Citadel|Ciudadela Corporativa
National Guard Fort|Fuerte de la Guardia Nacional
Peacekeeper Base|Base de los Cascos de Paz
Living Fortress|Fortaleza Viviente
Army Headquarters|Cuartel General
Security Command|Mando de Seguridad
War Citadel|Ciudadela de Guerra
Food Forest|Bosque Comestible
Organic Processing Plant|Planta de Procesamiento Orgánico
Harvest Hall|Casa de la Cosecha
Ration Works|Fábrica de Raciones
Fibre Works|Fábrica de Fibra
Labour Mine|Mina de Trabajo
Banker|Banquero
Influencer|Influencer
Executive|Ejecutivo
Social Worker|Trabajador Social
Inspector|Inspector
Ecologist|Ecologista
Agitator|Agitador
Political Officer|Comisario Político
Overseer|Supervisor
Free Market|Libre Mercado
Democracy|Democracia
Techno-Feudalism|Tecnofeudalismo
Social Democracy|Socialdemocracia
Welfare State|Estado de Bienestar
Green Libertarianism|Libertarismo Verde
Communism|Comunismo
Autocracy|Autocracia
Techno-Imperialism|Tecnoimperialismo
Its buildings are ships. They take off, hover and settle down somewhere else.|Sus edificios son naves. Despegan, flotan y se posan en otro sitio.
In the air they neither train, study nor shoot.|En el aire no entrenan, ni investigan, ni disparan.
Its buildings repair themselves, for nothing, a while after the last hit.|Sus edificios se reparan solos y gratis, un rato después del último golpe.
Whatever has collapsed is gone.|Lo que se derrumbó, se perdió.
Its buildings go underground. Behind the blast doors nukes and attacks do them little harm.|Sus edificios se meten bajo tierra. Tras las puertas blindadas, las bombas nucleares y los ataques les hacen poco daño.
Nobody works, trains or shoots behind closed doors.|A puerta cerrada nadie trabaja, ni entrena, ni dispara.
Contract Nuke|Bomba por Contrato
Treaty Nuke|Bomba por Tratado
State Nuke|Bomba del Estado
The biggest circle and the most damage. Costs more with every one you order|El círculo más grande y el mayor daño. Cada una que encargas cuesta más
Leaves no poison behind, but has to be announced forty seconds before|No deja veneno, pero hay que anunciarla cuarenta segundos antes
Cheap and quickly built. Does not always land where you aimed|Barata y rápida de construir. No siempre cae donde apuntaste
## people
Villager|Aldeano
Worker|Obrero
Engineer|Ingeniero
Colonist|Colono
Militia|Milicia
Man-at-Arms|Hombre de Armas
Long Swordsman|Espadachín de Mandoble
Champion|Campeón
Spearman|Lancero
Pikeman|Piquero
Halberdier|Alabardero
Archer|Arquero
Crossbowman|Ballestero
Arbalester|Ballestero de Acero
Skirmisher|Hostigador
Elite Skirmisher|Hostigador de Élite
Cavalry Archer|Arquero a Caballo
Heavy Cavalry Archer|Arquero a Caballo Pesado
Hand Cannoneer|Arcabucero
Scout Cavalry|Explorador a Caballo
Light Cavalry|Caballería Ligera
Hussar|Húsar
Knight|Caballero
Cavalier|Gran Caballero
Paladin|Paladín
Battle Elephant|Elefante de Guerra
Elite Battle Elephant|Elefante de Guerra de Élite
Camel Rider|Jinete de Camello
Heavy Camel Rider|Jinete de Camello Pesado
Scorpion|Escorpión
Heavy Scorpion|Escorpión Pesado
Battering Ram|Ariete
Capped Ram|Ariete Reforzado
Siege Ram|Ariete de Asedio
Mangonel|Mangonel
Onager|Onagro
Bombard Cannon|Bombarda
Trebuchet|Trabuquete
Petard|Petardero
Fire Wagon|Carro de Fuego
Monk|Monje
Trade Cart|Carreta de Comercio
King|Rey
Fishing Ship|Barco Pesquero
Transport Ship|Barco de Transporte
Trade Cog|Coca Mercante
Galley|Galera
War Galley|Galera de Guerra
Galleon|Galeón
Fire Galley|Galera Incendiaria
Fire Ship|Brulote
Fast Fire Ship|Brulote Rápido
Demolition Raft|Balsa Explosiva
Demolition Ship|Barco Explosivo
Heavy Demolition Ship|Barco Explosivo Pesado
Cannon Galleon|Galeón Artillero
King Alfred|Rey Alfredo
King Albert|Rey Alberto
Guthrum|Guthrum
Blas de Lezo|Blas de Lezo
Henry Dunant|Henry Dunant
Karel Cogge|Karel Cogge
Stanislav Petrov|Stanislav Petrov
The Captain|El Capitán
Sheep|Oveja
Deer|Ciervo
Wild Boar|Jabalí
Line Infantry|Infantería de Línea
Rifleman|Fusilero
Assault Soldier|Soldado de Asalto
Star Marine|Marine Estelar
Grenadier|Granadero
Machine Gunner|Ametrallador
Rocket Soldier|Soldado con Cohetes
Furnace Trooper|Soldado Lanzallamas
Rifles|Cazadores
Marksman|Tirador
Sniper|Francotirador
Rail Gunner|Tirador de Riel
Dragoon|Dragón
Cuirassier|Coracero
Motorcycle|Motocicleta
Jeep|Jeep
Hover Bike|Moto Flotante
Tank|Tanque
Battle Tank|Tanque de Batalla
Siege Tank|Tanque de Asedio
Armoured Car|Carro Blindado
Fighting Vehicle|Vehículo de Combate
Walker|Caminante
Field Gun|Cañón de Campaña
Howitzer|Obús
Rocket Artillery|Artillería de Cohetes
Pulse Cannon|Cañón de Pulsos
Biplane|Biplano
Helicopter|Helicóptero
Star Fighter|Caza Estelar
Ironclad|Acorazado de Vapor
Dreadnought|Acorazado
Missile Frigate|Fragata de Misiles
Star Cruiser|Crucero Estelar
Chaplain|Capellán
Medic|Médico
Field Doctor|Doctor de Campaña
Lorry|Camión
Cargo Hauler|Carguero Terrestre
Steamer|Barco de Vapor
Landing Craft|Lancha de Desembarco
Dropship|Nave de Descenso
Trawler|Arrastrero
Freighter|Carguero
Relic|Reliquia
Elite {}|{1} de Élite
Elite|Élite
## ages and peoples
Age of Camps|Edad de los Campamentos
Age of Villages|Edad de las Aldeas
Age of Towns|Edad de las Villas
Age of Crowns|Edad de las Coronas
Steam Age|Edad del Vapor
Industrial Age|Edad Industrial
Modern Age|Edad Moderna
Space Age|Edad Espacial
Spring|Primavera
Summer|Verano
Autumn|Otoño
Late summer|Fin del verano
Cool season|Temporada fresca
Winter|Invierno
Aldermark|Aldermark
River farmers behind good dykes|Campesinos de río detrás de buenos diques
Farms give a tenth more|Las granjas dan una décima parte más
Houses hold two more|En las casas caben dos más
Dykeguard|Guardia del Dique
A wall of a man behind a door-sized shield|Un hombre como un muro, con un escudo como una puerta
Dyke Rights|Fuero de los Diques
Farms last half as long again, and spearmen hit harder|Las granjas duran la mitad más y los lanceros pegan más fuerte
Korrund|Korrund
Masons of the high passes|Canteros de los altos pasos
Stone comes in a quarter faster|La piedra entra una cuarta parte más rápido
Buildings are a sixth sturdier|Los edificios son una sexta parte más resistentes
Stonebreaker|Rompepiedras
Swings a mason's maul at gates and shields|Golpea puertas y escudos con un mazo de cantero
Deep Footings|Cimientos Profundos
Towers and castles are a quarter sturdier and hit harder|Torres y castillos son una cuarta parte más resistentes y pegan más fuerte
Vessany|Vessany
Counting-houses and white harbours|Casas de cuentas y puertos blancos
The market keeps a smaller share|El mercado se queda con una parte menor
Gold comes in a fifth faster|El oro entra una quinta parte más rápido
Harbour Bolt|Ballestero del Puerto
A paid crossbow: slow, and very hard|Una ballesta a sueldo: lenta y muy dura
Sworn Contracts|Contratos Jurados
Harbour bolts shoot faster, and ships are a fifth sturdier|Los ballesteros del puerto disparan más rápido y los barcos resisten una quinta parte más
Oyuun|Oyuun
Riders of the open grass|Jinetes de la pradera abierta
Cavalry is a tenth faster|La caballería es una décima parte más rápida
Stables cost half|Los establos cuestan la mitad
Reed Bow|Arco de Caña
Shoots from the saddle and is gone|Dispara desde la silla y desaparece
Spare Horses|Caballos de Relevo
Everybody in the saddle can take much more|Todos los que van a caballo aguantan mucho más
Hallin|Hallin
People of the long winter|Gente del largo invierno
Infantry is a twelfth faster, and never freezes|La infantería es una doceava parte más rápida y nunca se congela
Wood comes in a tenth faster|La madera entra una décima parte más rápido
Ice Walker|Caminante del Hielo
Fast on foot, and faster on a frozen river|Rápido a pie, y más rápido sobre un río helado
Winter Blood|Sangre de Invierno
Infantry and ships are a sixth tougher|La infantería y los barcos son una sexta parte más duros
Tirrash|Tirrash
Brick towns and patient engineers|Pueblos de ladrillo e ingenieros pacientes
Engines cost a fifth less|Las máquinas cuestan una quinta parte menos
Towers shoot further|Las torres disparan más lejos
Hail Cart|Carro de Granizo
Many small bolts instead of one large one|Muchos virotes pequeños en vez de uno grande
Counterweights|Contrapesos
Mangonels and trebuchets throw further and harder|Mangoneles y trabuquetes lanzan más lejos y más fuerte
Sarevo|Sarevo
Forest lords with deep stables|Señores del bosque con grandes establos
Knights are an eighth tougher|Los caballeros son una octava parte más duros
Lumber camps cost half|Los campamentos madereros cuestan la mitad
Boar Knight|Caballero del Jabalí
Comes out of the trees and does not stop|Sale de entre los árboles y no se detiene
Boar Feasts|Banquetes de Jabalí
Knights hit harder and hold more against arrows|Los caballeros pegan más fuerte y aguantan mejor las flechas
Ombari|Ombari
Gold-cloth kings of the warm shore|Reyes de telas doradas de la costa cálida
Villagers are trained a sixth faster|Los aldeanos se entrenan una sexta parte más rápido
Infantry costs a tenth less|La infantería cuesta una décima parte menos
Sun Spear|Lanza del Sol
Throws first, then closes|Primero lanza, luego se acerca
Cloth of Gold|Tela de Oro
Camels and sun spears are a fifth tougher, and trade carts faster|Camellos y lanzas del sol son una quinta parte más duros, y las carretas más rápidas
Quenlow|Quenlow
Yeomen, hedges and good yew|Labradores, setos y buen tejo
Archers reach half a tile further|Los arqueros alcanzan media casilla más
Archery ranges cost half|Los campos de tiro con arco cuestan la mitad
Hedge Archer|Arquero del Seto
Outshoots everybody who has to walk up to it|Dispara más lejos que cualquiera que tenga que acercársele
Butt Sundays|Domingos de Tiro
Archers shoot a tenth faster and further|Los arqueros disparan una décima parte más rápido y más lejos
Meshet|Meshet
Scholars of the dry hills|Sabios de las colinas secas
Studies take a quarter less time|Las investigaciones tardan una cuarta parte menos
New charters cost a tenth less|Las nuevas edades cuestan una décima parte menos
Star Wagon|Carro de las Estrellas
Heals everybody around it|Cura a todos los que están a su alrededor
House of Stars|Casa de las Estrellas
Camels hit harder, monks are heard further, cannons shoot faster|Los camellos pegan más fuerte, a los monjes se les oye más lejos y los cañones disparan más rápido
Jorvane|Jorvane
Sworn companies and loud halls|Compañías juradas y salones ruidosos
Infantry is a tenth tougher|La infantería es una décima parte más dura
Troops are trained a tenth faster|Las tropas se entrenan una décima parte más rápido
Oathsworn|Juramentado
Hits harder the more it is hurt|Pega más fuerte cuanto más herido está
Oath Rings|Anillos del Juramento
Infantry strikes an eighth faster|La infantería golpea una octava parte más rápido
Lindrel|Lindrel
Shepherd clans of the wind|Clanes de pastores del viento
Villagers carry three more|Los aldeanos cargan tres más
Buildings go up a fifth faster|Los edificios se levantan una quinta parte más rápido
Wind Lance|Lanza del Viento
One long charge, then away|Una larga carga, y adiós
Shared Herds|Rebaños Comunes
Light cavalry and wind lances hit harder and shrug off arrows|La caballería ligera y las lanzas del viento pegan más fuerte y aguantan las flechas
`;

const STUDIES = `
## studies
New Charter|Nueva Edad
Padded Jackets|Chaquetas Acolchadas
Villagers live longer when raiders come|Los aldeanos sobreviven más cuando hay incursiones
Satchels|Alforjas
Villagers carry more and walk faster|Los aldeanos cargan más y caminan más rápido
Pack Frames|Armazones de Carga
Villagers carry much more and walk faster still|Los aldeanos cargan mucho más y caminan aún más rápido
Night Watch|Guardia Nocturna
Buildings see further|Los edificios ven más lejos
Beat Riders|Ronda a Caballo
Buildings see further still|Los edificios ven aún más lejos
Ox Teams|Yuntas de Bueyes
Farms give more before they must be sown again|Las granjas dan más antes de volver a sembrarlas
Three Fields|Tres Campos
Farms give much more, and faster|Las granjas dan mucho más, y más rápido
Marl and Clover|Marga y Trébol
The best soil there is. In a harsh winter farms give more too|La mejor tierra que hay. Las granjas dan más también en inviernos duros
Two-Man Saws|Sierras de Dos Hombres
Wood comes in faster|La madera entra más rápido
Log Sledges|Trineos de Troncos
Wood comes in faster still|La madera entra aún más rápido
Timber Gangs|Cuadrillas de Leñadores
Nobody fells a wood sooner|Nadie tala un bosque antes
Washing Pans|Bateas
Gold comes in faster|El oro entra más rápido
Timbered Shafts|Pozos Entibados
Gold comes in faster still|El oro entra aún más rápido
Steel Picks|Picos de Acero
Stone comes in faster|La piedra entra más rápido
Windlass|Torno
Stone comes in faster still|La piedra entra aún más rápido
Whetted Edges|Filos Amolados
Hand weapons hit harder|Las armas de mano pegan más fuerte
Folded Steel|Acero Plegado
Hand weapons hit harder still|Las armas de mano pegan aún más fuerte
Crucible Steel|Acero de Crisol
The best blades of the time|Las mejores hojas de la época
Ring Shirts|Camisas de Anillos
Infantry is better protected|La infantería va mejor protegida
Riveted Mail|Malla Remachada
Infantry is better protected still|La infantería va aún mejor protegida
Full Harness|Armadura Completa
Infantry in the best armour there is|Infantería con la mejor armadura que hay
Horse Quilts|Gualdrapas Acolchadas
Cavalry is better protected|La caballería va mejor protegida
Horse Mail|Malla para Caballos
Cavalry is better protected still|La caballería va aún mejor protegida
Horse Harness|Armadura Ecuestre
Horse and rider under steel|Caballo y jinete bajo el acero
Stuffed Coats|Jubones Rellenos
Archers are better protected|Los arqueros van mejor protegidos
Boiled Leather|Cuero Cocido
Archers are better protected still|Los arqueros van aún mejor protegidos
Studded Brigandines|Brigantinas Tachonadas
The lightest good armour there is|La mejor armadura ligera que hay
Goose Feathers|Plumas de Ganso
Arrows fly further and hit harder, from walls and ships too|Las flechas vuelan más lejos y pegan más fuerte, también desde muros y barcos
Needle Points|Puntas de Aguja
Arrows fly further and hit harder still|Las flechas vuelan aún más lejos y pegan aún más fuerte
Arm Guards|Protectores de Brazo
The last and longest shots|Los tiros más largos de todos
Every militiaman becomes a man-at-arms|Cada miliciano se convierte en hombre de armas
Every man-at-arms becomes a long swordsman|Cada hombre de armas se convierte en espadachín de mandoble
Every long swordsman becomes a champion|Cada espadachín de mandoble se convierte en campeón
Every spearman becomes a pikeman|Cada lancero se convierte en piquero
Every pikeman becomes a halberdier|Cada piquero se convierte en alabardero
Supply Wagons|Carros de Suministros
Swordsmen cost a fifth less|Los espadachines cuestan una quinta parte menos
Pitch Torches|Antorchas de Brea
Infantry does more harm to buildings|La infantería daña más los edificios
Marching Boots|Botas de Marcha
Infantry walks faster|La infantería camina más rápido
Pathfinders|Rastreadores
Infantry sees further|La infantería ve más lejos
Every archer becomes a crossbowman|Cada arquero se convierte en ballestero
Every crossbowman becomes an arbalester|Cada ballestero recibe una ballesta de acero
Every skirmisher is better at it|Todos los hostigadores mejoran en lo suyo
Every cavalry archer rides in armour|Todos los arqueros a caballo llevan armadura
Quick Draw|Tiro Rápido
Archers shoot faster|Los arqueros disparan más rápido
Every scout becomes light cavalry|Cada explorador se convierte en caballería ligera
Every light rider becomes a hussar|Cada jinete ligero se convierte en húsar
Every knight becomes a cavalier|Cada caballero se convierte en gran caballero
Every cavalier becomes a paladin|Cada gran caballero se convierte en paladín
Every camel rider is harder to stop|Los jinetes de camello son más difíciles de parar
Every battle elephant is bigger and harder|Los elefantes de guerra son más grandes y más duros
Parting Shots|Tiros de Despedida
Cavalry archers are harder to hit and hit harder|Los arqueros a caballo son más difíciles de herir y pegan más fuerte
Studbook|Libro de Sementales
Everybody in the saddle can take more|Todos los que van a caballo aguantan más
Iron Shoes|Herraduras de Hierro
Everybody in the saddle is faster|Todos los que van a caballo son más rápidos
Every ram gets an iron head|Cada ariete recibe una cabeza de hierro
Every ram is bigger and holds more people|Los arietes son más grandes y llevan más gente
Mangonels throw further and can fell trees|Los mangoneles lanzan más lejos y pueden derribar árboles
Siege Onager|Onagro de Asedio
Every onager throws more and further|Los onagros lanzan más, y más lejos
Every scorpion shoots heavier bolts|Los escorpiones disparan virotes más pesados
Greased Axles|Ejes Engrasados
Trade carts and cogs are faster|Las carretas y cocas mercantes son más rápidas
Fair Coins|Moneda Justa
Less is lost when you send goods to a friend|Se pierde menos cuando envías bienes a un amigo
Letters of Credit|Cartas de Crédito
Nothing is lost when you send goods to a friend|No se pierde nada cuando envías bienes a un amigo
Guild Seals|Sellos del Gremio
Buying and selling cost less|Comprar y vender cuesta menos
Every galley becomes a war galley|Cada galera se convierte en galera de guerra
Every war galley becomes a galleon|Cada galera de guerra se convierte en galeón
Every fire galley becomes a fire ship|Cada galera incendiaria se convierte en brulote
Every raft becomes a demolition ship|Cada balsa se convierte en barco explosivo
They take half a fleet with them|Se llevan media flota por delante
Master Shipwrights|Maestros de Ribera
Every ship costs a fifth less|Los barcos cuestan una quinta parte menos
Every fire ship burns hotter and sails faster|Los brulotes arden más y navegan más rápido
Drift Nets|Redes de Deriva
More fish in less time|Más peces en menos tiempo
Double Planking|Doble Tablazón
Ships are sturdier|Los barcos son más resistentes
Dry Slips|Gradas Secas
Ships are faster, and a transport holds more|Los barcos son más rápidos y en un transporte cabe más gente
Pilgrim Sandals|Sandalias de Peregrino
Monks walk faster|Los monjes caminan más rápido
Physic Garden|Jardín de Hierbas
Monks live longer|Los monjes viven más
Open Doors|Puertas Abiertas
Monks can win over engines and buildings|Los monjes pueden convertir máquinas y edificios
Second Vows|Segundos Votos
Monks can win over other monks|Los monjes pueden convertir a otros monjes
No Way Back|Sin Vuelta Atrás
Your people would rather die than change sides|Tu gente prefiere morir antes que cambiar de bando
Infirmary|Enfermería
Everybody inside a building heals three times as fast|Quien está dentro de un edificio se cura tres veces más rápido
Painted Psalter|Salterio Iluminado
Monks are ready to preach again sooner|Los monjes vuelven a predicar antes
High Pulpits|Púlpitos Altos
Monks are heard from further away|A los monjes se les oye desde más lejos
One Creed|Un Solo Credo
Your people are much harder to win over|Tu gente es mucho más difícil de convertir
Leading the Mark|Adelantar el Tiro
Arrows no longer miss those who run|Las flechas ya no fallan contra quien corre
Lime Mortar|Mortero de Cal
Buildings are sturdier|Los edificios son más resistentes
Buttresses|Contrafuertes
Buildings are sturdier still|Los edificios son aún más resistentes
Stone walls and gates hold much longer|Las murallas de piedra y las puertas aguantan mucho más
Every watch tower becomes a guard tower|Cada torre de vigía se convierte en torre de guardia
Every guard tower becomes a keep|Cada torre de guardia se convierte en torreón
Arrow Loops|Saeteras
More of those inside can shoot|Pueden disparar más de los que están dentro
Glowing Shot|Balas Candentes
Towers and castles set ships on fire|Torres y castillos incendian los barcos
Gun Towers|Torres de Cañón
Opens the bombard tower|Permite construir la torre de bombarda
Pitch Holes|Buhederas de Brea
Towers and castles reach those who stand at their foot|Torres y castillos alcanzan a quien está a sus pies
Treadwheel Crane|Grúa de Noria
Everything is built faster|Todo se construye más rápido
Geared Winches|Cabrestantes de Engranaje
Engines reach further and break buildings sooner|Las máquinas llegan más lejos y rompen antes los edificios
Black Powder|Pólvora
Opens cannons and guns, and arrows burn|Permite cañones y armas de fuego, y las flechas arden
The troops of your realm become its best|Las tropas propias de tu reino se vuelven las mejores
Lore|Saber Propio
What only your realm knows|Lo que solo sabe tu reino
Timber Hoards|Cadalsos de Madera
Castles are sturdier|Los castillos son más resistentes
Sappers|Zapadores
Villagers tear down buildings|Los aldeanos derriban edificios
Muster Rolls|Listas de Leva
Troops are trained a third faster|Las tropas se entrenan un tercio más rápido
Every line soldier becomes a rifleman, who shoots faster and further|Cada soldado de línea se convierte en fusilero, que dispara más rápido y más lejos
Every rifleman becomes an assault soldier, who shoots in bursts|Cada fusilero se convierte en soldado de asalto, que dispara a ráfagas
Every assault soldier becomes a star marine in powered armour|Cada soldado de asalto se convierte en marine estelar con armadura motorizada
Every grenadier becomes a machine gunner|Cada granadero se convierte en ametrallador
Every machine gunner becomes a rocket soldier: the answer to tanks|Cada ametrallador se convierte en soldado con cohetes: la respuesta a los tanques
Every rocket soldier becomes a furnace trooper|Cada soldado con cohetes se convierte en lanzallamas
Every rifles company becomes marksmen|Cada compañía de cazadores se convierte en tiradores
Every marksman becomes a sniper|Cada tirador se convierte en francotirador
Every sniper becomes a rail gunner|Cada francotirador se convierte en tirador de riel
Every motorcycle becomes a jeep|Cada motocicleta se convierte en jeep
Every jeep becomes a hover bike|Cada jeep se convierte en moto flotante
Every tank becomes a battle tank, faster and harder|Cada tanque se convierte en tanque de batalla, más rápido y más duro
Every battle tank becomes a siege tank with a longer reach|Cada tanque de batalla se convierte en tanque de asedio, con más alcance
Every armoured car becomes a fighting vehicle|Cada carro blindado se convierte en vehículo de combate
Every fighting vehicle becomes a walker|Cada vehículo de combate se convierte en caminante
Every field gun becomes a howitzer|Cada cañón de campaña se convierte en obús
Every howitzer becomes rocket artillery|Cada obús se convierte en artillería de cohetes
Every rocket battery becomes a pulse cannon|Cada batería de cohetes se convierte en cañón de pulsos
Every biplane becomes a helicopter with rockets|Cada biplano se convierte en helicóptero con cohetes
Every helicopter becomes a star fighter|Cada helicóptero se convierte en caza estelar
Submarine|Submarino
Nuclear Submarine|Submarino nuclear
Bomber|Bombardero
Ghost Bomber|Bombardero fantasma
Every bomber becomes a ghost bomber: faster, harder to bring down, and with a third bomb|Cada bombardero se convierte en bombardero fantasma: más rápido, más difícil de derribar y con una tercera bomba
Every submarine becomes a nuclear submarine: faster, harder to hear, and with room for six small nukes, which are loaded at the dock|Cada submarino se convierte en submarino nuclear: más rápido, más difícil de oír y con lugar para seis bombas nucleares pequeñas, que se cargan en el muelle
Every ironclad becomes a dreadnought|Cada acorazado de vapor se convierte en acorazado moderno
Every dreadnought becomes a missile frigate|Cada acorazado se convierte en fragata de misiles
Every missile frigate becomes a star cruiser|Cada fragata de misiles se convierte en crucero estelar
Paved Roads|Caminos Pavimentados
Radio|Radio
Buildings see much further|Los edificios ven mucho más lejos
Fertilizer|Fertilizante
Farms give more, and longer|Las granjas dan más, y durante más tiempo
Tractors|Tractores
Farms give much more|Las granjas dan mucho más
Drip Irrigation|Riego por Goteo
Not a drop is lost|No se pierde ni una gota
Hydroponics|Hidroponía
Food grows in every season, without soil|La comida crece en toda estación, sin tierra
Steam Saws|Sierras de Vapor
Chain Saws|Motosierras
Tree Harvesters|Cosechadoras de Árboles
One machine, one tree, one minute|Una máquina, un árbol, un minuto
Grown Timber|Madera Cultivada
Wood that grows in planks|Madera que crece en tablas
Dynamite|Dinamita
Gold and stone come in faster|El oro y la piedra entran más rápido
Power Drills|Taladros Mecánicos
Gold and stone come in faster still|El oro y la piedra entran aún más rápido
Excavators|Excavadoras
Whole hills are carried away|Se llevan colinas enteras
Deep Core Mining|Minería Profunda
The richest veins lie deepest|Las vetas más ricas están en lo más hondo
Smokeless Powder|Pólvora sin Humo
Guns hit harder|Las armas de fuego pegan más fuerte
Steel Cores|Núcleos de Acero
Guns hit harder still|Las armas de fuego pegan aún más fuerte
Smart Rounds|Munición Inteligente
Bullets that know where they are going|Balas que saben adónde van
Charged Coils|Bobinas Cargadas
No powder at all, only speed|Nada de pólvora, solo velocidad
Greatcoats|Capotes
Soldiers are better protected|Los soldados van mejor protegidos
Steel Helmets|Cascos de Acero
Soldiers are better protected still|Los soldados van aún mejor protegidos
Ceramic Plates|Placas de Cerámica
Plates that stop a rifle|Placas que detienen un fusil
Powered Suits|Trajes Motorizados
Armour that carries itself|Una armadura que se carga sola
Rolled Armour|Blindaje Laminado
Vehicles, ships and aircraft are better protected|Vehículos, barcos y aviones van mejor protegidos
Composite Armour|Blindaje Compuesto
Vehicles, ships and aircraft are better protected still|Vehículos, barcos y aviones van aún mejor protegidos
Ablative Armour|Blindaje Ablativo
It burns away, and the crew does not|Se quema él, y no la tripulación
Tinned Rations|Raciones Enlatadas
Soldiers walk faster|Los soldados caminan más rápido
Telescopic Sights|Miras Telescópicas
Guns on foot reach further|Las armas de infantería llegan más lejos
Stronger Engines|Motores Más Potentes
Vehicles are faster|Los vehículos son más rápidos
Timed Fuses|Espoletas de Tiempo
Shells burst wider|Los proyectiles estallan con más radio
Afterburners|Posquemadores
Aircraft are faster|Los aviones son más rápidos
Air Targeting|Puntería Aérea
Aircraft hit harder and from further away|Los aviones pegan más fuerte y desde más lejos
Screw Propellers|Hélices
Every ship is faster|Todos los barcos son más rápidos
Sonar|Sonar
Trawlers find more fish, warships see further and hear submarines from far away|Los arrastreros encuentran más peces, y los buques de guerra ven más lejos y oyen los submarinos desde muy lejos
Concrete|Hormigón
Buildings are much sturdier|Los edificios son mucho más resistentes
Steel Frames|Armazones de Acero
Buildings are sturdier, and go up faster|Los edificios son más resistentes y se levantan más rápido
Memory Alloys|Aleaciones con Memoria
Walls that remember their shape|Muros que recuerdan su forma
Every bombard tower becomes a gun battery that shoots faster|Cada torre de bombarda se convierte en batería de cañones, que dispara más rápido
Every gun battery becomes a missile battery that reaches further|Cada batería de cañones se convierte en batería de misiles, que llega más lejos
Every missile battery becomes a laser turret|Cada batería de misiles se convierte en torreta láser
Walls and gates hold much longer|Muros y puertas aguantan mucho más
Walls and gates hold longer still|Muros y puertas aguantan aún más
Stock Exchange|Bolsa de Valores
Buying and selling cost almost nothing|Comprar y vender casi no cuesta nada
World Network|Red Mundial
Trade brings half as much again|El comercio rinde la mitad más
Field Surgery|Cirugía de Campaña
Medics heal twice as fast|Los médicos curan el doble de rápido
Antibiotics|Antibióticos
Medics heal faster still, and soldiers get up again|Los médicos curan aún más rápido, y los soldados vuelven a levantarse
Steam Power|Fuerza de Vapor
Everything is built and trained faster|Todo se construye y se entrena más rápido
Electric Light|Luz Eléctrica
People study and work after dark|La gente estudia y trabaja también de noche
Atomic Power|Energía Atómica
All work goes faster|Todo el trabajo va más rápido
Fusion|Fusión
As much power as anybody could want|Toda la energía que uno pueda desear
Computers|Computadoras
Satellites|Satélites
You see the whole land|Ves todo el terreno
Work Robots|Robots de Trabajo
Villagers carry far more and are trained faster|Los aldeanos cargan muchísimo más y se entrenan más rápido
Force Shields|Escudos de Fuerza
Troops that are not being shot at mend themselves|Las tropas a las que nadie dispara se recuperan solas
Repair Nanites|Nanitos Reparadores
Buildings mend themselves|Los edificios se reparan solos
`;

const PAGES = `
## the front page and the table
Loading|Cargando
Gentle|Tranquilo
Steady|Normal
Fierce|Feroz
Beginner|Principiante
Ruthless|Implacable
How well they play|Qué tan bien juegan
What kind of player they are|Qué clase de jugador son
All computer players like this|Todos los de la computadora así
{}: how they play|{1}: cómo juega
By chance|Al azar
You find out when you meet them.|Lo descubres cuando te los encuentras.
Commander|Comandante
Raider|Saqueador
Builder|Constructor
Merchant|Mercader
Scholar|Erudito
Avenger|Vengador
For whoever plays for the first time.|Para quien juega por primera vez.
Never has many more soldiers than you, is never an age ahead for long, comes late and with few, and goes home again.|Nunca tiene muchos más soldados que tú, nunca te lleva una edad de ventaja por mucho tiempo, llega tarde y con pocos, y se vuelve a casa.
Slow, with few people.|Lento y con poca gente.
The first soldiers come after ten minutes or so.|Los primeros soldados llegan más o menos a los diez minutos.
Builds up in good order and comes in waves that grow.|Crece en buen orden y ataca en oleadas cada vez más grandes.
Strikes where it hurts, and knows when to turn back.|Golpea donde duele y sabe cuándo retirarse.
No free goods: it only plays better.|Sin recursos regalados: solo juega mejor.
Many workers, no idle moment, and big armies.|Muchos trabajadores, ni un momento ocioso y ejércitos grandes.
A bit of everything, and marches in good order.|Un poco de todo, y marcha en buen orden.
Comes early and often, with few and on horseback.|Llega temprano y seguido, con pocos y a caballo.
Goes for fields and workers, and is gone again.|Va por los campos y los trabajadores, y desaparece otra vez.
Sits behind towers and castles, comes late with many, and dreams of a Wonder.|Se queda detrás de torres y castillos, llega tarde con muchos y sueña con una Maravilla.
Gold first: an early market, and more workers than anybody.|Primero el oro: un mercado temprano y más trabajadores que nadie.
The army comes later, and it is well paid.|El ejército llega después, y está bien pagado.
Always first in the next age, with few soldiers to show for it at the start.|Siempre llega primero a la siguiente edad, aunque al principio con pocos soldados.
In no hurry, until somebody hurts them.|Sin prisa, hasta que alguien le hace daño.
Then only that one counts.|Entonces solo cuenta ese.
Small|Pequeño
Medium|Mediano
Large|Grande
Huge|Enorme
Giant|Gigante
Blue Lagoon|Laguna Azul
A ring of palms and white sand round a still blue lagoon. Ships come in where the mangroves stand.|Un anillo de palmeras y arena blanca alrededor de una tranquila laguna azul. Los barcos entran por donde crecen los manglares.
Fire Mountain|Montaña de Fuego
A great mountain on a green island. The gold lies round its mouth, and four ways lead up.|Una gran montaña en una isla verde. El oro está alrededor de su boca, y cuatro caminos llevan arriba.
Tower Bay|Bahía de las Torres
Towers of rock with woods on their heads stand in a warm bay. Hard to cross, easy to hide in.|Torres de roca coronadas de bosque se alzan en una bahía cálida. Difícil de cruzar, fácil para esconderse.
The Mangroves|Los Manglares
River arms wind through a hot green coast. Ships reach nearly everywhere, soldiers get wet feet.|Brazos de río serpentean por una costa verde y calurosa. Los barcos llegan a casi todas partes; los soldados se mojan los pies.
Raise|Subir
The longer you hold, the higher the ground|Cuanto más mantienes, más sube el suelo
Lower|Bajar
The longer you hold, the lower the ground|Cuanto más mantienes, más baja el suelo
Everything comes to the height where you begin|Todo queda a la altura donde empiezas
Smooth|Suavizar
Makes steep ground gentle, also cliffs|Suaviza las pendientes, también los acantilados
Very deep|Muy profundo
For oceans and gorges; ships cross it, submarines dive in it, it never freezes|Para océanos y gargantas; los barcos lo cruzan, los submarinos se sumergen y nunca se hiela
Tropical|Tropical
Water and marsh always lie low|El agua y las marismas siempre quedan abajo
Square brush|Pincel cuadrado
Round brush|Pincel redondo
How high|Qué altura
This device is full|Este dispositivo está lleno
The land is here until you close the page, but there was no room to keep it. Throw away a land you no longer need, or save this one as a file.|El mapa sigue aquí hasta que cierres la página, pero no hubo espacio para guardarlo. Borra un mapa que ya no necesites o guarda este como archivo.
The game loads once more with the new pictures. Your land comes back as it is.|El juego se carga otra vez con las nuevas imágenes. Tu mapa vuelve tal como está.
Sister Mirel|Sor Mirel
Old Castor|El viejo Castor
Captain Rusk|El capitán Rusk
Widow Hale|La viuda Hale
Tomas Longstride|Tomás Zancadas
Mother Ilse|Madre Ilse
Quill the Clerk|Quill el Escribano
Berrin Ash|Berrin Ash
Dame Orsola|Doña Órsola
Little Gregor|El pequeño Gregor
Marshal Finch|El mariscal Finch
Vey the Quiet|Vey el Callado
Lady Ansa|Doña Ansa
Brother Tolk|Fray Tolk
Iron Petra|Petra de Hierro
Build a realm. Keep the fires lit. Mind the winter.|Levanta un reino. Mantén el fuego encendido. Cuidado con el invierno.
Campaign|Campaña
Play alone|Jugar solo
Play with friends|Jugar con amigos
Make a land|Crear un terreno
How to play|Cómo se juega
Settings|Ajustes
Language|Idioma
Choose your realm|Elige tu reino
Begin|Empezar
Side {}|Bando {1}
Side|Bando
{} (you)|{1} (tú)
{} (away)|{1} (ausente)
(you)|(tú)
(away)|(ausente)
Host|Anfitrión
Player|Jugador
Remove|Quitar
Your own land|Tu propio terreno
Add an opponent to begin.|Agrega un rival para empezar.
Everybody is on the same side: change a side.|Todos están en el mismo bando: cambia alguno.
This land has room for {}.|En este terreno caben {1}.
Your own land, for {} players|Tu propio terreno, para {1} jugadores
{} players|{1} jugadores
Each alone|Cada uno solo
2 sides|2 bandos
4 sides|4 bandos
Another land|Otro terreno
Players|Jugadores
Add a computer player|Agregar jugador de la computadora
Kind of game|Tipo de partida
Begin in the|Empezar en la
End with the|Terminar con la
People for each realm|Población por reino
As the game has it|Según la partida
Mild|Suave
No winter|Sin invierno
Extremely mild|Extremadamente suave
This land has none|Esta tierra no tiene
No winter here: it never snows.|Aquí no hay invierno: nunca nieva.
Harsh|Duro
Codes for trying things out|Códigos para probar cosas
Allowed|Permitidos
Off|Apagado
The land|El terreno
Back|Atrás
By itself ({})|Automática ({1})
By itself|Automática
simplest|mínima
Simplest|Mínima
lightest|muy ligera
Lightest|Muy ligera
light|ligera
fine|fina
richest|máxima
Light|Ligera
Fine|Fina
Richest|Máxima
From the next visit on.|A partir de la próxima visita.
Takes effect when the page is loaded again.|Se aplica al volver a cargar la página.
Load again|Volver a cargar
That did not work|Eso no funcionó
Your name|Tu nombre
Music|Música
Sounds|Sonidos
Friends’ voices|Voces de los amigos
Storyteller|Narrador
Microphone|Micrófono
Always open|Siempre abierto
Hold to talk|Mantener para hablar
AI|IA
AFK|AFK
AFK (AI)|AFK (IA)
Go AFK|Ausentarme (AFK)
A computer plays for me|La computadora juega por mí
Everything stands still|Todo se queda quieto
The others see it beside your name. A button at the top of the screen brings you back whenever you like.|Los demás lo ven junto a tu nombre. Un botón en la parte de arriba te trae de vuelta cuando quieras.
It gathers, builds and defends. Your allies are not left alone.|Recolecta, construye y defiende. Tus aliados no se quedan solos.
Nobody gives orders. Your people go on with what they are doing, and defend themselves.|Nadie da órdenes. Tu gente sigue con lo que está haciendo y se defiende.
You are AFK.|Estás ausente (AFK).
A computer plays for you.|La computadora juega por ti.
Your realm stands still.|Tu reino está quieto.
I am back|Ya volví
{} is AFK: a computer plays for them|{1} está AFK: la computadora juega en su lugar
{} is AFK: their realm stands still|{1} está AFK: su reino queda quieto
Welcome back. Your realm stood still for {} minutes.|Qué bueno que volviste. Tu reino estuvo quieto {1} minutos.
Welcome back. Your realm stood still for a moment.|Qué bueno que volviste. Tu reino estuvo quieto un momento.
If my connection breaks|Si se corta mi conexión
Leave (your realm stands still)|Salir (tu reino queda quieto)
Leave, my realm stands still|Salir, mi reino queda quieto
Your realm can stand still until you come back: the first page has a button for that. Or you resign, and your realm is gone.|Tu reino puede quedarse quieto hasta que vuelvas: la primera página tiene un botón para eso. O te rindes, y tu reino desaparece.
Graphics|Gráficos
Miniature look|Aspecto de maqueta
Names over buildings|Nombres sobre los edificios
Mouse at the edge moves the view|El ratón en el borde mueve la vista
On|Activado
Hide the names of the buildings|Ocultar los nombres de los edificios
Show the names of the buildings|Mostrar los nombres de los edificios
A little|Un poco
Strong|Fuerte
From Fine on|A partir de Fina
Graphics: Simplest|Gráficos: mínima
Graphics: Lightest|Gráficos: muy ligera
Graphics: Light|Gráficos: ligera
Graphics: Fine|Gráficos: fina
Graphics: Richest|Gráficos: máxima
{}. This level fits this device best.|{1}. Es la calidad que mejor le va a este dispositivo.
{} You can change it in the settings.|{1} Puedes cambiarla en los ajustes.
{}. This level fits this device best. You can change it in the settings.|{1}. Es la calidad que mejor le va a este dispositivo. Puedes cambiarla en los ajustes.
The pictures are too heavy for this device. Lighter ones are ready: the game loads once more, and your match goes on.|Los gráficos son demasiado pesados para este dispositivo. Hay otros más ligeros: el juego se carga otra vez y tu partida continúa.
The pictures are too heavy for this device. The next time the game loads they are lighter.|Los gráficos son demasiado pesados para este dispositivo. La próxima vez que se cargue el juego serán más ligeros.
Make them lighter|Hacerlos más ligeros
Check this device again|Comprobar otra vez este dispositivo
This device|Este dispositivo
{}: {} fits best.|{1}: la mejor es la {2}.
Fill the whole screen|Pantalla completa
Done|Listo
Realm|Reino
Learn it by playing: the campaign|Aprende jugando: la campaña
Tech tree: everything a realm can build and learn|Árbol de tecnologías: todo lo que un reino puede construir y aprender
With fingers|Con los dedos
Move|Mover
Choose|Elegir
Choose a group|Elegir un grupo
Order|Dar órdenes
Get in|Entrar
Build|Construir
What is it?|¿Qué es eso?
Chime|Aviso
the button with the pin marks a place for your allies, or for everybody. Allied computers send their soldiers there.|el botón del marcador señala un lugar para tus aliados o para todos. Las computadoras aliadas mandan allí a sus soldados.
Mark a place|Marca un lugar
Tap the land or the map: a bell rings for the others and shows them the spot.|Toca el terreno o el mapa: suena una campana para los demás y les muestra el sitio.
Mark a place for the others ( G )|Marcar un lugar para los demás ( G )
{} marks a place for you|{1} marca un lugar para ti
{} marks a place for everybody|{1} marca un lugar para todos
{} marks a place for their allies|{1} marca un lugar para sus aliados
{} is on the way with {} soldiers|{1} va en camino con {2} soldados
{} has no soldiers to spare|{1} no tiene soldados disponibles
With a mouse|Con el ratón
Keys|Teclas
drag with one finger; two fingers move, zoom and turn the view.|arrastra con un dedo; con dos dedos mueves, acercas y giras la vista.
tap somebody; tap twice for everybody of that kind.|toca a alguien; toca dos veces para elegir a todos los de su clase.
hold, then drag a box. Or tap the box button on the left and drag.|mantén el dedo y arrastra un recuadro. O toca el botón del recuadro a la izquierda y arrastra.
with somebody chosen, tap the ground, a tree or an enemy.|con alguien elegido, toca el suelo, un árbol o un enemigo.
hold a finger on a castle, a tower, a ram or a ship.|mantén el dedo sobre un castillo, una torre, un ariete o un barco.
tap a building on the right, drag it into place, then ✓.|toca un edificio a la derecha, arrástralo a su sitio y luego ✓.
hold a finger on any button to read about it.|mantén el dedo sobre cualquier botón para leer qué hace.
left button, or drag a box.|botón izquierdo, o arrastra un recuadro.
right button. Shift adds to what is already ordered, Alt sends them inside.|botón derecho. Shift añade la orden a las que ya hay, Alt los manda adentro.
arrow keys, the edge of the screen, or hold the wheel; roll it to zoom.|flechas, el borde de la pantalla o mantén la rueda; gírala para acercar.
letters press the buttons on the right, Tab turns the page. H Town Center, . idle villager, , army, Ctrl and 1 to 9 make a group, space goes to the last news, Delete dismisses. G marks a place for the others, N shows the names of the buildings.|las letras pulsan los botones de la derecha, Tab pasa la página. H Centro Urbano, . aldeano ocioso, , ejército, Ctrl y 1 a 9 forman un grupo, espacio va a la última noticia, Supr despide. G marca un lugar para los demás, N muestra los nombres de los edificios.
Getting going|Para empezar
Keep the Town Center training villagers. Sheep, berries, deer and boar feed you first, then farms. Put a Lumber Camp by the wood and a Mining Camp by gold and stone, and build Houses before you need them. Two different buildings of your present age open the way to the next one, from the first timber huts to the space age. Farms want a Mill first, a stable wants a Barracks: a tile with a lock says what is missing when you tap it.|Que el Centro Urbano no deje de entrenar aldeanos. Primero te alimentan ovejas, bayas, ciervos y jabalíes; después, las granjas. Pon un Campamento Maderero junto al bosque y un Campamento Minero junto al oro y la piedra, y construye Casas antes de necesitarlas. Dos edificios distintos de tu edad abren el camino a la siguiente, desde las primeras chozas de madera hasta la era espacial. Las granjas piden antes un Molino, el establo pide un Cuartel: un botón con candado te dice qué falta cuando lo tocas.
Governments|Gobiernos
From the Industrial Age on you choose one of three governments; later it takes a revolution to change it. In the Space Age its buildings can do something. Those of the free market are ships: tap Move, or tap the ground while they are in the air. Those of the social democrats mend themselves. Those of the communists go underground behind blast doors. The Missile Base builds nuclear missiles. Everybody sees the red circle and hears the siren: that is the moment for the blast doors.|Desde la Edad Industrial eliges uno de tres gobiernos; cambiarlo después exige una revolución. En la Edad Espacial sus edificios saben hacer algo. Los del libre mercado son naves: toca Mover, o toca el suelo mientras están en el aire. Los de los socialdemócratas se reparan solos. Los de los comunistas se meten bajo tierra tras puertas blindadas. La Base de Misiles construye misiles nucleares. Todos ven el círculo rojo y oyen la sirena: ese es el momento de las puertas blindadas.
Fighting|Combate
Spearmen stop riders, riders catch archers, archers wear down swordsmen, swordsmen beat spearmen, skirmishers beat archers. Rams and trebuchets break walls and castles, monks win enemies over and heal your own. Ring the town bell and every villager runs inside and shoots from there.|Los lanceros paran a los jinetes, los jinetes alcanzan a los arqueros, los arqueros desgastan a los espadachines, los espadachines vencen a los lanceros y los hostigadores a los arqueros. Arietes y trabuquetes rompen murallas y castillos, los monjes convierten enemigos y curan a los tuyos. Toca la campana y todos los aldeanos corren adentro y disparan desde allí.
Winning|Cómo se gana
A harsh winter|Un invierno duro
Where the winter is harsh, farms hardly give anything in the cold, and rivers freeze and become roads. Soldiers far from a fire get weaker: keep them near a Town Center, a tower or a fire wagon. When the ice breaks, whoever is on it drowns.|Donde el invierno es duro, las granjas casi no dan nada con el frío, y los ríos se congelan y se vuelven caminos. Los soldados lejos del fuego se debilitan: tenlos cerca de un Centro Urbano, una torre o un carro de fuego. Cuando el hielo se rompe, quien esté encima se ahoga.
No, go back|No, volver
Go on|Seguir
Back to the match|Volver a la partida
Stop the clock for everybody|Parar el reloj para todos
Tech tree|Árbol de tecnologías
Resign|Rendirse
Resign?|¿Rendirse?
Your buildings fall at once, and the match is lost.|Tus edificios caen de inmediato y pierdes la partida.
Your buildings fall at once, and the others go on without you. You can stay and watch.|Tus edificios caen de inmediato y los demás siguen sin ti. Puedes quedarte a mirar.
A computer can play on for you until you come back: the first page has a button for that. Or you resign, and your realm is gone.|La computadora puede jugar por ti hasta que vuelvas: en la primera página hay un botón para eso. O te rindes, y tu reino desaparece.
Your match goes on. A computer keeps your seat.|Tu partida sigue. La computadora ocupa tu lugar.
Return to your match|Volver a tu partida
Your story is waiting: {}|Tu historia te espera: {1}
Go on with your story|Seguir con tu historia
Your match is waiting where you left it.|Tu partida te espera donde la dejaste.
Go on with your match|Seguir con tu partida
You have a match that is not finished|Tienes una partida sin terminar
You played it for {} minutes. A new match takes its place.|La jugaste {1} minutos. Una partida nueva ocupa su lugar.
Go on with that match|Seguir con esa partida
Begin the new one|Empezar la nueva
That match cannot go on: it belongs to an older version of the game.|Esa partida no puede seguir: es de una versión anterior del juego.
There is no room left on this device: your progress is not kept.|Ya no queda espacio en este dispositivo: tu progreso no se guarda.
Leave, a computer plays on|Salir y que siga la computadora
Resign and leave|Rendirse y salir
You have resigned|Te rendiste
You have resigned.|Te rendiste.
The others go on without you.|Los demás siguen sin ti.
{} has resigned|{1} se rindió
Your ally {} has resigned|Tu aliado {1} se rindió
Where the sides begin|Dónde empiezan los bandos
Settings of the match|Ajustes de la partida
Watch again|Ver otra vez
Recorded matches|Partidas grabadas
This recording is not there any more.|Esta grabación ya no está.
This recording was made with an older version of the game, which is not there any more.|Esta grabación se hizo con una versión anterior del juego que ya no está disponible.
This recording is damaged.|Esta grabación está dañada.
Turning the pages|Pasando las páginas
Looking for that moment of the match.|Buscando ese momento de la partida.
Record my matches|Grabar mis partidas
Watch the recording|Ver la grabación
One moment: what everybody saw is being put together|Un momento: se está reuniendo lo que vio cada uno
Pause ( space )|Pausa ( espacio )
Pause|Pausa
Play ( space )|Reproducir ( espacio )
Play|Reproducir
Time|Tiempo
Speed ( + and − )|Velocidad ( + y − )
Everybody’s pointers|Los punteros de todos
Ten seconds back|Diez segundos atrás
You see what {} saw|Ves lo que vio {1}
Back to the view of {}|Volver a la vista de {1}
See what they saw|Ver lo que vio
Every match you play is recorded on this device: watch it again from every side, with what everybody saw and where their pointer was. It stays for five days, with a star for good.|Cada partida que juegas se graba en este dispositivo: vuelve a verla desde todos los ángulos, con lo que vio cada uno y dónde estaba su puntero. Se queda cinco días; con una estrella, para siempre.
On this device|En este dispositivo
With a star|Con estrella
Every match that is played on the internet stays here for five days, so that anybody can watch it.|Cada partida que se juega por internet se queda aquí cinco días para que cualquiera pueda verla.
These matches were good enough to keep. They stay for good.|Estas partidas merecían guardarse. Se quedan para siempre.
Looking for recordings…|Buscando grabaciones…
One moment…|Un momento…
None has a star yet.|Ninguna tiene estrella todavía.
There is none at the moment. The next match with friends on the internet will be here.|No hay ninguna por ahora. La próxima partida con amigos por internet estará aquí.
stays for good|se queda para siempre
goes within a day|se va en menos de un día
stays {} more days|se queda {1} días más
The recordings of everybody do not answer. Try again in a moment.|Las grabaciones de todos no responden. Prueba otra vez en un momento.
Recording is on|Grabación activada
Recording is off|Grabación desactivada
This file holds no recording of a match, or it is damaged.|Este archivo no contiene la grabación de una partida o está dañado.
Press again to delete it|Pulsa otra vez para borrarla
Press again to delete it for good.|Pulsa otra vez para borrarla para siempre.
This browser keeps no recordings.|Este navegador no guarda grabaciones.
There is none yet. The next match you play will be here.|Todavía no hay ninguna. La próxima partida que juegues estará aquí.
It stays for good|Se queda para siempre
Keep it for good|Guardarla para siempre
Delete|Borrar
Save it as a file|Guardarla como archivo
not finished|sin terminar
Made with an older version of the game, which is not there any more.|Hecha con una versión anterior del juego que ya no está disponible.
Truce at the beginning|Tregua al principio
No truce|Sin tregua
Until the first thaw|Hasta el primer deshielo
{} minutes|{1} minutos
Truce: nobody can attack for the first {} minutes|Tregua: nadie puede atacar durante los primeros {1} minutos
The truce ends in one minute|La tregua termina en un minuto
Allies together|Aliados juntos
Anywhere|Al azar
Stop watching|Dejar de mirar
Leave the match|Salir de la partida
Leave (a computer takes your seat)|Salir (la computadora ocupa tu lugar)
Leave the match?|¿Salir de la partida?
This match will be lost.|Esta partida se perderá.
Leave|Salir
Play again|Jugar otra vez
{} have won: {}|{1} ganaron: {2}
{} has won: {}|{1} ganó: {2}
Nobody|Nadie
the Long Fire was theirs.|suyo fue el Fuego Largo.
their Wonder stood for a whole year.|su Maravilla resistió un año entero.
they kept every relic for two years.|guardaron todas las reliquias durante dos años.
no enemy is left standing.|no queda ningún enemigo en pie.
No enemy is left standing.|No queda ningún enemigo en pie.
Your realm has fallen.|Tu reino ha caído.
You held the Long Fire.|Defendiste el Fuego Largo.
They held the Long Fire.|Ellos defendieron el Fuego Largo.
Your Wonder stood for a whole year.|Tu Maravilla resistió un año entero.
Their Wonder stood for a whole year.|Su Maravilla resistió un año entero.
You kept every relic for two years.|Guardaste todas las reliquias durante dos años.
They kept every relic for two years.|Guardaron todas las reliquias durante dos años.
Your realm has fallen. The others fight on, and you can stay and watch.|Tu reino ha caído. Los demás siguen luchando, y puedes quedarte a mirar.
You can stay and watch.|Puedes quedarte a mirar.
You are a spectator now, and see the whole land|Ahora eres espectador y ves todo el mapa
You are a spectator now, and see what your side sees|Ahora eres espectador y ves lo que ve tu bando
The match is over|La partida terminó
Victory|Victoria
Defeat|Derrota
Fallen|Caído
Score|Puntos
Beaten|Vencidos
Lost|Perdidos
Razed|Arrasados
Gathered|Recolectado
Look around|Mirar alrededor
Keep watching|Seguir mirando
Lighting the hearth|Encendiendo el hogar
Unrolling the maps|Desenrollando los mapas
Unrolling the map|Desenrollando el mapa
Sweeping the street|Barriendo la calle
Lighting the lanterns|Encendiendo los faroles
Gathering the realms|Reuniendo los reinos
Marking out the land|Midiendo el terreno
All right|De acuerdo
Begin this part again|Repetir esta parte
Begin the chapter again|Empezar el capítulo de nuevo
Enter|Entrar
## kinds of game and lands
Conquest|Conquista
Take every Town Center: whoever loses the last one has two minutes to raise another. A Wonder that stands for a year wins too, or every relic under one roof for two.|Toma todos los centros urbanos: quien pierda el último tiene dos minutos para levantar otro. También gana una Maravilla que siga en pie un año, o todas las reliquias bajo un techo durante dos.
Boom and Bust|Auge y Quiebra
Lend and borrow gold at interest, even with rivals. Partners trade at lower fees, a Super Economy booms, and too much debt is a Fiscal Bomb. Best with three or more.|Presta y pide oro con interés, incluso a rivales. Los socios pagan menos comisión en el mercado, una Supereconomía prospera y demasiada deuda es una Bomba Fiscal. Mejor con tres o más.
Super Economy|Supereconomía
Healthy Economy|Economía Sana
Low debt and an income well above the others. Boom: villagers bring in 10 % more.|Poca deuda e ingresos muy por encima de los demás. Bonanza: los aldeanos traen un 10 % más.
{} gold|{1} de oro
Leveraged Economy|Economía Endeudada
Debt Crisis|Crisis de Deuda
Fiscal Bomb|Bomba Fiscal
Fiscal Bomb!|¡Bomba Fiscal!
Little or no debt. Room to borrow and invest.|Poca o ninguna deuda. Hay margen para pedir prestado e invertir.
Growing on borrowed gold. Fine, as long as the income keeps up.|Crece con oro prestado. Está bien mientras los ingresos aguanten.
Debts eat up the income, or a payment was missed. Pay back before it blows up.|Las deudas se comen los ingresos, o faltó un pago. Paga antes de que estalle.
More debt than this realm can carry. Austerity: villagers bring in 10 % less.|Más deuda de la que este reino puede cargar. Austeridad: los aldeanos traen un 10 % menos.
Economy: loans, debts and free trade|Economía: préstamos, deudas y libre comercio
Economy|Economía
{} has become a Super Economy|{1} se ha convertido en una Supereconomía
Fiscal Bomb! The economy of {} is collapsing under its debts|¡Bomba Fiscal! La economía de {1} se hunde bajo sus deudas
{} offers a loan of {} gold on the open market|{1} ofrece un préstamo de {2} de oro en el mercado abierto
{} looks for a loan of {} gold on the open market|{1} busca un préstamo de {2} de oro en el mercado abierto
{} cannot pay a debt to {}|{1} no puede pagar una deuda a {2}
{} asks you for {} gold: open Economy|{1} te pide {2} de oro: abre Economía
{} offers you {} gold: open Economy|{1} te ofrece {2} de oro: abre Economía
{} refuses your offer|{1} rechaza tu oferta
You do not have the {} gold any more|Ya no tienes los {1} de oro
{} does not have the {} gold any more|{1} ya no tiene los {2} de oro
You lend {} gold to {}|Prestas {1} de oro a {2}
{} lends you {} gold|{1} te presta {2} de oro
{} lends {} gold to {}|{1} presta {2} de oro a {3}
{} pays you {} gold|{1} te paga {2} de oro
You pay {} gold to {}|Pagas {1} de oro a {2}
{} has paid you back|{1} te ha devuelto todo
Your debt to {} is paid|Tu deuda con {1} está pagada
{} misses {} gold of a payment!|¡A {1} le faltan {2} de oro de un pago!
You miss {} gold of a payment to {}!|¡Te faltan {1} de oro de un pago a {2}!
The debt of {} gold between you and {} is gone|La deuda de {1} de oro entre tú y {2} ha desaparecido
The open market|El mercado abierto
Loans|Préstamos
Lend gold at interest, or borrow some, also from rivals.|Presta oro con interés o pide prestado, también a rivales.
{} asks you for {} gold|{1} te pide {2} de oro
{} offers you {} gold|{1} te ofrece {2} de oro
owes|debe a
Paid back so far|Devuelto hasta ahora
Offers|Ofertas
Running loans|Préstamos en curso
Nobody owes anybody anything yet.|Nadie le debe nada a nadie todavía.
Your next payment|Tu próximo pago
The next payment to you|El próximo pago que recibes
offers you a loan|te ofrece un préstamo
asks you for a loan|te pide un préstamo
{} % interest, {}|{1} % de interés, {2}
You pay back {} in all.|Devuelves {1} en total.
You get back {} in all.|Te devuelven {1} en total.
You do not have that much gold.|No tienes tanto oro.
More offers are waiting: {}|Hay más ofertas esperando: {1}
## the picture of a match
The match so far|La partida hasta ahora
There is nothing to show yet.|Todavía no hay nada que mostrar.
Goods gathered|Recursos reunidos
Villagers|Aldeanos
Victories|Victorias
Army strength|Fuerza del ejército
new age|nueva edad
nuclear strike|ataque nuclear
realm fallen|reino caído
Open market|Mercado abierto
1 season|1 estación
{} seasons|{1} estaciones
Market interest rate:|Tasa de interés del mercado:
no deals yet|aún sin tratos
Free trade with one partner: your market fee is 25 % lower.|Libre comercio con un socio: tu comisión del mercado baja un 25 %.
Free trade with {} partners: your market fee is {} % lower.|Libre comercio con {1} socios: tu comisión del mercado baja un {2} %.
Free trade: every realm you have a deal with makes your market fee a quarter lower, up to three. Theirs too.|Libre comercio: cada reino con el que tienes un trato baja tu comisión del mercado una cuarta parte, hasta tres. La suya también.
Rating|Nota
Income|Ingresos
Debt|Deuda
Lent out|Prestado
Next payments|Próximos pagos
Partners|Socios
{} gold, {} % interest, {}|{1} de oro, {2} % de interés, {3}
({} to pay back)|(hay que devolver {1})
can borrow from you:|puede pedirte prestado:
can lend you:|puede prestarte:
offers a loan|ofrece un préstamo
wants to borrow|quiere pedir prestado
on the open market:|en el mercado abierto:
Withdraw|Retirar
Borrow|Pedir
Invest|Invertir
Refuse|Rechazar
You owe|Debes a
owes you|te debe
Next payment {}, {} % interest, {} left.|Próximo pago {1}, {2} % de interés, quedan {3}.
Payments missed: {}.|Pagos sin cumplir: {1}.
Pay off {}|Saldar {1}
Build a Market to make offers of your own.|Construye un mercado para hacer tus propias ofertas.
New deal|Nuevo trato
With|Con
Interest|Interés
Yes|Sí
No|No
{} more|{1} más
Seasons|Estaciones
The borrower gets|Quien pide recibe
now and pays back|ahora y devuelve
in all, over {}.|en total, durante {1}.
Lend {}|Prestar {1}
Borrow {}|Pedir {1}
Payments fall due every {} seconds. An offer stands for {} seconds. Nobody can force a realm to pay, but everybody sees who does not.|Los pagos vencen cada {1} segundos. Una oferta dura {2} segundos. Nadie puede obligar a un reino a pagar, pero todos ven quién no paga.
## the last stand
Last stand|Última resistencia
Raise a new Town Center, or your realm falls. While you build it the clock stands still.|Levanta un nuevo centro urbano o tu reino cae. Mientras lo construyes, el reloj se detiene.
Find food for a villager, or your realm falls.|Consigue comida para un aldeano o tu reino cae.
Build a Town Center|Construir un centro urbano
Your last Town Center is gone. Raise a new one within two minutes!|Perdiste tu último centro urbano. ¡Levanta otro en dos minutos!
Nobody is left to work. Find food for a villager within two minutes!|No queda nadie para trabajar. ¡Consigue comida para un aldeano en dos minutos!
{} has lost the last Town Center. Without a new one that realm falls in two minutes, and everybody can see it.|{1} perdió su último centro urbano. Sin otro, ese reino cae en dos minutos, y todos pueden verlo.
{} has no villagers left. That realm falls in two minutes, and everybody can see it.|{1} se quedó sin aldeanos. Ese reino cae en dos minutos, y todos pueden verlo.
{} has lost the last Town Center: two minutes to raise a new one|{1} perdió su último centro urbano: dos minutos para levantar otro
{} has no villagers left: two minutes to find food for one|{1} se quedó sin aldeanos: dos minutos para conseguir comida para uno
Your realm stands again|Tu reino vuelve a estar en pie
The realm of {} stands again|El reino de {1} vuelve a estar en pie
Nothing is left to begin again with: your realm has fallen|No queda nada con qué volver a empezar: tu reino ha caído
No new Town Center in time: your realm has fallen|No hubo un nuevo centro urbano a tiempo: tu reino ha caído
Your King is dead: your realm has fallen|Tu rey ha muerto: tu reino ha caído
{} falls in {}|{1} cae en {2}
Take every Town Center of the other side. Whoever loses the last one has two minutes to raise a new one, and everybody sees where they are. Or raise a Wonder and keep it standing for a year. Or have your monks bring every relic into your Monasteries and keep them there for two. Some kinds of game have ways of their own.|Toma todos los centros urbanos del otro bando. Quien pierda el último tiene dos minutos para levantar otro, y todos ven dónde está. O levanta una Maravilla y mantenla en pie un año. O haz que tus monjes lleven todas las reliquias a tus monasterios y consérvalas allí dos. Algunos tipos de partida tienen sus propias maneras.
The Long Fire|El Fuego Largo
A fire burns in the middle of the land. Hold it alone for four minutes in all.|En medio del terreno arde un fuego. Domínalo tú solo cuatro minutos en total.
Great Winter|Gran Invierno
Short summers and long, harsh winters: rivers freeze, farms rest, and troops far from a fire suffer.|Veranos cortos e inviernos largos y duros: los ríos se congelan, las granjas descansan y las tropas lejos del fuego sufren.
Truce till the Thaw|Tregua hasta el Deshielo
Nobody can be harmed before the first thaw. Build in peace, then settle it.|Nadie puede ser herido antes del primer deshielo. Construye en paz y luego decídanlo.
Quick March|Marcha Rápida
Full stores, the second age from the start, short years, and all work goes half again as fast. For a quick match.|Almacenes llenos, la segunda edad desde el comienzo, años cortos y todo el trabajo la mitad más rápido. Para una partida corta.
Guard the King|Guarda al Rey
Every realm has one King. Whoever loses theirs has lost the match. Hide them well.|Cada reino tiene un Rey. Quien lo pierde, pierde la partida. Escóndelo bien.
Full Stores|Almacenes Llenos
The stores are full to the roof. Build an army at once and settle it by force.|Los almacenes están llenos hasta el techo. Arma un ejército enseguida y decídelo por la fuerza.
Twin Banks|Dos Orillas
One river: a ford in the middle, and two reed marshes that soldiers and ships share. A harsh winter makes it all one road.|Un río: un vado en el centro y dos carrizales que comparten soldados y barcos. Un invierno duro lo convierte todo en camino.
The Meres|Las Lagunas
Shallow lakes with reed marshes, and dry ground winding between them.|Lagos poco profundos con carrizales, y tierra seca que serpentea entre ellos.
Deepwood|Bosque Hondo
Thick forest. Cut your own way, and mind who else does.|Bosque espeso. Ábrete camino, y fíjate en quién más lo hace.
High Pass|Paso Alto
Ridges of rock with a few narrow gaps worth walling.|Crestas de roca con unos pocos pasos estrechos que vale la pena amurallar.
Open March|Llano Abierto
Wide grass, little wood, nowhere to hide. Riders like it.|Pradera amplia, poca madera, ningún escondite. A los jinetes les gusta.
Frost Ring|Anillo de Escarcha
A round river guards the richest ground. Two fords and two reed marshes lead in, and a harsh winter opens it.|Un río redondo guarda la tierra más rica. Se entra por dos vados y dos carrizales, y un invierno duro la abre.
The Sounds|Los Estrechos
Islands in deep water full of fish, with a few fords between them. Ships rule here.|Islas en aguas profundas llenas de peces, con algunos vados entre ellas. Aquí mandan los barcos.
Long Shore|Costa Larga
A deep sea along one side. Fish, trade and land in their back yard.|Un mar profundo a un lado. Pesca, comercia y desembarca en su patio trasero.
Ringwalls|Anillos de Piedra
Everybody begins behind a stone wall, with woods all around. Time to grow.|Todos empiezan tras una muralla de piedra, con bosques alrededor. Tiempo para crecer.
Gold Hill|Colina de Oro
Most of the gold lies on one hill in the middle. Four ways lead up.|Casi todo el oro está en una colina en el centro. Cuatro caminos suben a ella.
High Moor|Páramo Alto
Tablelands with steep cliffs. Whoever stands above hits harder.|Mesetas con acantilados. Quien está arriba pega más fuerte.
The Well|El Pozo
Bare desert, and one great oasis with all the wood.|Desierto pelado, y un gran oasis con toda la madera.
Salt Marsh|Marisma Salada
Bog everywhere: slow to cross, and nothing can be built on it.|Pantano por todas partes: se cruza despacio y no se puede construir en él.
The Keys|Los Cayos
Dozens of small islands in warm water. A harbour is worth more than a wall.|Decenas de islitas en agua tibia. Un puerto vale más que una muralla.
Inland Sea|Mar Interior
One great sea in the middle, and everybody around it.|Un gran mar en el centro, y todos alrededor.
Broad Isle|Isla Ancha
One wide land with the ocean all around it and two rivers through it. Ships come in through the reed marshes.|Una tierra amplia rodeada de océano y cruzada por dos ríos. Los barcos entran por los carrizales.
Wanderers|Errantes
No Town Center: a few villagers, some goods, and a free choice where to settle.|Sin Centro Urbano: unos aldeanos, algunos bienes y libertad para elegir dónde asentarse.
Holdfast|Plaza Fuerte
Everybody begins with a castle, towers and a wall.|Todos empiezan con un castillo, torres y una muralla.
Broken Steppe|Estepa Quebrada
Dry grass, long cliffs and few ways between them. Good for riders who know the way.|Hierba seca, largos acantilados y pocos pasos entre ellos. Buena para jinetes que conocen el camino.
Rainwood|Selva Lluviosa
Dense wet forest full of game, with bogs between the trees.|Selva húmeda y espesa llena de caza, con pantanos entre los árboles.
The Fjords|Los Fiordos
Cold arms of the sea cut deep into the land. Pines, fish and iron.|Fríos brazos de mar que entran en la tierra. Pinos, peces y hierro.
Horseshoe Sea|Mar de Herradura
A sea like a horseshoe: the long way by land, the short one by ship.|Un mar como una herradura: por tierra el camino largo, por barco el corto.
Two Isles|Dos Islas
Two great islands, one for each side, and two shallow crossings.|Dos grandes islas, una para cada bando, y dos pasos poco profundos.
New Shore|Costa Nueva
Small home islands, and a big rich empty land in the middle.|Pequeñas islas natales y una gran tierra rica y vacía en el centro.
Unnamed land|Terreno sin nombre
This is not an Aetas Imperio land.|Esto no es un terreno de Aetas Imperio.
The land is damaged.|El terreno está dañado.
A land needs two to sixteen starting places.|Un terreno necesita de dos a dieciséis puntos de partida.
A starting place lies too close to the edge.|Un punto de partida está demasiado cerca del borde.
Two starting places are too close together.|Dos puntos de partida están demasiado juntos.
Two starting places are too close together|Dos puntos de partida están demasiado juntos
## the street through the ages
Ages|Edades
With all its motion, or calm|Con todo su movimiento, o en calma
Somebody pressed the button. Back to the beginning.|Alguien apretó el botón. De vuelta al principio.
Revolution. Nobody works, everybody is right.|Revolución. Nadie trabaja, todos tienen razón.
Country|País
Government|Gobierno
Motion on|Movimiento
Motion off|En calma
Europe|Europa
Asia|Asia
Africa and Middle East|África y Medio Oriente
Everyone knows their place. Nobody likes it.|Cada quien sabe cuál es su lugar. A nadie le gusta.
The tea is older than the tax.|El té es más viejo que el impuesto.
Every price is only an opening.|Todo precio es solo un comienzo.
Progress has arrived. It was late.|Llegó el progreso. Venía con retraso.
Everything has its price. The street is on offer.|Todo tiene su precio. La calle está en oferta.
The tram runs every ten minutes. There was a vote.|El tranvía pasa cada diez minutos. Se votó.
The queue is moving. Officially.|La fila avanza. Oficialmente.
You may vote again in four years. Coffee in four minutes.|Podrá volver a votar en cuatro años. El café, en cuatro minutos.
Take a book. Leave a complaint.|Llévese un libro. Deje una queja.
Nothing to see here. Everything is seen.|Aquí no hay nada que ver. Todo se ve.
The first breath is free.|El primer respiro es gratis.
Pick some. Leave some.|Tome un poco. Deje un poco.
Sector 07 is content. The forms confirm it.|El sector 07 está contento. Los formularios lo confirman.
## the campaign menu
Skip|Saltar
You were here before: step {} of {}.|Ya estuviste aquí: paso {1} de {2}.
Go on from there|Seguir desde ahí
Asser’s notebook|El cuaderno de Asser
Asser writes down what you have learned after every chapter. So far the page is empty.|Asser anota lo que aprendes después de cada capítulo. Por ahora la página está vacía.
Go on: {}|Seguir: {1}
Begin: {}|Empezar: {1}
Next: {}|Siguiente: {1}
The chapter is told|El capítulo está contado
The chronicle is told|La crónica está contada
Asser wrote down|Asser anotó
All chapters|Todos los capítulos
This is not how it went|No fue así
Asser scratches the last page clean. Vellum is expensive.|Asser raspa la última página hasta dejarla limpia. El pergamino es caro.
Try that part again|Intentar esa parte otra vez
Watch how it is done|Mira cómo se hace
Show me|Muéstrame
I will do it|Lo hago yo
Hear it again|Oírlo otra vez
Again|Repetir
{} of {}|{1} de {2}
{} is badly hurt: bring him back!|{1} está malherido: ¡tráelo de vuelta!
`;

const MATCH = `
## the match: buttons and news
food|comida
wood|madera
stone|piedra
gold|oro
Food|Comida
Wood|Madera
Gather here|Reunirse aquí
Tap the place where new people should go. A wood or a farm puts villagers to work at once.|Toca el lugar adonde debe ir la gente nueva. En un bosque o una granja, los aldeanos se ponen a trabajar enseguida.
Patrol|Patrullar
Tap the other end of the way they should walk up and down.|Toca el otro extremo del camino que deben recorrer.
Guard|Escoltar
Tap who or what they should stay with and protect.|Toca a quién o qué deben acompañar y proteger.
Tap a building, a ram or a ship with room inside.|Toca un edificio, un ariete o un barco con lugar adentro.
Attack ground|Atacar el suelo
Tap the spot to throw at, whoever stands there.|Toca el punto adonde disparar, haya quien haya.
Fly there|Volar allí
Tap where they should come down. Every ship looks for free ground nearby.|Toca dónde deben bajar. Cada nave busca suelo libre cerca.
Choose the target|Elige el blanco
Get out of the red circle.|Salgan del círculo rojo.
Everything in the red circle is hit, your own people too.|Todo lo que está en el círculo rojo recibe el golpe, también tu gente.
People and room for them|Población y lugar para ella
Codes for trying things out ( Enter )|Códigos para probar cosas ( Enter )
Codes|Códigos
The codes are on: open the messages|Los códigos están activos: abre los mensajes
The codes are on|Los códigos están activos
The codes are switched off at this table. The host can allow them before the match|Los códigos están desactivados en esta mesa. El anfitrión puede permitirlos antes de la partida
A new version|Una versión nueva
A new version of the game is ready. It loads by itself in a moment, or as soon as your match is over.|Hay una versión nueva del juego. Se carga sola en un momento, o en cuanto termine tu partida.
The new version of the game is loading. In a moment you are back where you were.|Se está cargando la versión nueva del juego. En un momento vuelves a donde estabas.
The game is up to date.|El juego está al día.
This table and your game have different versions. The newer one is being loaded…|Esta mesa y tu juego tienen versiones distintas. Se está cargando la más nueva…
Back to the table…|De vuelta a la mesa…
out|fuera
goods|recursos
units|unidades
house|edificio
techs|tecnologías
hush|paz
The codes are hidden again|Los códigos vuelven a estar ocultos
Who is ahead|Quién va ganando
Menu|Menú
Voice|Voz
Talk|Hablar
Type a code: food 1000, army 20, town, age, map…|Escribe un código: food 1000, army 20, town, age, map…
Close|Cerrar
Turn the view back ( twist with two fingers, or Alt + wheel )|Enderezar la vista ( gira con dos dedos, o Alt + rueda )
{}, year {}|{1}, año {2}
Map|Mapa
Hold and drag with the other hand to choose a group|Mantén y arrastra con la otra mano para elegir un grupo
Villagers with nothing to do ( . )|Aldeanos sin nada que hacer ( . )
The whole army ( , )|Todo el ejército ( , )
Your Town Center ( H )|Tu Centro Urbano ( H )
Group {}: tap to choose, hold to set|Grupo {1}: toca para elegir, mantén para formar
Select|Marcar
Idle|Ociosos
Army|Ejército
Town|Villa
Walls|Muros
Commands|Órdenes
On to the {}|Pasar a la {1}
They leave for good. This makes room for others.|Se van para siempre. Así queda lugar para otros.
The building is lost for good.|El edificio se pierde para siempre.
Stop building and get back what was not used.|Deja de construir y recupera lo que no se usó.
Sure?|¿Seguro?
Everybody out|Todos afuera
{} inside. Tap a face above to let out only that one.|{1} adentro. Toca una cara arriba para sacar solo a esa persona.
Let out|Sacar
All clear|Fin de alarma
Town bell|Campana
Villagers come out and go back to their work.|Los aldeanos salen y vuelven a su trabajo.
Every villager runs to the nearest building with room inside. From there they shoot at whoever attacks.|Cada aldeano corre al edificio más cercano con lugar. Desde allí disparan a quien ataque.
Bell|Campana
Advance|Avanzar
March|Marchar
They fight whatever they meet on the way. Tap to make them march without stopping.|Pelean contra lo que encuentren en el camino. Toca para que marchen sin detenerse.
They go where you send them and stop for nobody, whatever their stance; they fight when they are there. Tap to make them advance and fight on the way.|Van adonde los mandes y no se detienen por nadie, sea cual sea su actitud; pelean al llegar. Toca para que avancen y peleen por el camino.
Stop|Alto
Drop every order.|Olvidar todas las órdenes.
Formation: {}|Formación: {1}
Tap for the next one.|Toca para la siguiente.
Ground|Suelo
Fall back|Retirada
Run to the nearest Town Center, tower or castle of your side.|Correr al Centro Urbano, torre o castillo más cercano de tu bando.
Dismiss|Despedir
Not during a revolution|No durante una revolución
Choose a new place for it. It takes off, flies there and settles down.|Elige otro lugar para él. Despega, vuela hasta allí y se posa.
Take off|Despegar
It hovers out of reach of swords and clubs. In the air it neither trains, studies nor shoots.|Flota fuera del alcance de espadas y garrotes. En el aire no entrena, ni investiga, ni dispara.
Land|Aterrizar
Down to the old place, or to the nearest one that is free.|Baja al lugar de antes, o al más cercano que esté libre.
Hover here|Flotar aquí
Stop and wait in the air.|Detenerse y esperar en el aire.
Hover|Flotar
All land|Aterrizar todos
Every ship of yours comes down.|Todas tus naves bajan.
All take off|Despegar todos
The whole town leaves the ground.|Toda la villa se levanta del suelo.
All up|Todos arriba
Everybody underground|Todos bajo tierra
Come up|Subir
The doors open and work goes on.|Las puertas se abren y el trabajo sigue.
Go underground|Bajo tierra
For Defcon and for sieges: behind the blast doors a building loses only a tenth as much. Nobody works, trains or shoots there.|Para el Defcon y para los asedios: tras las puertas blindadas un edificio pierde solo la décima parte. Allí nadie trabaja, ni entrena, ni dispara.
Hide|Ocultar
All come up|Subir todos
Every building opens its doors.|Todos los edificios abren sus puertas.
All go underground|Todos bajo tierra
The whole town closes its doors. Fields, walls and towers stay where they are.|Toda la villa cierra sus puertas. Campos, muros y torres se quedan donde están.
All hide|Ocultar todos
Choose a government|Elige un gobierno
Your government. Tap to see what it brings, or for a revolution.|Tu gobierno. Toca para ver qué ofrece, o para una revolución.
Three ways to go on. The first choice costs nothing.|Tres caminos para seguir. La primera elección no cuesta nada.
Politics|Política
Launch the {}|Lanzar la {1}
Siren for {} seconds, then it comes down.|Sirena durante {1} segundos, y luego cae.
It may miss by a few tiles.|Puede desviarse unas casillas.
Launch|Lanzar
Not during the truce|No durante la tregua
Follow|Seguir
Take down|Desmontar
Tear down|Demoler
To {}|A {1}
Tap for the next friend.|Toca para el siguiente amigo.
Your friend.|Tu amigo.
Send {} 100 {}|Enviar a {1} 100 de {2}
The market keeps {} of them. Hold to send 500.|El mercado se queda con {1}. Mantén para enviar 500.
Send goods|Enviar bienes
Give a friend some of your goods.|Dale a un amigo parte de tus bienes.
Send|Enviar
Gather|Reunión
Sell {}|Vender {1}
Buy {}|Comprar {1}
100 {} for {} gold|100 de {1} por {2} de oro
100 gold for {} {}|100 de oro por {1} de {2}
Actions|Acciones
Orders|Órdenes
Not enough {}|Falta {1}
{} food|{1} de comida
Food left: {}|Comida restante: {1}
Room for {}|Lugar para {1}
Stands a whole year: victory|Si resiste un año entero: victoria
Out of reach of everybody without a ranged weapon|Fuera del alcance de quien no dispare
Behind blast doors: only a tenth of every hit gets through|Tras puertas blindadas: solo pasa la décima parte de cada golpe
Hits {} from {} tiles|Golpe {1} a {2} casillas
Hits {}|Golpe {1}
Bursts for {}|Explota con {1}
Armour {}|Armadura {1}
{} ready|{1} lista
{} relic: {} gold a second|{1} reliquia: {2} de oro por segundo
{} relics: {} gold a second|{1} reliquias: {2} de oro por segundo
{} of {} inside|{1} de {2} adentro
Carries a relic|Lleva una reliquia
Carries {} {}|Lleva {1} de {2}
Ready to preach in {} s|Listo para predicar en {1} s
Ready to preach|Listo para predicar
Trees|Árboles
Forage bushes|Arbustos con bayas
Stone|Piedra
Gold|Oro
Meat|Carne
Fish|Peces
Let go|Soltar
{} wood left here|Quedan {1} de madera aquí
{} food left here|Quedan {1} de comida aquí
{} stone left here|Quedan {1} de piedra aquí
{} gold left here|Quedan {1} de oro aquí
{} {} left|Quedan {1} de {2}
More than {} in all {} together|Más de {1} en total, {2} juntos
{} in all {} together|{1} en total, {2} juntos
{} at work|{1} trabajando
Tap to let one out|Toca para sacar a uno
Tap to cancel|Toca para cancelar
Freezing! Needs a fire|¡Se congela! Necesita fuego
No room: build houses|No hay lugar: construye casas
Landing|Aterrizando
On its way|En camino
In the air|En el aire
Behind closed doors|A puerta cerrada
Going down|Bajando
Coming up|Subiendo
Standstill: revolution|Parado: revolución
{}: tap to keep only these, hold to leave them out|{1}: toca para quedarte solo con estos, mantén para dejarlos fuera
Here|Aquí
Leave it|Dejarlo
Launch?|¿Lanzar?
Tap somewhere else to move the circle.|Toca en otro sitio para mover el círculo.
Move the {}|Mover: {1}
No room here.|Aquí no cabe.
Drag it to its new place.|Arrástralo a su nuevo lugar.
Click where it should come down.|Haz clic donde deba bajar.
Not enough goods|Faltan bienes
Has to stand half in the water|Tiene que estar la mitad en el agua
Only on open water|Solo en agua abierta
No room here|Aquí no cabe
It needs two finished markets, your own or a friend’s|Hacen falta dos mercados terminados, tuyos o de un amigo
The two markets have to stand further apart|Los dos mercados tienen que estar más lejos uno del otro
No way through: cliffs, deep water or houses|No hay paso: acantilados, agua profunda o casas
The track already lies there|La vía ya está puesta
There are not enough goods for all of it|No alcanzan los bienes para toda la vía
Tap another market, or draw your own way.|Toca otro mercado o traza tu propio camino.
Click to build. Click another market, or drag your own way.|Haz clic para construir. Haz clic en otro mercado o arrastra para trazar tu propio camino.
The railway is open. The first train is leaving|El ferrocarril está abierto. Sale el primer tren
The track is whole again|La vía está completa de nuevo
Your railway is broken: send villagers to mend it|Tu ferrocarril está roto: envía aldeanos a repararlo
These two markets are too close together for a railway|Estos dos mercados están demasiado cerca para un ferrocarril
The freight train is lost. A new one comes when the track is whole|Se perdió el tren de carga. Llegará otro cuando la vía esté completa
{} has opened a railway|{1} abrió un ferrocarril
A freight train of {} has been destroyed|Destruyeron un tren de carga de {1}
Drag to draw. Two fingers move the land.|Arrastra para trazar. Con dos dedos mueves el terreno.
Drag it into place.|Arrástralo a su lugar.
Click to build. Shift: more than one.|Haz clic para construir. Shift: más de uno.
Revolution|Revolución
Defcon|Defcon
Your {} is on its way. Get out of the red circle.|Tu {1} está en camino. Salgan del círculo rojo.
{}’s {} is on its way. Get out of the red circle.|La {2} de {1} está en camino. Salgan del círculo rojo.
It has come down. The alarm goes on for a while.|Ya cayó. La alarma sigue un rato.
{} takes over. Until then nobody works.|Llega al poder: {1}. Hasta entonces nadie trabaja.
The danger is over.|Pasó el peligro.
Everybody goes underground.|Todos se meten bajo tierra.
You|Tú
Somebody|Alguien
You are under attack!|¡Te están atacando!
{} needs help!|¡{1} necesita ayuda!
You used a code: {}|Usaste un código: {1}
{} used a code: {}|{1} usó un código: {2}
Winter in ten seconds. Keep soldiers near a fire, and mind: ice is a road.|Invierno en diez segundos. Ten a los soldados cerca del fuego, y recuerda: el hielo es un camino.
Winter in ten seconds|Invierno en diez segundos
The rivers are frozen: troops can cross|Los ríos están helados: las tropas pueden cruzar
The ice breaks in ten seconds! Off the rivers!|¡El hielo se rompe en diez segundos! ¡Fuera de los ríos!
The truce is over|La tregua terminó
You have reached the {}|Has llegado a la {1}
{} has reached the {}|{1} llegó a la {2}
Your buildings can fly now: choose one and tap Move|Tus edificios ya pueden volar: elige uno y toca Mover
Your buildings can go underground now: choose one and tap Hide|Tus edificios ya pueden meterse bajo tierra: elige uno y toca Ocultar
{} is ready|{1}: listo
You have raised a Wonder. One year, and you win|Levantaste una Maravilla. Un año, y ganas
{} has raised a Wonder. One year, and you win|{1} levantó una Maravilla. Un año, y ganan
{} has raised a Wonder. One year, and it is over: tear it down!|{1} levantó una Maravilla. Un año, y se acabó: ¡derríbala!
Every relic is in your hands. Keep them two years, and you win|Todas las reliquias están en tus manos. Guárdalas dos años y ganas
The enemy holds every relic. Take one back within two years!|El enemigo tiene todas las reliquias. ¡Quítale una antes de dos años!
A relic is safe in your Monastery. It brings gold|Una reliquia está a salvo en tu Monasterio. Trae oro
Your monk carries a relic. Bring it into a Monastery|Tu monje lleva una reliquia. Métela en un Monasterio
{} has brought home a relic|{1} llevó una reliquia a casa
A monk is preaching to your people!|¡Un monje le está predicando a tu gente!
{} of the wild has joined you|{1}: ahora está contigo
{} of {} has joined you|{1} de {2}: ahora está contigo
the wild|la naturaleza
Your {} has gone over to {}|Tu {1} se pasó al bando de {2}
{} sends you {} {}|{1} te envía {2} de {3}
{} {} on the way to {}|{1} de {2} en camino hacia {3}
A farm lies empty: there is no wood to sow it again|Una granja está vacía: no hay madera para volver a sembrarla
Sheep! Send a villager to them for food|¡Ovejas! Manda un aldeano por ellas para tener comida
People are drowning!|¡La gente se ahoga!
Your government: {}|Tu gobierno: {1}
The revolution has won: {}|Triunfó la revolución: {1}
Revolution! {} takes over in 45 seconds|¡Revolución! {1} toma el poder en 45 segundos
Revolution in the realm of {}|Revolución en el reino de {1}
{} chose {}|{1} eligió {2}
No villagers left to keep the doors shut|No quedan aldeanos para mantener cerradas las puertas
No villagers left to keep the ships in the air|No quedan aldeanos para mantener las naves en el aire
Nobody can reach the building site|Nadie puede llegar a la obra
Your traders find no way through|Tus comerciantes no encuentran paso
No room to land there|Ahí no hay lugar para aterrizar
The missile is ready|El misil está listo
Your missile is on its way|Tu misil está en camino
Bomb it|Bombardear
Cancel the launch|Cancelar el lanzamiento
Cancel|Cancelar
Possible until the last second. What was ready stays ready.|Se puede hasta el último segundo. Lo que estaba listo sigue listo.
Launch six small nukes|Lanzar seis bombas nucleares pequeñas
They scatter over an area. They do not reach far: the submarine goes near the target, comes up and lies still for {} seconds, and in that time anybody can sink it.|Se reparten por una zona. No llegan lejos: el submarino se acerca al objetivo, sale a la superficie y se queda quieto {1} segundos, y en ese tiempo cualquiera puede hundirlo.
Load six small nukes|Cargar seis bombas nucleares pequeñas
Load|Cargar
The submarine goes to the nearest dock and takes them on board there.|El submarino va al muelle más cercano y las sube a bordo allí.
Stop loading|Dejar de cargar
You get everything back.|Se te devuelve todo.
Needs a dock of your own|Necesita un muelle propio
Countdown|Cuenta atrás
You can cancel it until the last second.|Puedes cancelarlo hasta el último segundo.
{} is about to launch.|{1} está por lanzar.
{} is about to launch six small nukes. Sink the submarine!|{1} está por lanzar seis bombas nucleares pequeñas. ¡Hundan el submarino!
{} is about to launch. Tear down the missile base!|{1} está por lanzar. ¡Derriben la base de misiles!
Your submarine was sunk before the launch|Hundieron tu submarino antes del lanzamiento
Your base was destroyed before the launch|Destruyeron tu base antes del lanzamiento
Stopped in time: there will be no launch|Detenido a tiempo: no habrá lanzamiento
Ten seconds to the launch|Diez segundos para el lanzamiento
{} has begun a countdown: ten seconds to stop it!|{1} empezó una cuenta atrás: ¡diez segundos para detenerla!
{} have begun a countdown: ten seconds to stop it!|{1} empezaron una cuenta atrás: ¡diez segundos para detenerla!
{} has begun a countdown: ten seconds to the launch|{1} empezó una cuenta atrás: diez segundos para el lanzamiento
The launch is cancelled|El lanzamiento se canceló
{} has cancelled the launch|{1} canceló el lanzamiento
{} have cancelled the launch|{1} cancelaron el lanzamiento
Six small nukes are on board|Seis bombas nucleares pequeñas están a bordo
Six small nukes are on their way|Seis bombas nucleares pequeñas están en camino
{} has launched six small nukes at {}!|¡{1} lanzó seis bombas nucleares pequeñas contra {2}!
{} has launched six small nukes!|¡{1} lanzó seis bombas nucleares pequeñas!
{} have launched six small nukes!|¡{1} lanzaron seis bombas nucleares pequeñas!
Your small nukes are on their way. Get out of the red circles.|Tus bombas nucleares pequeñas están en camino. Salgan de los círculos rojos.
{}’s small nukes are on their way. Get out of the red circles.|Las bombas nucleares pequeñas de {1} están en camino. Salgan de los círculos rojos.
No water is near enough to that place|No hay agua bastante cerca de ese lugar
Your bombers find no airfield to fetch new bombs from|Tus bombarderos no encuentran un aeródromo donde cargar más bombas
Submarine detected!|¡Submarino detectado!
Stealth|Sigilo
Stealth is on|Sigilo activado
Stealth is off|Sigilo desactivado
It dives in lakes and very deep water. Other players see nothing but a faint shadow under the water, until it fires or their warships, docks or Radars hear it. Tap to stay on the surface.|Se sumerge en lagos y aguas muy profundas. Los demás jugadores solo ven una sombra tenue bajo el agua, hasta que dispara o la oyen sus buques de guerra, muelles o radares. Toca para quedarte en la superficie.
It stays on the surface, where everybody sees it. Tap to dive and vanish.|Se queda en la superficie, donde todos lo ven. Toca para sumergirlo y desaparecer.
Hidden|Oculto
Detected!|¡Detectado!
Visible|Visible
A submarine of {} has been detected|Detectaron un submarino de {1}
A submarine of {} has nukes on board|Un submarino de {1} tiene bombas nucleares a bordo
Too far away|Demasiado lejos
It only reaches as far as the big ring.|Solo llega hasta el anillo grande.
Launch in {} s|Lanzamiento en {1} s
Loading goes on at a dock|La carga sigue en un muelle
Loading: {} %|Cargando: {1} %
Bombs: {} of {}|Bombas: {1} de {2}
Small Nukes|Bombas nucleares pequeñas
Small Nukes ready|Bombas nucleares pequeñas listas
Fetching bombs|Buscando bombas
On the way to the dock|De camino al muelle
On the way to the target|De camino al objetivo
It reaches {} tiles. First {} seconds of countdown, which everybody hears: until then you can cancel it, and whoever tears down the base has stopped it. Then {} seconds of siren.|Llega a {1} casillas. Primero {2} segundos de cuenta atrás, que todos oyen: hasta entonces puedes cancelarlo, y quien derribe la base lo habrá detenido. Después, {3} segundos de sirena.
It does not reach across the whole land, and ten seconds of countdown go before every launch.|No alcanza de un lado al otro del mapa, y antes de cada lanzamiento hay diez segundos de cuenta atrás.
Builds one nuclear missile at a time.|Construye un misil nuclear a la vez.
Everybody sees where it will come down.|Todos ven dónde va a caer.
{} has launched a missile!|¡{1} lanzó un misil!
{} have launched a missile!|¡{1} lanzaron un misil!
The ground is poisoned: keep people on foot away from it|El suelo está envenenado: que nadie vaya a pie por ahí
Your realm has fallen|Tu reino ha caído
{} has fallen|{1} ha caído
Year {}|Año {1}
Year|Año
Our Wonder: {}|Nuestra Maravilla: {1}
Their Wonder: {}|Su Maravilla: {1}
Our relics: {}|Nuestras reliquias: {1}
Their relics: {}|Sus reliquias: {1}
Fire {}|Fuego {1}
them {}|ellos {1}
Truce|Tregua
Your realm is full|Tu reino está lleno
No room for more people: build houses|No hay lugar para más gente: construye casas
Only a fishing ship can build it|Solo un barco pesquero puede construirla
You have no villagers to build it|No tienes aldeanos para construirlo
Tap somebody of your own side, or a building|Toca a alguien de tu bando, o un edificio
They cannot get in there|Ahí no pueden entrar
It is full|Está lleno
Catching up|Poniéndose al día
The match has gone on. In a moment you see it as it is now.|La partida ha seguido. En un momento la verás como está ahora.
The match has gone on without you. In a moment you can play again.|La partida ha seguido sin ti. En un momento podrás jugar de nuevo.
Still to go:|Falta:
You are up to date again|Ya estás al día
Welcome back. A computer has played for you for {} minutes.|Qué bueno que volviste. La computadora jugó por ti durante {1} minutos.
Welcome back. A computer has played for you for a moment.|Qué bueno que volviste. La computadora jugó por ti un momento.
{} × {}|{1} × {2}
From the sky|Del cielo
Nuke|Bomba nuclear
Nuke from the sky|Bomba nuclear del cielo
Tap anywhere on the land.|Toca cualquier lugar del mapa.
Five seconds later it comes down there, on friend and foe.|Cinco segundos después cae ahí, sobre amigos y enemigos.
It falls at once, on friend and foe.|Cae enseguida, sobre amigos y enemigos.
A missile out of the clear sky is on its way.|Un misil salido de la nada viene en camino.
{} calls down a nuke|{1} hace caer una bomba nuclear del cielo
{} calls down a thermobaric bomb|{1} hace caer una bomba termobárica del cielo
The heavens smile on {}: goods from above|El cielo le sonríe a {1}: le llueven recursos
Help from above: fresh troops for {}|Ayuda del cielo: tropas frescas para {1}
A gentle rain heals everybody of {}|Una lluvia suave cura a toda la gente de {1}
Overnight, all buildings of {} are finished|De la noche a la mañana quedaron listos todos los edificios de {1}
{} had a dream, and wakes up an age later|{1} tuvo un sueño y despertó una edad más adelante
The people of {} have found a second wind|La gente de {1} trabaja con fuerzas renovadas
The people of {} work as usual again|La gente de {1} vuelve a trabajar como siempre
The heavens are angry: a nuke is falling!|El cielo está furioso: ¡cae una bomba nuclear!
The heavens are angry: a thermobaric bomb is falling!|El cielo está furioso: ¡cae una bomba termobárica!
The arbiter has taken {} out of the match|El árbitro sacó a {1} de la partida
The arbiter has decided: {} wins|El árbitro decidió: gana {1}
Arbiter|Árbitro
Help, strike, settle|Ayudar, castigar, decidir
Help for the weakest player|Ayuda para el jugador más débil
Help for|Ayuda para
{} soldiers|{1} soldados
The arbiter has stopped the clock|El árbitro paró el reloj
Stop the clock|Parar el reloj
Let them win|Que gane
Out of the match|Sacar de la partida
Really?|¿Seguro?
Nobody is told of it|Nadie se entera
Everybody reads of it|Todos lo leen
A song for this match|Una canción para esta partida
Open this match from the console again: it did not answer.|Abre esta partida otra vez desde la consola: no respondió.
## what everything is for
The heart of a realm. Trains villagers, takes in every kind of goods and shelters fifteen people.|El corazón del reino. Entrena aldeanos, recibe toda clase de bienes y da refugio a quince personas.
Room for more people.|Lugar para más gente.
One villager works it for food. When it is used up, it is sown again for wood.|Un aldeano la trabaja y da comida. Cuando se agota, se vuelve a sembrar por madera.
Villagers bring food here. Build it by berries and farms.|Los aldeanos traen aquí la comida. Constrúyelo junto a bayas y granjas.
Villagers bring wood here. Build it at the edge of a wood.|Los aldeanos traen aquí la madera. Constrúyelo al borde de un bosque.
Villagers bring stone and gold here.|Los aldeanos traen aquí la piedra y el oro.
Has to stand half in the water. Builds every kind of ship and takes in fish.|Tiene que estar la mitad en el agua. Construye toda clase de barcos y recibe el pescado.
Trains swordsmen and spearmen.|Entrena espadachines y lanceros.
Trains archers and skirmishers.|Entrena arqueros y hostigadores.
Trains everybody on horseback.|Entrena a todos los que van a caballo.
Better blades, armour and arrows.|Mejores hojas, armaduras y flechas.
Joins two markets, your own or those of a friend. A freight train runs between them by itself and brings far more gold than any cart. The further apart they stand, the better.|Une dos mercados, tuyos o de un amigo. Un tren de carga va y viene solo entre ellos y trae mucho más oro que cualquier carreta. Cuanto más lejos estén, mejor.
Carries the railway over a river. No ship gets through under it.|Lleva el ferrocarril sobre un río. Ningún barco pasa por debajo.
Buys and sells goods, and sends out trade carts.|Compra y vende bienes, y envía carretas de comercio.
Builds rams, mangonels and scorpions.|Construye arietes, mangoneles y escorpiones.
Trains monks. Every relic kept here brings gold for as long as it lies there.|Entrena monjes. Cada reliquia guardada aquí da oro mientras siga ahí.
Better buildings, better aim, and black powder.|Mejores edificios, mejor puntería y pólvora.
Sees far, does nothing else.|Ve lejos y no hace nada más.
Its beam goes round and finds enemies far away: they glow on the map as dots. It does not tell you what they are.|Su haz gira y encuentra enemigos muy lejos: brillan como puntos en el mapa. No dice qué son.
The Radar has found many soldiers near your land|El Radar encontró muchos soldados cerca de tus tierras
Shoots at enemies. People inside shoot too.|Dispara a los enemigos. La gente de adentro también dispara.
One great cannon on a tower.|Un gran cañón sobre una torre.
Keeps enemies out. Drag to draw a whole stretch.|Mantiene fuera a los enemigos. Arrastra para trazar un tramo entero.
Opens for you and your friends. Can be set into a wall.|Se abre para ti y tus amigos. Se puede poner en una muralla.
A wall of stakes: cheap and soon up. Drag to draw a whole stretch.|Un muro de estacas: barato y rápido. Arrastra para trazar un tramo entero.
The gate for a palisade.|La puerta para una empalizada.
A great stronghold. Trains the troops that only your realm has, and trebuchets.|Una gran fortaleza. Entrena las tropas que solo tiene tu reino, y trabuquetes.
If it stands for a whole year, you win.|Si resiste un año entero, ganas.
A farm on the water, worked by a fishing ship.|Una granja en el agua, que trabaja un barco pesquero.
Power for everything: work, training and studies go faster with every step.|Energía para todo: trabajo, entrenamiento e investigación van más rápido con cada mejora.
Bombers fetch their bombs here.|Los bombarderos vienen aquí por sus bombas.
Carries two thermobaric bombs: they burn the air itself, fell every tree and reach even those who hide in buildings, your own people too.|Lleva dos bombas termobáricas: queman el mismo aire, derriban todos los árboles y alcanzan hasta a quien se esconde en los edificios, también a tu gente.
When they are gone it flies to the airfield for new ones.|Cuando se acaban vuela al aeródromo por otras.
Builds aircraft, takes them in and mends them.|Construye aviones, los guarda y los repara.
Computers, satellites, robots: what no army had before.|Computadoras, satélites, robots: lo que ningún ejército tuvo antes.
The soldier of every later age. Good against everybody on foot, helpless against armour.|El soldado de todas las edades modernas. Bueno contra quien va a pie, indefenso contra blindados.
Slow and strong. The answer to tanks and walls.|Lento y fuerte. La respuesta a tanques y muros.
Shoots from very far. One shot, one soldier.|Dispara desde muy lejos. Un tiro, un soldado.
Fast rider with a sword and a carbine. Hunts guns and marksmen.|Jinete rápido con espada y carabina. Caza cañones y tiradores.
The last heavy horse, in steel.|La última caballería pesada, de acero.
Fast wheels and a gun. Hunts marksmen and big guns.|Ruedas rápidas y un arma. Caza tiradores y artillería.
Armour that rolls over soldiers. Fears rockets, big guns and aircraft.|Blindaje que pasa por encima de los soldados. Teme a cohetes, artillería y aviones.
Carries six soldiers, and brings down aircraft.|Lleva seis soldados y derriba aviones.
Reaches further than any tower. Keep it guarded.|Llega más lejos que cualquier torre. Tenlo vigilado.
Flies over water, woods and walls. Only guns can reach it.|Vuela sobre agua, bosques y muros. Solo las armas de fuego lo alcanzan.
A fortress that floats.|Una fortaleza que flota.
It also hears submarines close by.|También oye los submarinos cercanos.
Dives in lakes and in very deep water, where nobody sees it.|Se sumerge en los lagos y en aguas muy profundas, donde nadie lo ve.
A shot gives it away.|Un disparo lo delata.
Warships, docks and Radars hear it when it is near.|Los buques de guerra, los muelles y los radares lo oyen cuando está cerca.
The king of Wessex. Fights well, and recovers when he is left in peace.|El rey de Wessex. Pelea bien, y se recupera si lo dejan en paz.
One eye, one arm, one leg. Shoots, commands, and does not retreat.|Un ojo, un brazo, una pierna. Dispara, manda y no retrocede.
He carries no weapon. Heals whoever is near.|No lleva armas. Cura a quien esté cerca.
He carries no weapon either. Keep him alive.|Tampoco lleva armas. Mantenlo con vida.
Gathers, farms, hunts, builds and repairs.|Recolecta, cultiva, caza, construye y repara.
Sword and shield. Good for a long time, and cheap.|Espada y escudo. Buena durante mucho tiempo, y barata.
Spear and shield. Stops riders.|Lanza y escudo. Para a los jinetes.
Shoots from afar, helpless up close.|Dispara de lejos, indefenso de cerca.
Throws javelins. The cheap answer to archers.|Lanza jabalinas. La respuesta barata a los arqueros.
Shoots from the saddle and is gone.|Dispara desde la silla y desaparece.
Slow to load, terrible when it fires.|Lento al cargar, terrible al disparar.
Fast, sees far, and is hard to win over.|Rápido, ve lejos y es difícil de convertir.
Heavy rider. Breaks through anything but spears and camels.|Jinete pesado. Lo atraviesa todo, menos lanzas y camellos.
Taller than a horse, and horses fear it.|Más alto que un caballo, y los caballos le temen.
Its bolts go through a whole row.|Sus virotes atraviesan una fila entera.
Made for gates and walls. Arrows do nothing to it, and four soldiers can hide inside.|Hecho para puertas y murallas. Las flechas no le hacen nada, y dentro se esconden cuatro soldados.
Throws stones into a crowd. Friends get hurt too.|Lanza piedras contra la multitud. También hiere a los amigos.
Breaks walls and engines from afar.|Rompe murallas y máquinas desde lejos.
Throws stones from very far. Must be set up before it can throw.|Lanza piedras desde muy lejos. Hay que montarlo antes de que pueda lanzar.
Blows itself up at a wall.|Se hace explotar contra una muralla.
Carries a fire: keeps troops warm in a harsh winter and heals them.|Lleva fuego: da calor a las tropas en un invierno duro y las cura.
Heals, wins enemies over, and carries relics home.|Cura, convierte enemigos y lleva reliquias a casa.
Send it to somebody else’s market: the further, the more gold.|Mándala al mercado de otro: cuanto más lejos, más oro.
Keep them alive, or the match is lost.|Mantenlo con vida, o se pierde la partida.
Fishes, and works fish traps.|Pesca y trabaja las trampas para peces.
Carries twelve people over the water.|Lleva a doce personas por el agua.
Sails to somebody else’s dock and brings gold home.|Navega al muelle de otro y trae oro a casa.
The backbone of a fleet.|La columna vertebral de una flota.
Burns ships close by.|Quema barcos de cerca.
Blows itself up among ships.|Se hace explotar entre los barcos.
Breaks buildings on the shore from far out.|Rompe edificios de la costa desde mar adentro.
Belongs to whoever finds it. A villager turns it into food.|Es de quien la encuentra. Un aldeano la convierte en comida.
Food, if somebody can catch it.|Comida, si alguien logra atraparlo.
Much food, and it fights back. Send three or more.|Mucha comida, y se defiende. Manda a tres o más.
Opens archers, riders, the blacksmith, the market, towers and stone walls.|Abre arqueros, jinetes, la herrería, el mercado, torres y murallas de piedra.
Opens castles, knights, siege engines, monks and the university.|Abre castillos, caballeros, máquinas de asedio, monjes y la universidad.
Opens trebuchets, cannons, the last improvements of the Middle Ages and the Wonder.|Abre trabuquetes, cañones, las últimas mejoras de la Edad Media y la Maravilla.
Opens line infantry, rifles, field guns, ironclads and the Power Plant.|Abre infantería de línea, cazadores, cañones de campaña, acorazados de vapor y la Central Eléctrica.
Opens tanks, armoured cars, machine guns, submarines, biplanes and the Airfield. Now you choose a government.|Abre tanques, carros blindados, ametralladoras, submarinos, biplanos y el Aeródromo. Ahora eliges un gobierno.
Opens assault soldiers, rockets, helicopters, satellites, the Radar, the Research Lab and the Missile Base.|Abre soldados de asalto, cohetes, helicópteros, satélites, el Radar, el Laboratorio y la Base de Misiles.
Opens powered armour, walkers, star fighters, beams and shields, and gives your buildings the power of your government.|Abre armaduras motorizadas, caminantes, cazas estelares, rayos y escudos, y da a tus edificios el poder de tu gobierno.
spearmen|lanceros
swordsmen|espadachines
archers|arqueros
skirmishers|hostigadores
cavalry archers|arqueros a caballo
hand cannons|arcabuceros
light cavalry|caballería ligera
knights|caballeros
camels|camellos
scorpions|escorpiones
rams|arietes
mangonels|mangoneles
trebuchets|trabuquetes
cannons|cañones
buildings|edificios
siege engines|máquinas de asedio
monks|monjes
villagers|aldeanos
galleys|galeras
fire ships|brulotes
demolition ships|barcos explosivos
petards|petarderos
line soldiers|soldados de línea
grenadiers and rockets|granaderos y cohetes
marksmen|tiradores
fast raiders|jinetes veloces
tanks|tanques
armoured cars|carros blindados
big guns|artillería
aircraft|aviones
capital ships|grandes buques
submarines|submarinos
Strong against {}.|Fuerte contra {1}.
Weak against {}.|Débil contra {1}.
Being worked on|En marcha
Needs the {}|Requiere la {1}
First study {}|Primero investiga: {1}
First build a {}|Primero construye: {1}
First build an {}|Primero construye: {1}
First build two of these: {}|Primero construye dos de estos: {1}
First build one more of these: {}|Primero construye uno más de estos: {1}
Not yet|Todavía no
Cutting wood|Cortando madera
Picking berries|Recogiendo bayas
Cutting stone|Picando piedra
Digging gold|Sacando oro
Taking meat|Cortando carne
Fishing|Pescando
Waiting|Esperando
On the way|En camino
Advancing|Avanzando
Farming|Cultivando
Bringing goods home|Llevando la carga
Building|Construyendo
Repairing|Reparando
Getting in|Entrando
Fetching a relic|Buscando una reliquia
Preaching|Predicando
Hunting|Cazando
Trading|Comerciando
Guarding|Escoltando
Throwing at the ground|Disparando al suelo
On patrol|De patrulla
Line|Línea
line|línea
Shields in front, bows behind.|Escudos delante, arcos detrás.
Block|Bloque
block|bloque
Close together, for narrow ways.|Muy juntos, para caminos estrechos.
Loose|Suelta
loose|suelta
Far apart, so that thrown stones hit few.|Separados, para que las piedras den a pocos.
Wings|Alas
wings|alas
Two halves that close in from both sides.|Dos mitades que cierran por ambos lados.
Attack|Atacar
Go after every enemy in sight.|Perseguir a todo enemigo a la vista.
Defend|Defender
Fight what comes near, then go back to this spot.|Pelear con lo que se acerque y volver a este sitio.
Stand|Firmes
Do not move at all, only fight what is in reach.|No moverse nada, pelear solo con lo que esté al alcance.
Peace|Paz
Never fight, whatever happens. Only when you order an attack yourself.|No pelear nunca, pase lo que pase. Solo cuando tú mismo ordenes un ataque.
## governments
Flies|Vuela
Mends itself|Se repara solo
Goes underground|Se mete bajo tierra
Takes over in {} seconds|Toma el poder en {1} segundos
Your government|Tu gobierno
One revolution in every age is enough|Con una revolución por edad basta
First land all your ships|Primero aterriza todas tus naves
One revolution at a time|Una revolución a la vez
from the Space Age on.|desde la Edad Espacial.
Another line takes a revolution: {} seconds in which nobody works and nothing is trained, once in every age.|Cambiar de línea exige una revolución: {1} segundos en los que nadie trabaja ni se entrena nada, una vez por edad.
The first choice costs nothing. Until you choose, your people live under the one that is lit.|La primera elección no cuesta nada. Hasta que elijas, tu gente vive bajo el que está iluminado.
## the trees
comes with the age|llega con la edad
new unit|unidad nueva
Unit tree|Árbol de unidades
Trained at|Se entrena en
from the start|desde el principio
from the {}|desde la {1}
Every people has one special unit. Each has an elite upgrade in the {}.|Cada pueblo tiene una unidad especial. Cada una tiene una mejora de élite en la {1}.
No longer trained|Ya no se entrena
Some peoples only|Solo algunos pueblos
stand-in picture|imagen provisional
the same unit gets better, also those you already have.|la misma unidad mejora, también las que ya tienes.
a new unit takes over its work. The old ones you still have go on fighting as they are.|una unidad nueva toma su lugar. Las viejas que aún tengas siguen peleando como están.
The town|La villa
The army|El ejército
Walls and towers|Murallas y torres
Already yours.|Ya es tuyo.
Being worked on.|En marcha.
Its time is over.|Su época ya pasó.
You can have it now.|Ya puedes tenerlo.
Comes with the {}.|Llega con la {1}.
Needs: {}.|Requiere: {1}.
Where every realm begins.|Donde empieza todo reino.
Wants two different ones of these: {}.|Pide dos distintos de estos: {1}.
after a {}|después de: {1}
after an {}|después de: {1}
study {}|investigar: {1}
from age {}|desde la edad {1}
yours|tuyo
can be had now|disponible ahora
Every building with all it trains and teaches, age by age.|Cada edificio con todo lo que entrena y enseña, edad por edad.
Tap anything to read about it.|Toca cualquier cosa para leer sobre ella.
`;

const FRIENDS = `
Village|Aldea
Forest|Bosque
Trebuchet stone|Piedra de trabuquete
Cannonball|Bala de cañón
Powder keg|Barril de pólvora
Artillery shell|Proyectil de artillería
Thermobaric bomb|Bomba termobárica
Small nuke|Bomba nuclear pequeña
Six small nukes|Seis bombas nucleares pequeñas
Full speed|Velocidad normal
Slow|Lento
Very slow|Muy lento
Stopped|Detenido
One hit|Un golpe
Barrage|Ráfaga
One hit or many|Un golpe o muchos
How fast time runs|Qué tan rápido pasa el tiempo
Doors closed|Puertas cerradas
Doors open|Puertas abiertas
The blast doors of the communists|Las puertas blindadas de los comunistas
Build everything up again|Reconstruir todo
Proving ground|Campo de pruebas
Choose a weapon and tap the ground.|Elige un arma y toca el suelo.
Everything behaves as in a match.|Todo se comporta como en una partida.
Back to the map editor|Volver al editor de mapas
Building eight towns|Construyendo ocho pueblos
Bringing the powder|Trayendo la pólvora
Try weapons on this land|Probar armas en este mapa
Set off every weapon of the game and watch what it does to trees, houses and people.|Detona todas las armas del juego y mira lo que les hacen a los árboles, las casas y la gente.
Your land stays as it is.|Tu mapa queda como está.
On this land|En este mapa
On a land with towns of every age|En un mapa con pueblos de todas las épocas
## playing together and watching
just begun|recién empezada
{} min|{1} min
{} h {} min|{1} h {2} min
Being played now|Se está jugando ahora
Waiting for players|Esperan jugadores
Sit down at this table|Sentarse a esta mesa
Anybody may join|Puede entrar cualquiera
Only with the code|Solo con el código
Your table is in the list of “Play with friends” until you begin.|Tu mesa aparece en la lista de «Jugar con amigos» hasta que empieces.
Your table is in no list. Friends need the code or the link.|Tu mesa no aparece en ninguna lista. Los amigos necesitan el código o el enlace.
Going to the table…|Vamos a la mesa…
This table is not there any more.|Esta mesa ya no está.
{} has found your table in the list|{1} encontró tu mesa en la lista
Their own land|Su propio terreno
{} computer players|{1} jugadores de la computadora
{} computer player|{1} jugador de la computadora
Watch|Mirar
Watch this match|Mirar esta partida
The place where matches are listed does not answer.|El lugar donde se anuncian las partidas no responde.
Trying again…|Intentando de nuevo…
Nobody is playing at the moment. Open a table, and everybody can watch you.|Nadie está jugando en este momento. Abre una mesa, y todos podrán mirarte.
{} matches are played with another version of the game. Load the page again to see them.|{1} partidas se juegan con otra versión del juego. Vuelve a cargar la página para verlas.
{} match is played with another version of the game. Load the page again to see it.|{1} partida se juega con otra versión del juego. Vuelve a cargar la página para verla.
Looking for matches…|Buscando partidas…
On the website you play alone or make lands.|En el sitio web juegas solo o creas terrenos.
Friends play together over the network at home:|Los amigos juegan juntos en la red de casa:
Look again|Buscar de nuevo
Not now|Ahora no
The host is gone for the moment. The table waits, or somebody else takes it over…|El anfitrión se fue por un momento. La mesa espera, o alguien más la toma…
The connection is gone. Calling again…|Se perdió la conexión. Llamando de nuevo…
{} has stopped the clock|{1} paró el reloj
Sit down and play|Sentarse y jugar
Only watch|Solo mirar
Send the link to watch|Enviar el enlace para mirar
Others can watch with this code|Otros pueden mirar con este código
Come and watch our match of Aetas Imperio. The table is {}.|Ven a mirar nuestra partida de Aetas Imperio. La mesa es {1}.
Come and watch this match of Aetas Imperio.|Ven a mirar esta partida de Aetas Imperio.
You are watching|Estás mirando
{} begins the match.|{1} empieza la partida.
begins the match.|empieza la partida.
The match could not be opened. Load the page again.|No se pudo abrir la partida. Vuelve a cargar la página.
Back to the table|Volver a la mesa
You are at the table {}. Waiting for the host…|Estás en la mesa {1}. Esperando al anfitrión…
Waiting for the match…|Esperando la partida…
Perhaps they are sending the link to somebody at this moment. If they do not come back, the table is yours after a while.|Quizá le está enviando el enlace a alguien ahora mismo. Si no vuelve, la mesa será tuya dentro de un rato.
The player who keeps it does not answer at the moment.|La persona que la tiene no responde en este momento.
With voice|Con voz
Without voice|Sin voz
Friends scan this, or open|Los amigos escanean esto, o abren
The browser warns once, because the certificate was made on this computer. Choose to go on (on an iPad: Show Details, then visit).|El navegador avisa una vez, porque el certificado se hizo en esta computadora. Elige continuar (en un iPad: Mostrar detalles y luego visitar).
Opens without any warning, but the microphone stays off.|Se abre sin avisos, pero el micrófono queda apagado.
One computer opens the party, everybody else joins it from a browser on the same network.|Una computadora abre la reunión y los demás entran desde un navegador en la misma red.
On that computer, open the folder of the game and double-click|En esa computadora, abre la carpeta del juego y haz doble clic en
. It shows the address for your friends, with a code to scan.|. Muestra la dirección para tus amigos, con un código para escanear.
There is no table with this code any more. Ask your friend for a new one, or open a table yourself.|Ya no hay ninguna mesa con este código. Pide otro a tu amigo, o abre tú una mesa.
This table is full.|Esta mesa está llena.
The place where friends meet does not answer. Look at your internet connection and try again.|El lugar de encuentro no responde. Revisa tu conexión a internet e inténtalo de nuevo.
That did not work. Try it once more.|Eso no funcionó. Inténtalo otra vez.
Going to the match…|Yendo a la partida…
Looking for the table {}…|Buscando la mesa {1}…
Opening a table…|Abriendo una mesa…
When the next match begins, you see it at once.|Cuando empiece la próxima partida, la verás enseguida.
This match is over.|Esta partida terminó.
Code|Código
The code of the table|El código de la mesa
Up to sixteen players, wherever they are, each on their own phone, tablet or computer.|Hasta dieciséis jugadores, estén donde estén, cada uno en su teléfono, tableta o computadora.
Open a table|Abrir una mesa
or go straight to a friend’s table|o ve directo a la mesa de un amigo
Join|Entrar
All in one house, without the internet?|¿Todos en una casa, sin internet?
Send the link|Enviar el enlace
Come and play Aetas Imperio with me. The table is {}.|Ven a jugar Aetas Imperio conmigo. La mesa es {1}.
Link to watch|Enlace para mirar
Come and watch us play Aetas Imperio. The table is {}.|Ven a vernos jugar Aetas Imperio. La mesa es {1}.
Friends scan this, open the link, or type the code|Los amigos escanean esto, abren el enlace o escriben el código
Once you play, anybody can find your match in the list and watch it. They hear you, and you hear them, only when one of you lets them in.|Cuando empiecen a jugar, cualquiera puede encontrar su partida en la lista y mirarla. Solo se oirán con ellos si alguno de ustedes los deja entrar.
Copied. Paste it to your friends|Copiado. Pégaselo a tus amigos
You and your friend have different versions of the game. Load the page again, both of you, and it will fit.|Tú y tu amigo tienen versiones distintas del juego. Vuelvan los dos a cargar la página y funcionará.
The players have left, and the table is closed.|Los jugadores se fueron y la mesa está cerrada.
This table was opened with an older version of the game, which knows no spectators. Your friends have to load the page again.|Esta mesa se abrió con una versión vieja del juego, que no admite espectadores. Tus amigos tienen que volver a cargar la página.
Attack here!|¡Ataquen aquí!
Help me here!|¡Ayúdenme aquí!
Look here!|¡Miren aquí!
On my way!|¡Voy en camino!
Wait for me|Espérenme
I need food|Necesito comida
I need gold|Necesito oro
Good luck!|¡Suerte!
Well played!|¡Bien jugado!
Good game!|¡Buena partida!
Shall we make peace?|¿Hacemos las paces?
I am coming for you!|¡Voy por ti!
One moment, please|Un momento, por favor
Allies|Aliados
Everybody|Todos
Spectators|Espectadores
Write to your allies|Escribe a tus aliados
Write to everybody|Escribe a todos
Write to the other spectators|Escribe a los demás espectadores
Only your allies read this|Solo lo leen tus aliados
Everybody reads this, also those who watch|Lo leen todos, también quienes miran
Only the others who watch read this|Solo lo leen los demás que miran
Your allies see the place you are looking at|Tus aliados ven el lugar que estás mirando
Your voice|Tu voz
Go there|Ir allí
Say something ( Enter; with Shift to everybody )|Di algo ( Intro; con Mayús, a todos )
Well done!|¡Bien hecho!
What a battle!|¡Qué batalla!
Did you see that?|¿Vieron eso?
Who will win?|¿Quién ganará?
Ask the players to let you talk|Pide a los jugadores que te dejen hablar
Turn on the microphone|Encender el micrófono
Turn off the microphone|Apagar el micrófono
Ask to talk with them|Pedir hablar con ellos
The others hear you|Los demás te oyen
Silenced. Press to hear them again.|Silenciado. Pulsa para volver a oír.
Voice is linked. Press to silence.|Voz conectada. Pulsa para silenciar.
Voice is linked through the host. Press to silence.|Voz conectada a través del anfitrión. Pulsa para silenciar.
Linking voice…|Conectando la voz…
No voice|Sin voz
You have just asked. Give them a moment.|Acabas de pedirlo. Dales un momento.
The players see that you would like to talk. One of them can let you in.|Los jugadores ven que quieres hablar. Uno de ellos puede dejarte entrar.
Browsers only hand out the microphone on a safe address. Open the game there and you can talk. The browser will warn once, because the certificate was made at home: choose to continue.|Los navegadores solo dan el micrófono en una dirección segura. Abre el juego allí y podrás hablar. El navegador avisará una vez, porque el certificado se hizo en casa: elige continuar.
This browser does not hand out the microphone here.|Este navegador no da el micrófono aquí.
Go to the safe address|Ir a la dirección segura
The browser has blocked the microphone. Allow it for this page and press again.|El navegador bloqueó el micrófono. Permítelo para esta página y pulsa otra vez.
No microphone was found.|No se encontró ningún micrófono.
The microphone could not be opened.|No se pudo abrir el micrófono.
Let in|Dejar entrar
They can talk with all of you, until somebody takes them out again|Puede hablar con todos ustedes, hasta que alguien lo saque otra vez
Say something|Di algo
All|Todos
Who hears you|Quién te oye
Watching. Until a player lets you in, only the others who watch read what you write.|Estás mirando. Hasta que un jugador te deje entrar, solo los demás espectadores leen lo que escribes.
{} people are watching|{1} personas están mirando
Watching|Mirando
Ask to talk|Pedir la palabra
may talk|puede hablar
Take out|Sacar
Nobody but the other spectators hears them any more|Ya solo lo oyen los demás espectadores
They can talk with all of you|Puede hablar con todos ustedes
{} would like to talk|{1} quiere hablar
would like to talk|quiere hablar
no line|sin conexión
no picture|sin imagen
The players|Los jugadores
See everything|Ver todo
Soldiers|Soldados
See with their eyes|Ver con sus ojos
This realm has fallen|Este reino ha caído
Being built|En construcción
{} inside|{1} adentro
{} is under attack|{1} está bajo ataque
{} attacks {}|{1} ataca a {2}
Battle: {} against {}|Batalla: {1} contra {2}
Battle of {} sides: {}|Batalla de {1} bandos: {2}
A great battle: {} have fallen, and it goes on|Gran batalla: ya cayeron {1}, y sigue
The battle is over. Fallen: {}|Terminó la batalla. Caídos: {1}
{} is losing villagers|{1} está perdiendo aldeanos
{} has lost a {}|{1} perdió: {2}
{} has lost an {}|{1} perdió: {2}
{} has built a {}|{1} construyó: {2}
{} has built an {}|{1} construyó: {2}
The walls of {} are breached|Abrieron brecha en las murallas de {1}
A monk of {} carries a relic|Un monje de {1} lleva una reliquia
{} of {} now serves {}|{1} de {2} ahora sirve a {3}
{} sends {}: {} {}|{1} envía a {2}: {3} {4}
{} has a missile ready|{1} tiene un misil listo
{} has launched a missile at {}!|¡{1} lanzó un misil contra {2}!
The missile has struck: {} dead, {} buildings gone|Cayó el misil: {1} muertos, {2} edificios perdidos
The missile has struck empty ground|El misil cayó en tierra vacía
The ground there is poisoned|El suelo de allí quedó envenenado
The danger is over|Pasó el peligro
The buildings of {} go underground|Los edificios de {1} se esconden bajo tierra
The buildings of {} take off|Los edificios de {1} despegan
People of {} are drowning|Se ahoga gente de {1}
In the lead: {}|A la cabeza: {1}
Alerts|Avisos
Important|Importantes
None|Ninguno
Follow the action|Seguir la acción
The view goes to battles by itself, until you touch the land|La vista va sola a las batallas, hasta que toques el mapa
Go there ( space )|Ir allí ( espacio )
Wonder of {}: {}|Maravilla de {1}: {2}
Relics of {}: {}|Reliquias de {1}: {2}
The fire of {}: {}|El fuego de {1}: {2}
{} has raised a Wonder: one year to hold it|{1} levantó una Maravilla: un año para conservarla
Every relic is with {}|Todas las reliquias están con {1}
{} played|{1} jugados
## what the table itself says (server/referee.js)
The players have left the match.|Los jugadores dejaron la partida.
{} is away: a computer keeps the seat|{1} se fue: la computadora ocupa su lugar
{} is away: their realm stands still|{1} se fue: su reino queda quieto
{} is back|{1} volvió
You are playing in this match yourself. Whoever plays cannot watch it as well.|Tú mismo juegas en esta partida. Quien juega no puede mirarla a la vez.
The host has removed you.|El anfitrión te sacó.
You joined from another window.|Entraste desde otra ventana.
As many people as there is room for are watching this match already. Try another one, or come back in a while.|Ya hay tanta gente mirando esta partida como cabe. Prueba con otra o vuelve dentro de un rato.
To play at this table you need its code. If a friend has sent it to you, load the page again and open their link once more. You can always watch.|Para jugar en esta mesa necesitas su código. Si te lo envió un amigo, vuelve a cargar la página y abre su enlace otra vez. Mirar puedes siempre.
A match is being played. You can watch it, or come back when it is over.|Se está jugando una partida. Puedes mirarla o volver cuando termine.
Every seat is taken. You can still watch.|Todos los lugares están ocupados. Aún puedes mirar.
Guest|Invitado
Nameless|Sin nombre
{} is watching|{1} está mirando
Somebody is watching your match|Alguien está mirando su partida
{} people are watching your match|{1} personas están mirando su partida
Not so fast: nobody can read that quickly.|No tan rápido: nadie alcanza a leer eso.
{} would like to talk with you|{1} quiere hablar con ustedes
{} lets you talk with them: turn on your microphone|{1} te deja hablar con ellos: enciende tu micrófono
{} lets {} talk with you|{1} deja que {2} hable con ustedes
{} has taken you out of the talk|{1} te sacó de la conversación
{} has taken {} out of the talk|{1} sacó a {2} de la conversación
## the workshop for lands, codes, and looking at everything
Grass|Hierba
Meadow|Prado
Sand|Arena
Crags|Riscos
Marsh|Pantano
Slow to cross, nothing can be built on it|Lento de cruzar; no se puede construir encima
Hill|Colina
High ground with soft sides|Terreno alto de laderas suaves
Cliffs|Acantilados
High ground with steep sides|Terreno alto de laderas empinadas
Level|Aplanar
Takes high ground down again|Vuelve a bajar el terreno alto
River|Río
Freezes in winter|Se congela en invierno
Deep lake|Lago hondo
Never freezes|Nunca se congela
Ford|Vado
Draw it across water|Trázalo a través del agua
Reed marsh|Carrizal
Ships and soldiers both cross it, slowly|Lo cruzan barcos y soldados, despacio
Woods|Bosque
Berries|Bayas
Draw it on water|Dibújalo en el agua
Clear away|Limpiar
Heights|Alturas
Water|Agua
Nature|Naturaleza
Resources|Recursos
Brush|Pincel
Kind|Tipo
Things|Cosas
Buildings, troops, animals, scenery|Edificios, tropas, animales, paisaje
Southern|Meridional
Desert|Desierto
Steppe|Estepa
Jungle|Selva
Marshland|Marisma
Northern|Nórdico
Free|Libre
Two sides|Dos lados
Four sides|Cuatro lados
New land|Terreno nuevo
There is no room for it here|Aquí no hay lugar
A land has room for sixteen players|En un terreno caben dieciséis jugadores
Players: where they begin|Jugadores: dónde empiezan
: where they begin|: dónde empiezan
Brush {}|Pincel {1}
Paint the same for the other players|Pintar lo mismo para los demás jugadores
Back to my land|Volver a mi terreno
Music is off|La música está apagada
Music is on|La música está encendida
Season|Estación
Undo|Deshacer
Do it again|Rehacer
Play it|Jugarlo
The showcase|La vitrina
Go on looking|Seguir mirando
Your land|Tu terreno
Give it a name|Ponle un nombre
This file does not open|Este archivo no se abre
Name|Nombre
Climate|Clima
Everybody begins with|Todos empiezan con
A Town Center|Un Centro Urbano
Only what stands here|Solo lo que hay aquí
Keep it|Guardarlo
Land {}|Terreno {1}
Kept|Guardado
“{}” is on the table now, alone and with friends, for up to {} players.|“{1}” ya está en la mesa, solo y con amigos, para hasta {2} jugadores.
Start a new one|Empezar uno nuevo
Open one of yours|Abrir uno tuyo
See every unit and building|Ver todas las unidades y edificios
Save as a file|Guardar como archivo
Open a file|Abrir un archivo
Go on painting|Seguir pintando
Your lands|Tus terrenos
Throw away {}|Tirar {1}
Throw it away?|¿Tirarlo?
“{}” will be gone for good.|“{1}” desaparecerá para siempre.
Throw it away|Tirarlo
A new land|Un terreno nuevo
Begin with|Empezar con
Empty grass|Hierba vacía
Everything is up to you.|Todo depende de ti.
Size|Tamaño
Goods and time|Bienes y tiempo
People|Gente
Buildings|Edificios
+1000 of all|+1000 de todo
All studies|Todas las investigaciones
Fast work|Trabajo rápido
Finish buildings|Terminar edificios
Heal everybody|Curar a todos
Show the land|Mostrar el terreno
Computers sleep|La computadora duerme
Remove chosen|Quitar lo elegido
Win|Ganar
Rule|Gobernar
Missile ready|Misil listo
Speed|Velocidad
For me|Para mí
For {}|Para {1}
A whole town|Una villa entera
Army of 20|Ejército de 20
Army of 50|Ejército de 50
Special units|Unidades especiales
River peoples|Pueblos del río
Mountain peoples|Pueblos de la montaña
Coast peoples|Pueblos de la costa
Steppe peoples|Pueblos de la estepa
Units and buildings|Unidades y edificios
Blue|Azul
Red|Rojo
Green|Verde
Purple|Violeta
Orange|Naranja
Teal|Turquesa
Pink|Rosa
Black|Negro
Lime|Lima
Sky blue|Celeste
Brown|Marrón
Burgundy|Granate
Navy|Azul marino
Magenta|Magenta
White|Blanco
Player colour|Color del jugador
The squares every building takes|Las casillas que ocupa cada edificio
Squares|Casillas
All planned buildings|Todos los edificios previstos
All units|Todas las unidades
Ships|Barcos
Every unit|Todas las unidades
still to make|falta por hacer
Walk|Caminar
Whole|Entero
Damaged|Dañado
Burning|En llamas
Collapsed|Derrumbado
Units|Unidades
Goods|Bienes
Defence|Defensa
Steel, oil and power|Acero, petróleo y energía
The plan|El plano
It is a ship and stands on landing legs. It takes off, hovers, and flies to any free place.|Es una nave y se apoya en patas de aterrizaje. Despega, flota y vuela a cualquier lugar libre.
It repairs itself: a while after the last hit, small machines put back what came off. Only what has collapsed is lost.|Se repara solo: un rato después del último golpe, pequeñas máquinas vuelven a poner lo que se cayó. Solo se pierde lo que se derrumbó.
It can go underground. Blast doors close over it, and only a tenth of every hit gets through them. That is what they are for when Defcon sounds. Down there nobody works.|Puede meterse bajo tierra. Unas puertas blindadas se cierran sobre él, y solo pasa la décima parte de cada golpe. Para eso están cuando suena el Defcon. Allá abajo nadie trabaja.
A friend's {}|{1} de un amigo
tile by tile|casilla por casilla
The blast doors held|Las puertas blindadas aguantaron
the same for everybody|igual para todos
This place is kept free for it. It comes in the {}.|Este lugar se guarda para él. Llega en la {1}.
{}, {}. One tile wide, as long as you like.|{1}, {2}. Una casilla de ancho, tan largo como quieras.
{}, {}. {} × {} tiles.|{1}, {2}. {3} × {4} casillas.
The Steam Age of this place: {}.|La Edad del Vapor de este lugar: {1}.
Built in the style of {}: {}|Construido al estilo de {1}: {2}
There is no room for it there|Ahí no hay lugar
A nuclear strike is on its way.|Viene un ataque nuclear.
Land here|Aterrizar aquí
Stay in the air|Quedarse en el aire
Hide underground|Esconder bajo tierra
Tap a free place, and it flies there.|Toca un lugar libre, y vuela hasta allí.
It is on its way down.|Está bajando.
The blast doors close over it, and only a tenth of every hit gets through them.|Las puertas blindadas se cierran sobre él, y solo pasa la décima parte de cada golpe.
It is coming up.|Está subiendo.
It is repairing itself. Hit it again, and it starts over.|Se está reparando. Golpéalo otra vez y vuelve a empezar.
Land all|Aterrizar todos
Damage all|Dañar todos
Region|Región
Power|Poder
Finished models|Modelos terminados
Whole plan|Plano entero
Build other houses in the same places|Construir otras casas en los mismos lugares
Other houses|Otras casas
Real surfaces on the buildings, or the plain sketch|Superficies reales en los edificios, o el boceto simple
Textures|Texturas
Go to|Ir a
Troops|Tropas
Later|Después
Wild|Salvaje
Scenery|Paisaje
Rocks|Rocas
Plants|Plantas
Turn left|Girar a la izquierda
Turn right|Girar a la derecha
As it falls|Como caiga
Size {}|Tamaño {1}
Boulder|Peñasco
Broken rock|Roca partida
Split rock|Roca agrietada
Flat rock|Roca plana
Rubble|Cascotes
River stones|Piedras de río
Rock ledge|Repisa de roca
Rock face|Pared de roca
Rock needle|Aguja de roca
Rock arch|Arco de roca
Waterfall|Cascada
Bamboo|Bambú
Banana plant|Bananera
Tree fern|Helecho arbóreo
Coconut palm|Cocotero
Royal palm|Palma real
Fan palm|Palma de abanico
Kapok tree|Ceiba
Fig tree|Higuera
Rain tree|Samán
Oak|Roble
Beech|Haya
Maple|Arce
Birch|Abedul
Poplar|Álamo
Willow|Sauce
Spruce|Abeto rojo
Scots pine|Pino silvestre
Larch|Alerce
Umbrella pine|Pino piñonero
Date palm|Palma datilera
Acacia|Acacia
Joshua tree|Árbol de Josué
Quiver tree|Árbol carcaj
Giant cactus|Cactus gigante
Organ pipe cactus|Cactus órgano
Flowering agave|Agave en flor
Player {}|Jugador {1}
The wild|La naturaleza
## own rules on the screen of a match
You cannot pay for it yet.|Todavía no puedes pagarlo.
Not ready yet.|Aún no está listo.
It has been used up.|Ya está gastado.
Its time has not come yet.|Todavía no ha llegado su momento.
It asks for a place on the land.|Pide un lugar en el mapa.
Rules of this match|Reglas de esta partida
Examples|Ejemplos
All together|Todos juntos
More kinds of game|Más tipos de partida
More, or your own|Más, o el tuyo
Read the rules|Leer las reglas
Your own|Tuyos
yours, checked|tuyo, comprobado
yours, not checked yet|tuyo, aún sin comprobar
Make your own kind of game in the rules workshop: with blocks that read like sentences, or with the help of an AI.|Crea tu propio tipo de partida en el taller de reglas: con piezas que se leen como frases, o con la ayuda de una IA.
To the rules workshop|Ir al taller de reglas
Made by {}|Hecho por {1}
Rules of their own|Con reglas propias
This device does not have that kind of game.|Este dispositivo no tiene ese tipo de partida.
Keep it on this device|Guardarlo en este dispositivo
It is on your shelf now|Ya está en tu estante
from the public list|de la lista pública
Look for a game|Busca un juego
This game was made with a newer version. Load the page again to play it.|Este juego se hizo con una versión más nueva. Recarga la página para jugarlo.
This game was made with a newer version.|Este juego se hizo con una versión más nueva.
Load the page again to play it.|Recarga la página para jugarlo.
Play this|Jugar a esto
Looking …|Buscando…
Nothing like that is in the public list.|No hay nada parecido en la lista pública.
Nobody has published a game yet.|Nadie ha publicado un juego todavía.
Yours could be the first.|El tuyo podría ser el primero.
Show more|Mostrar más
From everybody|De todo el mundo
See what other players have made|Mira lo que han hecho otros jugadores
This game is too long for the public list.|Este juego es demasiado largo para la lista pública.
The public list could not read this game.|La lista pública no pudo leer este juego.
This very game is in the public list already.|Este mismo juego ya está en la lista pública.
You have twenty games in the public list.|Tienes veinte juegos en la lista pública.
Take one out first.|Quita uno primero.
The public list is full at the moment.|La lista pública está llena en este momento.
Too many games are arriving at the moment.|Están llegando demasiados juegos en este momento.
Try again a little later.|Inténtalo un poco más tarde.
This game is not in the public list any more.|Este juego ya no está en la lista pública.
The public list does not answer.|La lista pública no responde.
Try again in a moment.|Inténtalo de nuevo en un momento.
This is one of the examples: everybody has it already.|Este es uno de los ejemplos: ya lo tiene todo el mundo.
There is no room left on this device|No queda sitio en este dispositivo
they did what the rules asked for.|cumplieron lo que pedían las reglas.
nobody else is left.|no queda nadie más.
You did what the rules of this match asked for.|Cumpliste lo que pedían las reglas de esta partida.
The others did what the rules of this match asked for.|Los demás cumplieron lo que pedían las reglas de esta partida.
Nobody else is left.|No queda nadie más.
Your side has fallen.|Tu bando ha caído.
Tap the counters at the top to read all rules.|Toca los contadores de arriba para leer todas las reglas.
All rules are in the menu.|Todas las reglas están en el menú.
Tap the place on the land where it should happen.|Toca el lugar del mapa donde debe ocurrir.
The horde is coming!|¡Viene la horda!
The horde|La horda
{}: they come to help you|{1}: vienen a ayudarte
{} gets help|{1} recibe ayuda
There is fighting for {}|Se lucha por {1}
Nobody holds {} any more|Ya nadie ocupa {1}
You hold {}|Ocupas {1}
{} holds {}|{1} ocupa {2}
a place|un lugar
`;
const and = (last) => (/^h?i(?!e)/i.test(last) ? ' e ' : ' y '), es = table([HOUSE, STUDIES, PAGES, MATCH, FRIENDS, TALE].join('\n'), and);
for (const [k, text] of Object.entries(SPOKEN)) if (LINES[k]) es.exact.set(LINES[k][1], text);
/** Further lines, for names that only one version of the game has. */
export const more = (text) => { const t = table(text, and); for (const [k, v] of t.exact) if (!es.exact.has(k)) es.exact.set(k, v); for (const f of t.forms) if (!es.forms.some((g) => g[2] === f[2])) { const says = (q) => q[2].length - q[2].split('{}').length * 2, i = es.forms.findIndex((g) => says(g) < says(f)); es.forms.splice(i < 0 ? es.forms.length : i, 0, f); } };
export default es;
