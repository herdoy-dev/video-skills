/* eslint-disable */
// The picture. Everything on screen is a pure function of time: seek(t) sets every style, so any frame can be
// rendered alone and in any order. Layout is 1920x1080 CSS pixels; the renderer captures it at 2x (3840x2160).
import { BEAT, HITS, T, VO } from "./timeline.js";
import l0 from "./audio/l0.words.json";
import l1 from "./audio/l1.words.json";

const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const pr = (t, t0, d) => cl((t - t0) / d);                       // 0..1 progress of a move that starts at t0 and lasts d
const lerp = (a, b, u) => a + (b - a) * u;
const E = { out3: (u) => 1 - (1 - u) ** 3, out5: (u) => 1 - (1 - u) ** 5, expo: (u) => (u >= 1 ? 1 : 1 - 2 ** (-10 * u)), io3: (u) => (u < 0.5 ? 4 * u * u * u : 1 - (-2 * u + 2) ** 3 / 2), in3: (u) => u ** 3, back: (u) => 1 + 2.70158 * (u - 1) ** 3 + 1.70158 * (u - 1) ** 2 };
const $ = (id) => document.getElementById(id);
const at = (words, line, i) => VO[line] + words[i].start;        // the second a spoken word starts
const set = (el, { x = 0, y = 0, s = 1, r = 0, o, blur, pre = "" }) => { el.style.transform = `${pre} translate(${x}px, ${y}px) rotate(${r}deg) scale(${s})`; if (o !== undefined) el.style.opacity = String(cl(o)); if (blur !== undefined) el.style.filter = blur > 0.3 ? `blur(${blur.toFixed(1)}px)` : "none"; };
const words = (el, text) => text.split(" ").map((word, i, all) => { const span = document.createElement("span"); span.className = "w"; span.textContent = word + (i < all.length - 1 ? " " : ""); el.appendChild(span); return span; });
const rise = (span, t, when, dur = 0.5, dy = 60) => { const u = E.out5(pr(t, when, dur)); set(span, { y: (1 - u) * dy, o: u * 1.4, blur: (1 - u) * 14 }); };
const pulse = (t, strength = 1) => Math.exp(-(((t % BEAT) + BEAT) % BEAT) * 7) * strength;   // a bump on every beat

$("stage").innerHTML = `
<div id="world">
  <div class="blob" id="b1"></div>
  <section class="scene" id="s-hook"><div class="h0" id="hA" style="position:absolute;left:0;right:0;top:400px"></div></section>
  <section class="scene" id="s-end"><div class="h0" id="brand" style="position:absolute;left:0;right:0;top:360px">acme<span class="accent">.</span></div><div class="sub" id="url" style="position:absolute;left:0;right:0;top:560px"></div></section>
</div>
<div id="flash"></div><div id="fade"></div>`;

const state = {};
const build = async () => {
  state.hA = words($("hA"), "Great videos start with a clear idea."); state.hA[5].classList.add("accent");
  await Promise.all([...document.images].map((img) => img.decode().catch(() => undefined)));
};

const hook = (t) => {
  const exit = E.in3(pr(t, T.end - 0.3, 0.34));
  state.hA.forEach((span, i) => rise(span, t, at(l0, "l0", i) - 0.06));           // each word appears as it is spoken
  set($("s-hook"), { x: -exit * 2100, blur: exit * 26 });                            // whip out to the left
};
const ending = (t) => {
  const local = t - T.end;
  set($("brand"), { s: cl(E.back(pr(local, 0, 0.6)), 0, 1.3) * (1 + pulse(local, 0.03)), o: pr(local, 0, 0.1) });
  $("url").textContent = "acme.com".slice(0, Math.round(pr(t, at(l1, "l1", 4) - 0.05, 0.6) * 8)) || "\u200b";
};

const SCENES = [["s-hook", -1, T.end + 0.06], ["s-end", T.end - 0.06, 999]];
const seek = (t) => {
  for (const [id, from, to] of SCENES) $(id).classList.toggle("on", t >= from && t < to);
  set($("b1"), { x: 200 + Math.sin(t * 0.2) * 260, y: -300 + Math.cos(t * 0.17) * 180 });
  if (t < T.end + 0.06) hook(t);
  if (t >= T.end - 0.06) ending(t);
  $("flash").style.opacity = String(cl(HITS.reduce((sum, when) => sum + (t >= when ? Math.exp(-(t - when) * 9) * 0.5 : 0), 0)));
  $("fade").style.opacity = String(pr(t, T.finish - 0.7, 0.65));
};
window.PROMO = { duration: T.finish, seek, ready: build().then(() => { seek(0); return true; }) };
