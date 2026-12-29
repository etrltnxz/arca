# KINETIC CLIENT — Unified PC Game Storefront & Launcher

Full-stack PC gaming storefront, game library launcher, and live squad rail built in the **Volt Obsidian** design system (`Syne`, `Manrope`, `Fira Code`).

## Design-to-Production Pipeline
- **Stitch Exploration & Flow Screens:** [View Stitch Project](https://stitch.google.com/projects/1419489062040506686)
- **Figma Design System & Interactive Prototype:** [View Figma File](https://www.figma.com/design/OfCTc4sGkOZ7f8i0tkxKLG)
- **Design System Spec:** [`DESIGN.md`](./DESIGN.md)

## Features
- **Unified Launcher Shell:** Persistent top navigation, live search, `⌘K / Ctrl+K` Quick Command Palette, Wishlist & Cart counters, Wallet balance, and right-hand Friends & Recent Activity rail.
- **Storefront Home (`/`):** Quick-Launch recently played bar, live patch download progress with Pause/Resume, Solaris Drift hero spotlight, Weekly Free claim flow, curated deals, and genre filtering.
- **Game Detail (`/game/:slug`):** Interactive screenshot gallery, Standard/Deluxe edition switcher, friend ownership social proof, PC Minimum/Recommended specs, and live review publishing.
- **Library (`/library`):** Filter by All / Installed / Favorites / Wishlist, disk storage telemetry, Play / Install / Uninstall controls, achievements progress, and expandable patch notes.
- **Cart & Checkout (`/cart`):** Promo codes (`KINETIC10`, `VOLT20`), Gift to a Friend selector, KINETIC Wallet balance checkout (or Visa/PayPal), order confirmation receipt, and cross-sell recommendations.
- **News & Community (`/news`):** Filterable patch notes, developer dispatches, and community events.

## Backend & Database (Netlify Functions + Postgres / Blobs)
- PostgreSQL schema migration in `netlify/database/migrations/20261229120000_init_kinetic.sql` using `@netlify/database` with automatic `@netlify/blobs` persistence fallback.
- Serverless API endpoints under `netlify/functions/*.mts`:
  - `GET /api/bootstrap`
  - `GET /api/games` & `GET /api/games/:slug`
  - `GET / POST / DELETE /api/cart`
  - `POST /api/wishlist`
  - `GET / POST /api/library`
  - `POST /api/checkout`
  - `GET / PATCH /api/downloads`
  - `POST /api/reviews`

## Local Development
```bash
npm install
npm run dev
```
