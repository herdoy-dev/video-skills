// short-video runtime: makes a page of CSS-animated scenes seekable, frame by frame.
// The renderer sets window.VO = { words, lines, duration } before the page loads, then calls SV.init() and SV.seek(t).
//
// Markup contract
//   <section class="scene" data-line="0">      shown while narration line 0 is spoken (until the next scene starts)
//   <section class="scene" data-line="2-3">    spans lines 2 and 3
//   <section class="scene" data-line="end">    the tail after the last word (end card); body[data-tail] seconds, default 1.6
//   CSS animations inside a scene run on the scene's own clock (0 = the moment the scene appears).
//   animation-delay: calc(var(--w3) * 1s)      --wN on a scene = seconds from scene start to its Nth spoken word (0-based)
//   <b data-count="290" data-dur="0.9" data-at="0.2" data-prefix="$" data-suffix="+">0</b>   number that counts up
//   <div id="captions"></div>                  word-by-word captions (omit the element to turn captions off)
//   <i id="progress"></i>                      optional progress bar (width follows time)
(() => {
  const SV = (window.SV = { scenes: [], anims: [], duration: 0 });
  const clean = (w) => w.replace(/[^\p{L}\p{N}$%.,'’+-]/gu, "");

  SV.init = () => {
    const vo = window.VO || { words: [], lines: [], duration: 0 };
    const tail = parseFloat(document.body.dataset.tail || "1.6");
    const hasEnd = !!document.querySelector('.scene[data-line="end"]');
    SV.duration = vo.duration + (hasEnd ? tail : 0.4);
    const lineStart = (i) => (i <= 0 ? 0 : vo.lines[i] ? vo.lines[i].start - 0.12 : vo.duration);
    const els = [...document.querySelectorAll(".scene")];
    SV.scenes = els.map((el) => {
      const spec = el.dataset.line ?? "0";
      if (spec === "end") return { el, start: vo.duration + 0.05, end: Infinity, first: -1, last: -1 };
      const [a, b] = spec.split("-").map(Number);
      return { el, start: Math.max(0, lineStart(a)), end: 0, first: a, last: b ?? a };
    });
    SV.scenes.sort((x, y) => x.start - y.start);
    SV.scenes.forEach((s, i) => {
      if (s.end !== Infinity) s.end = SV.scenes[i + 1] ? SV.scenes[i + 1].start : SV.duration;
      const mine = vo.words.filter((w) => w.line >= s.first && w.line <= s.last);
      mine.forEach((w, n) => s.el.style.setProperty(`--w${n}`, Math.max(0, w.start - s.start).toFixed(3)));
      s.el.style.setProperty("--len", (Math.min(s.end, SV.duration) - s.start).toFixed(3));
    });
    // caption chunks: up to 3 words, never across a line or past sentence punctuation
    SV.chunks = [];
    let cur = [];
    const flush = () => cur.length && (SV.chunks.push(cur), (cur = []));
    vo.words.forEach((w, i) => {
      const prev = vo.words[i - 1];
      if (prev && (prev.line !== w.line || /[.!?,:;]$/.test(prev.word) || cur.length >= 3)) flush();
      cur.push(w);
    });
    flush();
    SV.cap = document.getElementById("captions");
    SV.bar = document.getElementById("progress");
    document.documentElement.classList.add("sv-ready");
    // every animation is collected once, paused, and driven by seek()
    SV.anims = document.getAnimations().map((a) => {
      a.pause();
      const host = a.effect?.target?.closest?.(".scene");
      return { a, scene: SV.scenes.find((s) => s.el === host) };
    });
    SV.seek(0);
    return SV.duration;
  };

  SV.seek = (t) => {
    for (const s of SV.scenes) s.el.classList.toggle("on", t >= s.start && t < s.end);
    for (const { a, scene } of SV.anims) a.currentTime = Math.max(0, (t - (scene ? scene.start : 0)) * 1000);
    for (const el of document.querySelectorAll("[data-count]")) {
      const s = SV.scenes.find((x) => x.el === el.closest(".scene"));
      const local = t - (s ? s.start : 0) - parseFloat(el.dataset.at || "0");
      const p = Math.min(1, Math.max(0, local / parseFloat(el.dataset.dur || "1")));
      const eased = 1 - Math.pow(1 - p, 3);
      const to = parseFloat(el.dataset.count);
      const dec = (el.dataset.count.split(".")[1] || "").length;
      const n = (to * eased).toFixed(dec);
      el.textContent = (el.dataset.prefix || "") + Number(n).toLocaleString("en-US", { minimumFractionDigits: dec }) + (el.dataset.suffix || "");
    }
    if (SV.cap) {
      const chunk = SV.chunks.find((c) => t >= c[0].start - 0.08 && t < c[c.length - 1].end + 0.18);
      SV.cap.innerHTML = chunk
        ? chunk.map((w) => `<span class="${t >= w.start - 0.03 ? (t < w.end ? "now" : "said") : ""}">${clean(w.word)}</span>`).join(" ")
        : "";
    }
    if (SV.bar) SV.bar.style.width = `${Math.min(100, (t / SV.duration) * 100)}%`;
  };

  // opened directly in a browser (no renderer): play in real time with made-up timings so the layout can be checked
  window.addEventListener("load", () => {
    if (window.VO || navigator.webdriver) return;
    const lines = Math.max(...[...document.querySelectorAll(".scene")].map((e) => parseInt((e.dataset.line || "0").split("-").pop()) || 0)) + 1;
    window.VO = { words: [], duration: lines * 3, lines: Array.from({ length: lines }, (_, i) => ({ line: i, start: i * 3, end: i * 3 + 2.8 })) };
    SV.init();
    const t0 = performance.now();
    const tick = () => (SV.seek(((performance.now() - t0) / 1000) % SV.duration), requestAnimationFrame(tick));
    tick();
  });
})();
