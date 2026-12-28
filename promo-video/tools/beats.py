"""Find a music track's beat grid so cuts can land on it:  python beats.py track.m4a [from_s] [to_s]
Prints tempo, the time of beat 0, and bass / loudness for every beat (look for the drops: a jump in bass on a bar line)."""
import subprocess, sys, numpy as np
SR = 22050; f = sys.argv[1]; lo = float(sys.argv[2]) if len(sys.argv) > 2 else 0; hi = float(sys.argv[3]) if len(sys.argv) > 3 else 1e9
x = np.frombuffer(subprocess.run(["ffmpeg", "-v", "error", "-i", f, "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"], capture_output=True).stdout, dtype=np.float32)
hop, n = 128, 1024; fr = np.lib.stride_tricks.sliding_window_view(x, n)[::hop]; mag = np.abs(np.fft.rfft(fr*np.hanning(n), axis=1)); fps = SR/hop
flux = np.maximum(0, np.diff(np.log1p(mag*50), axis=0)).sum(axis=1); bass = mag[:, 1:7].sum(axis=1); rms = np.sqrt((fr**2).mean(axis=1))
at = lambda t: max(1, min(len(flux)-3, int(t*fps))); end = min(hi, len(x)/SR-1)
local = np.maximum.reduce([np.roll(flux, k) for k in (-2, -1, 0, 1, 2)]); floor = np.median(flux)
def fit(period):
    best = (0, 0)
    for phase in np.arange(0, period, 0.008):
        idx = ((lo + phase + np.arange(0, end - lo - phase, period))*fps).astype(int); idx = idx[idx < len(local)]
        best = max(best, (float(local[idx].mean() - floor), phase))
    return best
found = sorted(((*fit(p), p) for p in np.arange(60/180, 60/70, 0.001)), reverse=True)
tops = []
for score, phase, period in found:
    if all(abs(period - q) > 0.02 for _, _, q in tops): tops.append((score, phase, period))
    if len(tops) == 3: break
score, phase, period = max(((*fit(p), p) for p in np.arange(tops[0][2] - 0.002, tops[0][2] + 0.002, 0.0002)))
t0 = lo + phase
print("tempo %.2f BPM, beat %.4f s, beat 0 at %.3f s   (other candidates: %s)" % (60/period, period, t0, ", ".join("%.1f BPM" % (60/q) for _, _, q in tops[1:])))
print(" ".join("%d:%.0f/%.0f" % (k, bass[at(t0+k*period):at(t0+(k+1)*period)].mean(), 1000*rms[at(t0+k*period):at(t0+(k+1)*period)].mean()) for k in range(int((end-t0)/period))))
print("(beat:bass/loudness)  Round the tempo if it is within 0.05 of a whole number, then re-check the phase late in the track.")
