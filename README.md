# Rokko website

The public marketing site for [gorokko.com](https://gorokko.com), in the "D expanded" look: Rokko the printed octopus, torn paper, Nunito, blue, navy, amber and cream.

## Local development

```sh
npm install
npm run dev
```

Production checks:

```sh
npm run check
npm run build
npm run verify
npm test
```

## How the pages are built

- `src/layouts/HomeLayout.astro` is the only layout. `chrome="minimal"` is for the `/go/` pages.
- The homepage is `src/pages/index.astro` with `src/components/home/` and `src/styles/home.css`.
- Every other page is put together from `src/components/page/`: `PageTop` (opening), `Band` (a strip
  of torn paper), `Cards`, `Rows`, `Questions`, `Goodbye` (last strip), with `src/styles/pages.css`.
- The sample workroom on `/product/` has its own styles in `src/styles/product-workspace.css`.
- Rokko is always an "AI operator" (never an "AI assistant") and "he". The art is illustration: never
  present it as a photo of real people or work.
- Files in `public/assets/home/` and `public/fonts/` are cached for a year. Never replace one in
  place: save it under a new name and point the page at that.
- Icons and share cards: `node scripts/brand/render.mjs` (see the notes at the top of the file).

`npm run verify` fails if the old brand, a dead link or a third-party font or script comes back.

## Publishing

GitHub is the source repository. Production hosting is the Cloudflare Worker named `gorokko-web`, using Workers Static Assets with `dist/` as the asset directory. The Cloudflare Git integration builds and deploys changes from `main`.

Cloudflare build contract:

- build command: `npm run build`
- deploy command: `npx wrangler deploy`
- static asset directory: `dist`
- production domains: `gorokko.com` and `www.gorokko.com`

The checked-in `wrangler.jsonc` is the runtime configuration source. It serves the Astro output directly, preserves trailing-slash routing, and returns the custom `404.html` for missing routes.

For a manual validation without publishing:

```sh
npm run cloudflare:dry-run
```

For an explicitly requested manual deployment:

```sh
npm run deploy
```

## Deploying to Cloudflare Pages

This Astro project also builds to a plain static folder that can be deployed through Cloudflare Pages without a Node server at runtime.

Use these settings in the Cloudflare dashboard:

- Framework preset: `Astro`
- Build command: `npm run build`
- Output directory: `dist`
- Production branch: `main`

For a direct Pages upload, replace the placeholder with the existing Pages project name:

```sh
npx wrangler pages deploy dist --project-name <pages-project-name>
```

The current `gorokko.com` production setup remains the existing `gorokko-web` Worker with Static Assets. The Pages settings above document compatibility; they do not create or switch to a second Cloudflare project.

## Paid-traffic funnel (`/go/`)

Ads point at `/go/discovery/`: a noindex page with no site navigation and one action, booking a
discovery call on the GHL calendar embedded in the hero (`site.discoveryCalendarUrl`).
`/go/booked/` is the thank-you page (noindex) and a clean URL-based conversion target.

- **Attribution.** GHL forms and calendars run in iframes and can't see the page URL.
  `src/components/Attribution.astro` (on every page) stores the first and latest ad touch
  (`utm_*`, `gclid`, `gbraid`, `wbraid`, `fbclid`, `msclkid`) for 90 days and appends the latest
  one to every `iframe[data-ghl-embed]`. New GHL embeds must use `data-ghl-embed` + `data-src`
  (`npm run verify` fails on a bare `src`). Logic and tests: `src/lib/attribution.ts`, `npm test`.
- **Ad URLs** must carry UTMs, e.g.
  `https://gorokko.com/go/discovery/?utm_source=google&utm_medium=cpc&utm_campaign=<name>`.
  Keep Google auto-tagging on (adds `gclid`); Meta adds `fbclid` itself.
- **Tags.** `site.googleTagId` / `site.metaPixelId` are null, so no tag code ships. Booked and
  qualified conversions are sent server-side from GHL workflows, not from the page.
- **Legal links** in every footer come from `funnelLegalLinks` in `src/config/site.ts`. They point at
  the ServiceOS LLC policies, which name GoRokko. `/privacy/`, `/terms/` and `/sms-terms/` only link there.

## Content approval gates

The following inputs remain fail-closed until the owner supplies approved values:

- public pricing and commercial terms;
- named customer proof, screenshots, testimonials, and metrics;
- production security architecture, compliance, and security contact;
- a public status page (`/status/` only says how to reach us);
- analytics and campaign IDs.

The related routes exist for review but carry `noindex` metadata and do not invent missing content.

## Brand source

Production pages use approved art copied into `public/assets/home` and icons in `public/brand`. The older `gorokko-*`, `icon-*` and `favicon*` files in `public/brand` are no longer used by the site; they stay because email signatures and old link previews may still load them. Private strategy, source handoff, and exploration folders are intentionally excluded from the public repository.
