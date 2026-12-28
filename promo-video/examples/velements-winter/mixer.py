# Sound mix. Voice: blended Kokoro takes. Bed: the site's own music, ducked slowly under speech.
# Transitions: reversed-music swells plus real CC0 recordings (Freesound, found through Openverse), each placed so its
# loudest moment lands on the cut. Nothing is synthesised. Writes audio/voice.wav, bed.wav, sfx.wav and prints a check.
import json, subprocess, wave, numpy as np
SR = 48000; BEAT = 2/3; b = lambda n: n*BEAT; LEN = 85.0; OFF = 40.65 - 8*BEAT; N = int(LEN*SR)
T = dict(logo=b(12), count=b(20), mont=b(28), spot=b(44), montc=b(60), edit=b(76), exp=b(88), lic=b(100), end=b(108))
VO = dict(l0=0.35, l1=8.4, l2=13.5, l3a=18.85, l3b=21.6, l3c=24.25, l3d=26.85, s1=29.5, s2=32.2, s3=34.85, s4=37.5, c1=40.2, c2=45.55, e=50.95, x=58.45, l6=67.15, l7=72.55)
W = {k: json.load(open(f"audio/{k}.words.json")) for k in VO}
at = lambda line, i: VO[line] + W[line][i]["start"]
def load(path, af="anull", stereo=True, pre=()):
    raw = subprocess.run(["ffmpeg", "-v", "error", *pre, "-i", path, "-af", af, "-ac", "2", "-ar", str(SR), "-f", "f32le", "-"], capture_output=True).stdout
    return np.frombuffer(raw, dtype=np.float32).reshape(-1, 2).astype(np.float64)
def place(bus, clip, start, gain=1.0):
    i = int(round(start*SR)); clip = clip[max(0, -i):]; i = max(0, i); clip = clip[:max(0, N-i)]
    bus[i:i+len(clip)] += clip*gain
def fades(clip, fin=0.01, fout=0.05):
    n = len(clip); e = np.ones(n); a, z = int(fin*SR), int(fout*SR)
    e[:a] = np.sin(np.linspace(0, np.pi/2, a))**2; e[n-z:] = np.cos(np.linspace(0, np.pi/2, z))**2
    return clip*e[:, None]
def sound(name, af="anull"):
    clip = load(f"audio/sfx-src/{name}.mp3", af); mono = np.abs(clip).max(axis=1)
    env = np.convolve(mono**2, np.ones(960)/960, "same"); live = np.flatnonzero(env > env.max()*0.004)
    clip = clip[max(0, live[0]-480): live[-1]+2400]; env = env[max(0, live[0]-480): live[-1]+2400]
    return fades(clip/np.abs(clip).max(), 0.01, min(0.25, len(clip)/SR/3)), env.argmax()/SR
def hit(bus, name, when, gain, af="anull", lead=None):
    clip, peak = sound(name, af); place(bus, clip, when - (peak if lead is None else lead), gain)

voice = np.zeros((N, 2)); bed = np.zeros((N, 2)); sfx = np.zeros((N, 2))
for key, start in VO.items(): place(voice, load(f"audio/{key}.wav"), start)
track = load("../../public/audio/landing-music.m4a", "highpass=f=60")
# the edit for the winter cut: open on the bars before the second drop, ride it for 64 beats, drop to the calm
# breakdown for the how-it-works scenes, and land the end card on the first drop
K0 = 40.65; at_k = lambda k: int((K0 + k*BEAT)*SR); X = int(0.03*SR)
def join(parts):
    out = parts[0]
    for nxt in parts[1:]:
        ramp = np.linspace(0, 1, 2*X)[:, None]; a = out.copy(); a[-2*X:] *= np.cos(ramp*np.pi/2)**2; n2 = nxt.copy(); n2[:2*X] *= np.sin(ramp*np.pi/2)**2
        mixed = np.zeros((len(a)-2*X+len(n2), 2)); mixed[:len(a)] += a; mixed[len(a)-2*X:] += n2; out = mixed
    return out
music = join([track[at_k(120): at_k(196)+X], track[at_k(68)-X: at_k(100)+X], track[at_k(4)-X: at_k(4)+int((LEN-b(108)+3)*SR)]])
score = fades(music[:N].copy(), 1.1, 2.6)
# slow ducking: the bed sits about 9 dB lower while someone is speaking
step = SR//100; level = np.sqrt((voice[:N//step*step, 0].reshape(-1, step)**2).mean(axis=1)); want = np.where(level > 0.012, 0.26, 1.0); gain = np.ones(len(want)); g = 1.0
for i, target in enumerate(want): g += (target - g)*(0.085 if target < g else 0.0125); gain[i] = g
curve = np.interp(np.arange(N), np.arange(len(gain))*step, gain)[:, None]
place(bed, score*curve, 0, 0.95)
# reversed-music swells into the scene changes
for when, length, cutoff, vol in [(T["logo"], 2.1, 2600, 1.5), (T["count"], 1.3, 1300, 0.9), (T["mont"], 1.3, 1300, 1.0), (b(36), 1.2, 1200, 0.8), (T["spot"], 1.3, 1300, 1.0), (T["montc"], 1.3, 1300, 1.0), (T["edit"], 1.4, 1200, 0.9), (T["exp"], 1.3, 1100, 1.2), (T["lic"], 1.3, 1100, 1.2), (T["end"], 2.2, 2400, 1.5)]:
    i = int(when*SR); piece = music[i:i+int(length*SR)][::-1].copy()
    with wave.open("audio/_swell.wav", "wb") as f: f.setnchannels(2); f.setsampwidth(2); f.setframerate(SR); f.writeframes((np.clip(piece, -1, 1)*32767).astype("<i2").tobytes())
    soft = load("audio/_swell.wav", f"lowpass=f={cutoff}")[:len(piece)]
    n = len(soft); e = np.sin(np.linspace(0, np.pi/2, n))**2; e[n-int(0.2*SR):] *= np.cos(np.linspace(0, np.pi/2, int(0.2*SR)))**2
    place(bed, soft*e[:, None], when-length, vol*curve[int((when-0.3)*SR), 0]**0.5)
# recorded effects, winter set: wind for the moves, sleigh bells and chimes for the accents
bell = "highpass=f=900,lowpass=f=9500"
wind = load("audio/sfx-src/cold-wind.mp3", "lowpass=f=1800"); wind = wind/np.abs(wind).max()
place(sfx, fades(wind[:int(7.6*SR)].copy(), 1.5, 1.6), 0.2, 0.10); place(sfx, fades(wind[:int(6*SR)].copy(), 1.2, 2.5), LEN-6.2, 0.07)
hit(sfx, "riser", T["logo"], 0.12, lead=None); hit(sfx, "ice-crack", T["logo"], 0.16, "lowpass=f=7000")
hit(sfx, "impact-bassdrop", T["logo"], 0.2, "highpass=f=38"); hit(sfx, "chime-b", T["logo"]+0.05, 0.11, bell, lead=0.0); hit(sfx, "jingle-shake", T["logo"]+0.5, 0.10, bell)
hit(sfx, "whoosh-deep", T["count"], 0.2); hit(sfx, "whoosh-deep", T["mont"], 0.2, "asetrate=48000*1.06,aresample=48000")
for start in (T["mont"], T["montc"]):
    for i in range(8):
        hit(sfx, ["sleigh-short", "sleigh-mid"][i % 2], start + i*b(2), 0.035 if i % 4 else 0.055, bell)
        if i: hit(sfx, "whoosh-little", start + i*b(2), 0.13, "asetrate=48000*%.2f,aresample=48000" % (1 + 0.05*(i % 3)))
hit(sfx, "impact-low", b(36), 0.15); hit(sfx, "impact-low", b(68), 0.13)
for i in range(4): hit(sfx, "whoosh-deep", T["spot"] + i*b(4), 0.18, f"asetrate=48000*{[1.0, 1.08, 0.95, 1.04][i]},aresample=48000"); hit(sfx, "sleigh-long", T["spot"] + i*b(4), 0.04, bell, lead=0.0)
hit(sfx, "whoosh-deep", T["montc"], 0.2, "asetrate=48000*1.1,aresample=48000")
for scene, rate in [("edit", 0.97), ("exp", 1.03), ("lic", 0.94)]: hit(sfx, "whoosh-deep", T[scene], 0.19, f"asetrate=48000*{rate},aresample=48000")
for when in (at("e", 6)-0.12, at("e", 8)-0.1, at("e", 8)+0.34, at("e", 10)-0.08): hit(sfx, "click", when, 0.05, "lowpass=f=5200")
for when in (at("x", 4)-0.04, at("x", 6)-0.04, at("x", 8)-0.1): hit(sfx, "whoosh-little", when, 0.10, "asetrate=48000*1.2,aresample=48000")
hit(sfx, "chime-b", at("x", 18)+0.36, 0.07, bell, lead=0.0)
hit(sfx, "riser", T["end"], 0.10, lead=None)
hit(sfx, "whoosh-deep", T["end"], 0.2, "asetrate=48000*0.9,aresample=48000"); hit(sfx, "impact-bassdrop", T["end"], 0.2, "highpass=f=38")
hit(sfx, "chime-a", T["end"]+0.1, 0.14, lead=0.0); hit(sfx, "jingle-shake", T["end"]+0.6, 0.09, bell)
hit(sfx, "click", b(119), 0.06, "lowpass=f=5200"); hit(sfx, "chime-b", b(119)+0.04, 0.08, bell, lead=0.0)
for name, bus in [("voice", voice), ("bed", bed), ("sfx", sfx)]:
    with wave.open(f"audio/{name}.wav", "wb") as f: f.setnchannels(2); f.setsampwidth(3); f.setframerate(SR); f.writeframes((np.clip(bus, -1, 1)*8388607).astype("<i4").astype("<u4").view(np.uint8).reshape(-1, 4)[:, :3].tobytes())
rms = lambda x: np.sqrt((x[:int(LEN)*SR].mean(axis=1).reshape(int(LEN), SR)**2).mean(axis=1))
talk = rms(voice) > 0.03
print("voice over bed while speaking: %.1f dB" % (20*np.log10(rms(voice)[talk].mean()/rms(bed)[talk].mean())))
print("voice over effects while speaking: %.1f dB" % (20*np.log10(rms(voice)[talk].mean()/max(1e-9, rms(sfx)[talk].mean()))))
print("peaks  voice %.2f  bed %.2f  sfx %.2f" % (np.abs(voice).max(), np.abs(bed).max(), np.abs(sfx).max()))
for name, bus in [("voice", voice), ("bed", bed), ("sfx", sfx)]: print("%-5s" % name, " ".join("%2.0f" % (v*100) for v in rms(bus)))
