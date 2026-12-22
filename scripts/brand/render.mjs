// Renders the share cards, the app icons and the small Rokko face from the art in public/.
// Everything it draws with is already in the repo, so it needs no network.
//
//   npx --yes playwright@1 install chromium      once
//   node scripts/brand/render.mjs                writes into public/
//
// Files under /assets/home/ are cached for a year: change the picture, change the v-number, and
// update the pages that use it. PLAYWRIGHT_DIR points at another folder's node_modules if
// Playwright isn't installed here; CHROME=1 uses the Chrome already on this computer.
import { createRequire } from 'node:module';
import { resolve, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { writeFileSync, rmSync } from 'node:fs';
import sharp from 'sharp';

const here = dirname(fileURLToPath(import.meta.url));
const pub = resolve(here, '../../public');
const require = createRequire(process.env.PLAYWRIGHT_DIR ? resolve(process.env.PLAYWRIGHT_DIR, 'x.js') : import.meta.url);
const { chromium } = require('playwright');
const url = (path) => pathToFileURL(resolve(pub, path)).href;

const base = `<style>
  @font-face { font-family: Nunito; src: url("${url('fonts/nunito-latin-700-900.v1.woff2')}") format("woff2"); font-weight: 700 900; }
  * { box-sizing: border-box; margin: 0; }
  body { position: relative; overflow: hidden; background: #2B4BFF; color: #fff; font-family: Nunito; }
</style>`;

const card = ({ lines, art }) => `<!doctype html><meta charset="utf-8">${base}<style>
  body { width: 1200px; height: 630px; }
  .mark { position: absolute; left: 66px; top: 56px; width: 206px; }
  h1 { position: absolute; left: 60px; top: 138px; font-size: 92px; line-height: 1; font-weight: 900; letter-spacing: -0.025em; transform: rotate(-1.2deg); transform-origin: 0 50%; }
  .paper { position: absolute; left: 0; right: 0; bottom: 0; }
  .art { position: absolute; }
</style>
<img class="mark" src="${url('assets/home/wordmark-white.svg')}">
<svg class="paper" viewBox="0 0 1200 52" width="1200" height="52"><path fill="#FFB547" d="M0 9 60 6 118 8 190 11 262 7 340 9 420 5 505 8 590 6 672 9 760 7 850 11 935 8 1020 5 1105 9 1200 7V52H0Z"/></svg>
${art}
<h1>${lines.join('<br>')}</h1>`;

const cards = [
  {
    file: 'assets/home/og-inspectors.v1.png',
    lines: ['Spend the day', 'inspecting,', 'not chasing.'],
    art: `<img class="art" style="right:70px;bottom:14px;height:560px" src="${url('assets/home/d2-owner-inspector.webp')}">`,
  },
  {
    file: 'assets/home/og-who.v1.png',
    lines: ['Built for', 'people who', 'run the work.'],
    art: `<img class="art" style="right:330px;bottom:14px;height:430px" src="${url('assets/home/d2-owner-contractor.webp')}"><img class="art" style="right:180px;bottom:14px;height:420px" src="${url('assets/home/d2-owner-salon.webp')}"><img class="art" style="right:22px;bottom:14px;height:430px" src="${url('assets/home/d2-owner-cook.webp')}">`,
  },
];

const icon = (size) => `<!doctype html><meta charset="utf-8">${base}<style>
  body { width: ${size}px; height: ${size}px; }
  img { position: absolute; left: 9%; top: 11%; width: 82%; }
</style><img src="${url('assets/home/d2-head-on.webp')}">`;

const shots = [
  ...cards.map((c) => ({ file: c.file, html: card(c), width: 1200, height: 630 })),
  ...[180, 192, 512].map((size) => ({ file: `brand/rokko-icon-${size}.v1.png`, html: icon(size), width: size, height: size })),
];

const browser = await chromium.launch(process.env.CHROME ? { channel: 'chrome' } : {});
const scratch = resolve(here, '.render.html');
for (const shot of shots) {
  const page = await browser.newPage({ viewport: { width: shot.width, height: shot.height } });
  writeFileSync(scratch, shot.html); // a real file, so the page may load the local art
  await page.goto(pathToFileURL(scratch).href, { waitUntil: 'load' });
  await page.evaluate(() => document.fonts.ready);
  const png = await page.screenshot({ type: 'png' });
  await sharp(png).png({ palette: true, quality: 90, effort: 10 }).toFile(resolve(pub, shot.file));
  await page.close();
  console.log('wrote', shot.file);
}
rmSync(scratch, { force: true });
await browser.close();

await sharp(resolve(pub, 'brand/rokko-icon.v1.svg'), { density: 300 }).resize(32, 32).png().toFile(resolve(pub, 'brand/rokko-icon-32.v1.png'));
// The face on its own (helmet and visor, no aerial) for chat avatars.
await sharp(resolve(pub, 'assets/home/d2-head-on.webp'))
  .trim()
  .toBuffer({ resolveWithObject: true })
  .then(({ data, info }) => {
    const top = Math.round(info.height * 0.2);
    return sharp(data)
      .extract({ left: 0, top, width: info.width, height: info.height - top })
      .resize(144, 144, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
      .webp({ quality: 86 })
      .toFile(resolve(pub, 'assets/home/rokko-face.v1.webp'));
  });
console.log('wrote brand/rokko-icon-32.v1.png and assets/home/rokko-face.v1.webp');
