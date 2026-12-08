// usage: node video.js START END OUT.mp4 [W]
const { chromium } = require('playwright');
const { spawn } = require('child_process');
const { frame, DUR } = require('./frame.js');
(async () => {
  const [s, e, out, W] = [parseFloat(process.argv[2]), parseFloat(process.argv[3]), process.argv[4], parseInt(process.argv[5] || '1280')];
  const f0 = Math.round(s * 30), f1 = Math.min(Math.round(e * 30), Math.ceil(DUR * 30));
  const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-c:v', 'mjpeg', '-framerate', '30', '-i', '-', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', W >= 1600 ? '16' : '20', '-pix_fmt', 'yuv420p', out], { stdio: ['pipe', 'inherit', 'inherit'] });
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: W, height: W * 9 / 16 }, deviceScaleFactor: 1 });
  await page.setContent('<body style="margin:0;background:#000"></body>');
  const t0 = Date.now();
  for (let f = f0; f < f1; f++) {
    const svg = frame(f / 30, W);
    await page.evaluate((h) => { document.body.innerHTML = h; }, svg);
    const buf = await page.screenshot({ type: 'jpeg', quality: 95 });
    if (!ff.stdin.write(buf)) await new Promise((r) => ff.stdin.once('drain', r));
    if ((f - f0) % 300 === 0) console.log(out, f - f0, '/', f1 - f0, ((Date.now() - t0) / 1000).toFixed(0) + 's');
  }
  ff.stdin.end(); await new Promise((r) => ff.on('close', r)); await browser.close();
})();
