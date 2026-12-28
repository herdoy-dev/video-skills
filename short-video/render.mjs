#!/usr/bin/env node
// shortvideo: render a vertical Short (1080x1920) from an animated HTML page and a local voiceover.
//
//   shortvideo new <dir> [--brand toolsgun]      start a video folder from the template
//   shortvideo build <dir> [--voice af_heart] [--speed 1.0] [--music <file>|none] [--fps 60] [--no-voice]
//   shortvideo frames <dir> [t1 t2 ...]          stills at those seconds (default: middle of every scene) -> <dir>/frames/
//   shortvideo shot <url> <out.png> [--mobile|--desktop] [--full] [--wait ms]   screenshot of a real page, for proof beats
//
// <dir>/script.txt  one narration line per line        -> <dir>/audio/vo.mp3 (+ .words.json, .lines.json) via `voiceover`
// <dir>/video.html  scenes (see runtime.js)            -> <dir>/video.mp4, <dir>/sheet.jpg (contact sheet), <dir>/thumbnail.jpg
import { spawn, spawnSync } from "node:child_process";
import { createRequire } from "node:module";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { pathToFileURL, fileURLToPath } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const SHARE = path.join(os.homedir(), ".local/share/shortvideo");
const puppeteer = createRequire(path.join(SHARE, "package.json"))("puppeteer-core");
const CHROME = process.env.CHROME_PATH || "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const W = 1080, H = 1920;

const argv = process.argv.slice(2);
const cmd = argv.shift();
const VALUED = new Set(["--voice", "--speed", "--music", "--fps", "--brand", "--wait"]);
const pos = [], opt = {};
for (let i = 0; i < argv.length; i++) {
  if (VALUED.has(argv[i])) opt[argv[i].slice(2)] = argv[++i];
  else if (argv[i].startsWith("--")) opt[argv[i].slice(2)] = true;
  else pos.push(argv[i]);
}
const run = (bin, args, o = {}) => {
  const r = spawnSync(bin, args, { stdio: "inherit", ...o });
  if (r.status !== 0) { console.error(`${bin} failed`); process.exit(1); }
};
const launch = () => puppeteer.launch({ executablePath: CHROME, headless: true, args: ["--hide-scrollbars", "--allow-file-access-from-files", "--autoplay-policy=no-user-gesture-required", "--force-color-profile=srgb"] });

async function openVideo(dir) {
  const html = path.join(dir, "video.html");
  if (!fs.existsSync(html)) { console.error(`no ${html}`); process.exit(1); }
  const a = path.join(dir, "audio");
  const read = (f, d) => (fs.existsSync(path.join(a, f)) ? JSON.parse(fs.readFileSync(path.join(a, f), "utf8")) : d);
  const words = read("vo.words.json", []), lines = read("vo.lines.json", []);
  const duration = lines.length ? lines[lines.length - 1].end : 0;
  const browser = await launch();
  const page = await browser.newPage();
  await page.setViewport({ width: W, height: H, deviceScaleFactor: 1 });
  await page.evaluateOnNewDocument((vo) => { window.VO = vo; }, { words, lines, duration });
  page.on("pageerror", (e) => console.error("page error:", e.message));
  await page.goto(pathToFileURL(html).href, { waitUntil: "load" });
  await page.evaluate(() => document.fonts.ready);
  await page.evaluate(() => Promise.all([...document.images].map((i) => i.decode().catch(() => {}))));
  const total = await page.evaluate(() => window.SV.init());
  return { browser, page, total, duration };
}

async function voice(dir) {
  const script = path.join(dir, "script.txt"), out = path.join(dir, "audio", "vo.mp3");
  if (opt["no-voice"] || !fs.existsSync(script)) return;
  const voiceName = opt.voice || "af_heart", stamp = out + ".voice";
  const sameVoice = fs.existsSync(stamp) && fs.readFileSync(stamp, "utf8").trim() === voiceName;
  if (fs.existsSync(out) && fs.statSync(out).mtimeMs > fs.statSync(script).mtimeMs && sameVoice && !opt.speed) return;
  const say = path.join(dir, "say.json");
  run("voiceover", ["-f", script, "-o", out, "--voice", voiceName, "--speed", opt.speed || "1.0", ...(fs.existsSync(say) ? ["--say", say] : [])]);
  fs.writeFileSync(stamp, voiceName + "\n");
}

async function build(dir) {
  await voice(dir);
  const fps = Number(opt.fps || 60);
  const { browser, page, total, duration } = await openVideo(dir);
  const frames = Math.ceil(total * fps);
  const vo = path.join(dir, "audio", "vo.mp3");
  const music = opt.music === "none" ? null : opt.music || [path.join(dir, "music.mp3"), path.join(SHARE, "music", "default.mp3")].find((f) => fs.existsSync(f));
  const out = path.join(dir, "video.mp4");
  const args = ["-v", "error", "-y", "-f", "image2pipe", "-framerate", String(fps), "-c:v", "mjpeg", "-i", "-"];
  const hasVo = fs.existsSync(vo);
  if (hasVo) args.push("-i", vo);
  if (music) args.push("-stream_loop", "-1", "-i", music);
  const fade = `afade=t=out:st=${(total - 0.8).toFixed(2)}:d=0.8`;
  if (hasVo && music) args.push("-filter_complex", `[1:a]apad,highpass=f=80,lowpass=f=12000,afftdn=nf=-30,deesser,volume=1.0[v];[2:a]volume=0.05,${fade}[m];[v][m]amix=inputs=2:duration=first:normalize=0,loudnorm=I=-16:TP=-2:LRA=7[a]`, "-map", "0:v", "-map", "[a]");
  else if (hasVo) args.push("-filter_complex", "[1:a]apad,highpass=f=80,lowpass=f=12000,afftdn=nf=-30,deesser,loudnorm=I=-16:TP=-2:LRA=7[a]", "-map", "0:v", "-map", "[a]");
  else if (music) args.push("-filter_complex", `[1:a]volume=0.5,${fade}[a]`, "-map", "0:v", "-map", "[a]");
  args.push("-t", total.toFixed(3), "-c:v", "libx264", "-preset", "medium", "-crf", "17", "-pix_fmt", "yuv420p", "-r", String(fps), "-c:a", "aac", "-b:a", "192k", "-ar", "48000", "-movflags", "+faststart", out);
  const ff = spawn("ffmpeg", args, { stdio: ["pipe", "inherit", "inherit"] });
  const done = new Promise((res) => ff.on("close", res));
  const t0 = Date.now();
  for (let f = 0; f < frames; f++) {
    await page.evaluate((t) => window.SV.seek(t), f / fps);
    const buf = await page.screenshot({ type: "jpeg", quality: 95, optimizeForSpeed: true });
    if (!ff.stdin.write(buf)) await new Promise((r) => ff.stdin.once("drain", r));
    if (f % 150 === 0) process.stdout.write(`\rframe ${f}/${frames}`);
  }
  ff.stdin.end();
  const code = await done;
  await browser.close();
  if (code !== 0) process.exit(1);
  console.log(`\rrendered ${frames} frames in ${((Date.now() - t0) / 1000).toFixed(0)} s (narration ${duration.toFixed(1)} s, video ${total.toFixed(1)} s)`);
  const cols = 6, rows = Math.max(1, Math.ceil(Math.min(18, total / 2) / cols));
  run("ffmpeg", ["-v", "error", "-y", "-i", out, "-vf", `fps=${(cols * rows / total).toFixed(4)},scale=270:-1,tile=${cols}x${rows}`, "-frames:v", "1", "-update", "1", path.join(dir, "sheet.jpg")]);
  run("ffmpeg", ["-v", "error", "-y", "-ss", "1.2", "-i", out, "-frames:v", "1", "-update", "1", "-q:v", "2", path.join(dir, "thumbnail.jpg")]);
  console.log(`ok ${out}\n   ${path.join(dir, "sheet.jpg")}  (look at it before calling the video done)`);
}

async function frames(dir) {
  const { browser, page, total } = await openVideo(dir);
  const times = pos.slice(1).map(Number).filter((n) => !Number.isNaN(n));
  const at = times.length ? times : await page.evaluate(() => window.SV.scenes.map((s) => s.start + Math.min(2.2, (Math.min(s.end, window.SV.duration) - s.start) * 0.75)));
  fs.mkdirSync(path.join(dir, "frames"), { recursive: true });
  for (const t of at) {
    await page.evaluate((x) => window.SV.seek(x), Math.min(t, total - 0.01));
    const f = path.join(dir, "frames", `t${t.toFixed(1).padStart(5, "0")}.jpg`);
    await page.screenshot({ path: f, type: "jpeg", quality: 88 });
    console.log(f);
  }
  await browser.close();
}

async function shot(url, out) {
  const browser = await launch();
  const page = await browser.newPage();
  if (opt.desktop) await page.setViewport({ width: 1440, height: 900, deviceScaleFactor: 2 });
  else await page.setViewport({ width: 390, height: 780, deviceScaleFactor: 3, isMobile: true, hasTouch: true });
  await page.goto(url, { waitUntil: "networkidle2", timeout: 60000 });
  await new Promise((r) => setTimeout(r, Number(opt.wait || 800)));
  await page.evaluate(() => document.querySelectorAll("nextjs-portal").forEach((el) => el.remove()));
  await page.screenshot({ path: out, fullPage: !!opt.full });
  await browser.close();
  console.log(out);
}

function create(dir) {
  fs.mkdirSync(path.join(dir, "assets"), { recursive: true });
  const brand = opt.brand || "toolsgun";
  const src = [path.join(HERE, "templates", `${brand}.html`), path.join(HERE, "templates", "toolsgun.html")].find((f) => fs.existsSync(f));
  for (const [from, to] of [[src, "video.html"], [path.join(HERE, "templates", "script.txt"), "script.txt"]]) {
    if (!fs.existsSync(path.join(dir, to))) fs.copyFileSync(from, path.join(dir, to));
  }
  for (const f of ["runtime.js", "short.css"]) fs.copyFileSync(path.join(HERE, f), path.join(dir, f));
  console.log(`${dir}: edit script.txt and video.html, then  shortvideo build ${dir}`);
}

const dir = pos[0] && path.resolve(pos[0]);
if (cmd === "new" && dir) create(dir);
else if (cmd === "build" && dir) await build(dir);
else if (cmd === "frames" && dir) await frames(dir);
else if (cmd === "shot" && pos[1]) await shot(pos[0], path.resolve(pos[1]));
else { console.log(fs.readFileSync(fileURLToPath(import.meta.url), "utf8").split("\n").slice(1, 11).join("\n").replace(/^\/\/ ?/gm, "")); process.exit(cmd ? 1 : 0); }
