"""The voices of the later ages: workers, riflemen, gunners, crews, pilots, engineers, and the controller with the news. Same maker,
same checks and same rules as people.py (preset voices only, every line written for this game); it writes people2.mp3 + people2.json.
  python people_later.py speak <work> --take 0 | listen <work> | pack <work> <public/audio>"""
import os, sys, shutil, tempfile; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); import people as P
P.ProcessPoolExecutor = P.ThreadPoolExecutor
RADIO = 'highpass=f=330,lowpass=f=3300,equalizer=f=1500:t=q:w=1:g=4,acrusher=bits=9:mix=0.22:mode=lin'; HELMET = 'highpass=f=240,lowpass=f=4300,equalizer=f=900:t=q:w=1.2:g=4,chorus=0.7:0.6:18:0.25:0.6:1.4'
P.TONE.update(radio=RADIO, helmet=HELMET, control='highpass=f=200,lowpass=f=5200,equalizer=f=2600:t=q:w=1:g=3')
P.CAST = {
 'hand1': ('vivian', 'A cheerful factory woman answering her foreman over the machines: quick, friendly, British English.', 0.98, 1.05, 'clear'),
 'hand2': ('aiden', 'A stolid bricklayer of the industrial north: dry humour, unhurried, British English.', 0.90, 1.04, 'warm'),
 'rifle1': ('ryan', 'A Victorian sergeant answering his captain on the parade ground: clipped, loud, proud, British English.', 0.93, 1.06, 'dark'),
 'rifle2': ('serena', 'A steady infantrywoman answering an officer in a trench: firm, quick, unafraid.', 0.96, 1.06, 'clear'),
 'gunc1': ('ryan', 'A deaf old gunner shouting beside his cannon: deep, slow, very loud, cheerful.', 0.82, 1.06, 'dark'),
 'armor1': ('ryan', 'A tank commander speaking into a throat microphone over a loud engine: low, dry, sure.', 0.88, 1.06, 'radio'),
 'wing1': ('sohee', 'A young aviator speaking over the radio: bright, bold, amused.', 0.97, 1.05, 'radio'),
 'wing2': ('aiden', 'A calm pilot speaking over the radio: relaxed, exact, half a smile.', 0.96, 1.05, 'radio'),
 'steam1': ('ryan', 'The captain of an ironclad speaking through a brass pipe to the engine room: grave, strong, short.', 0.86, 1.05, 'dark'),
 'haul1': ('serena', 'A lorry driver leaning out of the window: easy, warm, a little tired, joking.', 0.95, 1.05, 'warm'),
 'doc1': ('ono_anna', 'A field medic kneeling beside a wounded friend: calm, kind, quick.', 0.97, 1.04, 'warm'),
 'tech1': ('aiden', 'A young engineer answering over a headset: eager, precise, friendly.', 1.0, 1.06, 'radio'),
 'tech2': ('vivian', 'An experienced site engineer answering over a headset: brisk, ironic, sure.', 0.95, 1.06, 'radio'),
 'squad1': ('ryan', 'A modern squad leader speaking quietly into his radio: tight, calm, fast.', 0.94, 1.08, 'radio'),
 'squad2': ('serena', 'A modern soldier speaking into her radio: low, focused, fast.', 0.95, 1.08, 'radio'),
 'vac1': ('ryan', 'A heavy trooper in a sealed suit on a far colony: gravelly, weary, tough, frontier drawl.', 0.86, 1.06, 'helmet'),
 'vac2': ('vivian', 'A veteran trooper in a sealed suit on a far colony: rough, sardonic, unimpressed.', 0.88, 1.06, 'helmet'),
 'net': ('serena', 'A mission controller giving news to everybody on the channel: clear, level, exact, never hurried.', 0.97, 1.03, 'control'),
}
P.L = {
 'hand1': {'pick': ['Morning, chief.', 'What is broken?', 'Sleeves are rolled.', 'When does the shift start?'], 'go': ['Right away.', 'On my way.', 'Down the lane, then.'], 'work': ['Mind your fingers.', 'Bolts first, then beams.', 'That will hold.'], 'fight': ['A spanner will have to do!', 'Off our street!']},
 'hand2': {'pick': ['Tea break is over.', 'Show me the plans.', 'Something wants mending?', 'I have my tools.'], 'go': ['Going.', 'Round the corner.', 'I know the street.'], 'work': ['Done by the whistle.', 'Steady with that crane.', 'Good bricks, these.'], 'fight': ['Right, that is enough!', 'Leave our works alone!']},
 'rifle1': {'pick': ['Company ready.', 'Rifles are loaded.', 'Yes, Captain?', 'Boots are polished.'], 'go': ['By the left, march!', 'Moving up.', 'Keep your spacing.'], 'fight': ['Volley, fire!', 'Hold your ground!', 'Pick your target!', 'Reload, quickly!']},
 'rifle2': {'pick': ['Present and correct.', 'Powder is dry.', 'Where is the trouble?', 'Say the word.'], 'go': ['Double time!', 'Follow the road.', 'Up and over.'], 'fight': ['Steady aim!', 'Give them lead!', 'Nobody breaks the line!', 'Keep firing!']},
 'gunc1': {'pick': ['Gun is ready.', 'Stand clear of the wheels.', 'Give me a range.', 'What did you say?'], 'go': ['Hitch her up.', 'Slow and level.', 'Moving the gun.'], 'fight': ['Shell in, fire!', 'The range is good.', 'Bring that wall down!', 'Again, a little left!']},
 'armor1': {'pick': ['Engine is warm.', 'Hatch is closed.', 'Crew awake. Mostly.', 'Tracks are good.'], 'go': ['Rolling out.', 'Driver, forward.', 'Through it, not around it.'], 'fight': ['Turret on target!', 'Armour in front!', 'Load the heavy one!', 'Keep moving, keep firing!']},
 'wing1': {'pick': ['Tanks are full.', 'The sky is clear.', 'I can see your house from here.'], 'go': ['Climbing.', 'Turning in.', 'Up we go.'], 'fight': ['Coming in low!', 'I have them below me.', 'Diving now!']},
 'wing2': {'pick': ['Up here and waiting.', 'Give me a heading.', 'Light winds today.'], 'go': ['Banking left.', 'On the new course.', 'Nice and easy.'], 'fight': ['Follow the smoke.', 'One pass, then home.', 'Target in sight.']},
 'steam1': {'pick': ['Boilers are lit.', 'Bridge here.', 'Full pressure.'], 'go': ['Engines ahead.', 'New course set.', 'Cutting through.'], 'work': ['Nets are down.', 'Winch it in.'], 'fight': ['Main guns, fire!', 'Turn her side to them!', 'Send her under!']},
 'haul1': {'pick': ['Engine is running.', 'Where does it go?', 'I am paid by the mile.'], 'go': ['Long road, good songs.', 'Shifting up.', 'Taking the wide turn.'], 'work': ['Full load, full price.', 'Delivery!']},
 'doc1': {'pick': ['Where does it hurt?', 'Medic here.', 'Bandages are ready.'], 'go': ['Coming through!', 'Make way, please.', 'I am close, keep breathing.'], 'work': ['Hold still.', 'You will walk again.', 'I have you.'], 'fight': ['Put that down and sit.', 'Nobody else has to fall today.']},
 'tech1': {'pick': ['All lights are green.', 'Toolbox open.', 'Drawings, please.', 'Yes, control?'], 'go': ['Heading over.', 'Route is set.', 'Moving now.'], 'work': ['Welding now.', 'Power comes on tonight.', 'Checking the load.'], 'fight': ['I fix things, remember?', 'Step away from the equipment!']},
 'tech2': {'pick': ['Engineer here.', 'Coffee first. No? All right.', 'What needs power?'], 'go': ['On site in a minute.', 'Following the map.', 'Going.'], 'work': ['Foundations first.', 'Running the cables.', 'This one will last.'], 'fight': ['That was a mistake!', 'Security, please!']},
 'squad1': {'pick': ['Squad ready.', 'Go ahead.', 'Radio check. Good.', 'We hear you.'], 'go': ['Moving.', 'Stay low, stay quick.', 'Crossing now.'], 'fight': ['Contact ahead!', 'Covering fire!', 'Take the left side!', 'Keep their heads down!']},
 'squad2': {'pick': ['Eyes on the street.', 'Listening.', 'Packed and ready.', 'Mark the point.'], 'go': ['Understood.', 'Fall in behind me.', 'Quiet on the radio.'], 'fight': ['Open fire!', 'Push up, push up!', 'They are breaking!', 'Changing magazine!']},
 'vac1': {'pick': ['Suit is sealed.', 'Air for nine hours.', 'Visor down.', 'Colony guard, reporting.'], 'go': ['Heavy boots, long walk.', 'Crossing the yard.', 'On the way.'], 'fight': ['Coils are hot!', 'This is our rock!', 'Hold the airlock!', 'Burn through them!']},
 'vac2': {'pick': ['Dust in every joint.', 'Rifle is charged.', 'Speak up, there is static.', 'Still breathing.'], 'go': ['One small step. Again.', 'Keep the suits together.', 'Walking the line.'], 'fight': ['Full charge!', 'Nobody takes this dome!', 'Send them back to orbit!', 'Fire at will!']},
 'net': {'attacked': ['We are under attack. All units, respond.', 'Contact at the town.'], 'ally': ['An ally is asking for support.'], 'freezing': ['Frost warning. The rivers will freeze soon.'], 'freeze': ['The rivers are frozen. The ice will carry us.'], 'thawing': ['The ice is failing. Clear the rivers now.'], 'charter': ['A new age begins.', 'Progress confirmed. Welcome to a new age.'], 'beacon': ['Enemy Wonder detected. Bring it down.'], 'crowded': ['Housing is full. Build more homes.'], 'relic': ['Relic secured.'], 'relics': ['They hold every relic. Recover them.'], 'ours': ['All relics secured. Hold them.'], 'turned': ['One of our units has changed sides.'], 'joined': ['A new unit has joined us.'], 'bell': ['Alarm. Everybody take shelter.'], 'clear': ['All clear. Return to work.'], 'gift': ['Supplies received from an ally.'], 'truce': ['The treaty has ended.'], 'fallow': ['The fields are idle. We need wood.'], 'king': ['Protect the king.'], 'won': ['Victory. The land is ours.'], 'lost': ['Signal lost. We will be back.'], 'pyre': ['They hold the hill. Time is running out.']},
}
P.LINES = [dict(id=f'{w}_{k}{i + 1}', who=w, text=t) for w, d in P.L.items() for k, l in d.items() for i, t in enumerate(l)]
if __name__ == '__main__':
    a = P.argparse.ArgumentParser(); a.add_argument('do'); a.add_argument('work'); a.add_argument('out', nargs='?'); a.add_argument('--take', type=int, default=0); a = a.parse_args()
    if a.do == 'pack':
        out = a.out; a.out = tempfile.mkdtemp(); P.pack(a); [shutil.copyfile(os.path.join(a.out, 'people' + e), os.path.join(out, 'people2' + e)) for e in ('.mp3', '.json')]; shutil.rmtree(a.out)      # copied, not moved: the file keeps the drive's own time
    else: dict(speak=P.speak, listen=P.listen)[a.do](a)
