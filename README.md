# Kollo B7sabo — كلو بحسابو

**A live Arabic-first online store for Assiut, Egypt — built, launched, and operated by a first-year university student.**

🌐 **Live store:** https://kollobe7sabo.kollo-company.workers.dev/

Kollo B7sabo ("everything, calculated for you") is an RTL e-commerce store serving Assiut and its university city. It sells clothing, perfumes, personal-care and beauty products, home goods, and partner-brand products, with cash-on-delivery and local mobile-payment options. The store opened on 10 December 2026 and is actively operated: products, offers, orders, and delivery are managed day to day through its own admin dashboard.

## What it does

**For customers**
- Arabic RTL storefront with categories, search, product pages with sizes/variants, and floating cut-out product imagery
- Accounts (Firebase Auth), saved products, buyer-only reviews, and a feedback/complaints box
- Checkout with order editing until confirmation, minimum-order rule, and delivery fees calculated by GPS distance from the store
- Payment on delivery, Vodafone Cash, or InstaPay
- Language toggle, dark mode, offers and coupon support

**For partner brands**
- Dedicated in-store brand pages (e.g. Malath, Dorra, SHR handmade bags, Arvex watches) with commission-based selling

**For marketers**
- Personal referral links with 30-day attribution, first-marketer-wins rules, and a fixed reward per new customer's first order, tracked in the admin dashboard

**For operations (admin dashboard)**
- Product, offer, size-price, coupon, and brand-page management
- Order management, customer accounts, company accounting, and marketer commission tracking

## Tech stack

| Layer | Technology |
|---|---|
| Frontend | Vanilla HTML, CSS, and JavaScript — no framework, no build step |
| Hosting | Cloudflare Workers (static assets), auto-deployed from GitHub |
| Backend services | Firebase Authentication and Cloud Firestore (free tier) |
| Data | Catalog in versioned JS data files; orders, accounts, reviews, and admin data in Firestore |

The whole storefront and admin panel are hand-written static files served from the repository root (`wrangler.jsonc`). There is no custom server: business data lives in Firestore, protected by security rules rather than by a backend.

## Architecture notes

- `index.html` + `script.js` / `catalog.js` / `products.js` — storefront, catalog rendering, and product data
- `checkout.js` / `order-edit.js` — cart, checkout, delivery-fee calculation, and order editing
- `accounts.js` — customer accounts, saved items, and reviews
- `admin.html` + `admin-*.js` — modular admin dashboard (catalog, offers, accounting, commissions, marketers, feedback)
- `marketers.js` / `referral.js` — referral attribution and rewards
- `firestore.rules.txt` — Firestore security rules (see below)

## Security

Because there is no backend server, Firestore security rules are the enforcement layer: public read for the catalog, users restricted to their own data, admin-only writes for management collections, and strict validation of order shape, quantities, delivery fees, and discounts. A known price-tampering gap and the exact steps to close it fully are documented honestly in [FIRESTORE-SECURITY.md](FIRESTORE-SECURITY.md).

## My role

I'm **Amr**, a first-year student at the Faculty of Science, Assiut University, and the founder of Kollo. I designed and built this store end to end — the storefront, admin dashboard, Firebase data model and security rules, and deployment — and I run most of its daily operations myself, from marketing videos to bicycle delivery. My partner **Ahmed Zahran** leads operations: customer replies, rider and customer follow-up, ad designs, and social media.

Building Kollo is how I learn software engineering in production: real users, real orders, real security constraints, and a free-tier budget that forces deliberate architecture choices.

## Project status & roadmap

- ✅ Storefront, accounts, checkout, admin dashboard, marketer program — live
- 🔄 Hardening order-price validation (see [FIRESTORE-SECURITY.md](FIRESTORE-SECURITY.md))
- 🔜 Order notifications, accounting automation, and a standalone grocery app once the company can carry its own inventory

## Screenshots

![Kollo B7sabo storefront](images/og-share.jpg)
