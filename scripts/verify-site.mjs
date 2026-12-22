import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';

const root = resolve('dist');
const failures = [];
const requiredOutputs = [
  'index.html',
  'product/index.html',
  'use-cases/index.html',
  'use-cases/owner-operations/index.html',
  'use-cases/ai-receptionist/index.html',
  'use-cases/speed-to-lead/index.html',
  'use-cases/no-show-rescheduling/index.html',
  'use-cases/sales-to-operations/index.html',
  'pricing/index.html',
  'resources/index.html',
  'about/index.html',
  'demo/index.html',
  'book/index.html',
  'for/index.html',
  'for/home-inspectors/index.html',
  'security/index.html',
  'status/index.html',
  'privacy/index.html',
  'terms/index.html',
  'sms-terms/index.html',
  'go/discovery/index.html',
  'go/booked/index.html',
  '404.html',
  'robots.txt',
  'sitemap.xml',
];

const gatedOutputs = new Set([
  'pricing/index.html',
  'security/index.html',
  'status/index.html',
  'privacy/index.html',
  'terms/index.html',
  'sms-terms/index.html',
  '404.html',
]);

// Paid-traffic funnel pages: always noindex, never in the sitemap, no site navigation.
const funnelOutputs = new Set(['go/discovery/index.html', 'go/booked/index.html']);
const noindexOutputs = new Set([...gatedOutputs, ...funnelOutputs]);

const htmlFiles = [];
const walk = (directory) => {
  for (const name of readdirSync(directory)) {
    const path = join(directory, name);
    if (statSync(path).isDirectory()) walk(path);
    else if (name.endsWith('.html')) htmlFiles.push(path);
  }
};

for (const output of requiredOutputs) {
  if (!existsSync(join(root, output))) failures.push(`Missing output: ${output}`);
}

walk(root);

const resolvePublicPath = (urlPath) => {
  const path = urlPath.split(/[?#]/)[0].replace(/^\//, '');
  if (!path) return join(root, 'index.html');
  const direct = join(root, path);
  if (existsSync(direct) && statSync(direct).isFile()) return direct;
  if (existsSync(join(direct, 'index.html'))) return join(direct, 'index.html');
  if (existsSync(`${direct}.html`)) return `${direct}.html`;
  return null;
};

function parseSrcset(value) {
  return value.split(',').map((part) => part.trim()).filter(Boolean).map((part) => {
    const [url, descriptor = ''] = part.split(/\s+/);
    const w = /^(\d+)w$/.exec(descriptor);
    return { url, w: w ? Number(w[1]) : null };
  });
}

for (const file of htmlFiles) {
  const rel = relative(root, file).replaceAll('\\', '/');
  const html = readFileSync(file, 'utf8');

  if (!/<title>[^<]+<\/title>/.test(html)) failures.push(`${rel}: missing title`);
  if (!/<meta name="description" content="[^"]+">/.test(html)) failures.push(`${rel}: missing description`);
  if (!/<link rel="canonical" href="https:\/\/gorokko\.com\//.test(html)) failures.push(`${rel}: missing canonical`);
  if (/href="#"|src=""|TODO|Lorem ipsum|example\.com/i.test(html)) failures.push(`${rel}: contains placeholder or empty destination`);

  const shouldBeGated = noindexOutputs.has(rel);
  const isNoindex = /<meta name="robots" content="noindex, nofollow">/.test(html);
  if (shouldBeGated !== isNoindex) failures.push(`${rel}: unexpected robots gate state`);

  const hasNavigation = /<nav[^>]*aria-label="(?:Main|Menu)"/.test(html);
  if (funnelOutputs.has(rel) && hasNavigation) failures.push(`${rel}: funnel page must not show site navigation`);
  if (!funnelOutputs.has(rel) && !hasNavigation) failures.push(`${rel}: missing the site navigation`);
  if ((html.match(/<h1[\s>]/g) || []).length !== 1) failures.push(`${rel}: expected exactly one h1`);

  // The old brand (before 2026-12) and the third-party files it loaded must not come back.
  for (const old of ['gorokko-03b', 'gorokko-symbol', 'fonts.googleapis.com', 'unpkg.com', 'status.crewvana.io', 'AI assistant']) {
    if (html.includes(old)) failures.push(`${rel}: old brand or dead reference "${old}"`);
  }
  if (/<iframe[^>]*\ssrc="https:\/\/links\.serviceosllc\.com/.test(html)) failures.push(`${rel}: GHL iframe must use data-src so attribution is attached`);

  const urls = [...html.matchAll(/(?:href|src)="(\/[^"]*)"/g)].map((match) => match[1]);
  for (const url of urls) {
    if (url.startsWith('//') || url.startsWith('/#')) continue;
    if (!resolvePublicPath(url)) failures.push(`${rel}: unresolved local URL ${url}`);
  }

  // Every local file named in a srcset (on <img> or <source>) must exist too.
  for (const match of html.matchAll(/\ssrcset="([^"]*)"/g)) {
    for (const candidate of parseSrcset(match[1])) {
      if (!candidate.url.startsWith('/') || candidate.url.startsWith('//')) continue;
      if (!resolvePublicPath(candidate.url)) failures.push(`${rel}: unresolved srcset file ${candidate.url}`);
    }
  }
}

// The attribution script (src/components/Attribution.astro) stores the ad touch under this key.
const ATTRIBUTION_MARKER = 'grk_attribution_v1';
const pageScripts = (html) => {
  let text = [...html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/g)].map((match) => match[1]).join('\n');
  for (const match of html.matchAll(/<script\b[^>]*\ssrc="(\/[^"]+)"/g)) {
    const file = resolvePublicPath(match[1]);
    if (file) text += '\n' + readFileSync(file, 'utf8');
  }
  return text;
};

// Homepage picture budget, ported from the design kit's check-images tool (2026-12-17 numbers:
// first screen / whole page = 195 / 1,251 KB at 1440 1x, 195 / 1,515 KB at 1440 2x, 132 / 1,079 KB
// on a 390 phone at 3x; budgets about 5% over). A static count: for each <img> that is not hidden,
// the file a browser picks for that screen from <picture>/<source media>, srcset and sizes. "First
// screen" counts pictures without loading="lazy"; "whole page" counts every picture shown as the page
// opens. If art grows on purpose, raise the budget here and say why in the commit.
const PICTURE_VIEWS = [
  { label: '1440 @1x', width: 1440, dpr: 1, first: 205, whole: 1315 },
  { label: '1440 @2x', width: 1440, dpr: 2, first: 205, whole: 1590 },
  { label: '390 @3x', width: 390, dpr: 3, first: 140, whole: 1135 },
];
const pictureSummary = [];
const VOID_TAGS = new Set(['area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'source', 'track', 'wbr']);
const attr = (attrs, name) => {
  const match = new RegExp(`\\s${name}(?:="([^"]*)")?(?=[\\s/>]|$)`).exec(attrs);
  return match ? (match[1] ?? '') : null;
};
const mediaMatches = (media, width) => {
  if (!media) return true;
  const min = /min-width:\s*(\d+)px/.exec(media);
  const max = /max-width:\s*(\d+)px/.exec(media);
  return (!min || width >= Number(min[1])) && (!max || width <= Number(max[1]));
};
const sizeInPx = (sizes, width) => {
  if (!sizes) return width;
  for (const entry of sizes.split(',').map((part) => part.trim())) {
    const match = /^(\(.*\))?\s*([\d.]+)(px|vw)$/.exec(entry);
    if (!match) continue;
    if (match[1] && !mediaMatches(match[1], width)) continue;
    return match[3] === 'vw' ? (Number(match[2]) * width) / 100 : Number(match[2]);
  }
  return width;
};
const pickFromSrcset = (srcset, sizes, view) => {
  const candidates = parseSrcset(srcset);
  if (candidates.length === 1 || candidates.every((candidate) => candidate.w === null)) return candidates[0]?.url;
  const need = sizeInPx(sizes, view.width) * view.dpr;
  const sorted = candidates.filter((candidate) => candidate.w !== null).sort((a, b) => a.w - b.w);
  return (sorted.find((candidate) => candidate.w >= need) ?? sorted[sorted.length - 1]).url;
};
const pictureWeight = (html, view) => {
  const stack = [];
  const first = new Set();
  const whole = new Set();
  const body = html.replace(/<script\b[\s\S]*?<\/script>|<style\b[\s\S]*?<\/style>/g, '');
  for (const match of body.matchAll(/<(\/?)([a-zA-Z][\w-]*)([^>]*)>/g)) {
    const [, closing, rawName, attrs] = match;
    const name = rawName.toLowerCase();
    if (closing) {
      const at = stack.map((item) => item.name).lastIndexOf(name);
      if (at >= 0) stack.length = at;
      continue;
    }
    const hidden = attr(attrs, 'hidden') !== null || stack.some((item) => item.hidden);
    const picture = [...stack].reverse().find((item) => item.name === 'picture');
    if (name === 'source' && picture && !picture.chosen && mediaMatches(attr(attrs, 'media'), view.width)) {
      picture.chosen = pickFromSrcset(attr(attrs, 'srcset') ?? '', attr(attrs, 'sizes'), view);
    }
    if (name === 'img' && !hidden) {
      const srcset = attr(attrs, 'srcset');
      const url = picture?.chosen ?? (srcset ? pickFromSrcset(srcset, attr(attrs, 'sizes'), view) : attr(attrs, 'src'));
      if (url && url.startsWith('/') && !url.startsWith('//')) {
        whole.add(url);
        if (attr(attrs, 'loading') !== 'lazy') first.add(url);
      }
    }
    if (!VOID_TAGS.has(name) && !attrs.trim().endsWith('/')) stack.push({ name, hidden });
  }
  const bytes = (urls) => [...urls].reduce((sum, url) => {
    const file = resolvePublicPath(url);
    return sum + (file ? statSync(file).size : 0);
  }, 0);
  return { first: bytes(first), whole: bytes(whole) };
};

const sitemap = readFileSync(join(root, 'sitemap.xml'), 'utf8');
for (const gated of ['/pricing/', '/security/', '/status/', '/privacy/', '/terms/', '/sms-terms/', '/go/discovery/', '/go/booked/']) {
  if (sitemap.includes(`<loc>https://gorokko.com${gated}</loc>`)) failures.push(`Sitemap exposes gated route: ${gated}`);
}

if (failures.length) {
  console.error(failures.join('\n'));
  process.exit(1);
}

const discovery = readFileSync(join(root, 'go/discovery/index.html'), 'utf8');

// Homepage: the ad attribution script and the picture budget.
const home = readFileSync(join(root, 'index.html'), 'utf8');
if (!pageScripts(home).includes(ATTRIBUTION_MARKER)) failures.push('index.html: missing the attribution script (utm / click ids for the GHL embeds)');
for (const view of PICTURE_VIEWS) {
  const { first, whole } = pictureWeight(home, view);
  const kb = (bytes) => Math.round(bytes / 1024);
  pictureSummary.push(`${view.label}: first screen ${kb(first)} KB, whole page ${kb(whole)} KB`);
  if (first > view.first * 1024) failures.push(`index.html: first-screen pictures ${kb(first)} KB at ${view.label}, budget ${view.first} KB`);
  if (whole > view.whole * 1024) failures.push(`index.html: whole-page pictures ${kb(whole)} KB at ${view.label}, budget ${view.whole} KB`);
}

// /demo/: exactly one GHL form embed, and the attribution script that fills its src.
const demo = readFileSync(join(root, 'demo/index.html'), 'utf8');
if ((demo.match(/\sdata-ghl-embed[\s>=]/g) || []).length !== 1) failures.push('demo/index.html: expected exactly one data-ghl-embed');
if (!pageScripts(demo).includes(ATTRIBUTION_MARKER)) failures.push('demo/index.html: missing the attribution script');
if ((discovery.match(/<iframe[^>]*\sdata-ghl-embed/g) || []).length !== 1) failures.push('go/discovery/index.html: expected exactly one GHL embed');
if (!discovery.includes('id="book"')) failures.push('go/discovery/index.html: missing #book anchor');

if (failures.length) {
  console.error(failures.join('\n'));
  process.exit(1);
}

console.log(`Homepage pictures: ${pictureSummary.join('; ')}`);
console.log(`Verified ${htmlFiles.length} HTML files, ${requiredOutputs.length} required outputs, internal URLs, metadata, and content gates.`);
