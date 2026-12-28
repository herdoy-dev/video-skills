/* eslint-disable */
import { loadPresets } from "@/engine/categories/presets";
import { drawInstance } from "@/lib/render/draw-instance";
import { prepareEnvironment } from "@/lib/render/environment";
import { withRenderBackend } from "@/lib/render/view-backend";
import { loadPresetAssets } from "@/lib/render/load-preset-assets";
import { BEAT, CLIP, GROUP, HITS, T, VO, beat } from "./timeline.js";
import l0 from "./audio/l0.words.json";
import l1 from "./audio/l1.words.json";
import l2 from "./audio/l2.words.json";
import l4 from "./audio/e.words.json";
import l5 from "./audio/x.words.json";
import l6 from "./audio/l6.words.json";
import l7 from "./audio/l7.words.json";

const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const pr = (t, t0, d) => cl((t - t0) / d);
const lerp = (a, b, u) => a + (b - a) * u;
const E = {
  out3: (u) => 1 - (1 - u) ** 3,
  out5: (u) => 1 - (1 - u) ** 5,
  expo: (u) => (u >= 1 ? 1 : 1 - 2 ** (-10 * u)),
  io3: (u) => (u < 0.5 ? 4 * u * u * u : 1 - (-2 * u + 2) ** 3 / 2),
  in3: (u) => u ** 3,
  in5: (u) => u ** 5,
  back: (u) => 1 + 2.70158 * (u - 1) ** 3 + 1.70158 * (u - 1) ** 2,
};
const hash = (n) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const $ = (id) => document.getElementById(id);
const at = (words, line, i) => VO[line] + words[i].start;
const set = (el, { x = 0, y = 0, s = 1, sx, sy, r = 0, o, blur, pre = "", post = "" }) => {
  el.style.transform = `${pre} translate(${x}px, ${y}px) rotate(${r}deg) scale(${sx ?? s}, ${sy ?? s}) ${post}`;
  if (o !== undefined) el.style.opacity = String(cl(o));
  if (blur !== undefined) el.style.filter = blur > 0.3 ? `blur(${blur.toFixed(1)}px)` : "none";
};
const words = (el, text) => text.split(" ").map((word, i, all) => { const span = document.createElement("span"); span.className = "w"; span.textContent = word + (i < all.length - 1 ? " " : ""); el.appendChild(span); return span; });
const rise = (span, t, when, dur = 0.5, dy = 60) => { const u = E.out5(pr(t, when, dur)); set(span, { y: (1 - u) * dy, o: u * 1.4, blur: (1 - u) * 14 }); };
const pulse = (t, strength = 1) => { const phase = ((t % BEAT) + BEAT) % BEAT; return Math.exp(-phase * 7) * strength; };
const fmt = (n) => Math.round(n).toLocaleString("en-US");

const stage = $("stage");
stage.innerHTML = `
<div id="world">
  <div id="sky"></div>
  <div class="aur" id="a1"></div><div class="aur" id="a2"></div><div class="aur" id="a3"></div>
  <div class="blob" id="b3" style="width:1300px;height:1300px;background:radial-gradient(circle, rgba(255,90,100,.26), transparent 62%)"></div>
  <canvas id="snowBack" width="3840" height="2160" class="fill" style="width:1920px;height:1080px"></canvas>

  <section class="scene" id="s-hook">
    <div class="abs h0" id="hA" style="left:170px;right:330px;top:120px;font-size:118px;text-align:left"></div>
    <div id="todos"></div>
    <div class="abs glass" id="cal"><div id="calm">DECEMBER</div><div id="cald">18</div><div id="call">days left: <b id="calleft">13</b></div></div>
    <div class="abs h1" id="hB" style="left:0;right:0;top:790px;text-align:center"></div>
    <div class="abs h2 mint" id="hC" style="left:0;right:0;top:940px;text-align:center">There&rsquo;s a faster way.</div>
  </section>

  <section class="scene" id="s-logo">
    <div id="rings"></div><div id="sparks"></div>
    <div class="center" id="lg" style="width:0;height:0">
      <img id="mark" class="abs" src="/logo.png" style="left:-150px;top:-190px">
      <div class="abs" id="wm" style="left:-330px;top:-140px;overflow:hidden;height:250px;width:1300px;white-space:nowrap;padding:10px 20px 0 0"><div id="wordmark"></div></div>
    </div>
    <div class="abs sub" id="tagline" style="left:0;right:0;top:720px;text-align:center;font-size:50px;color:#fff;font-weight:600"></div>
  </section>

  <section class="scene" id="s-count">
    <div class="fill" id="wallA" style="perspective:1600px"></div>
    <div class="shade"></div>
    <div class="center" id="cnt" style="width:1600px;margin-left:-800px;text-align:center;top:500px">
      <div id="num" class="grad" style="margin-top:-230px">0</div>
      <div class="h2" id="numlbl" style="margin-top:6px"></div>
    </div>
    <div class="abs h1" id="cat71" style="left:0;right:0;top:500px;text-align:center"><span class="mint" id="n71">0</span> categories</div>
    <div class="marq" id="mq1" style="top:690px"></div>
    <div class="marq" id="mq2" style="top:776px"></div>
  </section>

  <section class="scene" id="s-mont">
    <div id="clips"></div>
  </section>

  <section class="scene" id="s-spot" style="perspective:2400px">
    <div class="abs mono" id="spk" style="left:136px;top:300px;text-align:left;font-weight:600;font-size:26px;letter-spacing:.22em;color:var(--mint)">MADE FOR</div>
    <div id="spots"></div>
  </section>

  <section class="scene" id="s-montc"><div id="clipsC"></div></section>

  <section class="scene" id="s-edit" style="perspective:2200px">
    <div class="abs glass" id="win">
      <div id="bar"><s></s><s></s><s></s><div id="url">velements.store/library</div></div>
      <div id="side">
        <div class="lbl">Title</div><div class="field" id="f-title"><span id="ftxt">WINTER SALE</span><span class="caret" id="caret"></span></div>
        <div class="lbl">Colors</div><div class="sws"><div class="sw" style="background:#d7263d"></div><div class="sw" id="sw1" style="background:#e8b64c"></div><div class="sw" id="sw2" style="background:#2f7fd6"></div><div class="sw" style="background:#1f9d6b"></div><div class="sw" style="background:#ffffff"></div></div>
        <div class="lbl">Font</div><div class="field" id="f-font" style="justify-content:space-between;margin-bottom:34px"><span id="fname">Montserrat</span><span style="color:var(--dim)">▾</span></div>
        <div class="lbl" style="display:flex;justify-content:space-between"><span>Timing</span><span id="dur" style="color:#fff">2.0s</span></div>
        <div id="slider"><div id="sfill"></div><div id="knob"></div></div>
      </div>
      <div id="pv"><canvas id="pvc" width="2040" height="1148"></canvas></div>
      <div id="pvbar"><span>▶</span><div id="pvline"><div id="pvfill"></div></div><span>LIVE PREVIEW</span></div>
    </div>
    <div class="abs h2" id="eCap" style="left:0;right:0;top:918px;text-align:center"></div>
    <div class="abs" id="eChips" style="left:0;right:0;top:996px;display:flex;justify-content:center;gap:18px"></div>
  </section>

  <section class="scene" id="s-exp">
    <div class="abs" id="ratios" style="left:0;right:0;top:66px;display:flex;justify-content:center;gap:16px"></div>
    <div id="card" class="glow"></div>
    <div class="xl" style="top:292px" id="fmts">
      <div class="fmt glass"><u style="background:linear-gradient(135deg,#9be7ff,#1fbf6b)"></u>MP4</div>
      <div class="fmt glass"><u class="checker"></u>WebM&nbsp;<span style="color:var(--dim);font-weight:600">alpha</span></div>
      <div class="fmt glass"><u style="background:linear-gradient(135deg,#58c8ff,#3566ff)"></u>PNG sequence</div>
    </div>
    <div class="xr" style="top:262px">
      <div class="mono" id="upto" style="font-weight:600;font-size:26px;letter-spacing:.18em;color:var(--dim)">UP TO</div>
      <div id="k8" class="grad">8K</div>
      <div class="mono" id="res" style="font-weight:600;font-size:28px;color:var(--mint);margin-top:10px">1920 × 1080</div>
      <div class="h2" id="nowm" style="margin-top:56px;font-size:44px"><span class="mint">✓</span> No watermark</div>
    </div>
    <div id="prog" class="glass"><div id="progfill"></div><div id="proglbl">Rendering…</div></div>
  </section>

  <section class="scene" id="s-lic" style="perspective:2200px">
    <div class="lcard glass" id="lc1" style="left:130px">
      <svg class="ico" viewBox="0 0 120 120"><path d="M60 6l13 9 16-2 6 15 14 8-4 16 8 14-12 11-2 16-16 2-11 12-14-8-16 4-8-14-15-6 2-16-9-13 9-13-2-16 15-6 8-14 16 4z" fill="#9be7ff"/><path d="M40 61l14 14 27-30" fill="none" stroke="#0a0b0e" stroke-width="10" stroke-linecap="round" stroke-linejoin="round"/></svg>
      <div class="h1" style="font-size:78px">Commercial<br>license</div>
      <div class="sub" style="margin-top:26px">Included with every download.<br>Client work and stock resale allowed.</div>
    </div>
    <div class="lcard glass" id="lc2" style="left:990px">
      <div class="big0 grad" style="padding-right:10px">Free</div>
      <div class="h1" style="font-size:66px">to edit and preview</div>
      <div class="sub" style="margin-top:26px">No account. No subscription.<br>Pay only for the downloads you keep.</div>
    </div>
  </section>

  <section class="scene" id="s-end">
    <div class="fill" id="wallB" style="perspective:1600px"></div>
    <div class="shade" style="background:radial-gradient(ellipse 60% 64% at 50% 50%, rgba(10,11,14,.96) 0%, rgba(10,11,14,.8) 55%, rgba(10,11,14,.5) 100%)"></div>
    <div class="center" id="eg" style="width:1600px;margin-left:-800px;top:0;text-align:center">
      <img id="emark" src="/logo.png" style="width:230px;height:230px;margin-top:150px;filter:drop-shadow(0 0 60px rgba(155,231,255,.6))">
      <div id="ewm" style="font-weight:800;font-size:150px;letter-spacing:-0.055em;line-height:1.05">velements</div>
      <div class="sub" id="etag" style="font-size:40px;margin-top:6px">Winter-ready motion graphics. Right in your browser.</div>
      <div style="margin-top:54px"><div id="pill"><span style="color:var(--mint)">●</span><span id="purl"></span></div></div>
      <div style="margin-top:40px"><div id="cta">Start free</div></div>
    </div>
  </section>

  <svg id="cursor" viewBox="0 0 44 44"><path d="M8 4l26 15-11 3 7 13-6 3-7-13-9 8z" fill="#fff" stroke="#0a0b0e" stroke-width="2.5" stroke-linejoin="round"/></svg>
  <div class="cring" id="cring"></div>
</div>
<div class="abs" id="mcount" style="visibility:hidden">1,785 animations · 71 categories</div>
<canvas id="snowFront" width="1920" height="1080" class="fill" style="width:1920px;height:1080px;pointer-events:none"></canvas>
<div id="vignette"></div><div id="flash"></div><div id="fade"></div>`;

const make = async (category, slug, input = {}) => {
  const preset = (await loadPresets(category)).find((entry) => entry.slug === slug);
  if (!preset) throw new Error(`missing ${category}/${slug}`);
  await withRenderBackend(preset);
  await loadPresetAssets({ ...preset.defaults(), ...input }, document.fonts);
  const made = preset.create(input, prepareEnvironment);
  if (!made.success) throw new Error(`${slug}: ${JSON.stringify(made.error.issues)}`);
  return made.instance;
};
const paint = (canvas, instance, progress) => {
  const context = canvas.getContext("2d");
  context.clearRect(0, 0, canvas.width, canvas.height);
  drawInstance({ context, width: canvas.width, height: canvas.height }, instance, cl(progress, 0, 0.9995));
};

const CLIPS = [
  { cat: "winter", slug: "sleigh-moon-flyby", name: "Winter & Christmas", range: [0.25, 0.6], kind: "whipL" },
  { cat: "winter", slug: "crystal-snowflake-grow", name: "Winter & Christmas", range: [0.2, 0.75], kind: "iris" },
  { cat: "winter", slug: "christmas-lights-letter-sign", name: "Winter & Christmas", range: [0.2, 0.75], kind: "zoom" },
  { cat: "winter", slug: "light-spiral-christmas-tree", name: "Winter & Christmas", range: [0.2, 0.75], kind: "whipU" },
  { cat: "winter", slug: "snow-globe-shake", name: "Winter & Christmas", range: [0.2, 0.6], kind: "spin" },
  { cat: "new-year", slug: "stone-year-shatter", name: "New Year Celebrations", range: [0.3, 0.75], kind: "diag" },
  { cat: "winter", slug: "frosted-window-finger-write", name: "Winter & Christmas", range: [0.25, 0.75], kind: "whipR" },
  { cat: "winter", slug: "snowman-build-up", name: "Winter & Christmas", range: [0.25, 0.8], kind: "zoom" },
];
const CLIPS_C = [
  { cat: "audio", slug: "radial-spectrum", name: "Audio Visualizers", range: [0.2, 0.5], kind: "zoom", input: { background: { type: "solid", color: "#07101f" } } },
  { cat: "energy", slug: "solar-charge-battery", name: "Green Energy", range: [0.2, 0.75], kind: "whipL", input: { background: { type: "solid", color: "#07101f" } } },
  { cat: "networks", slug: "cloud-architecture", name: "Networks & AI", range: [0.25, 0.7], kind: "diag" },
  { cat: "ai", slug: "stat-burst", name: "Networks & AI", range: [0.15, 0.7], kind: "iris" },
  { cat: "papercraft", slug: "paper-mosaic-reveal", name: "Paper Cutout", range: [0.15, 0.7], kind: "whipU" },
  { cat: "brush", slug: "paint-splatter", name: "Brush Stroke Animations", range: [0.15, 0.6], kind: "spin" },
  { cat: "cartoon", slug: "savanna-sunset-acacia", name: "Cartoon FX", range: [0.2, 0.5], kind: "whipR" },
  { cat: "blueprint", slug: "plan-to-axon-extrude", name: "Blueprint & Technical Drawing", range: [0.3, 0.75], kind: "zoom" },
];
const SPOTS = [
  { title: "shops<br>and sales", cards: [["winter", "winter-sale-ice-price", "Winter & Christmas", [0.25, 0.75]], ["ecommerce", "promo-code", "Shop & Ecommerce", [0.2, 0.8], true], ["badges", "sale-tag-pop", "Badges & Stickers", [0.2, 0.8], true]] },
  { title: "food<br>and homes", cards: [["food", "recipe-card-build", "Food & Drink", [0.25, 0.8], true], ["real-estate", "listing-card", "Real Estate & Property", [0.25, 0.8], true], ["food", "broth-bowl-steam", "Food & Drink", [0.2, 0.7], true]] },
  { title: "games<br>and podcasts", cards: [["gaming", "level-up-burst", "Gaming FX", [0.2, 0.75], true], ["scoreboards", "versus-card", "Scoreboards & Stats", [0.25, 0.8]], ["podcast", "episode-card", "Podcast & Talk Show", [0.25, 0.8], true]] },
  { title: "lessons<br>and explainers", cards: [["education", "chalkboard-equation", "Education & Explainers", [0.25, 0.8]], ["diagrams", "process-cycle-arrows", "Diagrams & Process", [0.25, 0.8], true], ["education", "quiz-question", "Education & Explainers", [0.25, 0.8]]] },
];
const TITLES = ["WINTER SALE", "", "N", "NE", "NEW", "NEW ", "NEW Y", "NEW YE", "NEW YEA", "NEW YEAR"];
const ACCENTS = ["#d7263d", "#e8b64c", "#2f7fd6"];
const RATIOS = [{ id: "16:9", w: 1000, h: 562 }, { id: "9:16", w: 380, h: 676 }, { id: "1:1", w: 640, h: 640 }, { id: "4:5", w: 552, h: 690 }];
const CATEGORY_NAMES = ["Lower Thirds", "Logo Reveals", "Text Animations", "3D VFX", "Animated Infographics", "HUD & Sci-Fi Interface", "Maps & Routes", "Cybersecurity", "3D Charts & Data", "Particle Effects", "Liquid Transitions", "Glitch Effects", "Countdowns & Timers", "Trading & Markets", "Science & Medical", "Device Mockups", "Light Leaks & Flares", "Gaming FX", "Weather Graphics", "Title Animations", "Social Media Animations", "News & Broadcast", "Captions & Subtitles", "Audio Visualizers", "Shape Transitions", "Animated Backgrounds"];

const state = {};
const build = async () => {
  await document.fonts.load('800 100px "Jakarta"'); await document.fonts.load('600 20px "Mono"');
  const posters = await (await fetch("/posters.json")).json();
  for (const id of ["wallA", "wallB"]) {
    const wall = document.createElement("div"); wall.className = "fill";
    for (let line = 0; line < 3; line++) {
      const row = document.createElement("div"); row.className = "prow"; row.style.top = `${48 + line * 334}px`;
      for (let k = 0; k < 14; k++) { const img = new Image(); img.src = posters[(line * 14 + k + (id === "wallB" ? 21 : 0)) % posters.length]; row.appendChild(img); }
      wall.appendChild(row);
    }
    $(id).appendChild(wall);
  }
  state.hA = words($("hA"), "The holiday rush is here."); state.hA[1].classList.add("grad"); state.hA[2].classList.add("grad");
  state.hB = words($("hB"), "And no time to animate any of it."); state.hB[1].style.color = "var(--pain)"; state.hB[2].style.color = "var(--pain)";
  state.todos = [["Winter sale promo", "Due Friday", "❄"], ["Holiday greeting", "Due tomorrow", "✉"], ["New Year countdown", "Due Dec 31", "⏱"]].map(([title, due, icon], i) => {
    const card = document.createElement("div"); card.className = "todo glass"; card.style.left = `${170 + i * 540}px`;
    card.innerHTML = `<div class="ticon">${icon}</div><div class="ttitle">${title}</div><div class="tdue">${due}</div><div class="tbar"><i></i></div><div class="tstate">Not started</div>`;
    $("todos").appendChild(card); return card;
  });
  state.rings = [0, 1, 2].map(() => { const ring = document.createElement("div"); ring.className = "ring"; $("rings").appendChild(ring); return ring; });
  state.sparks = Array.from({ length: 56 }, (_, i) => { const spark = document.createElement("div"); spark.className = "spark"; $("sparks").appendChild(spark); return { el: spark, angle: i * 2.39996, reach: 320 + hash(i) * 760, size: 0.5 + hash(i + 9) * 1.3 }; });
  state.letters = Array.from("velements", (letter) => { const span = document.createElement("span"); span.className = "w"; span.textContent = letter; $("wordmark").appendChild(span); return span; });
  state.tag = words($("tagline"), "Winter-ready motion graphics, in seconds."); state.tag[0].classList.add("mint");
  state.numlbl = words($("numlbl"), "editable animations");
  for (const [id, from] of [["mq1", 0], ["mq2", 13]]) $(id).innerHTML = Array.from({ length: 26 }, (_, i) => `<span class="chip"><i></i>${CATEGORY_NAMES[(i + from) % CATEGORY_NAMES.length]}</span>`).join("");
  const makeClips = (list, host, first, number) => Promise.all(list.map(async (clip, index) => {
    const el = document.createElement("div"); el.className = "clip";
    el.innerHTML = `${clip.footage ? '<div class="footage"></div>' : ""}<canvas width="3560" height="2002"></canvas><div class="edge"></div><div class="tag"><em>${String(index + number).padStart(2, "0")}</em>${clip.name}</div>`;
    $(host).appendChild(el);
    return { ...clip, el, canvas: el.querySelector("canvas"), tag: el.querySelector(".tag"), instance: await make(clip.cat, clip.slug, clip.input ?? {}), start: first + index * CLIP };
  }));
  state.clips = await makeClips(CLIPS, "clips", T.mont, 1);
  state.clipsC = await makeClips(CLIPS_C, "clipsC", T.montc, 21);
  state.spots = await Promise.all(SPOTS.map(async (group, g) => {
    const el = document.createElement("div"); el.className = "fill";
    el.innerHTML = `<div class="abs h0" style="left:130px;top:360px;text-align:left;font-size:128px;line-height:1.02">${group.title}</div>` + group.cards.map((card, i) => `<div class="scard" style="left:${[720, 1010, 1230][i]}px;top:${[80, 360, 640][i]}px"><div class="sbox">${card[4] ? '<div class="footage"></div>' : ""}<canvas width="1240" height="698"></canvas></div><div class="sname"><i></i>${card[2]}</div></div>`).join("");
    $("spots").appendChild(el);
    const cards = await Promise.all(group.cards.map(async ([cat, slug, , range], i) => ({ el: el.querySelectorAll(".scard")[i], canvas: el.querySelectorAll("canvas")[i], range, instance: await make(cat, slug) })));
    return { el, head: el.firstChild, cards, start: T.spot + g * GROUP };
  }));
  state.titles = await Promise.all(TITLES.map((title) => make("winter", "winter-sale-ice-price", { title: title || " ", primaryColor: ACCENTS[0] })));
  state.tints = await Promise.all(ACCENTS.map((primaryColor) => make("winter", "winter-sale-ice-price", { title: "NEW YEAR", primaryColor })));
  state.fonted = await make("winter", "winter-sale-ice-price", { title: "NEW YEAR", primaryColor: ACCENTS[2], fontFamily: "playfair-display", fontWeight: 700 });
  state.eCap = words($("eCap"), "Right in your browser."); state.eCap[3].classList.add("mint");
  $("eChips").innerHTML = ["No install", "No plugin", "No keyframes"].map((text) => `<span class="chip"><i></i>${text}</span>`).join("");
  state.eChips = [...$("eChips").children];
  $("ratios").innerHTML = RATIOS.map(({ id }) => `<span class="chip mono" style="font-size:24px">${id}</span>`).join("");
  state.ratioChips = [...$("ratios").children];
  state.ratios = await Promise.all(RATIOS.map(async (ratio) => {
    const canvas = document.createElement("canvas"); canvas.width = ratio.w * 2; canvas.height = ratio.h * 2; $("card").appendChild(canvas);
    return { ...ratio, canvas, instance: await make("winter", "crystal-snowflake-grow", { aspectRatio: ratio.id }) };
  }));
  state.fmts = [...$("fmts").children];
  await Promise.all([...document.images].map((img) => img.decode().catch(() => undefined)));
  const box = (id) => { const rect = $(id).getBoundingClientRect(); return [rect.left + rect.width / 2, rect.top + rect.height / 2]; };
  $("s-edit").classList.add("on"); $("s-end").classList.add("on");
  const knob = $("slider").getBoundingClientRect();
  state.slider = { x: knob.left, y: knob.top + 5, w: knob.width };
  state.path = [
    { t: T.edit + 0.05, p: [1420, 960] },
    { t: at(l4, "e", 6) - 0.12, p: box("f-title"), click: true },
    { t: at(l4, "e", 8) - 0.1, p: box("sw1"), click: true },
    { t: at(l4, "e", 8) + 0.34, p: box("sw2"), click: true },
    { t: at(l4, "e", 10) - 0.08, p: box("f-font"), click: true },
    { t: at(l4, "e", 13) - 0.1, p: [state.slider.x + state.slider.w * 0.72, state.slider.y] },
    { t: at(l4, "e", 13) + 0.55, p: [state.slider.x + state.slider.w * 0.3, state.slider.y] },
    { t: at(l4, "e", 17) + 0.1, p: [760, 122] },
    { t: T.exp, p: [760, 122] },
  ];
  state.cta = box("cta");
  $("s-edit").classList.remove("on"); $("s-end").classList.remove("on");
};

const SCENES = [["s-hook", -1, T.logo + 0.06], ["s-logo", T.logo - 0.06, T.count + 0.14], ["s-count", T.count - 0.16, T.mont + 0.2], ["s-mont", T.mont - 0.2, T.spot + 0.22], ["s-spot", T.spot - 0.2, T.montc + 0.22], ["s-montc", T.montc - 0.2, T.edit + 0.22], ["s-edit", T.edit - 0.2, T.exp + 0.22], ["s-exp", T.exp - 0.2, T.lic + 0.3], ["s-lic", T.lic - 0.3, T.end + 0.3], ["s-end", T.end - 0.25, 999]];

const hook = (t) => {
  const collapse = E.in5(pr(t, T.logo - 0.62, 0.6));
  const shake = pr(t, 6.3, 1.5) ** 2 * 8;
  state.hA.forEach((span, i) => rise(span, t, at(l0, "l0", i) - 0.06));
  set($("hA"), { o: 1 - collapse, y: -collapse * 80, s: 1 - collapse * 0.5 });
  state.todos.forEach((card, i) => {
    const when = VO.l0 + [2.05, 2.75, 3.6][i];
    const u = E.back(pr(t, when, 0.55));
    set(card, { y: (1 - cl(u, 0, 1.15)) * -700 + Math.sin(t * 53 + i) * shake, x: Math.cos(t * 47 + i * 2) * shake, r: [-3, 1.5, 3][i] * (1 - collapse) + collapse * (i - 1) * 40, s: 1 - collapse * 0.97, o: pr(t, when, 0.12) * (1 - collapse), pre: `translate(${collapse * (1 - i) * 540}px, ${collapse * -40}px)` });
    card.querySelector(".tstate").textContent = t > VO.l0 + 4.7 ? "No time" : "Not started";
  });
  const cal = E.expo(pr(t, VO.l0 + 0.9, 0.6));
  const day = Math.min(31, 18 + Math.floor(E.in3(pr(t, VO.l0 + 1.2, 5.2)) * 13.99));
  $("cald").textContent = String(day); $("calleft").textContent = String(31 - day);
  set($("cal"), { o: cal * (1 - collapse), y: (1 - cal) * -60, s: (1 + (pr(t, VO.l0 + 1.2, 5.2) * 13.99 % 1 < 0.25 ? 0.04 : 0)) * (1 - collapse * 0.9), r: 4 });
  $("cald").style.color = day >= 28 ? "var(--pain)" : "#fff";
  state.hB.forEach((span, i) => rise(span, t, at(l0, "l0", 8 + i) - 0.06, 0.4, 40));
  set($("hB"), { o: 1 - collapse, y: collapse * 60, s: 1 - collapse * 0.5 });
  const hint = E.out5(pr(t, 6.9, 0.45));
  set($("hC"), { o: hint * (1 - collapse), y: (1 - hint) * 30 - collapse * 300, s: 1 - collapse * 0.6 });
};

const logo = (t) => {
  const local = t - T.logo;
  state.rings.forEach((ring, i) => { const u = E.out3(pr(local, i * 0.13, 1.3)); const size = u * (1500 + i * 500); ring.style.cssText = `width:${size}px;height:${size}px;margin:${-size / 2}px 0 0 ${-size / 2}px;opacity:${(1 - u) * 0.9};border-width:${lerp(10, 1, u)}px`; });
  state.sparks.forEach(({ el, angle, reach, size }) => { const u = E.out5(pr(local, 0, 1.5)); set(el, { x: Math.cos(angle) * reach * u, y: Math.sin(angle) * reach * u, s: size * (1 - pr(local, 0.5, 1.2)), o: local > 0 ? 1 : 0 }); });
  const pop = E.back(pr(local, 0, 0.55));
  const shift = E.io3(pr(t, at(l1, "l1", 1) - 0.25, 0.6));
  const exit = E.in3(pr(t, T.count - 0.42, 0.52));
  set($("mark"), { x: lerp(0, -520, shift), y: lerp(40, 0, shift), s: cl(pop, 0, 1.3) * lerp(1.25, 1, shift) * (1 + pulse(local, 0.045)), r: lerp(-40, 0, cl(pop)), o: local >= 0 ? 1 : 0 });
  const sweep = pr(t, T.logo + 2.2, 1.0) * 1.4 - 0.2;
  state.letters.forEach((span, i) => { const u = E.out5(pr(t, at(l1, "l1", 1) - 0.1 + i * 0.045, 0.6)); set(span, { y: (1 - u) * 260, o: u * 2 }); const lit = Math.max(0, 1 - Math.abs(i / 8 - sweep) * 5); span.style.color = `color-mix(in srgb, #9be7ff ${lit * 100}%, #fff)`; span.style.textShadow = `0 0 ${lit * 50}px rgba(155,231,255,${lit})`; });
  state.tag.forEach((span, i) => rise(span, t, at(l1, "l1", [2, 4, 5, 6, 7][i]) - 0.06, 0.45, 40));
  $("tagline").style.opacity = String(1 - exit * 2);
  set($("lg"), { s: 1 + exit * 26, o: 1 - pr(exit, 0.55, 0.45), blur: exit * 20, pre: "translate(-520px, -60px)", post: "translate(520px, 60px)" });
};

const wallMove = (id, t, speed) => [...$(id).firstChild.children].forEach((row, i) => { row.style.transform = `translateX(${(i % 2 ? 1 : -1) * (t * speed * 1.6) - (i % 2 ? 1900 : 200)}px)`; });

const count = (t) => {
  const enter = E.expo(pr(t, T.count - 0.14, 0.7));
  const exit = E.in3(pr(t, T.mont - 0.3, 0.34));
  set($("s-count"), { s: lerp(0.55, 1, enter), o: enter * 1.5, x: -exit * 2100, blur: exit * 26 });
  wallMove("wallA", t - T.count, 46);
  const value = E.out5(pr(t, VO.l2 + 0.05, 1.75)) * 1785;
  $("num").textContent = fmt(value);
  const move = E.io3(pr(t, at(l2, "l2", 2) - 0.25, 0.6));
  set($("cnt"), { y: lerp(40, -150, move), s: lerp(1, 0.62, move) * (1 + pulse(t - T.count, 0.012)) });
  state.numlbl.forEach((span, i) => rise(span, t, at(l2, "l2", 1) - 0.1 + i * 0.12, 0.45, 40));
  const cat = E.out5(pr(t, at(l2, "l2", 3) - 0.1, 0.55));
  set($("cat71"), { y: (1 - cat) * 70 + 20, o: cat * 1.5, blur: (1 - cat) * 14 });
  $("n71").textContent = fmt(E.out3(pr(t, at(l2, "l2", 3) - 0.1, 0.8)) * 71);
  const chips = E.out5(pr(t, at(l2, "l2", 5) - 0.2, 0.7));
  set($("mq1"), { x: -200 - (t - T.count) * 130, o: chips, y: (1 - chips) * 60 });
  set($("mq2"), { x: -1500 + (t - T.count) * 130, o: chips, y: (1 - chips) * 90 });
};

const ENTER = {
  whipL: (u) => ({ x: (1 - u) * 2000, blur: (1 - u) * 34, sx: 1 + (1 - u) * 0.25 }),
  whipR: (u) => ({ x: -(1 - u) * 2000, blur: (1 - u) * 34, sx: 1 + (1 - u) * 0.25 }),
  whipU: (u) => ({ y: (1 - u) * 1150, blur: (1 - u) * 30, sy: 1 + (1 - u) * 0.25 }),
  zoom: (u) => ({ s: lerp(2.3, 1, u), o: u * 3, blur: (1 - u) * 30 }),
  spin: (u) => ({ s: lerp(1.9, 1, u), r: -(1 - u) * 16, o: u * 3, blur: (1 - u) * 22 }),
  iris: (u) => ({ clip: `circle(${u * 76}% at 50% 50%)` }),
  diag: (u) => ({ clip: `polygon(0 0, ${u * 145}% 0, ${u * 145 - 45}% 100%, 0 100%)` }),
};
const LEAVE = {
  whipL: (u) => ({ x: -u * 1500, blur: u * 30 }), whipR: (u) => ({ x: u * 1500, blur: u * 30 }), whipU: (u) => ({ y: -u * 900, blur: u * 26 }),
  zoom: (u) => ({ s: 1 - u * 0.25, o: 1 - u }), spin: (u) => ({ s: 1 - u * 0.2, r: u * 8, o: 1 - u }), iris: (u) => ({ s: 1 - u * 0.06 }), diag: (u) => ({ s: 1 - u * 0.06 }),
};

const montage = (t, clips, until, exitKind) => {
  const exit = E.in3(pr(t, until - 0.26, 0.3));
  clips.forEach((clip, i) => {
    const next = clips[i + 1];
    const visible = t >= clip.start - 0.16 && t < (next ? next.start + 0.2 : until + 0.1);
    clip.el.style.visibility = visible ? "inherit" : "hidden";
    if (!visible) return;
    const u = E.expo(pr(t, clip.start - 0.14, 0.42));
    const style = { ...ENTER[clip.kind](u) };
    if (next) Object.assign(style, t >= next.start - 0.14 ? LEAVE[next.kind](E.out3(pr(t, next.start - 0.14, 0.34))) : {});
    else if (exit > 0) Object.assign(style, exitKind === "left" ? { x: -exit * 2100, blur: exit * 26 } : { s: 1 - exit * 0.45, o: 1 - exit, r: -exit * 6, blur: exit * 20 });
    const bump = Math.exp(-Math.max(0, t - clip.start) * 6) * 0.035;
    set(clip.el, { ...style, s: (style.s ?? 1) + bump, sx: style.sx, sy: style.sy });
    clip.el.style.clipPath = style.clip ?? "none";
    clip.el.style.zIndex = String(i);
    const span = (t - (clip.start - 0.14)) / (CLIP + 0.34);
    paint(clip.canvas, clip.instance, lerp(clip.range[0], clip.range[1], span));
    const tag = E.out5(pr(t, clip.start + 0.06, 0.4));
    set(clip.tag, { x: (1 - tag) * -80, o: tag * 1.5 });
  });
};

const spotlight = (t) => {
  const exit = E.in3(pr(t, T.montc - 0.3, 0.34));
  set($("spk"), { o: E.out5(pr(t, T.spot, 0.4)) * (1 - exit), y: -exit * 60 });
  state.spots.forEach((group, g) => {
    const visible = t >= group.start - 0.2 && t < group.start + GROUP + 0.22;
    group.el.style.visibility = visible ? "inherit" : "hidden";
    if (!visible) return;
    const leave = E.in3(pr(t, group.start + GROUP - 0.26, 0.34));
    const head = E.expo(pr(t, group.start - 0.1, 0.6));
    set(group.head, { x: (1 - head) * -160, y: -leave * 80, o: head * 1.6 * (1 - leave * 1.5), blur: (1 - head) * 16 + leave * 12, s: 1 + Math.exp(-Math.max(0, t - group.start) * 6) * 0.03 });
    group.cards.forEach((card, i) => {
      const u = E.expo(pr(t, group.start - 0.14 + i * 0.09, 0.7));
      set(card.el, { pre: `translateY(${(1 - u) * 1200 - leave * (900 + i * 200)}px) translateX(${Math.sin(t * 1.2 + i * 2) * 8}px) rotateY(${-14 + (1 - u) * -30}deg) rotateZ(${[-3, 2, -2][i] + leave * 10}deg)`, s: 1 + Math.exp(-Math.max(0, t - group.start) * 6) * 0.03, o: u * 2 * (1 - leave * 0.6), blur: (1 - u) * 14 + leave * 14 });
      card.el.style.zIndex = String(i + 1);
      paint(card.canvas, card.instance, lerp(card.range[0], card.range[1], cl((t - group.start + 0.2) / (GROUP + 0.3))));
    });
  });
};

const cursorAt = (t, path) => {
  let k = 0; while (k < path.length - 2 && t > path[k + 1].t) k++;
  const [a, b] = [path[k], path[k + 1]];
  const u = E.io3(pr(t, Math.max(a.t, b.t - 0.42), Math.min(0.42, b.t - a.t)));
  return [lerp(a.p[0], b.p[0], u), lerp(a.p[1], b.p[1], u)];
};
const clickRing = (t, clicks) => {
  const last = clicks.filter((c) => t >= c.t).at(-1);
  const ring = $("cring");
  if (!last || t - last.t > 0.5) { ring.style.opacity = "0"; return 1; }
  const u = E.out3((t - last.t) / 0.5);
  ring.style.cssText = `left:${last.p[0]}px;top:${last.p[1]}px;opacity:${1 - u};transform:scale(${0.3 + u * 1.2})`;
  return 1 - Math.exp(-(t - last.t) * 14) * 0.22;
};

const editor = (t) => {
  const enter = E.expo(pr(t, T.edit - 0.16, 0.75));
  const exit = E.in3(pr(t, T.exp - 0.3, 0.36));
  set($("win"), { pre: `translateX(${(1 - enter) * 1500}px) rotateY(${(1 - enter) * -38}deg) rotateX(${(1 - enter) * 8 + Math.sin(t * 0.9) * 0.8}deg)`, s: lerp(0.86, 1, enter) + exit * 1.6, o: enter * 2 * (1 - exit), blur: (1 - enter) * 12 + exit * 16, x: exit * -700, y: exit * -40 });
  const typeStart = at(l4, "e", 6) - 0.08;
  const step = Math.floor(cl((t - typeStart) / 0.062, 0, TITLES.length - 1));
  $("ftxt").textContent = TITLES[step];
  $("caret").style.opacity = t > typeStart - 0.2 && Math.floor(t * 4) % 2 === 0 ? "1" : "0";
  $("f-title").style.borderColor = t > typeStart - 0.12 && t < at(l4, "e", 8) - 0.1 ? "var(--mint)" : "rgba(255,255,255,.14)";
  const clicks = state.path.filter((point) => point.click);
  const tint = t >= clicks[2].t ? 2 : t >= clicks[1].t ? 1 : 0;
  $("sw1").style.outline = tint === 1 ? "4px solid #fff" : "none"; $("sw2").style.outline = tint === 2 ? "4px solid #fff" : "none";
  const fonted = t >= clicks[3].t; $("fname").textContent = fonted ? "Playfair Display" : "Montserrat"; $("f-font").style.borderColor = fonted && t < clicks[3].t + 0.6 ? "var(--mint)" : "rgba(255,255,255,.14)";
  const drag = E.io3(pr(t, state.path[5].t, state.path[6].t - state.path[5].t));
  const share = lerp(0.72, 0.3, drag);
  $("sfill").style.width = `${share * 100}%`; $("knob").style.left = `${share * 100}%`;
  const duration = lerp(2, 0.8, drag); $("dur").textContent = `${duration.toFixed(1)}s`;
  const events = [T.edit - 0.1, typeStart + 0.062 * (TITLES.length - 1), clicks[1].t, clicks[2].t, clicks[3].t, state.path[6].t, state.path[6].t + 0.9, state.path[6].t + 1.8, state.path[6].t + 2.7];
  const since = t - events.filter((when) => t >= when).at(-1);
  const play = t < events[1] ? 0.8 : lerp(0.4, 0.93, E.out3(cl(since / (duration * 0.7))));
  paint($("pvc"), fonted ? state.fonted : tint > 0 ? state.tints[tint] : state.titles[step], play);
  $("pvfill").style.width = `${play * 100}%`;
  const [x, y] = cursorAt(t, state.path);
  const press = clickRing(t, clicks);
  set($("cursor"), { x, y, s: press, o: pr(t, T.edit + 0.1, 0.2) * (1 - pr(t, T.exp - 0.3, 0.2)) });
  $("url").style.borderColor = t > at(l4, "e", 17) ? "var(--mint)" : "rgba(255,255,255,.12)";
  $("url").style.boxShadow = t > at(l4, "e", 17) ? "0 0 30px rgba(155,231,255,.45)" : "none";
  state.eCap.forEach((span, i) => rise(span, t, at(l4, "e", 14 + i) - 0.06, 0.4, 40));
  $("eCap").style.opacity = String(1 - exit * 2);
  state.eChips.forEach((chip, i) => { const u = E.back(pr(t, at(l4, "e", 17) + 0.1 + i * 0.12, 0.4)); set(chip, { s: cl(u, 0, 1.2), o: u * 2 * (1 - exit * 2) }); });
};

const exporter = (t) => {
  const enter = E.expo(pr(t, T.exp - 0.12, 0.7));
  const exit = E.in3(pr(t, T.lic - 0.3, 0.34));
  set($("s-exp"), { y: -exit * 1150, blur: exit * 20 });
  const cuts = [T.exp, at(l5, "x", 4) - 0.04, at(l5, "x", 6) - 0.04, at(l5, "x", 8) - 0.1];
  const index = cuts.filter((when) => t >= when - 0.12).length - 1;
  const from = RATIOS[Math.max(0, index - 1)], to = RATIOS[Math.max(0, index)];
  const morph = index <= 0 ? 1 : E.back(pr(t, cuts[index] - 0.12, 0.5));
  const [w, h] = [lerp(from.w, to.w, morph), lerp(from.h, to.h, morph)];
  $("card").style.cssText = `width:${w}px;height:${h}px;margin:${-h / 2}px 0 0 ${-w / 2}px;transform:scale(${lerp(1.7, 1, enter) + pulse(t - T.exp, 0.012)}) rotate(${(1 - cl(morph)) * (index % 2 ? 5 : -5)}deg);opacity:${enter * 2}`;
  state.ratios.forEach((ratio, i) => {
    const show = i === index ? cl(pr(t, cuts[Math.max(0, i)] - 0.08, 0.22) + (i === 0 ? 1 : 0)) : i === index - 1 ? 1 - pr(t, cuts[index] - 0.08, 0.22) : 0;
    ratio.canvas.style.opacity = String(show);
    if (show > 0) paint(ratio.canvas, ratio.instance, lerp(0.25, 0.85, cl((t - (T.exp - 0.1)) / 7.8)));
  });
  state.ratioChips.forEach((chip, i) => { const on = i === index; const u = E.out5(pr(t, T.exp + 0.1 + i * 0.07, 0.4)); chip.style.opacity = String(u); chip.style.background = on ? "var(--mint)" : "rgba(255,255,255,.07)"; chip.style.color = on ? "#0a0b0e" : "#fff"; chip.style.transform = `translateY(${(1 - u) * -30}px) scale(${on ? 1.12 : 1})`; });
  const pops = [at(l5, "x", 9) - 0.08, at(l5, "x", 11) - 0.08, at(l5, "x", 12) + 0.2];
  state.fmts.forEach((el, i) => { const u = E.back(pr(t, pops[i], 0.45)); set(el, { x: (1 - cl(u)) * -260, o: u * 2, s: lerp(0.8, 1, cl(u, 0, 1.15)) }); });
  const k = E.back(pr(t, at(l5, "x", 15) - 0.12, 0.5));
  set($("k8"), { s: cl(k, 0, 1.2) * (1 + pulse(t - T.exp, 0.02)), o: k * 2, post: "translateZ(0)" }); $("k8").style.transformOrigin = "100% 50%";
  $("upto").style.opacity = String(pr(t, at(l5, "x", 13) - 0.05, 0.25));
  const res = pr(t, at(l5, "x", 15) - 0.1, 0.7);
  $("res").textContent = res < 0.34 ? "1920 × 1080" : res < 0.67 ? "3840 × 2160" : "7680 × 4320"; $("res").style.opacity = String(cl(k));
  rise($("nowm"), t, at(l5, "x", 17) - 0.08, 0.45, 40);
  const bar = E.out5(pr(t, at(l5, "x", 8) - 0.2, 0.5));
  const fill = E.io3(pr(t, at(l5, "x", 8), at(l5, "x", 18) + 0.35 - at(l5, "x", 8)));
  set($("prog"), { y: (1 - bar) * 120, o: bar });
  $("progfill").style.width = `${fill * 100}%`;
  $("proglbl").style.color = fill > 0.55 ? "#0a0b0e" : "#fff"; $("proglbl").textContent = fill >= 1 ? "✓  Downloaded" : `Rendering…  ${Math.round(fill * 100)}%`;
};

const license = (t) => {
  const exit = E.in3(pr(t, T.end - 0.3, 0.36));
  const enter = E.out3(pr(t, T.lic - 0.28, 0.4));
  [["lc1", at(l6, "l6", 1) - 0.42, -1], ["lc2", at(l6, "l6", 5) - 0.3, 1]].forEach(([id, when, side]) => {
    const u = E.expo(pr(t, when, 0.8));
    set($(id), { pre: `translateY(${(1 - enter) * 1100}px) translateX(${side * exit * 1300}px) rotateY(${(1 - u) * side * 62 + Math.sin(t * 1.1 + side) * 2}deg) rotateZ(${side * exit * 12}deg)`, y: (1 - u) * 120 + Math.sin(t * 1.3 + side) * 6, s: lerp(0.8, 1, u) * (1 + pulse(t - T.lic, 0.008)), o: u * 2, blur: (1 - u) * 10 });
  });
};

const END_CLICK = beat(119);
const ending = (t) => {
  const enter = E.expo(pr(t, T.end - 0.2, 0.8));
  $("s-end").style.clipPath = `circle(${enter * 80}% at 50% 50%)`;
  wallMove("wallB", t - T.end, 34);
  const local = t - T.end;
  set($("emark"), { s: cl(E.back(pr(local, 0, 0.6)), 0, 1.3) * (1 + pulse(local, 0.05)), r: (1 - cl(pr(local, 0, 0.6))) * -30 });
  rise($("ewm"), t, T.end + 0.15, 0.6, 80);
  rise($("etag"), t, T.end + 0.4, 0.6, 50);
  const pill = E.back(pr(t, at(l7, "l7", 7) - 0.1, 0.45));
  set($("pill"), { s: cl(pill, 0, 1.15), o: pill * 2 });
  const url = "velements.store";
  $("purl").textContent = url.slice(0, Math.round(pr(t, at(l7, "l7", 8) - 0.05, 0.75) * url.length)) || "\u200b";
  const cta = E.back(pr(t, at(l7, "l7", 10) + 0.35, 0.5));
  const press = t >= END_CLICK ? 1 - Math.exp(-(t - END_CLICK) * 12) * 0.12 : 1;
  set($("cta"), { s: cl(cta, 0, 1.2) * press * (1 + pulse(local, 0.02)), o: cta * 2 });
  const path = [{ t: END_CLICK - 1.1, p: [1500, 1020] }, { t: END_CLICK, p: [state.cta[0] + 60, state.cta[1] + 14] }, { t: 99, p: [state.cta[0] + 60, state.cta[1] + 14] }];
  const [x, y] = cursorAt(t, path);
  clickRing(t, [{ t: END_CLICK, p: state.cta }]);
  set($("cursor"), { x, y, s: press, o: pr(t, END_CLICK - 1.0, 0.25) });
};

const FLAKES = Array.from({ length: 300 }, (_, i) => ({ x: hash(i) * 1960, y: hash(i + 500) * 1120, d: hash(i + 900) ** 1.6, w: hash(i + 1300) * 6.28 }));
const snow = (t) => {
  const busy = (t > T.mont && t < T.spot) || (t > T.montc && t < T.edit) ? 0.3 : 1;
  for (const [id, scale, near] of [["snowBack", 2, false], ["snowFront", 1, true]]) {
    const ctx = $(id).getContext("2d"); ctx.setTransform(scale, 0, 0, scale, 0, 0); ctx.clearRect(0, 0, 1920, 1080); ctx.fillStyle = "#fff";
    FLAKES.forEach(({ x, y, d, w }, i) => {
      if ((d > 0.55) !== near) return;
      const px = ((x + Math.sin(t * (0.5 + d) + w) * 26 * (0.4 + d) + t * 22 * d) % 1960 + 1960) % 1960 - 20;
      const py = ((y + t * (36 + 150 * d)) % 1120) - 20;
      ctx.globalAlpha = (near ? 0.34 * busy : 0.25 + d * 0.75) * (0.75 + 0.25 * Math.sin(t * 2 + w));
      ctx.beginPath(); ctx.arc(px, py, near ? 3 + d * 7 : 0.9 + d * 3.2, 0, 6.2832); ctx.fill();
    });
  }
};

const seek = (t) => {
  for (const [id, from, to] of SCENES) $(id).classList.toggle("on", t >= from && t < to);
  const pain = 1 - pr(t, T.logo - 0.5, 0.5);
  const kick = pulse(t - T.logo, t >= T.logo ? 0.2 : 0);
  set($("a1"), { x: -200 + Math.sin(t * 0.17) * 240, y: -120 + Math.cos(t * 0.13) * 60, r: -9 + Math.sin(t * 0.11) * 3, o: (0.75 + kick) * (1 - pain * 0.6) });
  set($("a2"), { x: 500 + Math.cos(t * 0.15) * 300, y: 60 + Math.sin(t * 0.19) * 70, r: 6 + Math.cos(t * 0.1) * 4, o: 0.7 + kick * 0.7 });
  set($("a3"), { x: -500 + Math.sin(t * 0.12 + 2) * 260, y: 520 + Math.cos(t * 0.16) * 80, r: -4, o: 0.45 + kick * 0.4 });
  set($("b3"), { x: 300 + Math.sin(t * 0.27 + 2) * 300, y: 100 + Math.cos(t * 0.2) * 140, o: pain * 0.9 });
  snow(t);
  if (t < T.logo + 0.06) hook(t);
  if (t >= T.logo - 0.06 && t < T.count + 0.14) logo(t);
  if (t >= T.count - 0.16 && t < T.mont + 0.2) count(t);
  if (t >= T.mont - 0.2 && t < T.spot + 0.22) montage(t, state.clips, T.spot, "left");
  if (t >= T.spot - 0.2 && t < T.montc + 0.22) spotlight(t);
  if (t >= T.montc - 0.2 && t < T.edit + 0.22) montage(t, state.clipsC, T.edit, "shrink");
  const info = E.out5(pr(t, T.mont + 0.2, 0.5)) * (1 - pr(t, T.spot - 0.3, 0.25)) + E.out5(pr(t, T.montc + 0.2, 0.5)) * (1 - pr(t, T.edit - 0.3, 0.25));
  $("mcount").style.visibility = info > 0 ? "visible" : "hidden"; set($("mcount"), { o: info, y: (1 - info) * -30 });
  if (t >= T.edit - 0.2 && t < T.exp + 0.22) editor(t);
  if (t >= T.exp - 0.2 && t < T.lic + 0.3) exporter(t);
  if (t >= T.lic - 0.3 && t < T.end + 0.3) license(t);
  if (t >= T.end - 0.25) ending(t);
  if (t < T.edit - 0.2 || (t > T.exp + 0.22 && t < END_CLICK - 1.2)) { $("cursor").style.opacity = "0"; $("cring").style.opacity = "0"; }
  const flash = HITS.reduce((sum, when, i) => sum + (t >= when ? Math.exp(-(t - when) * 9) * (i === 0 ? 1 : i === 7 ? 0.6 : 0.26) : 0), 0);
  $("flash").style.opacity = String(cl(flash));
  const jolt = HITS.reduce((sum, when) => sum + (t >= when ? Math.exp(-(t - when) * 10) : 0), 0);
  $("world").style.transform = `translate(${Math.sin(t * 90) * jolt * 7}px, ${Math.cos(t * 77) * jolt * 7}px) scale(${1 + jolt * 0.012})`;
  $("fade").style.opacity = String(pr(t, T.finish - 0.7, 0.65));
};

window.PROMO = { duration: T.finish, seek, ready: build().then(() => { seek(0); return true; }) };
