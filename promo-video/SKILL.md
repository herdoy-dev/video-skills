---
name: promo-video
description: Make a landscape promotional or explainer video (4K 3840x2160 or 1080p, 60 fps) for any project with code-built motion graphics, cuts timed to the music, a natural female voiceover made on this Mac, and real recorded sound effects. Use when the user asks for a promo video, product video, launch or explainer video, site or app trailer, a new version or theme of an earlier promo, or asks to improve a video's voice, music, transitions or sound effects. Also holds the owner's sound and voice rules for every video, including vertical shorts (the short-video skill does the 1080x1920 picture).
---

# promo-video

The owner's approved way to make a promo (velements promo, 2026-12-28: three versions, the last called "just awesome"). Tools live in `~/.claude/skills/promo-video/tools/`, shared sounds in `~/.local/share/promovideo/sfx/`. Python is always `~/.local/share/voiceover/.venv/bin/python` (it has numpy, Kokoro and soundfile); JavaScript runs with `bun`.

## The rules the owner set (follow all of them)

1. **Sound effects are real recordings, never made in code.** The first cut used synthesised whooshes, ticks and hits and the owner called it "very poor, very bad". Take effects from the shared library, or find new ones with `tools/sfx.py` (Openverse, CC0 or public domain only, so commercial use needs no credit). Measure every new file with `tools/ear.py` before using it.
2. **Place each effect so its loudest moment lands on the cut** (`Mix.hit` does this), and keep effects few and quiet: no typing sounds, no ticks, no pops, no repeated clicks (at most four soft mouse clicks in a video), no alarm-like sounds.
3. **Transitions are carried by the music**: scene changes sit on bar lines, and a reversed, low-passed piece of the music swells into each one (`Mix.swell`), with one soft recorded whoosh on top.
4. **Voice**: the blend 51% af_bella, 26% af_nicole, 23% af_heart on local Kokoro, one take per line, speed 1.0 to 1.05 (up to 1.15 only to fit a slot), filtered with high-pass 80 Hz, low-pass 12 kHz and a de-esser and nothing else. Always female, calm, conversational. `tools/narrate.py` prints what whisper heard for each take: read it to confirm names and numbers are pronounced right, and add misread words to `say` in `voice.json`.
5. **Music bed ducks slowly under speech** (about 9 to 12 dB, 85 ms down, slow release) and comes back between lines. Prefer the project's own music. Master to about -16 LUFS with peaks at or under -2 dBFS.
6. **Show the real product**: real screens, real data, real output of the project (the velements promo drew the site's own animations live through its engine). Every claim and number on screen and in the voice must match the live product; read the site or code first.
7. **Each version is kept.** A new version goes in a new folder (`v1/`, `v2/`, …) with its own copy of the sources; never overwrite a delivered file. A "new theme" means new colours, type, backdrop, layouts, opening scene and featured items, not a recolour.
8. **Say what was not checked.** The model cannot hear: report the measured levels, and ask the owner to listen once.
9. Never upload, post or commit the video unless asked. Keep the project folder out of git (`.git/info/exclude`) and write sources as `.js`/`.py` (not `.ts`) with `/* eslint-disable */` so the host repo's typecheck and lint ignore them.

## Steps

1. **Study first.** Read the product (live pages, pricing, counts). If the owner gives reference videos, sample their frames in Chrome (seek the `<video>` and draw frames into one canvas sheet) and note the transition types and pacing.
2. **Start the folder** outside the app source, for example `<project>/shorts/<slug>/`: `cp -R ~/.claude/skills/promo-video/template/. <dir>/`. For a worked full-length example (85 s, eight scene types, live canvases, spliced music) read `examples/velements-winter/`.
3. **Music and beat grid.** `python tools/beats.py <track> [from] [to]` gives the tempo, beat 0 and the bass per beat. Find the drops (a jump in bass on a bar line). Put every scene start on a multiple of 4 beats, the logo reveal on the first drop and the end card on a drop. To fit a length, cut whole phrases (8, 16 or 32 beats) and join them with `splice`. Write the grid into `timeline.js` and keep `mixer.py` equal to it.
4. **Script.** Structure that worked: hook naming the viewer's problem (about 8 s) → logo on the drop → the headline number → montage of real items (one cut every 2 beats) → "made for" groups → second montage → how it works (edit, export) → licence and price facts → end card with the address and a click. Write one short line per scene into `voice.json`, then `python tools/narrate.py`. Check each take fits its slot; change `speed` or the words, not the scene, by small amounts.
5. **Picture** (`promo.js` + `index.html`). The page exposes `window.PROMO = { duration, seek(t), ready }` and every style is a pure function of `t`. Sync words on screen to the voice with the `*.words.json` times. Preview with `bun tools/render.js <dir> frames <t...>` and read `out/sheet.jpg` after every change.
6. **Sound** (`mixer.py`, using `tools/sound.py`): `mix.say` → `mix.duck` → `mix.music` → `mix.swell` at each scene change → `mix.hit` for the few recorded effects → `mix.write()`. Read the printed check: voice 8 to 12 dB over the bed, 12 dB or more over effects, no sustained effect peak above 0.3.
7. **Render and master.** `bun tools/render.js <dir> video` (4 workers; about 6 minutes for 85 s of 4K at 60 fps), then `tools/master.sh <dir> <seconds> <name>` writes `<name>.mp4`, `<name>-voice-only.mp4` and `out/final-sheet.jpg`. Read the final sheet, move the files into the version folder, `open` the video, and report the path, length, what is in it and what was not checked.

## Things that went wrong before (do not repeat)

- A scene child given `visibility: visible` stays on screen after its scene is hidden. Use `inherit` or `hidden`.
- `background-clip: text` on a parent does not paint through transformed inline-block children: colour the letters themselves.
- Preview frames are seeked out of order, so nothing may depend on the frame before it (no counters, no appended CSS text).
- The renderer serves the bundled `out/web/promo.js`; a project file with the same name must not shadow it.
- In zsh, `$t:end` is read as a modifier: write `${t}:end`.
- A sub-bass hit at the gain of a whoosh is far too loud: start near 0.2 and high-pass at 38 Hz. Bright bells need a 900 to 9500 Hz band-pass and a gain under 0.06.
- When the voice is redone its word times change: re-render the picture, then remix.
- If a check depends on an outside service that is rate limiting, say so and let the owner decide; do not skip it silently.

## Files

| Path | What it is |
| --- | --- |
| `tools/render.js` | page → stills sheet, 4K video, or one full-resolution `still` (use it for thumbnails with `"size": [1280, 720]`) |
| `tools/narrate.py` | `voice.json` → takes and word times with the blended voice |
| `tools/sound.py` | `Mix` (say, duck, music, swell, hit, loop, write, report), `splice`, `load` |
| `tools/sfx.py`, `tools/ear.py` | find and fetch CC0 recordings; measure them |
| `tools/beats.py` | tempo, beat grid and per-beat bass of a track |
| `tools/master.sh` | master the stems, mux, voice-only copy, final sheet |
| `template/` | a small working project to copy |
| `examples/velements-winter/` | the full approved cut's sources (read, do not copy blindly: it imports that repo's engine) |
| `voices/` | af_bella and af_nicole presets for the blend |
| `~/.local/share/promovideo/sfx/` | shared recordings with `SOURCES.md` (ids, licence, what each is for) |
