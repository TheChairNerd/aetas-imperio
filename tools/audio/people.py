"""The voices of Aetas Imperio: written here, spoken by Qwen3-TTS (Apache 2.0, the model's own preset voices, nobody's voice is
copied), checked by Qwen3-ASR, and packed into one sheet. Runs with ComfyUI's own Python; nothing is downloaded or sent.
  python people.py speak <work> --take 0      (again with --take 1, 2)
  python people.py listen <work>
  python people.py pack <work> <public/audio>"""
import os, sys, json, re, time, difflib, zlib, subprocess, argparse, unicodedata
os.environ['HF_HUB_OFFLINE'] = '1'; os.environ['TRANSFORMERS_OFFLINE'] = '1'
import numpy as np
from concurrent.futures import ProcessPoolExecutor, ThreadPoolExecutor
TTS = 'Qwen/Qwen3-TTS-12Hz-1.7B-CustomVoice'; ASR = 'Qwen/Qwen3-ASR-1.7B'; SR = 24000; TONGUE = 'English'
# speaker, manner, pitch, tempo, tone
CAST = {
 'folk1': ('vivian', 'A cheerful farm woman answering a neighbour across a field: warm, quick, friendly, British English.', 0.97, 1.03, 'clear'),
 'folk2': ('aiden', 'A good-natured village carpenter: easy-going, a little amused, countryside British English.', 0.94, 1.03, 'warm'),
 'foot1': ('ryan', 'A veteran foot soldier answering his captain: short, gruff, steady, loud enough to carry.', 0.90, 1.04, 'dark'),
 'foot2': ('serena', 'A tough woman soldier answering her captain: firm, brisk, confident, loud enough to carry.', 0.94, 1.05, 'clear'),
 'bow1': ('ono_anna', 'A sharp-eyed huntress: low, quick, dry, close to a whisper but clear.', 0.96, 1.03, 'clear'),
 'bow2': ('aiden', 'A lean forest archer: calm, hushed, wry, British English.', 1.0, 1.03, 'clear'),
 'ride1': ('sohee', 'A daring horsewoman calling over the wind: bright, bold, laughing.', 0.96, 1.05, 'clear'),
 'ride2': ('ryan', 'A proud horseman calling over the wind: strong, eager, ringing.', 0.98, 1.05, 'warm'),
 'crew1': ('ryan', 'A big slow siege engineer: very deep, rumbling, patient, deadpan humour.', 0.80, 1.05, 'dark'),
 'monk1': ('aiden', 'An old monk speaking to a stranger at the gate: gentle, slow, kind, a little amused, British English.', 0.86, 1.0, 'warm'),
 'ship1': ('ryan', 'A weathered ship\'s mate calling along the deck against the wind: rough, cheerful, loud.', 0.87, 1.05, 'dark'),
 'ship2': ('serena', 'A young woman at the helm calling to her crew: bright, sure, loud enough for the wind.', 0.98, 1.05, 'clear'),
 'cart1': ('serena', 'A travelling merchant woman making a friendly bargain: smooth, quick, smiling, British English.', 1.0, 1.05, 'warm'),
 'king1': ('ryan', 'An ageing king, tired and kind, speaking to people he trusts: low, slow, dignified, British English.', 0.86, 1.0, 'warm'),
 'her': ('vivian', 'An old woman, keeper of the hearth, calling news to the whole village: grave, clear, warm, unhurried, British English.', 0.85, 1.0, 'warm'),
}
L = {
 'folk1': {'pick': ['Yes?', 'What needs doing?', 'My hands are free.', 'I was nearly asleep.', 'Good morning!'], 'go': ['On my way.', 'I know the path.', 'Off I go.', 'Coming!'], 'work': ["I'll see to it.", 'Sleeves up, then.', 'Good honest work.', 'It will be done by supper.'], 'fight': ['With this? If you say so!', 'Get off our land!']},
 'folk2': {'pick': ["I'm listening.", 'Ready to work.', 'What is it now?', 'Tools are sharp.', 'At last, something to do.'], 'go': ['Right you are.', 'On my way.', 'A short walk, is it?', 'Going.'], 'work': ['Measure twice, cut once.', 'Consider it built.', 'That will keep me warm.', 'Leave it with me.'], 'fight': ["I'm a carpenter, you know!", 'Away with you!']},
 'foot1': {'pick': ['At your word.', 'Shield up.', 'Say where.', 'Standing ready.', 'Boots on, eyes open.'], 'go': ['Moving out.', 'Forward.', 'Keep the line.', 'Marching.'], 'fight': ['At them!', 'For the hearth!', 'Break their line!', 'Hold nothing back!']},
 'foot2': {'pick': ['Ready.', 'Give the order.', 'We are with you.', 'Who is cold? Not us.', 'Point us at them.'], 'go': ['On the move.', 'With me!', 'Close ranks.', 'We go together.'], 'fight': ['Blades out!', 'Push them back!', 'No step back!', 'Now, all at once!']},
 'bow1': {'pick': ['I see everything.', 'Bow is strung.', 'Quiet, now.', 'Show me.'], 'go': ['Light feet.', 'Through the trees.', 'Nobody will hear us.'], 'fight': ['Loose!', 'Got one marked.', 'Aim high.']},
 'bow2': {'pick': ['Eyes open.', 'Arrows ready.', 'The wind is good.', 'I was here all along.'], 'go': ['Following the hedge.', 'Slipping through.', 'Not a sound.'], 'fight': ['Let fly!', 'One arrow each.', 'They never look up.']},
 'ride1': {'pick': ['Saddled!', 'She is keen today.', 'Where is the road?', 'We could race there.'], 'go': ['Ride!', 'Faster than weather!', 'Give her the rein!'], 'fight': ['Ride them down!', 'Charge!', 'Through the middle!']},
 'ride2': {'pick': ['Reins in hand.', 'The horses are fresh.', 'Name the place.', 'Ready to ride.'], 'go': ['Away!', 'At the gallop!', 'We ride.'], 'fight': ['Lances low!', 'Charge!', 'Scatter them!']},
 'crew1': {'pick': ['Wheels are greased.', 'Careful. She is heavy.', 'Crew ready.', 'What shall we knock on?'], 'go': ['Heave!', 'Rolling.', 'Mind the mud.', 'No hurry. We get there.'], 'fight': ['That wall has had its day.', 'Load!', 'Aim for the gate.', 'Stand clear!']},
 'monk1': {'pick': ['Peace to you.', 'I was reading.', 'Yes, my child?', 'Ask, and I will listen.'], 'go': ['One step, then another.', 'I will walk.', 'With patience.'], 'work': ['Let me see that wound.', 'It belongs under a roof.', 'I will carry it gently.'], 'fight': ['Lay that down, friend.', 'Listen to me a moment.', 'You are tired of this war.']},
 'ship1': {'pick': ['Deck is clear.', 'Tide is with us.', 'Aye?', 'Say the heading.'], 'go': ['Make sail!', 'Pull, all of you!', 'Bring her round.'], 'work': ['Nets over the side.', 'The fish are running.'], 'fight': ['Give them a broadside!', 'Close with them!', 'Sink her!']},
 'ship2': {'pick': ['Ropes are dry.', 'She floats, she sails.', 'Where to?', 'The wind is ours.'], 'go': ['Casting off!', 'Hard over!', 'Steady as she goes.'], 'work': ['Fish for supper.', 'A good catch today.'], 'fight': ['Run them down!', 'Hold your aim!', 'Now, before the wave!']},
 'cart1': {'pick': ['Fair prices, friend.', 'Mind the pottery.', 'Something to sell?'], 'go': ['Wheels are turning.', 'I know a short cut.', 'On the road again.'], 'work': ['There is a profit in it.', 'To market!']},
 'king1': {'pick': ['Speak freely.', 'I am listening.', 'The crown is heavy today.'], 'go': ['Walk with me.', 'If it must be.', 'Stay close, all of you.']},
 'her': {'attacked': ['We are under attack!', 'Raiders! To arms!'], 'ally': ['A friend is calling for help.'], 'freezing': ['Frost is near. Keep your people by the fires.'], 'freeze': ['The rivers are frozen. Now the ice is a road.'], 'thawing': ['The ice is breaking! Off the rivers!'], 'charter': ['A new charter is signed.', 'Our name grows.'], 'beacon': ['They have raised a Wonder. Tear it down!'], 'crowded': ['We need more houses.'], 'relic': ['A relic rests under our roof.'], 'relics': ['They hold every relic. Take them back!'], 'ours': ['Every relic is ours. Guard them well.'], 'turned': ['One of ours has gone over to them.'], 'joined': ['A stranger has joined us.'], 'bell': ['Ring the bell! Everybody inside!'], 'clear': ['The danger has passed. Back to work.'], 'gift': ['A friend has sent us a gift.'], 'truce': ['The truce is over.'], 'fallow': ['Our fields lie empty. We need wood.'], 'king': ['Guard the king!'], 'won': ['The land is ours. Well fought.'], 'lost': ['Our fire is out. We will light another.'], 'pyre': ['They hold the long fire.']},
}
LINES = [dict(id=f'{w}_{k}{i + 1}', who=w, text=t) for w, d in L.items() for k, l in d.items() for i, t in enumerate(l)]
TONE = {'warm': 'equalizer=f=190:t=q:w=1:g=2,equalizer=f=3000:t=q:w=1:g=1', 'clear': 'equalizer=f=250:t=q:w=1:g=-1.5,equalizer=f=3400:t=q:w=1:g=2', 'dark': 'equalizer=f=170:t=q:w=1:g=3,equalizer=f=4200:t=q:w=1:g=-1'}
wav = lambda work, i, t: os.path.join(work, f'{i}.{t}.wav'); plain = lambda t: re.sub(r'[^a-z0-9]+', '', unicodedata.normalize('NFD', t.lower()))
def speak(a):
    import torch, soundfile as sf
    from qwen_tts import Qwen3TTSModel
    os.makedirs(a.work, exist_ok=True); only = getattr(a, 'only', None); todo = sorted([l for l in LINES if not os.path.exists(wav(a.work, l['id'], a.take)) and (not only or l['id'] in only)], key=lambda l: len(l['text'])); torch.cuda.set_per_process_memory_fraction(min(1.0, 15 * 2 ** 30 / torch.cuda.get_device_properties(0).total_memory)); m = Qwen3TTSModel.from_pretrained(TTS, device_map='cuda:0', dtype=torch.bfloat16, attn_implementation='sdpa'); torch.manual_seed(900 + a.take); t0 = time.time()
    b = 0
    while b < len(todo):      # long lines go in small company, or the card runs out of room
        part = [l for i, l in enumerate(todo[b:b + 24]) if i < 1 or (i + 1) * len(l['text']) <= 2000]; torch.cuda.empty_cache(); out, sr = m.generate_custom_voice(text=[l['text'] for l in part], speaker=[CAST[l['who']][0] for l in part], language=[TONGUE] * len(part), instruct=[CAST[l['who']][1] for l in part], max_new_tokens=int(50 + max(len(l['text']) for l in part) * 1.8), temperature=0.85)
        for l, x in zip(part, out): sf.write(wav(a.work, l['id'], a.take), x, sr, subtype='PCM_16')
        b += len(part); print(b, 'of', len(todo), f'{time.time() - t0:.0f} s', flush=True)
def frames(x, n=480): k = len(x) // n; return 10 * np.log10(np.mean(x[:k * n].reshape(k, n) ** 2, axis=1) + 1e-10)
def span(x): d = frames(x); on = np.flatnonzero(d > max(d.max() - 34, -50)); return (0, len(x)) if not len(on) else (max(0, on[0] * 480 - 240), min(len(x), (on[-1] + 1) * 480 + 1200))
def listen(a):
    import torch, soundfile as sf
    from qwen_asr import Qwen3ASRModel
    o = os.path.join(a.work, 'heard.json'); out = json.load(open(o)) if os.path.exists(o) else {}; files = [(l, t, f) for l in LINES for t in range(6) if os.path.exists(f := wav(a.work, l['id'], t)) and out.get(f"{l['id']}.{t}", {}).get('text') != l['text']]; m = Qwen3ASRModel.from_pretrained(ASR, dtype=torch.bfloat16, device_map='cuda:0', max_inference_batch_size=48)
    for b in range(0, len(files), 96):
        part = files[b:b + 96]
        for (l, t, f), r in zip(part, m.transcribe(audio=[f for *_, f in part], language=[TONGUE] * len(part))): x, _ = sf.read(f, dtype='float32'); s, e = span(x); out[f"{l['id']}.{t}"] = dict(text=l['text'], heard=r.text, sec=round((e - s) / SR, 2), same=round(difflib.SequenceMatcher(None, plain(l['text']), plain(r.text), autojunk=False).ratio(), 3), clip=int((np.abs(x) > 0.997).sum()))
    json.dump(out, open(os.path.join(a.work, 'heard.json'), 'w'), indent=0); print(len(files), 'takes heard')
def master(j):
    import soundfile as sf
    src, who = j; _, _, pitch, tempo, tone = CAST[who]; x, _ = sf.read(src, dtype='float32'); s, e = span(x); y = x[s:e].copy(); y[:200] *= np.linspace(0, 1, 200); y[-1100:] *= np.linspace(1, 0, 1100) ** 2; room = 'aecho=0.9:0.5:23|41:0.07|0.04' if who != 'her' else 'aecho=0.9:0.6:60|110|170:0.14|0.09|0.05'
    af = f'asetrate={int(SR * pitch)},aresample=44100:resampler=soxr,atempo={tempo / pitch:.4f},highpass=f=75,{TONE[tone]},acompressor=threshold=0.1:ratio=2.8:attack=6:release=120,{room}'; r = subprocess.run(['ffmpeg', '-v', 'error', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', 'pipe:0', '-af', af, '-ac', '1', '-f', 'f32le', '-'], input=y.astype('<f4').tobytes(), capture_output=True, check=True); z = np.frombuffer(r.stdout, '<f4').copy(); d = frames(z, 882); loud = 10 * np.log10(np.mean(10 ** (d[d > d.max() - 18] / 10))); z *= 10 ** ((-17 - loud) / 20); p = np.abs(z).max(); return np.tanh(z * 1.1) / 1.1 if p > 0.9 else z
def pack(a):
    c = json.load(open(os.path.join(a.work, 'heard.json'))); jobs, bad = [], []
    for l in LINES:
        want = 0.35 + len(l['text']) / 15; takes = []
        for t in range(6):
            k = c.get(f"{l['id']}.{t}")
            if k: takes.append(((1 - k['same']) * 3 + max(0, k['sec'] / want - 1.5) * 0.5 + max(0, 0.5 - k['sec'] / want) + (k['clip'] > 20) * 0.3, t, k))
        s, t, k = min(takes, key=lambda q: q[0]); jobs.append((wav(a.work, l['id'], t), l['who'])); s > 0.25 and bad.append(f"{l['id']}: {l['text']} -> {k['heard']} ({k['sec']} s)")
    with ProcessPoolExecutor(8) as ex: done = list(ex.map(master, jobs))
    R = 44100; at0 = int(0.15 * R); lead = np.zeros(int(0.3 * R)); lead[at0:at0 + 40] = 0.98 * np.hanning(40); parts, where, n = [lead], {}, len(lead); gap = np.zeros(int(0.07 * R))
    for l, x in zip(LINES, done): where[l['id']] = [round((n - at0 - 20) / R, 5), round(len(x) / R, 4)]; parts += [x, gap]; n += len(x) + len(gap)
    y = (np.clip(np.concatenate(parts), -1, 1) * 32767).astype('<i2'); o = os.path.join(a.out, 'people'); subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 's16le', '-ar', str(R), '-ac', '1', '-i', '-', '-c:a', 'libmp3lame', '-b:a', '80k', o + '.mp3'], input=y.tobytes(), check=True); json.dump(where, open(o + '.json', 'w'), separators=(',', ':')); print(len(done), 'lines', round(n / R), 's', os.path.getsize(o + '.mp3') // 1024, 'KB'); print('to look at:', *bad, sep='\n  ')
if __name__ == '__main__':
    p = argparse.ArgumentParser(); s = p.add_subparsers(dest='do', required=True)
    for n, f in (('speak', speak), ('listen', listen), ('pack', pack)): q = s.add_parser(n); q.add_argument('work'); q.set_defaults(run=f); n == 'speak' and q.add_argument('--take', type=int, default=0); n == 'pack' and q.add_argument('out')
    a = p.parse_args(); a.run(a)
