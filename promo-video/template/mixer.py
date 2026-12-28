# The sound for this cut. Run from the project folder:  ~/.local/share/voiceover/.venv/bin/python mixer.py
import os, sys
sys.path.insert(0, os.path.expanduser("~/.claude/skills/promo-video/tools")); from sound import *
BEAT = 60/105.02; b = lambda n: n*BEAT
T = dict(end=b(12)); LEN = b(12) + 5.5; VO = dict(l0=0.4, l1=b(12)+0.5)     # keep these equal to timeline.js

mix = Mix(LEN)
mix.say(VO)
mix.duck()                                                                    # before the music goes in
track = load(os.path.expanduser("~/.local/share/shortvideo/music/default.mp3"), "highpass=f=60")
mix.music(track, gain=0.5)
mix.swell(T["end"], 1.6, 1800, 1.0)                                           # reversed music into the end card
mix.hit("whoosh-deep", T["end"], 0.2)                                         # recorded whoosh, peak on the cut
mix.hit("impact-bassdrop", T["end"], 0.18, "highpass=f=38")
mix.hit("sparkle", T["end"]+0.05, 0.08, "lowpass=f=9000", lead=0.0)
mix.write()
