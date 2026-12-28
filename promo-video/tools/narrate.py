"""Narration: the owner's voice blend (51% af_bella, 26% af_nicole, 23% af_heart on local Kokoro), one take per line,
word times from local whisper. Run inside a project folder that has voice.json:

    ~/.local/share/voiceover/.venv/bin/python ~/.claude/skills/promo-video/tools/narrate.py [key ...]

voice.json: {"say": {"brandname": "how to read it"}, "takes": [["l0", 1.02, "First line."], ["l1", 1.0, "Second line."]]}
Writes audio/<key>.wav and audio/<key>.words.json ([{word, start, end}], seconds from the start of that take).
The printed "heard" text is whisper's transcript of the result: read it to check pronunciation."""
import sys, json, subprocess
from pathlib import Path
import numpy as np, soundfile as sf
from kokoro_onnx import Kokoro
sys.path.insert(0, str(Path.home()/'.local/share/voiceover'))
from voiceover import MODEL, heard, align
HERE = Path(__file__).resolve().parent.parent/'voices'
spec = json.loads(Path('voice.json').read_text()); SAY = spec.get('say', {})
tts = Kokoro(str(MODEL/'onnx/model.onnx'), str(MODEL/'voices.npz'))
preset = lambda path: np.fromfile(path, np.float32).reshape(-1, 1, 256)
voice = .51*preset(HERE/'af_bella.bin') + .26*preset(HERE/'af_nicole.bin') + .23*preset(MODEL/'voices/af_heart.bin')
Path('audio').mkdir(exist_ok=True)
def spoken(word):
    core = word.rstrip('.,!?;:')
    return SAY.get(word, SAY[core] + word[len(core):] if core in SAY else word)
for key, speed, text in [t for t in spec['takes'] if len(sys.argv) < 2 or t[0] in sys.argv[1:]]:
    data, rate = tts.create(' '.join(spoken(w) for w in text.split()), voice=voice, speed=speed, lang='en-us')
    loud = np.flatnonzero(np.abs(data) > 0.01); data = data[max(0, loud[0]-int(rate*0.03)): loud[-1]+int(rate*0.12)]
    sf.write(f'audio/{key}.wav', data, rate)
    subprocess.run(f'ffmpeg -y -v error -i audio/{key}.wav -ar 16000 audio/{key}.16k.wav'.split(), check=True)
    words = [dict(word=w, line=0, lo=0, hi=len(data)/rate) for w in text.split()]
    hw = heard(Path(f'audio/{key}.16k.wav')); align(words, hw); Path(f'audio/{key}.16k.wav').unlink()
    Path(f'audio/{key}.words.json').write_text(json.dumps([dict(word=w['word'], start=round(w['start'], 2), end=round(w['end'], 2)) for w in words]))
    print(key, '%.2fs' % (len(data)/rate), '| heard:', ' '.join(h[0] for h in hw), flush=True)
