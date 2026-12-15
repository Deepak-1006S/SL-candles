# SL Handmade Candles — Full-Stack E-Commerce Platform

A production-ready e-commerce platform for a handmade candle business, with a
customer storefront, guest checkout, order tracking, and a secure admin
dashboard for managing products, inventory and orders.

**Stack:** React + TypeScript + Vite + Tailwind CSS (frontend) · Node.js +
Express (backend) · MongoDB Atlas (database) · Cloudinary (images) · JWT +
HTTP-only cookies (auth) · Zod (validation) · bcrypt (passwords).

---

## 1. Folder Structure

```
sl-handmade-candles/
├── backend/
│   ├── src/
│   │   ├── config/        # env, MongoDB connection, Cloudinary setup
│   │   ├── models/        # Admin, Product, Order, InventoryTransaction, Customer, SiteSettings
│   │   ├── middleware/     # auth, validation, rate limiting, error handling, uploads
│   │   ├── controllers/    # route handlers (business logic)
│   │   ├── routes/         # public + admin Express routers
│   │   ├── validators/     # Zod schemas
│   │   ├── utils/          # jwt, cookies, slugify, order numbers
│   │   └── seed/           # database seed script
│   ├── tests/               # Jest + Supertest test suite
│   ├── public/seed-images/  # sample candle photos used by the seed script
│   ├── .env.example
│   ├── render.yaml
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── admin/          # admin dashboard pages
│   │   ├── pages/          # customer-facing pages
│   │   ├── components/     # shared UI
│   │   ├── context/        # Cart, Settings, Toast, AdminAuth
│   │   ├── api/             # typed API client functions
│   │   └── types/           # shared TypeScript types
│   ├── scripts/generate-seo-files.mjs  # builds sitemap.xml/robots.txt at deploy time
│   ├── .env.example
│   ├── vercel.json
│   └── package.json
└── README.md
```

---

## 2. Running Locally

### Prerequisites
- Node.js 18+ and npm
- A MongoDB Atlas cluster (see section 3) — or any MongoDB 6+ instance
- A Cloudinary account (see section 4) — optional for browsing, required for uploading product images

### Backend

```bash
cd backend
cp .env.example .env
# edit .env with your real MongoDB URI, JWT secret, Cloudinary keys, etc.
npm install
npm run seed     # creates the 2 authorized admin accounts + sample products + site settings
npm run dev      # starts the API on http://localhost:5000
```

### Frontend

```bash
cd frontend
cp .env.example .env
# VITE_API_URL=http://localhost:5000/api is the default — fine for local dev
npm install
npm run dev      # starts the storefront on http://localhost:5173
```

Visit `http://localhost:5173` for the storefront and `http://localhost:5173/admin/login`
for the admin dashboard.

### Running Tests

```bash
cd backend
npm test
```

The suite covers: admin login/lockout/authorization, product CRUD and
authorization, inventory adjustments (including rejecting over-reduction),
order creation with server-side price/stock validation, concurrent-order
oversell prevention, order cancellation with exactly-once stock restoration,
and all Zod validation schemas. See **Testing Results** (section 9) for what
was actually run and verified in this environment.

---

## 3. MongoDB Atlas Setup

1. Create a free account at [mongodb.com/cloud/atlas](https://www.mongodb.com/cloud/atlas).
2. Create a new **Project**, then a free **M0 Cluster**.
3. Under **Database Access**, create a database user with a strong password.
4. Under **Network Access**, add `0.0.0.0/0` (allow access from anywhere) —
   or, for tighter security, add Render's outbound IPs once your backend is deployed.
5. Click **Connect** → **Drivers** → copy the connection string. It looks like:
   ```
   mongodb+srv://<username>:<password>@<cluster>.mongodb.net/?retryWrites=true&w=majority
   ```
6. Add a database name before the `?`, e.g. `.../sl-handmade-candles?retryWrites=...`
7. Paste this as `MONGODB_URI` in `backend/.env`.

---

## 4. Cloudinary Setup

1. Create a free account at [cloudinary.com](https://cloudinary.com).
2. From your Dashboard home page, copy:
   - **Cloud Name** → `CLOUDINARY_CLOUD_NAME`
   - **API Key** → `CLOUDINARY_API_KEY`
   - **API Secret** → `CLOUDINARY_API_SECRET`
3. Paste these into `backend/.env`.

Without these set, the backend will still run, but image uploads from the
admin dashboard will fail with a clear error message (never a fake success).
The seed script will fall back to serving the sample candle photos directly
from the backend instead of Cloudinary if these are missing.

---

## 5. Required Environment Variables

### Backend (`backend/.env`)

| Variable | Description |
|---|---|
| `NODE_ENV` | `development` or `production` |
| `PORT` | Port the API listens on (default `5000`) |
| `CLIENT_URL` | Deployed frontend URL (for CORS) |
| `BACKEND_PUBLIC_URL` | This backend's own public URL |
| `MONGODB_URI` | MongoDB Atlas connection string |
| `JWT_SECRET` | Long random string — generate with the command in `.env.example` |
| `JWT_EXPIRES_IN` | e.g. `7d` |
| `COOKIE_NAME` | e.g. `sl_session` |
| `ADMIN_EMAILS` | Comma-separated list of authorized admin emails |
| `INITIAL_ADMIN_PASSWORD` | One-time password used only by the seed script |
| `CLOUDINARY_CLOUD_NAME` / `CLOUDINARY_API_KEY` / `CLOUDINARY_API_SECRET` | Cloudinary credentials |
| `DEFAULT_CURRENCY` | `INR` |
| `DEFAULT_SHIPPING_CHARGE` | e.g. `49` |
| `DEFAULT_FREE_SHIPPING_THRESHOLD` | e.g. `999` |
| `SITE_URL` | Deployed frontend URL (used by the backend's own `/sitemap.xml`, optional) |

### Frontend (`frontend/.env`)

| Variable | Description |
|---|---|
| `VITE_API_URL` | Backend API base URL, including `/api` |
| `VITE_SITE_URL` | This frontend's own public URL (used to generate `sitemap.xml` at build time) |

**Never commit `.env` files.** Both are already covered by `.gitignore`.

---

## 6. Admin Account Setup

Only two email addresses can ever access the admin dashboard, enforced on
every single admin API request server-side (never trusted from the
frontend):

```
deepak1006.dev@gmail.com
sangeethadeepak05@gmail.com
```

These are set via the `ADMIN_EMAILS` environment variable — not hardcoded
anywhere in source. To create the initial accounts:

1. Set `ADMIN_EMAILS` and `INITIAL_ADMIN_PASSWORD` in `backend/.env` (or your
   hosting provider's environment variables).
2. Run `npm run seed` from the `backend/` folder. This creates one Admin
   document per authorized email, with the initial password hashed via
   bcrypt, and `mustChangePassword: true`.
3. Log in to `/admin/login` with one of the authorized emails and the
   initial password.
4. The dashboard will force a password change before allowing any other
   admin action. Each admin then has their own independent credentials
   going forward — changing one admin's password never affects the other.
5. Rotate `INITIAL_ADMIN_PASSWORD` or remove it from your environment after
   both admins have logged in and changed their passwords, since it's only
   used by the seed script.

Login is additionally protected against brute-forcing: 5 failed attempts
locks that specific account for 15 minutes, on top of a request-rate limit
on the login endpoint itself.

---

## 7. Deployment

### Backend → Render

1. Push this repo to GitHub.
2. In Render, create a **New Web Service**, pointing at the `backend/` folder
   (root directory: `backend`).
3. Render will detect `render.yaml` for build/start commands and the health
   check path. Build command: `npm install`. Start command: `npm start`.
4. In the **Environment** tab, add every variable listed in section 5
   (never commit these — `render.yaml` intentionally leaves the secret
   values out).
5. Deploy. Note your service URL, e.g. `https://sl-candles.onrender.com`.
6. Once deployed, open the Render **Shell** tab (or run once locally against
   the Atlas URI) and run `npm run seed` to create the admin accounts and
   sample products.

### Frontend → Vercel

1. In Vercel, **Import Project** from the same GitHub repo, with root
   directory `frontend`.
2. Framework preset: Vite. Vercel will read `vercel.json` for the SPA
   and API proxy rewrite rules.
3. Add environment variables:
   - `VITE_API_URL` = `/api`
   - `VITE_SITE_URL` = your Vercel production URL (e.g. `https://slcandles.vercel.app`)
4. Deploy. Then go back to Render and set `CLIENT_URL` (and optionally
   `SITE_URL`) to `https://slcandles.vercel.app`, and redeploy the backend so CORS and
   cookies are configured for your real domain.

### HTTPS, Cookies & CORS in Production

- Both Render and Vercel serve over HTTPS by default.
- The backend's auth cookie is set with `secure: true` and
  `sameSite: 'none'` whenever `NODE_ENV=production`, while still being
  `httpOnly` (inaccessible to JavaScript) and never sent over plain HTTP.
- Vercel proxies `/api/*` to Render, so browser requests and the session
  cookie remain on the Vercel origin. This avoids third-party-cookie
  restrictions in browsers.
- CORS is locked to exactly `CLIENT_URL` with `credentials: true` — not a
  wildcard — so only your deployed frontend can make authenticated requests.

---

## 8. Feature Summary

**Customer site:** homepage (hero, featured/best-sellers/new-arrivals,
about, testimonials, Instagram, newsletter), shop page (search, category +
price filters, sorting, pagination), product detail (multi-image gallery,
fragrance/wax/size/stock, quantity selector, related products), cart
(persisted in localStorage, stock-capped quantities), checkout (COD +
configurable manual payment — no fake online payment success), order
confirmation, and order tracking by order ID + phone number.

**Admin dashboard:** overview (revenue, order counts, low/out-of-stock
counts, 30-day sales chart, recent orders), product management (create,
edit, multi-image upload/delete via Cloudinary, feature/best-seller/new
flags, availability toggle, delete), inventory management (stock
add/reduce with atomic, oversell-proof updates, full audit history),
order management (search, filter by status/date, full customer + item
detail, status updates with timestamped history, cancellation with
exactly-once stock restoration), and settings (change password, view
profile, business contact info, shipping charges, free-shipping threshold,
payment method toggles).

**Security:** JWT in HTTP-only, secure, `sameSite` cookies; bcrypt password
hashing (12 rounds); server-side admin-email allowlist checked on every
admin request; per-account lockout after repeated failed logins plus a
route-level rate limiter; Zod validation on every input; Mongo query
sanitization; Helmet security headers; prices and stock always
recalculated server-side, never trusted from the client; atomic
`findOneAndUpdate` with a `stock >= quantity` guard to make overselling
impossible even under concurrent checkouts; idempotent stock
deduction/restoration flags so a retried request can never double-deduct
or double-restore inventory.

---

## 9. Testing Results

Automated tests live in `backend/tests/` and use Jest + Supertest, with
`mongodb-memory-server` spinning up an isolated, ephemeral MongoDB instance
per test run (no shared state with your real database).

**What was verified in this build environment:**

- ✅ Every backend source and test file passes a Node.js syntax check.
- ✅ All 11 pure-logic tests pass (`tests/validators.test.js`): Zod schemas
  for orders, products, login and password-change, plus `slugify` and
  order-number generation.
- ✅ A live Supertest smoke run of the full Express app (health check,
  input validation on login/orders, 401 on unauthenticated admin routes,
  404 handler, and graceful 500s — not crashes — when the database is
  unreachable) confirms the whole app wires together correctly end to end.
- ✅ The frontend's TypeScript project compiles with zero errors
  (`tsc -b`), and `vite build` produces a working production bundle.
- ✅ The sitemap/robots generation script runs successfully and degrades
  gracefully when it can't reach a live API.

**What could not be executed in this sandboxed build environment:**

The full `npm test` suite (`auth.test.js`, `orders.test.js`,
`products.test.js` — covering admin login/lockout, product CRUD
authorization, order creation, concurrent-oversell prevention, and
cancellation/stock-restoration idempotency) requires `mongodb-memory-server`
to download a MongoDB binary from `fastdl.mongodb.org`, and this sandbox's
network allowlist blocks that host (only package registries and GitHub are
reachable here). No local `mongod`, Docker daemon, or system MongoDB
package was available as a fallback either.

These tests are fully written and ready to run — they are not placeholders
or stubs. In your own machine, CI runner, or any environment with normal
internet access, simply run:

```bash
cd backend
npm test
```

and `mongodb-memory-server` will download its own MongoDB binary
automatically on first run. Please run this yourself before considering
the backend fully verified for production, and report back if anything
fails — I'd want to fix it before you go live.

**Manual verification recommended before going live:** place a real test
order end-to-end (cart → checkout → confirmation → tracking), confirm an
admin can log in, change their password, add a product with real images,
adjust stock, and move an order through its full status lifecycle
including a cancellation.
