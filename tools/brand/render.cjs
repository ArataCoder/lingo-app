// Renders tools/brand/description.html frame by frame and encodes the BotFather description animation.
// Usage: node tools/brand/render.cjs   (needs playwright + ffmpeg; serves files over file://)
const { chromium } = require(process.env.PW || 'playwright');
const { execFileSync } = require('child_process');
const fs = require('fs'), path = require('path'), os = require('os');

const FPS = 25, SECONDS = 6, W = 960, H = 540;
const here = __dirname, out = path.join(here, '..', '..', 'assets', 'brand');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'lb-desc-'));

(async () => {
  const launchOpts = {};
  if (process.env.CHROMIUM) launchOpts.executablePath = process.env.CHROMIUM;
  const b = await chromium.launch(launchOpts);
  try {
    const p = await b.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 2 });
    const errs = [];
    p.on('pageerror', e => errs.push(e.message));
    await p.goto('file://' + path.join(here, 'description.html'));
    await p.evaluate(() => document.fonts.ready);
    await p.waitForFunction(() => {
      const imgs = Array.from(document.querySelectorAll('img'));
      return imgs.length > 0 && imgs.every(im => im.complete && im.naturalWidth > 0);
    });

    const n = FPS * SECONDS;
    for (let f = 0; f < n; f++) {
      const tMs = (f * 1000) / FPS;
      await p.evaluate(t => window.setTime(t), tMs);
      await p.screenshot({ path: path.join(tmp, String(f).padStart(4, '0') + '.png') });
    }
    if (errs.length) throw new Error(errs.join('; '));

    const inp = ['-y', '-loglevel', 'error', '-framerate', String(FPS), '-i', path.join(tmp, '%04d.png')];
    const mp4Path = path.join(out, 'description-960x540.mp4');
    const gifPath = path.join(out, 'description-640x360.gif');

    execFileSync('ffmpeg', [
      ...inp,
      '-vf', `scale=${W}:${H}:flags=lanczos`,
      '-c:v', 'libx264',
      '-pix_fmt', 'yuv420p',
      '-crf', '18',
      '-preset', 'slow',
      '-movflags', '+faststart',
      '-an',
      mp4Path
    ]);

    execFileSync('ffmpeg', [
      ...inp,
      '-vf', 'fps=16,scale=640:360:flags=lanczos,split[a][b];[a]palettegen=max_colors=224:stats_mode=diff[p];[b][p]paletteuse=dither=bayer:bayer_scale=2:diff_mode=rectangle',
      '-loop', '0',
      gifPath
    ]);

    const gifBytes = fs.statSync(gifPath).size;
    if (gifBytes > 3.5 * 1024 * 1024) {
      execFileSync('ffmpeg', [
        ...inp,
        '-vf', 'fps=12,scale=640:360:flags=lanczos,split[a][b];[a]palettegen=max_colors=128:stats_mode=diff[p];[b][p]paletteuse=dither=bayer:bayer_scale=4:diff_mode=rectangle',
        '-loop', '0',
        gifPath
      ]);
    }

    console.log(JSON.stringify({
      frames: n,
      files: ['description-960x540.mp4', 'description-640x360.gif'].map(f => ({
        name: f,
        bytes: fs.statSync(path.join(out, f)).size
      }))
    }));
  } finally {
    await b.close();
    fs.rmSync(tmp, { recursive: true, force: true });
  }
})().catch(e => {
  console.error(e);
  process.exit(1);
});
