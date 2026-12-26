# Deployment Guide — Backend on Render, Frontend on Vercel

This guide covers deploying the Express API to Render and the React/Vite client to Vercel.

## 1. Prepare the repository

- Push the repository to GitHub (or another Git provider).
- Confirm the following files are committed:
  - `vercel.json` (SPA rewrites and build settings for Vercel)
  - `.env.example` (client variables)
  - `server/.env.example` (server variables)
- Never commit `.env` or `server/.env`.

## 2. Backend (Render)

1. Create a new **Web Service** in Render and connect the repository.
2. Set **Root Directory** to `server`.
3. Build command: `npm ci` (or leave blank and use `npm install`).
4. Start command: `npm start`.
5. Health check path: `/health`.
6. Set environment variables:

| Variable                                                                       | Required | Notes                                                     |
| ------------------------------------------------------------------------------ | -------- | --------------------------------------------------------- |
| `NODE_ENV`                                                                     | Yes      | `production`                                              |
| `MONGO_URI`                                                                    | Yes      | MongoDB Atlas connection string (replica set recommended) |
| `JWT_SECRET`                                                                   | Yes      | Long random secret                                        |
| `STRIPE_SECRET_KEY`                                                            | Yes      | Stripe live/test secret key                               |
| `STRIPE_WEBHOOK_SECRET`                                                        | Yes      | Signing secret for the Render webhook endpoint            |
| `CLIENT_URL`                                                                   | Yes      | Vercel frontend URL, e.g. `https://your-app.vercel.app`   |
| `CORS_ORIGIN`                                                                  | Yes      | Comma-separated allowed origins (include the Vercel URL)  |
| `SUPABASE_URL`, `SUPABASE_ANON_KEY`                                            | Yes      | Supabase project URL and public/anon key                  |
| `TAX_RATE`                                                                     | No       | Decimal rate, e.g. `0.08`                                 |
| `CHECKOUT_RESERVATION_MINUTES`                                                 | No       | 30–1440; defaults to `30`                                 |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS`, `MAIL_FROM` | No       | Order emails; skipped if SMTP is not configured           |
| `REDIS_URL`                                                                    | No       | Enables Redis API caching when set                        |
| `SENTRY_DSN`, `APP_VERSION`                                                    | No       | Error monitoring and release tracking                     |
| `PORT`                                                                         | No       | Render injects `PORT` automatically                       |

Notes:

- Production startup requires `MONGO_URI`, `STRIPE_WEBHOOK_SECRET`, `CORS_ORIGIN`, `CLIENT_URL`, `SUPABASE_URL`, and `SUPABASE_ANON_KEY` in addition to `JWT_SECRET` and `STRIPE_SECRET_KEY`.
- In Supabase Auth, enable email confirmations, configure SMTP and email templates, allow the storefront's exact `/auth/callback` and `/reset-password` URLs, and configure Google as a provider if needed. Set the same project URL and public/anon key in the frontend and API environments. Never use a service-role key for these variables.
- Render provides an HTTPS URL such as `https://your-service.onrender.com`; use it as `VITE_API_URL` on Vercel.
- Configure a Stripe webhook endpoint pointing to `https://<your-service>.onrender.com/api/webhook` and subscribe to `checkout.session.completed` and `checkout.session.expired`.

## 3. Frontend (Vercel)

1. Import the repository in Vercel.
2. Project settings:
   - Framework Preset: **Vite**
   - Root Directory: repository root
   - Build Command: `npm run build`
   - Output Directory: `dist`
3. Environment variables:

| Variable                 | Value                                        |
| ------------------------ | -------------------------------------------- |
| `VITE_API_URL`           | `https://<your-render-service>.onrender.com` |
| `VITE_SUPABASE_URL`      | Supabase project URL                         |
| `VITE_SUPABASE_ANON_KEY` | Supabase public/anon key                     |

4. Deploy. `vercel.json` supplies the SPA rewrite so client-side routes such as `/orders` and `/admin` resolve to `index.html`.

In the Supabase dashboard, enable email confirmations, configure SMTP and email templates, allow the exact Vercel callback URLs, and set up Google under Auth providers if Google sign-in is needed. Never use a service-role key in the frontend.

## 4. Post-deploy checks

- Backend health: `GET https://<your-render-service>.onrender.com/health` should return `200` with `{ "status": "healthy", "checks": { ... } }`.
- Deep health (admin session required): `GET /api/admin/health/deep`.
- Open the frontend and verify the catalog loads, signup requires email confirmation, confirmed login works, and checkout completes with the Stripe test card.
- In browser DevTools, confirm API requests target the Render URL and auth cookies are set with `Secure` and `SameSite=None` (production).
- If cookies are not being stored:
  - Serve the frontend over HTTPS.
  - Ensure `CORS_ORIGIN` includes the exact frontend origin (no trailing slash).
  - Confirm the API is running with `NODE_ENV=production` so cookies use `secure` and `sameSite: "none"`.

## 5. Troubleshooting

- **CORS errors:** confirm `CORS_ORIGIN` contains the calling origin.
- **Stripe redirect goes to the wrong place:** confirm `CLIENT_URL` points to the Vercel URL.
- **Webhook returns 400/500:** confirm `STRIPE_WEBHOOK_SECRET` matches the Stripe endpoint secret and the raw-body `/api/webhook` route is reached.
- **Login loop after token expiry:** confirm the frontend uses `credentials: "include"` (already handled by `src/lib/api.js`) and the refresh cookie path `/api/auth/refresh` is allowed by CORS.
- **Local development:** leave `VITE_API_URL` unset or set it to `http://localhost:5000`.

## 6. Useful commands

```bash
# API (hot reload)
npm --prefix server run dev

# Client
npm run dev

# Production build
npm run build

# Checks
npm run lint
npm run format:check
npm test
npm --prefix server test
```

## 7. Deployment-related files

- `vercel.json` — Vite build settings and SPA rewrite.
- `src/lib/api.js` — API base URL from `VITE_API_URL` and automatic refresh on 401.
- `server/index.js` — CORS, cookie/security settings, health checks, graceful shutdown.
- `server/lib/authTokens.js` — cookie configuration (`HttpOnly`, `Secure`, `SameSite=None` in production).
- `server/config/db.js` — MongoDB connection handling for production and serverless environments.
