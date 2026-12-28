// Batch GIF Generator: renders every Chapter 1 scenario (question + answer) via Headless Chrome + gifenc
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import { fileURLToPath } from 'node:url';
import puppeteer from 'puppeteer-core';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const OUT_DIR = path.join(ROOT, 'public', 'gifs');

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.gif': 'image/gif',
  '.png': 'image/png',
};

function findChrome() {
  const candidates = [
    process.env.CHROME_PATH,
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
    'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
  ].filter(Boolean);
  for (const p of candidates) {
    if (fs.existsSync(p)) return p;
  }
  throw new Error('Could not find Chrome or Edge binary. Set CHROME_PATH env var.');
}

function startStaticServer() {
  return new Promise((resolve) => {
    const server = http.createServer((req, res) => {
      const reqPath = decodeURIComponent((req.url || '/').split('?')[0]);
      const safePath = path.normalize(reqPath).replace(/^(\.\.[/\\])+/, '');
      const fullPath = path.join(ROOT, safePath);
      if (!fullPath.startsWith(ROOT) || !fs.existsSync(fullPath) || fs.statSync(fullPath).isDirectory()) {
        res.writeHead(404);
        res.end('Not found');
        return;
      }
      const ext = path.extname(fullPath).toLowerCase();
      res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' });
      fs.createReadStream(fullPath).pipe(res);
    });
    server.listen(0, '127.0.0.1', () => {
      const { port } = server.address();
      resolve({ server, baseUrl: `http://127.0.0.1:${port}` });
    });
  });
}

async function main() {
  const idArgIdx = process.argv.indexOf('--id');
  const filterId = idArgIdx !== -1 ? process.argv[idArgIdx + 1] : null;
  const onlyMissing = process.argv.includes('--missing');

  fs.mkdirSync(OUT_DIR, { recursive: true });
  const chromePath = findChrome();
  const { server, baseUrl } = await startStaticServer();

  const browser = await puppeteer.launch({
    executablePath: chromePath,
    headless: 'new',
    args: ['--no-sandbox', '--disable-setuid-sandbox'],
  });

  try {
    const page = await browser.newPage();
    await page.setViewport({ width: 800, height: 500, deviceScaleFactor: 1 });
    await page.goto(`${baseUrl}/engine/renderer.html`, { waitUntil: 'networkidle0' });

    const allIds = await page.evaluate(() => window.SCENE_IDS);
    const ids = filterId ? allIds.filter((id) => id === filterId) : allIds;
    if (ids.length === 0) {
      throw new Error(`No matching scene found for --id ${filterId}`);
    }

    const totalStart = Date.now();
    let count = 0;

    for (const id of ids) {
      for (const mode of ['question', 'answer']) {
        const outFile = path.join(OUT_DIR, `${id}_${mode}.gif`);
        if (onlyMissing && fs.existsSync(outFile)) {
          count++;
          continue;
        }
        const t0 = Date.now();
        const opts = mode === 'question'
          ? { frames: 56, fps: 20, holdEndMs: 500 }
          : { frames: 76, fps: 20, holdEndMs: 1100 };

        const b64 = await page.evaluate(
          (sceneId, m, o) => window.encodeGifBase64(sceneId, m, o),
          id,
          mode,
          opts
        );
        const buf = Buffer.from(b64, 'base64');
        fs.writeFileSync(outFile, buf);
        count++;
        const kb = (buf.length / 1024).toFixed(1);
        const sec = ((Date.now() - t0) / 1000).toFixed(2);
        console.log(`[${String(count).padStart(2, '0')}/${ids.length * 2}] ${id}_${mode}.gif  ${kb} KB  (${sec}s)`);
      }
    }

    console.log(`\nDone! Generated ${count} GIFs in ${((Date.now() - totalStart) / 1000).toFixed(1)}s -> ${OUT_DIR}`);
  } finally {
    await browser.close();
    server.close();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
