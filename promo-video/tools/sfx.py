"""Find and fetch real recorded sound effects (CC0 or public domain only) through the Openverse API.
    python3 sfx.py search "whoosh"                 list candidates (title, seconds, licence, Freesound preview id)
    python3 sfx.py get <name> <preview-id>          save ~/.local/share/promovideo/sfx/<name>.mp3 and log it in SOURCES.md
Only the search words are sent. After fetching, run ear.py on the file before using it."""
import json, os, re, sys, urllib.parse, urllib.request
LIB = os.path.expanduser("~/.local/share/promovideo/sfx"); UA = {"User-Agent": "sound-search/1.0"}
def get(url): return urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=40).read()
if len(sys.argv) >= 3 and sys.argv[1] == "search":
    q = urllib.parse.urlencode({"q": " ".join(sys.argv[2:]), "license": "cc0,pdm", "page_size": 20})
    for r in json.loads(get("https://api.openverse.org/v1/audio/?" + q)).get("results", []):
        seconds = (r.get("duration") or 0)/1000; m = re.search(r"previews/(\d+/\d+_\d+)-hq", r.get("url") or "")
        if m and 0.2 < seconds < 12: print("%-42s %5.1fs  %s  %s" % ((r.get("title") or "")[:42], seconds, r.get("license"), m.group(1)))
elif len(sys.argv) == 4 and sys.argv[1] == "get":
    name, pid = sys.argv[2], sys.argv[3]
    if not re.fullmatch(r"[a-z0-9-]+", name) or not re.fullmatch(r"\d+/\d+_\d+", pid): sys.exit("name: lower-case words with dashes; id: like 351/351256_2247456")
    os.makedirs(LIB, exist_ok=True); open(f"{LIB}/{name}.mp3", "wb").write(get(f"https://cdn.freesound.org/previews/{pid}-hq.mp3"))
    open(f"{LIB}/SOURCES.md", "a").write(f"| {name} | {pid} | (describe the use) |\n"); print("saved", f"{LIB}/{name}.mp3")
else: print(__doc__)
