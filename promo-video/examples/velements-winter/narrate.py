# Narration the toolsgun way: a blend of three local Kokoro voices, one take per line, word times from whisper.
import sys, json, subprocess
from pathlib import Path
import numpy as np, soundfile as sf
from kokoro_onnx import Kokoro
sys.path.insert(0, str(Path.home()/'.local/share/voiceover'))
from voiceover import MODEL, heard, align
tts = Kokoro(str(MODEL/'onnx/model.onnx'), str(MODEL/'voices.npz'))
preset = lambda path: np.fromfile(path, np.float32).reshape(-1, 1, 256)
voice = .51*preset('audio/af_bella.bin') + .26*preset('audio/af_nicole.bin') + .23*preset(MODEL/'voices/af_heart.bin')
SAY = {'velements': 'V elements', '1,785': 'one thousand seven hundred eighty five', 'WebM,': 'web em,', '8K,': 'eight K,', 'HUDs.': 'huds.', 'MP4': 'M P four', '3D': 'three D', 'AI.': 'A I.'}
takes = [
 ('l0', 1.02, "The holiday rush is here. Sales, greetings, countdowns. And no time to animate any of it."),
 ('l1', 1.0, "Meet velements. Winter ready motion graphics, in seconds."),
 ('l2', 1.03, "1,785 animations, across seventy one categories."),
 ('l3a', 1.02, "Sleigh rides and snowflakes."), ('l3b', 1.02, "Christmas lights and trees."), ('l3c', 1.02, "Snow globes and the New Year."), ('l3d', 1.02, "Frosted windows and snow days."),
 ('s1', 1.04, "For shops and sales."), ('s2', 1.04, "For food and homes."), ('s3', 1.04, "For games and podcasts."), ('s4', 1.04, "For lessons and explainers."),
 ('c1', 1.03, "Audio visualizers, clean energy, networks and AI."),
 ('c2', 1.03, "Paper cutouts, brush strokes, cartoons and blueprints."),
 ('e', 1.02, "Every one is editable. Change the text, the colors, the fonts and the timing. Right in your browser."),
 ('x', 1.15, "Pick any shape. Wide, vertical or square. Then export MP4 or transparent WebM, up to 8K, with no watermark."),
 ('l6', 1.02, "A commercial license is included. And editing is free, with no account."),
 ('l7', 1.0, "Make this winter move. Start creating today, at velements dot store."),
]
for key, speed, text in [t for t in takes if len(sys.argv) < 2 or t[0] in sys.argv[1:]]:
    spoken = ' '.join(SAY.get(w, SAY.get(w.rstrip('.,'), w)) for w in text.split())
    data, rate = tts.create(spoken, voice=voice, speed=speed, lang='en-us')
    loud = np.flatnonzero(np.abs(data) > 0.01)
    data = data[max(0, loud[0]-int(rate*0.03)): loud[-1]+int(rate*0.12)]
    sf.write(f'audio/{key}.wav', data, rate)
    subprocess.run(f'ffmpeg -y -v error -i audio/{key}.wav -ar 16000 audio/{key}.16k.wav'.split(), check=True)
    words = [dict(word=w, line=0, lo=0, hi=len(data)/rate) for w in text.split()]
    hw = heard(Path(f'audio/{key}.16k.wav')); align(words, hw); Path(f'audio/{key}.16k.wav').unlink()
    Path(f'audio/{key}.words.json').write_text(json.dumps([dict(word=w['word'], start=round(w['start'], 2), end=round(w['end'], 2), line=0) for w in words]))
    print(key, '%.2fs' % (len(data)/rate), '| heard:', ' '.join(h[0] for h in hw), '| rms %.3f' % float(np.sqrt((data**2).mean())))
