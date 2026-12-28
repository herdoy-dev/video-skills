"""Measure sounds so one can be chosen without listening:  python ear.py file.mp3 ...
length, where the sound starts and ends, where it peaks, brightness (centroid), share of sub bass and of air."""
import subprocess, sys, numpy as np
SR = 48000
for f in sys.argv[1:]:
    x = np.frombuffer(subprocess.run(["ffmpeg", "-v", "error", "-i", f, "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"], capture_output=True).stdout, dtype=np.float32)
    if len(x) < 1000: print(f, "UNREADABLE"); continue
    win = int(SR*0.02); env = np.sqrt(np.convolve(x**2, np.ones(win)/win, "same")); on = np.flatnonzero(env > env.max()*0.1)
    mag = np.abs(np.fft.rfft(x)); fr = np.fft.rfftfreq(len(x), 1/SR)
    print("%-28s len %.2f  sound %.2f-%.2f  peak@%.2f  max %.2f  centroid %5.0fHz  sub %.2f  air %.2f" % (f.split("/")[-1], len(x)/SR, on[0]/SR, on[-1]/SR, env.argmax()/SR, np.abs(x).max(), (mag*fr).sum()/mag.sum(), mag[fr < 120].sum()/mag.sum(), mag[fr > 5000].sum()/mag.sum()))
