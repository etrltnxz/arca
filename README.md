# ARCA — Unified PC Game Storefront, License Auth & Admin Console

Full-stack PC gaming storefront, multi-category filter catalog, cryptographic game license authentication, role-based User & Admin authentication, and Admin Dashboard — built in the **Volt Obsidian** design system (`Syne`, `Manrope`, `Fira Code`) with Watermelon UI (`motion/react`) micro-interactions and a 21st.dev-adapted `⌘K` Command Palette.

## Links
- **GitHub Repository:** https://github.com/etrltnxz/arca
- **Netlify Project:** https://arca-launcher.netlify.app
- **Figma Design System & Interactive Prototype:** https://www.figma.com/design/OfCTc4sGkOZ7f8i0tkxKLG
- **Stitch Exploration & Flow Screens:** https://stitch.google.com/projects/1419489062040506686

## Demo Accounts (User & Admin)
- **Player Account (`user`):** `kaelen@arca.gg` / `arca123` (5 licensed games, `$64.20` ARCA Wallet)
- **Admin Account (`admin`):** `admin@arca.gg` / `admin123` (Full Admin Dashboard CRUD & license management)
- **Register:** Anyone can create a new Player account at `/login` (`$100.00` welcome wallet credit).

## Features
- **Beranda (`/`) & Kategori (`/categories`):** Browse by dynamic game category, multi-facet filters (Price Tier, Ownership/License Status, Feature Tags, Sort Order), and real-time **Instant Search** dropdown showing category + verified license ownership.
- **Game Ownership & License Authentication:** Cryptographic license keys (`ARC-XXXX-XXXX-XXXX`) + HMAC-SHA256 signatures verified via `POST /api/licenses/verify` with full server-side audit logging and one-click copy confirmation.
- **Role-Based Auth (`/login`):** Salted `scrypt` password hashing + signed `HttpOnly` session cookies supporting Guest, Player (`user`), and Administrator (`admin`) roles.
- **Admin Dashboard (`/admin`):** KPI overview, Catalog CRUD (add/edit/discount/Weekly Free/delete games), User Wallet top-up, Grant/Revoke Game Licenses, and real-time License Verification & Orders Audit Log.
- **Backend & PostgreSQL:** `@netlify/database` (PostgreSQL) migrations in `netlify/database/migrations/` + 10 serverless Netlify Functions under `netlify/functions/*.mts`.
