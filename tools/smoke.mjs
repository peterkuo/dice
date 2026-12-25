// Minimal headless browser smoke check for CI and post-deploy verification.
// Passes print a concise summary; failures exit non-zero with exact diagnostics.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname } from 'node:path';

const types = {
  '.json': 'application/json; charset=utf-8',
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
  '.webmanifest': 'application/manifest+json',
  '.png': 'image/png'
};

const allowedFileRe = /^(index\.html|versions\.js|history\/(?:index\.json|v\d{3,}\.html)|offline\.html|LICENSE|THIRD_PARTY\.txt|cannon\.js|physics\.js|render\.js|sound\.js|download\.js|style\.css|app\.js|version\.js|locales\.js|site\.js|sitemap\.xml|sw\.js|home-names\.js|manifest(?:-[a-z]{2}(?:-[A-Z]{2})?)?\.webmanifest|icons\/app-\d+\.png)$/;

async function checkRemoteUrl(target) {
  const base = target.endsWith('/') ? target : target + '/';
  const expected = (await readFile(new URL('../version.js', import.meta.url), 'utf8')).match(/v\d{3,}/)?.[0] || '';
  const [home, ver, offline] = await Promise.all([
    fetch(base, { cache: 'no-store' }),
    fetch(base + 'version.js', { cache: 'no-store' }),
    fetch(base + 'offline.html', { cache: 'no-store' })
  ]);
  const issues = [];
  if (!home.ok) issues.push(`index HTTP ${home.status}`);
  if (!ver.ok) issues.push(`version.js HTTP ${ver.status}`);
  if (!offline.ok) issues.push(`offline.html HTTP ${offline.status}`);
  const verText = ver.ok ? await ver.text() : '';
  if (expected && !verText.includes(expected)) issues.push(`version mismatch: expected ${expected}`);
  if (issues.length) {
    console.error('FAIL pages-smoke:', issues.join('; '));
    process.exit(1);
  }
  console.log(`PASS pages-smoke: ${base} (${expected || 'ok'}, index/version/offline 200)`);
}

async function runBrowserSmoke() {
  let playwright;
  try {
    playwright = await import('playwright');
  } catch {
    console.error('FAIL smoke: playwright not installed. Run inside GitHub Actions or install playwright.');
    process.exit(1);
  }

  const server = createServer(async (req, res) => {
    const path = new URL(req.url, 'http://localhost').pathname;
    const file = path === '/' ? 'index.html' : path.slice(1);
    if (allowedFileRe.test(file)) {
      try {
        const data = await readFile(new URL('../' + file, import.meta.url));
        res.writeHead(200, { 'Content-Type': types[extname(file)] || 'text/plain; charset=utf-8' });
        res.end(data);
        return;
      } catch { /* fallthrough 404 */ }
    }
    res.writeHead(404).end();
  });

  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  const url = `http://127.0.0.1:${port}/`;
  const browser = await playwright.chromium.launch();
  const failures = [];
  const viewports = [
    { name: 'desktop', width: 1280, height: 800 },
    { name: 'mobile', width: 390, height: 844 }
  ];

  try {
    for (const vp of viewports) {
      const page = await browser.newPage({ viewport: { width: vp.width, height: vp.height } });
      page.on('console', msg => { if (msg.type() === 'error') failures.push(`[${vp.name}] console.error: ${msg.text()}`); });
      page.on('pageerror', err => failures.push(`[${vp.name}] pageerror: ${err.message}`));
      page.on('response', res => { if (res.status() >= 400) failures.push(`[${vp.name}] HTTP ${res.status()}: ${res.url()}`); });
      await page.goto(url, { waitUntil: 'networkidle' });

      const metrics = await page.evaluate(() => ({
        overflow: document.documentElement.scrollWidth > window.innerWidth + 1,
        cupVisible: !!document.getElementById('cup')?.getBoundingClientRect().height,
        version: document.getElementById('version')?.textContent || '',
        fatalHidden: document.getElementById('fatalNotice')?.hidden === true
      }));
      if (metrics.overflow) failures.push(`[${vp.name}] horizontal overflow detected`);
      if (!metrics.cupVisible) failures.push(`[${vp.name}] #cup not visible`);
      if (!/^v\d{3,}$/.test(metrics.version)) failures.push(`[${vp.name}] unexpected version: ${metrics.version}`);
      if (!metrics.fatalHidden) failures.push(`[${vp.name}] #fatalNotice should be hidden`);

      await page.keyboard.press('?');
      const helpOpen = await page.evaluate(() => document.querySelector('dialog')?.open === true && !document.getElementById('manual').hidden);
      if (!helpOpen) failures.push(`[${vp.name}] ? shortcut did not open Help`);
      await page.keyboard.press('Escape');
      const helpClosed = await page.evaluate(() => document.querySelector('dialog')?.open === false);
      if (!helpClosed) failures.push(`[${vp.name}] Escape did not close Help`);
      await page.close();
    }
  } finally {
    await browser.close();
    server.close();
  }

  if (failures.length) {
    console.error(`FAIL smoke (${failures.length} issues):\n` + failures.join('\n'));
    process.exit(1);
  }
  console.log('PASS smoke: desktop(1280x800) + mobile(390x844), 0 console/pageerror, 0 HTTP>=400, 0 overflow, ?/Esc ok');
}

const urlFlag = process.argv.indexOf('--url');
if (urlFlag !== -1 && process.argv[urlFlag + 1]) {
  await checkRemoteUrl(process.argv[urlFlag + 1]);
} else {
  await runBrowserSmoke();
}
