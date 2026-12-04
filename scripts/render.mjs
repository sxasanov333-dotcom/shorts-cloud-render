import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const SRC = path.join(ROOT, 'src');
const FRAMES = path.join(ROOT, 'frames');

const FPS = 30;
const DURATION = 15;
const TOTAL_FRAMES = FPS * DURATION; // 450 frames
const WIDTH = 1080;
const HEIGHT = 1920;

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
};

function startServer() {
  return new Promise((resolve) => {
    const server = http.createServer((req, res) => {
      const reqPath = (req.url || '/').split('?')[0];
      let filePath;
      if (reqPath.startsWith('/node_modules/')) {
        filePath = path.join(ROOT, reqPath);
      } else {
        const rel = reqPath === '/' ? 'index.html' : reqPath.replace(/^\/+/, '');
        filePath = path.join(SRC, rel);
      }
      if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
        res.writeHead(404);
        res.end('Not found');
        return;
      }
      const ext = path.extname(filePath);
      res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' });
      fs.createReadStream(filePath).pipe(res);
    });
    server.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      resolve({ server, url: `http://127.0.0.1:${addr.port}/` });
    });
  });
}

async function main() {
  fs.mkdirSync(FRAMES, { recursive: true });
  for (const f of fs.readdirSync(FRAMES)) {
    fs.unlinkSync(path.join(FRAMES, f));
  }

  const { server, url } = await startServer();
  console.log(`Static server listening at ${url}`);

  const browser = await chromium.launch({
    headless: true,
    args: [
      '--use-gl=angle',
      '--use-angle=swiftshader',
      '--enable-webgl',
      '--ignore-gpu-blocklist',
      '--no-sandbox',
    ],
  });

  const errors = [];
  try {
    const page = await browser.newPage({
      viewport: { width: WIDTH, height: HEIGHT },
      deviceScaleFactor: 1,
    });
    page.on('pageerror', (err) => errors.push(`PAGEERROR: ${err.message}`));
    page.on('console', (msg) => {
      if (msg.type() === 'error') errors.push(`CONSOLE_ERROR: ${msg.text()}`);
    });

    await page.goto(url, { waitUntil: 'networkidle' });
    await page.waitForFunction(() => typeof window.renderFrame === 'function', { timeout: 20000 });

    const webglOk = await page.evaluate(() => Boolean(window.__webglReady));
    if (!webglOk) {
      throw new Error('WebGL renderer failed to initialize');
    }

    const t0 = Date.now();
    for (let i = 0; i < TOTAL_FRAMES; i++) {
      await page.evaluate(
        ({ frame, total, fps }) => window.renderFrame(frame, total, fps),
        { frame: i, total: TOTAL_FRAMES, fps: FPS }
      );
      const outPath = path.join(FRAMES, `frame_${String(i).padStart(4, '0')}.jpg`);
      await page.screenshot({ path: outPath, type: 'jpeg', quality: 92 });
      if (i % 50 === 0 || i === TOTAL_FRAMES - 1) {
        const elapsed = ((Date.now() - t0) / 1000).toFixed(1);
        console.log(`Rendered frame ${i + 1}/${TOTAL_FRAMES} (${elapsed}s)`);
      }
    }

    if (errors.length > 0) {
      throw new Error(`Browser errors detected:\n${errors.join('\n')}`);
    }
    console.log('All frames rendered cleanly with zero browser errors.');
  } finally {
    await browser.close();
    server.close();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
