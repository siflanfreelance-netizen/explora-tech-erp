# Explora Tech ERP

Mobile-first POS, Inventory, Purchases, Quotations, and Automated Double-Entry Accounting Progressive Web App (PWA) for **Explora Tech** (Tech Accessories & Smart Retail, Colombo, Sri Lanka).

- **Currency:** Sri Lankan Rupees (`Rs. 1,250.00` / `LKR`)
- **Tax Mode:** Non-VAT Registered (all prices are net LKR, no VAT calculations)
- **Offline Storage:** Automatic `localStorage` persistence with **Export JSON** / **Import JSON** backup and restore
- **Roles:**
  - **Admin (Shop Owner):** Full access to POS, Inventory, Purchases, Accounting, Shop Settings, and Reset Demo Data.
  - **Accountant:** Full access to Cash & Bank Book, Expenses, General Ledger, Financial Reports, and Payment Reconciliation (read-only on product pricing and shop settings).

## Core Modules

1. **Home Dashboard:** 6 KPI cards (Today's Sales, Cash in Hand, Bank Balance, Accounts Receivable, Accounts Payable, Low-Stock Alerts) and 4 Quick Actions.
2. **POS & Sales:** Product grid with search and SKU/Barcode quick-entry scanner, cart with flat LKR discount, Cash/Card/Bank Transfer/Credit payment modes, Quotations with 1-tap conversion to sale, Customer Credit settlement, Print/PDF receipts, and WhatsApp (`wa.me`) invoice sharing.
3. **Inventory & Purchases:** Stock list with low-stock alerts, Admin add/edit product management with automatic inventory valuation adjustments, stock purchases (Cash/Bank/Credit) using weighted-average cost, and supplier bill payments.
4. **Automated Double-Entry Accounting Engine:** Chart of Accounts (`1000` Cash, `1010` Bank, `1100` Accounts Receivable, `1200` Inventory, `2000` Accounts Payable, `3000` Owner's Equity, `4000` Sales Revenue, `5000` COGS, `5100` Operating Expenses), Cash & Bank Books with running balances, Operating Expenses logger, General Ledger with manual balanced Journal Entry form, and live Profit & Loss Statement + Balance Sheet with a **Balanced** status badge.

## Local Development

```bash
npm install
npm run dev
```

To build and serve the production bundle locally:

```bash
npm run build
npm start
```

The Express server listens on `PORT` (default `8080`) and exposes `GET /api/health`.

## Install as PWA

Open the deployed app URL in Chrome/Edge on Android or Windows and choose **Install app** / **Add to Home screen**.

## Live Web Hosting (GitHub Pages — Free)

The workflow `.github/workflows/deploy-pages.yml` builds and publishes the offline-ready PWA to GitHub Pages whenever changes land on `main` (or when run manually via **workflow_dispatch**):

- **Live URL:** `https://siflanfreelance-netizen.github.io/explora-tech-erp/`
- **One-time GitHub setup (if not already enabled):** Open **Settings → Pages** and set **Source** to **GitHub Actions**.

## Build Android APK (GitHub Actions & Capacitor)

The workflow `.github/workflows/build-apk.yml` automatically:

1. Installs dependencies and runs `npm run build`.
2. Generates/syncs the Capacitor Android project (`npx cap add android && npx cap sync android`).
3. Runs `./gradlew assembleDebug` with Temurin Java 21.
4. Uploads the downloadable **`Explora-Tech-ERP-debug-apk`** artifact on the **Actions** tab.