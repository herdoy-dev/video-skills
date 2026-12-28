"""Sound toolkit for promo videos. Import it from a project's mixer.py:

    import sys, os; sys.path.insert(0, os.path.expanduser("~/.claude/skills/promo-video/tools")); from sound import *

Three stems (voice, bed, sfx) are built in numpy and written to audio/*.wav; master.sh masters and muxes them.
Rules baked in: effects are real recordings (never synthesised), each placed so its loudest moment lands on the cut;
the music bed ducks slowly under speech; reversed-music swells lead into scene changes."""
import json, os, subprocess, wave
import numpy as np

SR = 48000
LIBRARY = os.path.expanduser("~/.local/share/promovideo/sfx")

def load(path, af="anull", pre=()):
    raw = subprocess.run(["ffmpeg", "-v", "error", *pre, "-i", str(path), "-af", af, "-ac", "2", "-ar", str(SR), "-f", "f32le", "-"], capture_output=True).stdout
    return np.frombuffer(raw, dtype=np.float32).reshape(-1, 2).astype(np.float64)

def fades(clip, fin=0.01, fout=0.05):
    n = len(clip); e = np.ones(n); a, z = min(n, int(fin*SR)), min(n, int(fout*SR))
    e[:a] = np.sin(np.linspace(0, np.pi/2, a))**2; e[n-z:] *= np.cos(np.linspace(0, np.pi/2, z))**2
    return clip*e[:, None]

def words(key, folder="audio"):
    return json.load(open(f"{folder}/{key}.words.json"))

class Mix:
    def __init__(self, seconds):
        self.seconds = seconds; self.n = int(seconds*SR)
        self.voice, self.bed, self.sfx = (np.zeros((self.n, 2)) for _ in range(3))
        self.curve = np.ones((self.n, 1))

    def place(self, bus, clip, start, gain=1.0):
        i = int(round(start*SR)); clip = clip[max(0, -i):]; i = max(0, i); clip = clip[:max(0, self.n-i)]
        bus[i:i+len(clip)] += clip*gain

    def say(self, takes, folder="audio"):
        """takes: {key: start_seconds}; reads audio/<key>.wav"""
        for key, start in takes.items(): self.place(self.voice, load(f"{folder}/{key}.wav"), start)

    def duck(self, depth=0.26, threshold=0.012, attack=0.085, release=0.0125):
        """slow gain curve from the voice: the bed sits about 9 to 12 dB lower while someone speaks"""
        step = SR//100; level = np.sqrt((self.voice[:self.n//step*step, 0].reshape(-1, step)**2).mean(axis=1))
        gain = np.ones(len(level)); g = 1.0
        for i, target in enumerate(np.where(level > threshold, depth, 1.0)): g += (target-g)*(attack if target < g else release); gain[i] = g
        self.curve = np.interp(np.arange(self.n), np.arange(len(gain))*step, gain)[:, None]
        return self.curve

    def music(self, track, gain=0.95, fade_in=1.1, fade_out=2.6):
        """track: stereo array already arranged for this cut (see splice); call duck() first"""
        self.track = track; self.place(self.bed, fades(track[:self.n].copy(), fade_in, fade_out)*self.curve[:min(self.n, len(track))], 0, gain)

    def swell(self, when, length=1.3, cutoff=1300, gain=1.0):
        """reversed, low-passed music leading into a cut at `when` (the toolsgun studio-cut transition)"""
        i = int(when*SR); piece = self.track[i:i+int(length*SR)][::-1].copy(); tmp = "audio/_swell.wav"
        with wave.open(tmp, "wb") as f: f.setnchannels(2); f.setsampwidth(2); f.setframerate(SR); f.writeframes((np.clip(piece, -1, 1)*32767).astype("<i2").tobytes())
        soft = load(tmp, f"lowpass=f={cutoff}")[:len(piece)]; os.remove(tmp)
        n = len(soft); e = np.sin(np.linspace(0, np.pi/2, n))**2; z = int(0.2*SR); e[n-z:] *= np.cos(np.linspace(0, np.pi/2, z))**2
        self.place(self.bed, soft*e[:, None], when-length, gain*self.curve[max(0, int((when-0.3)*SR)), 0]**0.5)

    def hit(self, name, when, gain, af="anull", lead=None):
        """a recorded effect, peak-normalised, placed with its loudest moment on `when` (lead=0.0 places its start there)"""
        clip, peak = sound(name, af); self.place(self.sfx, clip, when-(peak if lead is None else lead), gain)

    def loop(self, name, start, seconds, gain, af="anull", fin=1.5, fout=1.6):
        """a stretch of an ambience recording (wind, room tone)"""
        clip = load(find(name), af); clip = clip/np.abs(clip).max(); self.place(self.sfx, fades(clip[:int(seconds*SR)].copy(), fin, fout), start, gain)

    def write(self, folder="audio"):
        for name, bus in [("voice", self.voice), ("bed", self.bed), ("sfx", self.sfx)]:
            with wave.open(f"{folder}/{name}.wav", "wb") as f:
                f.setnchannels(2); f.setsampwidth(3); f.setframerate(SR)
                f.writeframes((np.clip(bus, -1, 1)*8388607).astype("<i4").astype("<u4").view(np.uint8).reshape(-1, 4)[:, :3].tobytes())
        self.report()

    def report(self):
        """the ears: numbers to judge the mix without hearing it"""
        s = int(self.seconds); rms = lambda x: np.sqrt((x[:s*SR].mean(axis=1).reshape(s, SR)**2).mean(axis=1))
        v, bd, fx = rms(self.voice), rms(self.bed), rms(self.sfx); talk = v > 0.03
        if talk.any():
            print("voice over bed while speaking: %.1f dB (aim for 8 to 12)" % (20*np.log10(v[talk].mean()/max(1e-9, bd[talk].mean()))))
            print("voice over effects while speaking: %.1f dB (aim for 12 or more)" % (20*np.log10(v[talk].mean()/max(1e-9, fx[talk].mean()))))
        print("peaks  voice %.2f  bed %.2f  sfx %.2f  (a sustained effect above 0.3 is too loud)" % (np.abs(self.voice).max(), np.abs(self.bed).max(), np.abs(self.sfx).max()))
        for name, x in [("voice", v), ("bed", bd), ("sfx", fx)]: print("%-5s" % name, " ".join("%2.0f" % (k*100) for k in x))

def find(name):
    for base in ("audio/sfx-src", LIBRARY):
        for ext in ("", ".mp3", ".wav", ".flac", ".ogg"):
            if os.path.exists(f"{base}/{name}{ext}"): return f"{base}/{name}{ext}"
    raise FileNotFoundError(f"no sound named {name}: look in {LIBRARY} or fetch one with sfx.py")

def sound(name, af="anull"):
    clip = load(find(name), af); mono = np.abs(clip).max(axis=1)
    env = np.convolve(mono**2, np.ones(960)/960, "same"); live = np.flatnonzero(env > env.max()*0.004)
    a, z = max(0, live[0]-480), live[-1]+2400; clip, env = clip[a:z], env[a:z]
    return fades(clip/np.abs(clip).max(), 0.01, min(0.25, len(clip)/SR/3)), env.argmax()/SR

def splice(parts, cross=0.03):
    """join music sections cut on beat boundaries; each part should carry `cross` seconds extra on the inner edges"""
    x = int(cross*SR); out = parts[0]
    for nxt in parts[1:]:
        ramp = np.linspace(0, 1, 2*x)[:, None]; a = out.copy(); a[-2*x:] *= np.cos(ramp*np.pi/2)**2; b = nxt.copy(); b[:2*x] *= np.sin(ramp*np.pi/2)**2
        mixed = np.zeros((len(a)-2*x+len(b), 2)); mixed[:len(a)] += a; mixed[len(a)-2*x:] += b; out = mixed
    return out
