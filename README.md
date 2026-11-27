# 🛒 Optima Connect — Multivendor E-Commerce Platform

## What this project actually is

Optima Connect is a production multivendor marketplace: independent sellers apply, get approved, and run their own storefronts under one platform, while customers browse, buy, and track orders from any of them. It's a **two-repo full-stack app** —

- **`optima-connect-frontend`** (this repo) — the Next.js 15 App Router storefront **and** the entire role-based dashboard (user / seller / admin / marketing) that talks to the API.
- **`optima-connect-backend`** — an Express + TypeScript + MongoDB REST API handling catalog, checkout, GST/tax, Shiprocket shipping, HDFC/Juspay payments, and a large in-house marketing/SEO analytics suite.

Beyond the storefront basics (catalog, cart, checkout, order tracking, reviews), the platform runs real Indian-market commerce mechanics — CGST/SGST/IGST tax splitting, HSN/GST code lookups, Shiprocket courier booking and tracking sync, seller subscription plans with trial periods, coupon codes, returns/RMA, and email/SMS/WhatsApp notifications — plus a fourth **marketing dashboard** role that runs a self-hosted SEO/growth-analytics product (keyword tracking, backlinks, competitor research, attribution, AI-visibility/GEO monitoring) on top of the commerce data.

Live: [optimaconnect.in](https://www.optimaconnect.in) · API: `api.optimaconnect.in`

---

## 🧰 Tech Stack

### Frontend (this repo)

- **Framework:** Next.js 15 (App Router), React 18, TypeScript
- **State:** Redux Toolkit + React Redux
- **Styling:** Tailwind CSS, DaisyUI, HeroUI
- **Data viz:** Chart.js / react-chartjs-2, Recharts
- **Forms:** React Hook Form
- **Rich content:** TinyMCE (blog/product descriptions)
- **Other:** Framer Motion, jsPDF/html2canvas (invoice export), PapaParse (CSV import/export), country-state-city (address forms), next-themes (dark mode)

### Backend

- **Runtime:** Node.js 20, Express 4, TypeScript
- **Database:** MongoDB via Mongoose
- **Search:** Elasticsearch (optional — falls back to MongoDB queries)
- **Auth:** JWT (access + refresh tokens), Google OAuth (Passport), sessions
- **Payments:** HDFC SmartGateway (Juspay `expresscheckout-nodejs`)
- **Shipping:** Shiprocket API
- **Storage:** AWS S3
- **Notifications:** Nodemailer (SMTP email), WhatsApp Business API, SMS gateway
- **Validation:** Zod · **Process manager:** PM2 (cluster mode)
- **Scheduled jobs:** node-cron (stock alerts, price-drop alerts, cart abandonment, review requests, monthly tax reports, Shiprocket tracking sync)

---

## 🚀 Features at a Glance

- Public product catalog with search, filters, and Elasticsearch-backed autosuggest — no login required to browse
- Multivendor storefronts: every seller gets their own store page, followers, and product listing
- Full cart → checkout → GST-calculated order → Shiprocket fulfillment → delivery pipeline
- Coupons, wishlist, product reviews & ratings, order history, returns/RMA
- Four distinct dashboards behind role-based routing: **User**, **Seller**, **Admin**, and **Marketing**
- Deep SEO layer: per-page JSON-LD schemas, dynamic chunked sitemaps, AI-crawler-aware `robots.ts`, and `llms.txt`
- Email, SMS, and WhatsApp notifications for orders, OTPs, and marketing automation

---

### 👤 User Features

Every tab in the user's account area (`/profile` + `/order-history` + `/dashboard/user/notifications`):

- 📦 **My Orders** — full order history with status and invoice access
- 💬 **Bulk Inquiries** — track bulk-order inquiries submitted to sellers
- 🙍 **Profile Information** — edit name, gender, address, and OTP-gated phone-number change
- 🏢 **GST Information** — GSTIN / PAN / CIN / company & legal name for B2B invoicing
- 📍 **Manage Addresses** — add, edit, and remove shipping/billing addresses
- 💳 **Saved Cards** — view saved payment cards for faster checkout
- 🎁 **My Coupons** — coupons claimed or available to the account
- ⭐ **My Reviews & Ratings** — all reviews the user has written, in one place
- 🔔 **All Notifications** — order updates and account alerts, mark-as-read
- ❤️ **My Wishlist** — saved products for later
- 🚪 **Logout** — end the session

Plus storefront-level features available without a dashboard tab: browsing without login, GST-aware checkout (COD or card/UPI/netbanking via HDFC SmartGateway), real-time Shiprocket order tracking, following favorite seller stores, newsletter signup for a first-order discount, contacting sellers directly (WhatsApp/call), and applying to become a seller via the "Become a Seller" form.

---

### 🛍️ Seller Features

Every tab in the seller dashboard (`/dashboard/seller/*`):

**Store Overview**
- 📊 **Dashboard** — sales and order charts, at-a-glance store performance

**Products**
- ➕ **Add Product** — create a new product listing
- 🧺 **Product Management** — list, search, filter, and delete products
- 📦 **Inventory** — manage stock, variants, SKUs, and pricing per product
- ⚠️ **Inactive / Under Review** — products that are draft, inactive, or pending approval
- 🏷️ **Categories** — create and manage product categories
- 🏬 **Brands** — create and manage brands
- 🔗 **Slugs** — manage top-level product slugs
- 🔗 **SubSlugs** — manage sub-slugs nested under a parent slug

**Orders & Sales**
- ✅ **Order Management** — view and process incoming orders, with delivery-time estimation
- 📋 **Return & Refund** — handle customer return/exchange requests
- 📈 **Analytics** — total sales, orders, average order value, top-selling products, recent orders
- 🔔 **Notifications** — order and payment alerts for the store

**Pricing & Discounts**
- 💯 **Discount Coupons** — create percentage/fixed coupons, per-product or store-wide, with usage limits

**Settings & Subscription**
- 🏅 **Subscription** — view/manage the store's subscription plan and payment status
- 👛 **Withdrawal** — request and track payouts of seller earnings
- ⚙️ **Profile Settings** — store/brand profile, GSTIN verification, pickup location status

**Store Access**
- 🏪 **My Store** — public storefront link (once the brand is approved), or **My Request** status while pending
- 🚪 **Logout** — end the session

---

### 🛡️ Admin Features

Every tab in the admin dashboard (`/dashboard/admin/*`):

**Overview**
- 📊 **Dashboard** — platform-wide stats and charts

**Users & Sellers**
- 👥 **Users** — manage all platform users and roles
- 🏬 **Sellers** — manage sellers: brand, validity, commission/subscription model, active status
- ⏳ **Seller ValidTill** — track and extend seller subscription expiry with live countdowns
- 🙋 **Seller Requests** — approve or reject requests from users wanting to become sellers

**Products**
- 🏷️ **Categories** — manage product categories platform-wide
- 🏷️ **Brands** — manage brands platform-wide
- 📦 **Products** — list, search, and filter all products across every seller
- 📥 **Inventory** — manage stock and variants at the platform level
- 🔗 **Affiliate Products** — view affiliate products grouped by seller
- 📝 **Product Requests** — approve or reject seller-submitted product listings

**Orders**
- 📦 **Orders** — view and manage all orders platform-wide, including shipping details
- 📋 **Return & Refund** — oversee return/refund requests across all sellers
- 🚚 **Shiprocket** — monitor Shiprocket shipping integration and shipment data
- ✉️ **Bulk Order Inquiries** — view and manage bulk-order inquiries from users
- 📇 **Contact Messages** — view messages submitted via the contact form

**Subscription**
- 💳 **Subscription Requests** — approve or reject seller subscription payments
- 💯 **Commission Management** — view and edit seller commission percentages and history

**Payments**
- 💰 **Platform Revenue** — revenue breakdown by seller and by model (commission vs. subscription)
- 🏦 **Seller Withdrawals** — approve or reject seller payout withdrawal requests

**Content**
- 🖼️ **Banner Management** — manage homepage banners
- 📰 **Blog Management** — create and manage blog posts

---

## 🔐 Authentication & Authorization

- Four-tier role-based access control: **User / Seller / Admin / Marketing**
- JWT-based auth with short-lived access tokens + refresh tokens, plus Google OAuth login
- OTP verification for phone/email actions (signup, password reset, high-value COD confirmation, withdrawal/phone-change confirmation)
- Route-level guards on every `/dashboard/*` tree so each role only sees its own dashboard
- Password reset and email verification flows with expiring tokens

---

## 📊 Analytics & Optimization

Seller- and admin-facing analytics (sales, orders, AOV, top products) are only part of the picture — the platform also ships a dedicated **Marketing** dashboard role backed by 30+ backend modules, effectively an in-house SEO/growth-analytics suite:

- Revenue, vendor, marketplace, and product-performance analytics
- Keyword tracking, backlink monitoring, and competitor research
- Traffic analysis, customer-journey mapping, attribution, and audience segmentation
- Campaign management, marketing automation, and lead capture
- Local SEO, technical SEO, and marketplace-SEO tooling
- AI-visibility/GEO monitoring and an AI assistant for content/SEO suggestions
- System health monitoring, activity/event logs, and a scheduled/exportable reporting suite (PDF/PPTX)

On the storefront side, SEO is a first-class concern: dynamic `generateMetadata` per page, multiple JSON-LD schemas per product (Product, Review, FAQ, Breadcrumb, LocalBusiness, HowTo), chunked dynamic sitemaps for large catalogs, an AI-crawler-aware `robots.ts` (ClaudeBot, PerplexityBot, OAI-SearchBot, Applebot-Extended), and a `public/llms.txt` AI-citation guidance file.

---

## ✨ Contribution Guidelines

Want to contribute? PRs are welcome! Please fork the repo, make changes, and submit a pull request. For major changes, open an issue first to discuss what you'd like to change.

---

