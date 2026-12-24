# Nacre Passage — The quiet crossing

Static multi-page editorial travel publication for eight imagined North Atlantic islands. Built with zero runtime frameworks, zero third-party CDNs, local fonts, original local photography, editable data modules, and progressive-enhancement interactivity.

## Requirements

- Node.js 18 or later (zero external npm packages required)

## Build and preview

From a fresh checkout:

```bash
npm run build
npm run preview
```

Or build and start the static local preview server in one command:

```bash
npm start
```

The preview server serves `public/` at `http://localhost:3000/`.

### Optional environment variables

- `PORT` — preview port (default `3000`)
- `HOST` — preview host (default `127.0.0.1`)
- `BASE_PATH` — serve under a subfolder locally to test nested deployment, e.g. `BASE_PATH=/nacre npm run preview`
- `SITE_URL` — published base URL (including any subfolder) used during `npm run build` to populate absolute canonical, Open Graph, Twitter, `robots.txt` sitemap, and `sitemap.xml` URLs:

```bash
SITE_URL=https://your-domain.example/nacre/ npm run build
```

When `SITE_URL` is omitted, deployment-specific URLs are left out of the generated HTML and `robots.txt`, and `sitemap.xml` emits relative filenames for the 22 indexable routes (excluding the private `my-passage.html` planner).

## Project structure

- `src/data/` — theme tokens (`theme.js`), islands (`islands.js`), sailing ledger (`sailings.js`), correspondence (`letters.js`), seasons (`seasons.js`), route metadata (`pages.js`), and vector drawings (`artwork.js`)
- `src/templates/` — shared document shell (`layout.js`), editorial spreads (`components.js`), and route renderers (`pages.js`)
- `src/styles/styles.css` — complete responsive stylesheet and motion rules
- `src/scripts/app.js` — client interactivity, local storage (`nacre-gallery-route-v1`, `nacre-gallery-tools-v1`) with in-memory fallback, downloads, and history transitions
- `src/assets/fonts/` — local `Libre Caslon Display` (400) and `DM Sans` (500) `.woff2` files and their SIL Open Font License 1.1 files (`OFL-LibreCaslonDisplay.txt`, `OFL-DMSans.txt`)
- `src/assets/images/` — 17 isolated local photographs (`sail.jpg`, 8 island landscapes, 8 detail shots)
- `scripts/build.mjs` — static generator outputting all 23 HTML pages, `sitemap.xml`, `robots.txt`, vector emblems, fonts, styles, and scripts into `public/`
- `scripts/preview.mjs` — zero-dependency static preview server for `public/`
- `public/` — complete static export ready for any static host or subfolder deployment

## Font licences

Both bundled web fonts are licensed under the SIL Open Font License, Version 1.1:

- `public/fonts/OFL-LibreCaslonDisplay.txt`
- `public/fonts/OFL-DMSans.txt`
