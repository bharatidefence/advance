# Bharati Advance — SENTINEL

Product showcase site for **SENTINEL ACUS** (Autonomous Vehicle Integration Kit) by **Bharati Advance** / [Bharati Defence and Infrastructure Limited](https://bharatidefence.com).

SENTINEL is a modular, platform-agnostic wrap-around kit that digitises in-service Indian Army armour — remote mobility, health telemetry, 360° awareness, NSVT control, and organic ISR — with human-in-the-loop authority retained.

---

## What’s in this repo

| Area | Description |
|------|-------------|
| Scroll journey | Pinned Three.js T-72 story through five SENTINEL modules |
| Module pages | Per-module explore content at `/modules/:id` |
| Compatible platforms | Horizontal scrub strip: T-72, T-90, BMP-II, Arjun MBT |
| Contact | Local Express + MySQL API proxied through Vite |

### Modules (scroll chapters)

1. **Drive-by-Wire** — remote mobility controls  
2. **Health Monitoring (HPMS)** — live platform telemetry  
3. **360° Awareness** — EO/IR / sensor suite  
4. **NSVT** — roof gun engagement sequence  
5. **Organic ISR** — vehicle-launched drone  

---

## Stack

- **Frontend:** React 19, Vite 8, TypeScript  
- **Motion / scroll:** GSAP ScrollTrigger, Lenis, Motion  
- **3D:** three.js (tank + drone GLBs in `public/models`)  
- **UI:** CSS Modules + design tokens (`src/styles`)  
- **Contact API:** Express, mysql2 (`server/`)

---

## Quick start (frontend)

```bash
npm install
npm run dev
```

Open [http://localhost:5173](http://localhost:5173).

| Tip | |
|-----|--|
| Skip splash | `?splash=0` |
| Prefer this URL | `localhost` (not `127.0.0.1`) so the Vite `/api` proxy matches |

### Scripts

| Command | Purpose |
|---------|---------|
| `npm run dev` | Vite dev server |
| `npm run build` | Typecheck + production build → `dist/` |
| `npm run preview` | Preview production build |
| `npm run lint` | Oxlint |
| `npm run server` | Start contact API (port 8787) |
| `npm run server:dev` | Contact API with `--watch` |
| `npm run server:setup` | Create MySQL DB + app user |

---

## Contact API (local)

The site posts to `VITE_CONTACT_ENDPOINT` (default `/api/contact`). Vite proxies `/api` → `http://127.0.0.1:8787`.

### 1. Configure env

```bash
# repo root
cp .env.example .env

# server
cp server/.env.example server/.env
```

Edit `server/.env` with your MySQL credentials (XAMPP defaults: root, empty password).

### 2. Create database

With MySQL running (e.g. XAMPP):

```bash
npm run server:setup
```

### 3. Start API + site

```bash
npm run server:dev   # terminal 1 — :8787
npm run dev          # terminal 2 — :5173
```

Health check: [http://localhost:8787/api/health](http://localhost:8787/api/health)

---

## Project layout

```
bharati_advance/
├── public/                 # Static assets (images, GLBs, .htaccess)
├── server/                 # Express contact API + MySQL
│   ├── routes/contact.js
│   ├── schema.sql
│   └── setup-db.js
├── src/
│   ├── components/         # Nav, splash, module UI, story visuals
│   ├── data/               # Copy, modules, platforms, explore content
│   ├── hooks/              # Lenis, reduced motion, media query
│   ├── pages/              # Home, ModulePage
│   ├── sections/           # TankJourney, Platforms, Promise, Closing
│   ├── story/              # Journey timeline + Three.js scene
│   └── styles/             # Tokens, fonts, global CSS
├── source-models/          # Local CAD sources (gitignored)
└── vite.config.ts          # Dev proxy, chunk splits, security headers
```

**Shipped 3D assets:** `public/models/t72.glb`, `public/models/drone.glb`  
Raw CAD / docs / recordings stay local (see `.gitignore`).

---

## Content notes

- **Compatible platforms** naming matches the SENTINEL PPT: T-72, T-90, BMP-II, Arjun MBT.  
- Journey chapter **Explore** CTAs are hidden for now (module routes still exist).  
- Copy is public-facing — no confidential design detail in callouts.

---

## Build & deploy

```bash
npm run build
npm start   # production: Express serves dist/ + /api/contact
```

### Hostinger (bharatiadvance.com)

- Site type: Node.js — Vite build + `server/hostinger.js` entry
- Auto-deploy from GitHub `bharatidefence/advance` (`main`)
- MySQL: set `DB_*` and `CORS_ORIGINS` in Node.js environment variables (hPanel / API). **Never commit passwords.**
- App connects to MySQL on `127.0.0.1:3306` from the same host
- Contact form posts to `/api/contact` (same origin)

SEO assets shipped in `public/`: `robots.txt`, `sitemap.xml`, `llms.txt`, `site.webmanifest`.

---

## Licence / classification

Internal product marketing site for Bharati Defence. Source PPT/docs are restricted — not published in this repository.
