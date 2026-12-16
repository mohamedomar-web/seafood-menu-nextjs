<div align="center">

<img src="public/images/abu-ammar-logo.png" alt="Abu Ammar Seafood Logo" width="120" />

<h1>Abu Ammar Seafood — أسماك أبو عمار</h1>

**Full-Stack Arabic (RTL) Seafood Storefront, AI Menu Automation & Telegram Admin Bot**

*Next.js 16 (App Router) · Google Gemini 2.5 Flash · Turso (libSQL) · 2x Retina Poster Renderer · Arabic RTL*

<p>
  <a href="https://asmak-abuammar.vercel.app">
    <img src="https://img.shields.io/badge/Live_Demo-asmak--abuammar.vercel.app-16a34a?style=flat-square&logo=googlechrome&logoColor=white" alt="Live Demo" />
  </a>
  <img src="https://img.shields.io/badge/Next.js-16-000000?style=flat-square&logo=nextdotjs&logoColor=white" alt="Next.js 16" />
  <img src="https://img.shields.io/badge/TypeScript-5-3178C6?style=flat-square&logo=typescript&logoColor=white" alt="TypeScript 5" />
  <img src="https://img.shields.io/badge/Gemini_AI-2.5_Flash-4285F4?style=flat-square&logo=googlegemini&logoColor=white" alt="Gemini AI 2.5 Flash" />
  <br />
  <img src="https://img.shields.io/badge/Turso_libSQL-Drizzle_ORM-4FF8D2?style=flat-square&logo=turso&logoColor=black" alt="Turso libSQL" />
  <img src="https://img.shields.io/badge/Telegram-Admin_Bot-26A5E4?style=flat-square&logo=telegram&logoColor=white" alt="Telegram Admin Bot" />
  <img src="https://img.shields.io/badge/Layout-Arabic_RTL-7e22ce?style=flat-square" alt="Arabic RTL" />
</p>

<h3><a href="https://asmak-abuammar.vercel.app">🌐 Live Demo — asmak-abuammar.vercel.app</a></h3>

</div>

---

A full-stack, mobile-first Arabic (RTL) seafood storefront, live menu management dashboard, **Google Gemini AI** automation suite, and **Telegram Admin Bot** built with **Next.js 16 (App Router)**, **TypeScript**, **Tailwind CSS v4**, **Drizzle ORM + Turso (libSQL)**, and **Vercel Blob**.

Designed for daily-changing fresh seafood pricing: update prices from a handwritten photo or a casual Arabic text message in Telegram, and instantly publish to the live website and generate a `2x` Retina WhatsApp-ready menu poster.

---

## Key Highlights

### 1. AI Automation Suite (Google Gemini 2.5 Flash)
- **Multimodal Vision Smart Import (`src/lib/menu-ai.ts`)**:
  - Upload or send a photo of a handwritten price sheet, printed menu, or promotional poster.
  - Gemini 2.5 Flash Vision extracts structured JSON: item names, prices, old/discount prices, units, categories, appetizing Arabic descriptions, badges, cooking services, and contact/footer updates.
  - Automatically fuzzy-matches extracted items against the existing menu (normalizing Arabic characters & definite articles) and assigns matching studio product photography from the catalog.
- **Natural-Language Arabic Command Parser**:
  - Understands Egyptian Arabic updates (e.g. price changes, compound multi-item updates, offers, stock availability toggles, adding/deleting items).
  - Includes a zero-latency **offline Arabic NLP fallback parser** (`src/lib/arabic.ts` + `src/lib/menu-ai.ts`) so common commands still work even without an active AI quota.
- **AI Studio Product Photography (`/api/admin/generate-image`)**:
  - Single-item and bulk studio food photography generation using Gemini 2.5 Flash Image, with automatic upload to **Vercel Blob** CDN.

### 2. Telegram Admin Bot (Full Remote Store Management)
Manage the entire menu without opening the dashboard (`src/lib/telegram.ts`, `/api/telegram/webhook`):
- **Photo-to-Menu Workflow**: Send a photo of today's handwritten price list -> AI parses it -> Bot replies with a structured preview and inline confirmation buttons (**Hide unlisted items** / **Keep existing** / **Cancel**).
- **Natural Chat Updates**: Send a quick message to update prices, create discounts, or mark items out of stock/back in stock.
- **Server-Side Retina Poster Rendering (`src/lib/poster-renderer.ts`)**:
  - Uses `puppeteer-core` + `@sparticuz/chromium` (`chrome-headless-shell`) on Vercel Serverless to render `/poster-render` into a crisp `1840px` (`2x`) PNG menu poster and send it directly in Telegram.
  - Supports instant theme switching between **Ocean** and **Solid Navy** themes.
- **Bot Commands**:
  - `/menu` · `/menu_ocean` · `/menu_solid` — Generate & send the latest PNG menu poster
  - `/whatsapp` — Formatted plain-text menu ready to copy/paste into WhatsApp
  - `/prices` — List all currently available items and prices
  - `/offers` — List active discounts and featured deals
  - `/hide <item>` / `/show <item>` — Toggle item availability
  - `/undo` — 1-step rollback using the automatic pre-edit database snapshot
  - `/myid` · `/help` — Chat ID lookup & command guide
- **Security & Dev Mode**:
  - Production Webhook verified via `x-telegram-bot-api-secret-token` + `allowedChatIds` whitelist.
  - Local polling runner included (`npm run bot` via `scripts/telegram-poll.mjs`).

### 3. Storefront, Admin Dashboard & Performance
- **RTL Arabic Storefront**: Hero daily deal, instant category filtering, cooking & preparation services calculator, offers carousel, interactive location map, FAQ, and direct WhatsApp/phone ordering.
- **Admin Dashboard (`/admin`)**:
  - Protected by `jose` JWT (`HttpOnly`, `SameSite=Lax`, `Secure` cookies) and Turso-backed IP rate limiting.
  - Live menu editor, Smart Import modal, AI Image Studio, 1-click WhatsApp Poster exporter (`html-to-image` + Web Share API), and Telegram Bot configuration.
- **SEO & Security**:
  - Structured `JSON-LD` (`WebSite`, `Restaurant` / `SeafoodRestaurant` with `GeoCircle` `areaServed` & live `hasMenu` EGP pricing, and `FAQPage`).
  - Dynamic database-backed `sitemap.xml` (with Google Image Sitemap entries and on-demand revalidation on every menu update) & `robots.txt`.
  - Local Arabic & "near me" SEO metadata, `1200×630` Open Graph & Twitter cards, PWA `manifest.webmanifest`, and security headers (`X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`).

---

## Tech Stack
- **Framework**: Next.js 16 (App Router, Turbopack), React 19, TypeScript
- **Styling**: Tailwind CSS v4, Lucide Icons
- **Database**: Turso (libSQL) + Drizzle ORM (`drizzle-orm/libsql`)
- **Storage**: Vercel Blob (`@vercel/blob`) with local filesystem fallback in development
- **AI & Rendering**: Google Gemini 2.5 Flash / Flash Image, `puppeteer-core`, `@sparticuz/chromium`, `html-to-image`, `sharp`

---

## Project Structure
```text
src/
├── app/
│   ├── admin/                  # Admin dashboard & login
│   ├── api/
│   │   ├── admin/              # Menu CRUD, upload, AI parse/image, Telegram config
│   │   ├── auth/               # JWT login, logout, session check
│   │   └── telegram/webhook/   # Telegram Bot webhook endpoint
│   ├── poster-render/          # Dedicated server-rendered poster view (noindex)
│   ├── robots.ts               # Dynamic robots.txt
│   ├── sitemap.ts              # Dynamic DB-backed sitemap.xml + image sitemap
│   └── page.tsx                # Public storefront
├── components/
│   ├── admin/                  # Dashboard, SmartImport, ImageStudio, PosterTab, TelegramCard
│   ├── storefront/             # Header, Hero, Menu, Offers, WhyUs, Location, Faq, Footer
│   └── MenuPosterView.tsx      # Shared poster layout (client export + server Puppeteer)
├── db/                         # Drizzle schema, libSQL client, queries
└── lib/                        # Arabic NLP, Gemini AI, Telegram bot, Puppeteer renderer, site URL, auth
```

---

## Local Setup

1. **Install dependencies**:
   ```bash
   npm install
   ```

2. **Configure environment variables**:
   Copy `.env.example` to `.env.local` and fill in your values:
   ```bash
   cp .env.example .env.local
   ```
   Required/optional variables:
   - `DATABASE_URL` / `DATABASE_AUTH_TOKEN` (defaults to local `file:./data/abu-ammar.db` in development)
   - `ADMIN_USERNAME` / `ADMIN_PASSWORD` / `SESSION_SECRET`
   - `GEMINI_API_KEY` (for AI vision parsing & image generation)
   - `TELEGRAM_BOT_TOKEN` / `TELEGRAM_ALLOWED_CHAT_IDS` / `TELEGRAM_WEBHOOK_SECRET`
   - `BLOB_READ_WRITE_TOKEN` (optional locally; used in production on Vercel)

3. **Run development server**:
   ```bash
   npm run dev
   ```

4. **Run Telegram Bot locally (polling mode)**:
   ```bash
   npm run bot
   ```
