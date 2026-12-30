"""The narration of the campaign: one sheet of voices per chapter. Same maker, same checks and same rules as people.py (Qwen3-TTS, its own
preset voices only, every line written for this game). What is said stands in src/campaign/script.js; lines.mjs writes it down for this script.
  node tools/audio/lines.mjs <work>/lines.json          (with es after it: the Spanish lines, for a folder of their own; the sheets are then called tale-…-es)
  python tale.py speak <work> --take 0      (again with --take 1, 2)
  python tale.py listen <work>
  python tale.py pack <work> <public/audio> [chapter ...]"""
import os, sys, json, subprocess; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); import people as P, numpy as np
P.ProcessPoolExecutor = P.ThreadPoolExecutor
P.TONE.update(radio='highpass=f=330,lowpass=f=3300,equalizer=f=1500:t=q:w=1:g=4,acrusher=bits=9:mix=0.22:mode=lin', helmet='highpass=f=200,lowpass=f=5200,equalizer=f=900:t=q:w=1.2:g=3', control='highpass=f=170,lowpass=f=7000,equalizer=f=2600:t=q:w=1:g=2,chorus=0.8:0.5:14:0.18:0.4:1.2',
              book='equalizer=f=170:t=q:w=1:g=2.5,equalizer=f=2900:t=q:w=1:g=1.5')
# speaker, manner, pitch, tempo, tone
P.CAST = {
 'asser': ('aiden', 'An old Welsh monk telling a story by the fire to one good friend: warm, unhurried, wise, quietly amused, dry humour, small pauses before the punch line, soft British English.', 0.86, 1.02, 'book'),
 'alfred': ('ryan', 'A young king who has lost everything, thoughtful and tired but determined: quiet, warm, sincere, British English.', 0.98, 1.0, 'warm'),
 'wife': ('vivian', 'A stern countrywoman scolding a stranger in her kitchen: brisk, loud, exasperated, funny, British English.', 0.90, 1.03, 'clear'),
 'man': ('uncle_fu', 'A wise old swineherd: slow, calm, rustic, friendly.', 0.95, 1.0, 'warm'),
 'thane': ('ryan', 'A loyal warrior reporting to his king: brisk, rough, alert, British English.', 0.91, 1.04, 'dark'),
 'guthrum': ('ryan', 'A huge Viking warlord: very deep, slow, suspicious, growling, with a rough northern accent.', 0.76, 1.04, 'dark'),
 'lezo': ('uncle_fu', 'A proud old Spanish admiral: dry, calm, low, ironic, unshakeable.', 0.94, 1.02, 'dark'),
 'vernon': ('aiden', 'A pompous upper-class British admiral of the eighteenth century, delighted with himself: grand, loud, drawling.', 0.98, 1.02, 'clear'),
 'guard': ('ryan', 'A young sentry shouting an alarm from a wall at night: urgent, loud, breathless.', 1.02, 1.06, 'clear'),
 'dunant': ('aiden', 'A gentle Swiss gentleman, shaken by what he sees: soft, urgent, sincere, slight French accent.', 1.0, 1.0, 'warm'),
 'maria': ('sohee', 'An Italian townswoman, exhausted and kind: soft, simple, moved.', 0.96, 1.0, 'warm'),
 'albert': ('ryan', 'A modest wartime king speaking to his soldiers: quiet, grave, steady, kind, slight French accent.', 0.93, 1.0, 'warm'),
 'soldier': ('aiden', 'A young soldier shouting over gunfire: urgent, loud, breathless.', 1.02, 1.06, 'clear'),
 'cogge': ('uncle_fu', 'A shy old lock keeper speaking to a king: modest, hesitant, friendly, a little sly.', 0.98, 1.0, 'warm'),
 'officer': ('ryan', 'A cheerful sergeant calling across a field on a manoeuvre: loud, jolly.', 0.95, 1.05, 'radio'),
 'petrov': ('ryan', 'A tired, intelligent officer on a night shift: low, slow, dry, controlled, with a Russian accent.', 0.87, 1.0, 'dark'),
 'phone': ('serena', 'A cold official voice on a telephone in the middle of the night: flat, exact, impatient.', 0.95, 1.02, 'radio'),
 'radar': ('aiden', 'A radar operator reporting over a field telephone: calm, short, factual.', 0.96, 1.04, 'radio'),
 'ship': ('vivian', 'An ancient ship computer with a dry sense of humour: level, polite, precise, deadpan, British English.', 0.92, 1.0, 'control'),
 'captain': ('serena', 'A determined colony captain in a sealed suit, out of breath but unbroken: low, dry, sure.', 0.95, 1.03, 'helmet'),
}
SAY = {'Cogge': 'Koggah', 'Geeraert': 'Gayrart', 'Denewulf': 'Denna-wolf', 'Ethandun': 'Ethandoon', 'Guthrum': 'Guthrum', '1741': 'seventeen forty-one'}      # how some names are written for the voice
# the same people in Spanish
ES = 'He speaks neutral Latin American Spanish like a native narrator, without any foreign accent.'
MANNER = {
 'asser': 'An old monk telling a story by the fire to one good friend: warm, unhurried, wise, quietly amused, dry humour, small pauses before the punch line.', 'alfred': 'A young king who has lost everything, thoughtful and tired but determined: quiet, warm, sincere.',
 'wife': 'A stern countrywoman scolding a stranger in her kitchen: brisk, loud, exasperated, funny.', 'thane': 'A loyal warrior reporting to his king: brisk, rough, alert.', 'guthrum': 'A huge Viking warlord: very deep, slow, suspicious, growling.', 'lezo': 'A proud old Spanish admiral: dry, calm, low, ironic, unshakeable.',
 'vernon': 'A pompous upper-class admiral of the eighteenth century, delighted with himself: grand, loud, drawling.', 'dunant': 'A gentle gentleman, shaken by what he sees: soft, urgent, sincere.', 'maria': 'A townswoman, exhausted and kind: soft, simple, moved.', 'albert': 'A modest wartime king speaking to his soldiers: quiet, grave, steady, kind.',
 'petrov': 'A tired, intelligent officer on a night shift: low, slow, dry, controlled.', 'ship': 'An ancient ship computer with a dry sense of humour: level, polite, precise, deadpan.',
}
SAY_ES = {'Cogge': 'Cógue', 'Geeraert': 'Guérart', 'Denewulf': 'Dénewulf', 'Guthrum': 'Gútrum', 'Wessex': 'Uésex', 'Chippenham': 'Chípenam', 'Wiltshire': 'Uíltshir', 'Hampshire': 'Jámpshir', 'Athelstan': 'Átelstan', 'Athelney': 'Átelni', 'Edington': 'Édington', 'Danelaw Freight': 'Déinlo Freit', 'Danelaw': 'Déinlo', 'Iley': 'Áili', 'Hastein': 'Jástein', 'Hendrik': 'Jéndrik', 'Henry Dunant': 'Anrí Dunán', 'Asser': 'Áser', 'Vernon': 'Vérnon', 'Winchester': 'Uínchester'}
MARK = ''
def load(work):
    global CH, MARK; j = json.load(open(os.path.join(work, 'lines.json'), encoding='utf8')); CH = j['chapters']; out = []
    if j.get('tongue') == 'es':
        MARK = '-es'; P.TONGUE = 'Spanish'; SAY.clear(); SAY.update(SAY_ES)
        for w, c in P.CAST.items(): P.CAST[w] = (c[0], MANNER.get(w, c[1].replace(', British English', '')) + ' ' + (ES if c[0] in ('aiden', 'ryan', 'uncle_fu', 'eric', 'dylan') else ES.replace('He speaks', 'She speaks')), *c[2:])
    for k, (who, t) in j['lines'].items():
        for a, b in SAY.items(): t = t.replace(a, b)
        out.append(dict(id=k, who=who, text=t.replace('’', "'").replace('‘', "'").replace('“', '"').replace('”', '"')))
    P.LINES = out
def pitch(x, sr=24000):
    """The middle height of a voice, to choose takes of one speaker that belong together."""
    f = []; n = 1200
    for i in range(0, len(x) - 2 * n, 2400):
        w = x[i:i + 2 * n] - x[i:i + 2 * n].mean()
        if np.sqrt((w ** 2).mean()) < 0.02: continue
        a = np.fft.irfft(np.abs(np.fft.rfft(w * np.hanning(2 * n), 8192)) ** 2)[:n]; lo, hi = sr // 400, sr // 65; k = lo + int(a[lo:hi].argmax())
        if a[k] > 0.35 * a[0]: f.append(sr / k)
    return float(np.median(f)) if f else 0.0
def pack(work, out, only=()):
    import soundfile as sf
    c = json.load(open(os.path.join(work, 'heard.json'))); L = {l['id']: l for l in P.LINES}; T = {}
    for k, l in L.items():
        for t in range(6):
            q = c.get(f'{k}.{t}')
            if q: x, _ = sf.read(P.wav(work, k, t), dtype='float32'); T[k, t] = dict(q, f=pitch(x), rate=len(l['text']) / max(q['sec'], 0.2))
    mid = {w: (np.median([v['f'] for (k, _), v in T.items() if L[k]['who'] == w and v['f']] or [1]), np.median([v['rate'] for (k, _), v in T.items() if L[k]['who'] == w])) for w in {l['who'] for l in P.LINES}}; pick, bad = {}, []
    for k, l in L.items():
        f0, r0 = mid[l['who']]; best = min(((1 - v['same']) * 4 + abs(np.log((v['f'] or f0 * 1.3) / f0)) * 1.2 + max(0, abs(np.log(v['rate'] / r0)) - 0.15) * 1.0 + (v['clip'] > 20) * 0.3, t) for (q, t), v in T.items() if q == k); pick[k] = best[1]; v = T[k, best[1]]
        if best[0] > 0.45: bad.append(f"{k}.{best[1]} ({best[0]:.2f}, {v['sec']} s, {v['f']:.0f} of {f0:.0f} Hz, {v['rate']:.0f} of {r0:.0f}): {l['text'][:110]} -> {v['heard'][:110]}")
    R = 44100; at0 = int(0.15 * R); total = 0
    for ch, keys in CH.items():
        if only and ch not in only: continue
        with P.ThreadPoolExecutor(8) as ex: done = list(ex.map(P.master, [(P.wav(work, k, pick[k]), L[k]['who']) for k in keys]))
        lead = np.zeros(int(0.3 * R)); lead[at0:at0 + 40] = 0.98 * np.hanning(40); parts, where, n, gap = [lead], {}, len(lead), np.zeros(int(0.09 * R))
        for k, x in zip(keys, done): where[k] = [round((n - at0 - 20) / R, 5), round(len(x) / R, 4)]; parts += [x, gap]; n += len(x) + len(gap)
        y = (np.clip(np.concatenate(parts), -1, 1) * 32767).astype('<i2'); o = os.path.join(out, 'tale-' + ch + MARK); subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 's16le', '-ar', str(R), '-ac', '1', '-i', '-', '-c:a', 'libmp3lame', '-b:a', '64k', o + '.mp3'], input=y.tobytes(), check=True); json.dump(where, open(o + '.json', 'w'), separators=(',', ':')); total += os.path.getsize(o + '.mp3'); print(ch, len(done), 'lines', round(n / R), 's', os.path.getsize(o + '.mp3') // 1024, 'KB', flush=True)
    print(round(total / 1e6, 2), 'MB; voices', {w: (round(a), round(b, 1)) for w, (a, b) in mid.items()}); print('to look at:', *bad, sep='\n  ')
if __name__ == '__main__':
    a = P.argparse.ArgumentParser(); a.add_argument('do'); a.add_argument('work'); a.add_argument('out', nargs='?'); a.add_argument('only', nargs='*'); a.add_argument('--take', type=int, default=0); a = a.parse_args(); load(a.work)
    if a.do == 'pack': pack(a.work, a.out, a.only)
    else: dict(speak=P.speak, listen=P.listen)[a.do](a)
