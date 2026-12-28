/* eslint-disable */
// Renders a promo project: a page (index.html + promo.js) that exposes window.PROMO = { duration, seek(t), ready }.
//   bun render.js <dir> frames 1.2 3.4 ...            -> <dir>/out/sheet.jpg (960x540 stills)
//   bun render.js <dir> video [fps] [workers] [from] [to] -> <dir>/out/video.mp4 (3840x2160, no audio)
//   bun render.js <dir> still <t> <out.png>              -> one full-resolution frame (thumbnails: set "size": [1280, 720])
// Optional <dir>/promo.config.json: { "alias": "/abs/repo" (resolves "@/x" imports), "public": ["/abs/dir", ...], "size": [1920, 1080], "scale": 2 }
import { join, resolve } from "node:path";
import { homedir } from "node:os";
import { mkdirSync, writeFileSync, rmSync, existsSync, readFileSync } from "node:fs";
const puppeteer = (await import(join(homedir(), ".local/share/shortvideo/node_modules/puppeteer-core/lib/puppeteer/puppeteer-core.js"))).default;
const [dirArg, mode, ...rest] = process.argv.slice(2);
if (!dirArg || !["frames", "video", "still"].includes(mode)) { console.log("usage: bun render.js <dir> frames <t...> | video [fps] [workers] [from] [to]"); process.exit(1); }
const DIR = resolve(dirArg), OUT = join(DIR, "out");
const config = existsSync(join(DIR, "promo.config.json")) ? JSON.parse(readFileSync(join(DIR, "promo.config.json"), "utf8")) : {};
const [W, H] = config.size ?? [1920, 1080]; const SCALE = config.scale ?? 2;
mkdirSync(OUT, { recursive: true });
const plugins = config.alias ? [{ name: "alias", setup(b) { b.onResolve({ filter: /^@\// }, (a) => ({ path: Bun.resolveSync("./" + a.path.slice(2), config.alias) })); } }] : [];
const built = await Bun.build({ entrypoints: [join(DIR, "promo.js")], target: "browser", outdir: join(OUT, "web"), plugins, define: { "process.env.NODE_ENV": '"production"' } });
if (!built.success) { console.log(built.logs); process.exit(1); }
const roots = [join(OUT, "web"), DIR, ...(config.public ?? [])];
const server = Bun.serve({ port: 0, async fetch(q) {
  const p = decodeURIComponent(new URL(q.url).pathname);
  if (p === "/") return new Response(Bun.file(join(DIR, "index.html")));
  for (const base of roots) { const f = Bun.file(join(base, p)); if (await f.exists()) return new Response(f); }
  return new Response("", { status: 404 });
} });
const CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const open = async (scale) => {
  const browser = await puppeteer.launch({ executablePath: CHROME, headless: true, args: ["--hide-scrollbars", "--force-color-profile=srgb", "--use-angle=metal", "--ignore-gpu-blocklist", "--enable-gpu"], defaultViewport: { width: W, height: H, deviceScaleFactor: scale } });
  const page = await browser.newPage();
  page.on("pageerror", (e) => console.log("PAGE ERROR", e.message.slice(0, 400)));
  page.on("response", (r) => r.status() >= 400 && !r.url().endsWith("favicon.ico") && console.log("HTTP", r.status(), r.url()));
  await page.goto(`http://localhost:${server.port}/`);
  await page.waitForFunction("window.PROMO", { timeout: 60000 });
  await page.evaluate(() => window.PROMO.ready);
  return { browser, page };
};
const duration = async (page) => page.evaluate(() => window.PROMO.duration);
if (mode === "still") {
  const { browser, page } = await open(SCALE);
  await page.evaluate((x) => window.PROMO.seek(x), Number(rest[0] ?? 0)); await page.screenshot({ path: resolve(rest[1] ?? join(OUT, "still.png")), type: "png" }); await browser.close();
  console.log("still", resolve(rest[1] ?? join(OUT, "still.png")));
} else if (mode === "frames") {
  const { browser, page } = await open(0.5);
  const files = [];
  for (const arg of rest) { const t = Number(arg); await page.evaluate((x) => window.PROMO.seek(x), t); const file = join(OUT, `f_${t.toFixed(2)}.jpg`); await page.screenshot({ path: file, type: "jpeg", quality: 88 }); files.push(file); }
  await browser.close();
  Bun.spawnSync(["magick", "montage", ...files, "-tile", `${Math.min(4, files.length)}x`, "-geometry", "+3+3", "-background", "#222", join(OUT, "sheet.jpg")]);
  for (const f of files) rmSync(f);
  console.log("sheet", join(OUT, "sheet.jpg"));
} else {
  const probe = await open(0.5); const total_s = await duration(probe.page); await probe.browser.close();
  const fps = Number(rest[0] ?? 60), workers = Number(rest[1] ?? 4), from = Number(rest[2] ?? 0), to = Number(rest[3] ?? total_s);
  const first = Math.round(from * fps), total = Math.round(to * fps) - first, per = Math.ceil(total / workers);
  const started = performance.now(); let done = 0;
  const parts = await Promise.all(Array.from({ length: workers }, async (_, w) => {
    const a = first + w * per, b = Math.min(first + total, a + per), part = join(OUT, `part${w}.mp4`);
    const ff = Bun.spawn(["ffmpeg", "-v", "error", "-y", "-f", "image2pipe", "-framerate", String(fps), "-c:v", "mjpeg", "-i", "-", "-c:v", "libx264", "-preset", "medium", "-crf", "15", "-pix_fmt", "yuv420p", "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709", "-r", String(fps), part], { stdin: "pipe", stdout: "inherit", stderr: "inherit" });
    const { browser, page } = await open(SCALE);
    for (let f = a; f < b; f++) {
      await page.evaluate((x) => window.PROMO.seek(x), f / fps);
      ff.stdin.write(await page.screenshot({ type: "jpeg", quality: 96, optimizeForSpeed: true }));
      if (++done % 300 === 0) console.log(`${done}/${total} frames, ${((performance.now() - started) / 1000).toFixed(0)}s`);
    }
    await ff.stdin.end(); await ff.exited; await browser.close();
    return part;
  }));
  writeFileSync(join(OUT, "parts.txt"), parts.map((p) => `file '${p}'`).join("\n"));
  Bun.spawnSync(["ffmpeg", "-v", "error", "-y", "-f", "concat", "-safe", "0", "-i", join(OUT, "parts.txt"), "-c", "copy", join(OUT, "video.mp4")], { stdout: "inherit", stderr: "inherit" });
  for (const p of parts) rmSync(p);
  console.log("video", join(OUT, "video.mp4"), `${W * SCALE}x${H * SCALE}`, `${((performance.now() - started) / 1000).toFixed(0)}s`);
}
server.stop(true); process.exit(0);
