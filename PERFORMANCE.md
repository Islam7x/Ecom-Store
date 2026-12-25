# Performance and Scalability Guide

This document summarizes the performance features implemented in the project and
how to configure them in production.

## 1. Optional Redis API Response Caching

Redis caching is optional. When `REDIS_URL` is not set, the API skips caching
and queries MongoDB directly without errors.

### Setup

```bash
# Local development
docker run -d -p 6379:6379 redis:alpine

# server/.env
REDIS_URL=redis://localhost:6379
```

On Render, add a Redis instance and copy its connection URL into the service's
`REDIS_URL` environment variable.

### Cached endpoints and TTLs

| Endpoint                       | TTL        |
| ------------------------------ | ---------- |
| `GET /api/products`            | 5 minutes  |
| `GET /api/products/:id`        | 10 minutes |
| `GET /api/products/categories` | 1 hour     |
| `GET /api/locations`           | 1 hour     |

`GET /api/products` cache keys include the query parameters, so different
filters and pages are cached independently.

### How it works

- The cache middleware serves cached JSON with `X-Cache: HIT` and stores
  successful responses with `X-Cache: MISS`.
- Redis errors are logged and treated as cache misses; requests still succeed.
- Catalog mutations invalidate `products:*` keys, and checkout stock reservations
  invalidate product caches.
- Invalidation uses Redis `SCAN` rather than the blocking `KEYS` command.
- `closeRedis()` shuts the client down during graceful server shutdown.

To cache another endpoint:

```javascript
const { cacheMiddleware } = require("../middleware/cache");

router.get(
  "/endpoint",
  cacheMiddleware("unique-cache-key", 300),
  controller.method,
);
```

## 2. Image Optimization

`server/lib/imageOptimizer.js` uses `sharp` to generate responsive WebP images:

- **thumbnail** (200×200) — list cards
- **card** (400×400) — product cards
- **hero** (1200×600) — hero/banner sections
- **full** (1920×1080) — full-screen displays

Generate optimized assets from `server/public/images`:

```bash
npm install --prefix server
npm --prefix server run optimize:images
```

Output is written to `server/public/images/optimized/` as
`<name>-<preset>.webp`. The module also exports `getResponsiveImageMetadata(name, baseUrl)`
and `generateSrcSet(name, baseUrl)` for building `srcset` values if your product
images are served from the optimized directory or a CDN.

## 3. Production Build and Code Splitting

`vite.config.js` configures:

- Lazy-loaded admin pages (`AdminDashboard`, `AdminProducts`, `AdminOrders`,
  `AdminUsers`, `AdminSettings`) so admin code is not included in the initial
  storefront bundle.
- Manual vendor chunks for React/React DOM/React Router and a separate chunk for
  shared client dependencies.
- CSS code splitting and a 4 KB asset inline limit.
- `base: process.env.VITE_CDN_URL || "/"` for optional CDN-hosted assets.

```bash
npm run build
npm run preview
```

The preview server sends cache headers for built assets:

```text
Cache-Control: public, max-age=3600
X-Content-Type-Options: nosniff
```

Vercel serves `dist/` from its CDN automatically; `vercel.json` supplies the
SPA rewrite for client-side routes.

## 4. Database Indexes

Indexes are declared on hot-path collections:

**Product** (`server/models/Product.js`)

- `category`
- `name` (text index)
- `stock`
- `isActive + stock`
- `createdAt`
- `stock + category`
- `price + stock`

**User** (`server/models/User.js`)

- `email` (unique)
- `googleId`
- `isAdmin`

**Coupon** (`server/models/Coupon.js`)

- `isActive + endsAt`

Additional indexes exist on orders, carts, addresses, sessions, and job locks.
Inspect them with:

```javascript
db.products.getIndexes();
db.users.getIndexes();
```

## 5. Background Reservation Sweep

Pending checkout orders reserve stock until the reservation window expires
(`CHECKOUT_RESERVATION_MINUTES`, default 30 minutes). A background job runs once
per minute, acquires a distributed lock (`server/lib/jobLock.js`), and releases
expired reservations through `cancelPendingOrder`. This guarantees stock is
returned even if a Stripe expiry webhook is missed, without releasing inventory
twice.

## Production Checklist

- [ ] Optionally provision Redis and set `REDIS_URL`
- [ ] Verify product catalog responses include `X-Cache` headers when Redis is enabled
- [ ] Run `npm --prefix server run optimize:images` if serving optimized local images
- [ ] Upload optimized assets to your CDN and set `VITE_CDN_URL`
- [ ] Run `npm run build` and verify bundle sizes and lazy admin chunks
- [ ] Confirm MongoDB indexes exist in production
- [ ] Monitor slow queries and cache hit rates

## Troubleshooting

### Redis not connecting

Check server logs for `Failed to connect to Redis; caching disabled` or
`Redis error`. Verify `REDIS_URL` and network access. Caching is optional, so
the API continues serving requests without Redis.

### Images not optimized

Confirm `sharp` installed (`npm install --prefix server`) and that source images
exist in `server/public/images` before running `npm --prefix server run optimize:images`.

### CDN assets not loading

1. Confirm `VITE_CDN_URL` matches the CDN origin and build with it set.
2. Confirm the CDN allows requests from the frontend origin.
3. Confirm the files were uploaded from `dist/`.

## Resources

- [Redis Documentation](https://redis.io/docs/)
- [Sharp Image Processing](https://sharp.pixelplumbing.com/)
- [Vite Build Guide](https://vite.dev/guide/build.html)
- [MongoDB Indexes](https://www.mongodb.com/docs/manual/indexes/)
