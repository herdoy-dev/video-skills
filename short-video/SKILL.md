---
name: short-video
description: Make a vertical short video (1080x1920, Shorts / Reels / TikTok / Facebook) with code-built motion graphics, word-by-word captions and a voiceover generated on this Mac. Use when the user asks for a short, a reel, a motion graphic, a promo or viral video, a tool demo video, a "5 sites compared" video, or a voiceover / text to speech file for any project.
---

# short-video

Two commands are installed for every project on this Mac (owner, 2026-12-14):

- `voiceover` — narration with the local Kokoro-82M ONNX model (`~/Models/Kokoro-82M-ONNX`, Apache-2.0), word timings from local whisper (`~/Models/whisper/ggml-small.en.bin`). No paid voice service, nothing sent anywhere. `voiceover "text" -o vo.mp3`, `voiceover -f script.txt -o audio/vo.mp3 --voice af_heart --speed 1.05`, `voiceover --voices`. Code: `~/.local/share/voiceover/`.
- `shortvideo` — renders `video.html` (CSS-animated scenes) frame by frame in headless Chrome and muxes it with the voiceover and a quiet music bed (voice cleaned, music at 5%, -16 LUFS, peaks under -2 dB). Code: this folder (`render.mjs`, `runtime.js`, `short.css`, `templates/`); browser driver and music in `~/.local/share/shortvideo/`.

Always 1080x1920, 60 fps. Never 1920x1080.

## The pattern for every video (owner's rule, 2026-12-16)

Every new video follows the "5 free tools that feel illegal to know" pattern. `shortvideo new` starts from it (`templates/toolsgun.html` + `templates/script.txt`); change the tools, never the shape:

1. **Hook + payoff tease (line 0):** a curiosity hook, then a promise about the last tool that names its real-life payoff ("These 5 free tools feel illegal to know. And the last one could save your dog's life."). The promise appears as a badge, and the last lock glows red.
2. **5 tools, one line each**, counted 1 to 5, each with a real screenshot and a live demo in front of it.
3. **Re-hook before #5** that repeats the promise ("Number 5 is the one that could save your dog's life."), then #5 is the most surprising tool and pays the promise off. The promise must be true for that tool.
4. **Proof line:** "No sign-up. No paywall. Zero dollars."
5. **Close + loop:** "We have over 300 free tools. Check them all out at toolsgun.com. Save this, because these 5 free tools..." (round "over 300", "300+" on screen), which loops back into line 0.
6. **Female voice** (`af_heart`), clean and not loud (rule 10 below).

Older looks: `templates/toolsgun-v2-site-tour.html` (site tour), `templates/toolsgun-v1.html` (flat).

## Steps

1. `shortvideo new <dir> --brand toolsgun` (a folder outside the app's source, e.g. `<project>/shorts/<slug>/`; media files stay out of git).
2. Write `script.txt`: one narration line per scene, 5 to 9 lines, 15 to 40 s. Check what will be read with `voiceover -f script.txt --dry`; words the model misreads go in `say.json` (`{"caption word": "what to read"}`; `toolsgun` is built in).
3. Proof assets: `shortvideo shot <url> assets/name.png` (real page at phone size; `--desktop`, `--full`).
4. Write `video.html`: one `<section class="scene" data-line="N">` per line (`"2-3"` spans lines, `"end"` is the end card). The contract is at the top of `runtime.js`; the building blocks are in `short.css` (entry classes `up pop from-l from-r zoom fade wipe drop`, loops `float pulse push`, `.h1 .h2 .num .chip .card .list .tick .cross .phone .vs .url .brand`, `data-count` counters). Time an element to a spoken word with `style="--d:var(--w3)"` (seconds to the scene's 4th word).
5. `shortvideo build <dir>` → `video.mp4`, `sheet.jpg`, `thumbnail.jpg`. **Read `sheet.jpg`** (and `shortvideo frames <dir> 3.2 7.5` for exact moments) before calling it done: no overflow, each scene inside its 900 x 1040 px content box, nothing under the captions, nothing in the unsafe zones. Rebuilding reuses the voice unless `script.txt` changed.
6. Report the path. Upload or post only when the owner asks.

## What makes it work (every video)

1. **Hook in the first 2 seconds.** Line 0 is the viewer's pain or a surprising number, never the brand name or "welcome". The first frame already moves.
2. **One idea per video.** One number on screen at a time, and it equals the number spoken.
3. **Something changes every 2 seconds or less**: an entry, a count-up, a tick, a scroll, a cut. No static slide.
4. **Captions always on**, inside the safe area: nothing important in the top 250 px, bottom 420 px or right 160 px.
5. **Proof beat**: at least one real screen of the product (a `shot`), not a mock-up.
6. **Short declarative lines**, "you" not "we", no hedging. `--speed 1.05`.
7. **End card + loop**: last scene is `data-line="end"` with logo and URL; the last line should lead back into the hook.
8. **Depth and glass on every element** (owner, 2026-12-14): `short.css` makes scenes 3D stages (entries turn in space, then a slow tilt), blocks frosted glass over moving light, type extruded. Keep it for every video; photos and paper get a glass frame and a hard 3D edge (`box-shadow: 14px 14px 0 …`). `flat` opts one element out.
9. Everything on screen is built in code (SVG/HTML/CSS) or is a real screenshot of the owner's product. No stock or AI photos, no real person's likeness, no other brand's logo artwork (write a competitor's name as text).
10. **Natural conversational female voice, clear and calm (owner, 2026-12-16).** Every video uses a female voice (`af_heart`, the default; never a male voice). The voice must sound clean with no noise: `render.mjs` filters it (high-pass, low-pass, denoise, de-ess), keeps the music bed at 5%, and levels the mix to -16 LUFS with peaks under -2 dB, so nothing is very loud. Listen to the result before calling it done.
11. **Keep them to the end (owner, 2026-12-16, every video).** A list video shows **5 tools**. The opening line teases the last one by naming the real-life payoff it gives the viewer, not a vague "wait for it" (e.g. "…And the last one could save your dog's life", with the same promise as a badge on screen); the re-hook just before it repeats that promise ("Number 5 is the one that could save your dog's life"). The payoff must be true for that tool, and the last tool is the most surprising. For toolsgun, the last spoken line says "We have over 300 free tools. Check them all out at toolsgun.com" (a round "over 300", never the exact count, with "300+" on screen), then loops back into the hook.

## Formats (rotate them)

- **Tool in 20 seconds**: pain → the tool → 3 steps with the real button labels → result → URL.
- **3 tools you didn't know were free**: number hook → three `shot`s → no account / files stay on device → URL.
- **Site theme**: what the site is, the count of tools, the privacy point, one category per video.
- **Before / after**: the slow or paid way crossed out, then the tool doing it.
- **5 sites compared** (rules below).

## "5 sites compared" videos: facts only

A comparison is the format most likely to get a video taken down or a brand complaint, so it is only as strong as its evidence.

- Before writing the script, test every site named, on the same day, on the same task, and write `research.md`: date, URL tested, what was measured, the result, a screenshot per claim in `assets/evidence/`.
- Compare only what can be checked: price, sign-up required or not, file size or daily limit, watermark on the result, whether the file is uploaded, number of steps. Never "best", "fastest" or "safest" without a measurement shown on screen.
- If a competitor wins a row, show it winning. The owner's product ends on top only for the criteria it really leads; say which ("the only one of the five with no sign-up and no upload"). Do not call it "#1" or "top 1" overall unless `research.md` supports that for the criteria named on screen.
- Put "Tested <date>" on screen (`.source`). Describe competitors neutrally; no mocking.
- Product claims must match the live site. For toolsgun: free, no account, runs in the browser; a tool that sends anything says so (check its catalogue entry before saying "files never leave your device").

## Brands

**House style (owner, 2026-12-15: keep this editing style for every next video).** The look comes from the "Still paying for free tools" site-tour reel (`templates/toolsgun-v2-site-tour.html`); `templates/toolsgun.html` is now the 5-tool pattern video in that same look: deep teal stage with a moving perspective floor and glossy spheres, a slow camera drift (`.cam` wraps each scene's content) and a light sweep on every cut, gold and chrome metal type (`.gold`, `.chrome`), the real page in a tilted phone with a glare plus a code-built demo floating in front (`.stage`, `.demo`, `.tagc`), glossy category tiles (`.tile`), a gold stamp hook, and the solid 3D logo end card. Start every toolsgun video from it: keep the `<style>` block and the world elements, replace the scenes. In a scene with a full-bleed layer behind the text add `flatscene`, and give anything that must sit in front of tilted neighbours a `translateZ`, or 3D planes cut through each other. The older flat look is `templates/toolsgun-v1.html`. The base look is (teal `#00566e`, highlight `#ffd35c`, IBM Plex Sans from the project's `public/fonts`, the hex-nut mark). For another project copy it to `templates/<brand>.html`, change the tokens, fonts and logo, and use `--brand <brand>`.

Music: `~/.local/share/shortvideo/music/` (ElevenLabs-generated beds from the owner's complyremit project, commercial use; `default.mp3` is used unless `--music <file>` or `--music none`).

## Sound and voice for every video (owner, 2026-12-28)

The owner's current sound rules live in the `promo-video` skill (`~/.claude/skills/promo-video/SKILL.md`) and apply to shorts too: the blended female voice (`tools/narrate.py`), real recorded sound effects from `~/.local/share/promovideo/sfx/` placed on the cut (never synthesised, no repeated clicks or ticks), reversed-music swells into scene changes, slow ducking, and a mix checked by measurement (`tools/sound.py`, `tools/master.sh`). For a landscape or 4K promo use that skill for the picture as well.
