# Ecom-Store

A full-stack e-commerce storefront and admin panel for a small online shop. It includes a React + Vite storefront, an Express + MongoDB API, Stripe Checkout with webhook verification, and an admin back office for products, orders, customers, coupons, and store settings.

## Features

### Storefront

- Product catalog with search, category filters, sorting, and product details
- Guest and signed-in shopping cart with server-side cart sync
- Wishlist stored locally in the browser
- Delivery location selection with area-based shipping costs
- Authoritative checkout quotes, coupon previews, tax and shipping calculation
- Stripe Checkout redirect and a success page that polls payment status
- Supabase Auth email/password accounts with email confirmation, Google sign-in, and password recovery
- Secure HttpOnly application sessions issued only after the backend verifies the Supabase identity
- Order history, saved addresses (default address handling), and profile management
- Responsive UI with Tailwind CSS, accessible components, and toast notifications

### Admin panel

- Dashboard with revenue, order, inventory, and customer analytics
- Product management with search, pagination, image handling, stock updates, and archive
- Order management with server-enforced status transitions and shipping address editing
- Customer management with order history and admin role controls
- Coupon management and store profile / notification settings
- Lazy-loaded admin routes protected by an admin check

### Backend and operations

- MongoDB/Mongoose data layer with indexes and transactions for multi-document operations
- Stripe webhook verification, idempotent order handling, stock reservation and release
- JWT access tokens (15 minutes) and rotating refresh sessions (7 days) in `HttpOnly` cookies
- Session revocation on password change/reset and admin actions
- Input validation with Joi, suspicious-input detection, sanitization, `helmet`, CORS allowlist, trusted-origin checks, and rate limiting
- Optional Redis response caching with cache invalidation on catalog changes
- Health checks (`/health`, `/api/admin/health/deep`) and optional Sentry error monitoring
- Order lifecycle background jobs with distributed job locks and graceful shutdown
- Structured logging and validation metrics

## Tech stack

- **Frontend:** React 19, Vite 8, React Router 7, Supabase Auth, Tailwind CSS 4, Lucide icons, Leaflet
- **Backend:** Node.js, Express 5, Mongoose 9, MongoDB, Stripe, Nodemailer, Redis (optional)
- **Testing and tooling:** Vitest + Testing Library, Jest + Supertest + `mongodb-memory-server`, ESLint 10, Prettier

## Project structure

```text
.
├── docs/                        # Project guides and operational documentation
├── src/                         # React storefront and admin UI
│   ├── components/              # Shared UI, admin layout/table/dialog components
│   ├── context/                 # Auth-adjacent, cart, location, notifications, wishlist state
│   ├── hooks/                   # useNotification helpers
│   ├── lib/                     # API client, formatting, product/location helpers
│   ├── pages/                   # Route pages (storefront + admin)
│   └── test/                    # Vitest setup
├── server/
│   ├── config/                  # Database and Sentry configuration
│   ├── controllers/             # Route handlers (storefront + admin)
│   ├── data/                    # Seed data, delivery locations
│   ├── lib/                     # Pricing, coupon engine, tokens, mailer, jobs, locks
│   ├── middleware/              # Auth, admin, validation, cache, health, sanitization
│   ├── models/                  # Mongoose schemas
│   ├── routes/                  # Express routers
│   ├── scripts/                 # Seed/admin/maintenance scripts
│   └── __tests__/               # Integration tests (Jest + Supertest)
├── .github/workflows/ci.yml     # CI: lint, format check, tests, build
├── vercel.json                  # SPA rewrites for Vercel
└── vite.config.js               # Vite + Vitest configuration
```

## Getting started

### Prerequisites

- Node.js 20.19+ or 22.12+ (required by Vite 8)
- npm 10+
- MongoDB 7+ (local or Atlas). Production should use a replica set so transactions are available; the API safely falls back to sequential writes on standalone databases.
- A Stripe account for Checkout (test keys are fine for local development)
- Optional: Redis for API caching

### 1. Install dependencies

```bash
npm install
npm --prefix server install
```

### 2. Configure environment variables

```bash
cp .env.example .env
cp server/.env.example server/.env
```

Root `.env`:

| Variable                      | Purpose                                             |
| ----------------------------- | --------------------------------------------------- |
| `VITE_API_URL`                | Backend URL (defaults to `http://localhost:5000`)   |
| `VITE_STRIPE_PUBLISHABLE_KEY` | Stripe publishable key (if used by the client)      |
| `VITE_SUPABASE_URL`           | Supabase project URL                                |
| `VITE_SUPABASE_ANON_KEY`      | Supabase public/anon key (never a service-role key) |

Server `server/.env`:

| Variable                                                                       | Required             | Purpose                                                  |
| ------------------------------------------------------------------------------ | -------------------- | -------------------------------------------------------- |
| `MONGO_URI`                                                                    | Production           | MongoDB connection string                                |
| `JWT_SECRET`                                                                   | Yes                  | Secret for signing access/refresh tokens                 |
| `STRIPE_SECRET_KEY`                                                            | Yes                  | Stripe secret key                                        |
| `STRIPE_WEBHOOK_SECRET`                                                        | Production           | Stripe webhook signing secret                            |
| `CLIENT_URL`                                                                   | Production           | Frontend URL used for Stripe redirects                   |
| `CORS_ORIGIN`                                                                  | Production           | Comma-separated allowed frontend origins                 |
| `SUPABASE_URL`, `SUPABASE_ANON_KEY`                                            | Required to use auth | Supabase Auth project URL and public/anon key            |
| `TAX_RATE`                                                                     | No                   | Tax rate as a decimal (`0.08` = 8%)                      |
| `CHECKOUT_RESERVATION_MINUTES`                                                 | No                   | Pending order stock reservation window (30–1440 minutes) |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS`, `MAIL_FROM` | No                   | SMTP for order emails                                    |
| `REDIS_URL`                                                                    | No                   | Enables Redis response caching when set                  |
| `SENTRY_DSN`, `APP_VERSION`                                                    | No                   | Error monitoring and release tracking                    |
| `PORT`                                                                         | No                   | API port (defaults to `5000`)                            |
| `NODE_ENV`                                                                     | No                   | `production` enables production security settings        |
| `LOG_VALIDATION_SUCCESS`, `LOG_VALIDATION_METRICS`                             | No                   | Verbose validation logging flags                         |

### Supabase Auth setup

In the Supabase dashboard, enable email confirmations, require passwords of at least 8 characters, configure a production SMTP provider and email templates, and allow the exact storefront callback URLs (for example `/auth/callback` and `/reset-password`). Configure Google as an Auth provider in Supabase if Google sign-in is enabled. Set the matching `VITE_SUPABASE_*` variables in the frontend build environment and `SUPABASE_URL` / `SUPABASE_ANON_KEY` in the API environment. The API key is the public/anon key; never put a service-role key in the frontend or these variables.

Existing MongoDB users are linked to a Supabase identity only after Supabase confirms that identity's email. Their MongoDB profile, orders, and admin role are retained; they must establish their password through Supabase before using email/password sign-in.

See [server/.env.example](server/.env.example) for the full annotated list.

### 3. Seed data and create an admin (optional)

```bash
npm run seed:products

node server/scripts/createAdminUser.js \
  --email admin@example.com \
  --name "Store Admin"
```

Create and confirm the same email identity in Supabase Auth so it can be linked to this MongoDB admin profile. To promote an existing user, pass `--promote`. For a cautious migration of unused legacy MongoDB password hashes after a database backup, run `node server/scripts/clearLegacyAuthCredentials.js` to preview and add `--apply` only when ready.

### 4. Run locally

```bash
# Terminal 1: API on http://localhost:5000
npm run start:server

# Terminal 2: Vite dev server
npm run dev
```

Or run both with `npm start`. For API auto-reload use `npm --prefix server run dev`.

### Stripe webhooks locally

Forward Stripe events to the API with the Stripe CLI:

```bash
stripe listen --forward-to localhost:5000/api/webhook
```

Put the printed signing secret in `server/.env` as `STRIPE_WEBHOOK_SECRET`.

## Scripts

| Command                                   | Description                             |
| ----------------------------------------- | --------------------------------------- |
| `npm run dev`                             | Start the Vite dev server               |
| `npm run start:server`                    | Start the Express API                   |
| `npm start`                               | Start API and client together           |
| `npm run build`                           | Production client build into `dist/`    |
| `npm run preview`                         | Preview the production build            |
| `npm run lint`                            | Run ESLint across client and server     |
| `npm run format`                          | Format the repository with Prettier     |
| `npm run format:check`                    | Verify formatting                       |
| `npm test`                                | Run frontend Vitest suite               |
| `npm --prefix server test`                | Run backend Jest integration tests      |
| `npm run seed:products`                   | Seed products into MongoDB              |
| `npm --prefix server run optimize:images` | Generate responsive WebP product images |

## API overview

Base URL: `/api`

- **Auth:** `POST /auth/register`, `POST /auth/login`, `POST /auth/google`, `POST /auth/refresh`, `DELETE /auth/refresh`, `GET /auth/me`, `PUT /auth/profile`, `PUT /auth/password`, `POST /auth/forgot-password`, `POST /auth/reset-password`
- **Catalog:** `GET /products`, `GET /products/categories`, `GET /products/:id`, `GET /locations`, `GET /coupons`, `GET /coupons/:code`, `POST /coupons/preview`
- **Cart (auth):** `GET /cart`, `PUT /cart`, `POST /cart/merge`, `DELETE /cart`
- **Checkout:** `POST /checkout/quote` (public), `POST /checkout/session` (auth), `GET /checkout/session/:sessionId` (auth, owner only)
- **Orders (auth):** `GET /orders`, `GET /orders/:id`
- **Addresses (auth):** `GET /addresses`, `POST /addresses`, `PUT /addresses/:id`, `DELETE /addresses/:id`
- **Webhook:** `POST /webhook` (Stripe raw body + signature verification)
- **Admin:** `/api/admin/products`, `/api/admin/orders`, `/api/admin/users`, `/api/admin/coupons`, `/api/admin/dashboard`, `/api/admin/settings`
- **Health and ops:** `GET /health`, `GET /api/admin/health/deep`, `GET /api/admin/metrics/validation`

Authentication uses `HttpOnly` cookies. The access token expires after 15 minutes; the refresh token is scoped to `/api/auth/refresh` and rotates on every refresh. Passwords and admin actions revoke sessions server-side.

## Testing

```bash
# Frontend unit tests (Vitest + Testing Library)
npm test

# Backend integration tests (Jest + Supertest + mongodb-memory-server)
npm --prefix server test

# Lint, format check, production build
npm run lint
npm run format:check
npm run build
```

Backend tests start an in-memory MongoDB replica set. The first run downloads the MongoDB `7.0.24` binary; later runs reuse the cache. Set `MONGOMS_SYSTEM_BINARY` to point at an existing `mongod` binary, or `MONGOMS_VERSION` to use another version.

## Deployment

The frontend is configured for Vercel (`vercel.json` adds SPA rewrites) and the backend for any Node host such as Render. See [deploy.md](docs/deploy.md) for environment variables, build commands, and post-deploy checks.

## Documentation

- [deploy.md](docs/deploy.md) — deployment checklist and troubleshooting
- [admin-panel.md](docs/admin-panel.md) — admin panel features and API reference
- [error-monitoring.md](docs/error-monitoring.md) — Sentry and health check monitoring
- [performance.md](docs/performance.md) — caching, image optimization, and background jobs
- [transaction-implementation.md](docs/transaction-implementation.md) and [transaction-quick-reference.md](docs/transaction-quick-reference.md) — MongoDB transactions
- [validation-logging.md](docs/validation-logging.md) — validation logs, suspicious-input detection, and metrics
- [notification-system.md](docs/notification-system.md) — toast notification system
