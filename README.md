# Propzoria — property marketplace

*Soar to every property, worldwide.*

Live site: https://propzoria.vercel.app

Propzoria is a property portal that started with Lahore and now covers the world. It has:

- property ads from agents, dealers and developers
- a directory of housing societies with official approval status
- developer projects with payment plans
- classifieds
- paid packages, an admin panel and Zoria AI (the chat assistant)

## What's in this folder

| Path | What it is |
|---|---|
| `*.html` | The pages (static HTML + plain JavaScript; no build step) |
| `app.js`, `portal.js`, `global.js`, `herofx.js`, `primemap.js` | Shared site code (header/footer, cards, account, maps, header visuals) |
| `style.css` | All styles (navy `#0b2447` / gold `#d4a537`) |
| `data.js`, `data/` | Directory data: 403 LDA schemes, Pakistan-wide official lists, world developments, countries, example classifieds |
| `api/` | Server functions (Vercel): accounts, ads, photos, leads, orders, admin, projects, classifieds, AI chat |
| `img/` | Logo, icons, nakshas and images |
| `scripts/` | `schema.sql` (database tables), `restore.js` (restore a backup), `dev-server.js` (run locally) |
| `build/pages/` | Python generators for some pages (`shell.py` is the shared layout) and `seo.py` |
| `build/data/` | Scripts that turned the official lists into `data/directory.js` |
| `docs/` | `HANDOVER.md` (how to run, deploy, back up and restore) and `API.md` |
| `sitemap.xml`, `robots.txt`, `manifest.webmanifest`, `sw.js` | SEO and app install (PWA) |

Start with **docs/HANDOVER.md**.

## Data sources

Housing-scheme status comes from public lists published by government bodies:

- Lahore Development Authority (LDA)
- Capital Development Authority (CDA)
- the development authorities of Gujranwala (GDA), Multan (MDA) and Quetta (QDA)
- Sindh Building Control Authority (SBCA)
- PHATA and FGEHA
- the Peshawar Urban Policy Unit
- the Auditor General of Pakistan

Each entry links to its source. Status can change, so buyers should always confirm with the authority.

Geographic data comes from the Countries States Cities Database (ODbL), GeoNames (CC BY 4.0), Natural Earth, and OpenStreetMap contributors.
