// server/__tests__/features.test.js
process.env.JWT_SECRET = "testsecretkey";
process.env.MONGO_URI = "mongodb://localhost:27017/test";
process.env.STRIPE_SECRET_KEY = "sk_test_key";
process.env.STRIPE_WEBHOOK_SECRET = "whsec_test_secret";

const crypto = require("crypto");
const request = require("supertest");
const app = require("../index");
const db = require("./setup");
const User = require("../models/User");
const Product = require("../models/Product");
const Order = require("../models/Order");
const Coupon = require("../models/Coupon");
const AuthSession = require("../models/AuthSession");
const StoreSettings = require("../models/Setting");

beforeAll(async () => await db.connect());
afterEach(async () => await db.clear());
afterAll(async () => await db.close());

const login = async (email, password = "password123") =>
  request(app).post("/api/auth/login").send({ email, password });

const authCookies = (res) =>
  res.headers["set-cookie"].map((cookie) => cookie.split(";")[0]);

const findCookie = (res, name) =>
  res.headers["set-cookie"]
    .find((cookie) => cookie.startsWith(`${name}=`))
    .split(";")[0];

const createUser = (overrides = {}) =>
  User.create({
    name: "Test User",
    email: "test@example.com",
    password: "password123",
    ...overrides,
  });

describe("Public catalog and checkout helpers", () => {
  test("GET /api/coupons returns only active, in-window coupons", async () => {
    await Coupon.create([
      {
        code: "SAVE10",
        description: "Save ten",
        type: "fixed",
        value: 10,
        isActive: true,
      },
      {
        code: "EXPIRED",
        type: "fixed",
        value: 5,
        isActive: true,
        endsAt: new Date(Date.now() - 60_000),
      },
      {
        code: "INACTIVE",
        type: "fixed",
        value: 5,
        isActive: false,
      },
    ]);

    const res = await request(app).get("/api/coupons").expect(200);

    expect(res.body.coupons.map((coupon) => coupon.code)).toEqual(["SAVE10"]);
    expect(res.body.coupons[0]).toMatchObject({
      description: "Save ten",
      type: "fixed",
      value: 10,
    });
    expect(res.body.coupons[0]).not.toHaveProperty("redeemedCount");
  });

  test("POST /api/checkout/quote is public and returns authoritative totals", async () => {
    const product = await Product.create({
      name: "Quote Item",
      price: 50,
      stock: 10,
    });
    await Coupon.create({
      code: "FIVE",
      type: "fixed",
      value: 5,
      isActive: true,
    });

    const res = await request(app)
      .post("/api/checkout/quote")
      .send({
        items: [{ id: product._id.toString(), quantity: 1 }],
        couponCode: "five",
        location: { id: "giza", name: "Giza", governorate: "Giza" },
      })
      .expect(200);

    expect(res.body).toMatchObject({
      couponCode: "FIVE",
      subtotal: 50,
      discount: 5,
      shippingCost: 3.99,
      tax: 3.6,
      total: 52.59,
    });
  });

  test("GET /api/checkout/session/:sessionId requires auth and ownership", async () => {
    const owner = await createUser({
      email: "owner@example.com",
    });
    await createUser({ email: "other@example.com" });
    const product = await Product.create({
      name: "Order Item",
      price: 20,
      stock: 4,
    });
    await Order.create({
      user: owner._id,
      stripeSessionId: "cs_paid_session_1234567890",
      items: [
        {
          product: product._id,
          name: product.name,
          price: product.price,
          quantity: 1,
        },
      ],
      subtotal: 20,
      total: 20,
      status: "paid",
    });

    await request(app)
      .get("/api/checkout/session/cs_paid_session_1234567890")
      .expect(401);

    const ownerLogin = await login("owner@example.com");
    const ownerRes = await request(app)
      .get("/api/checkout/session/cs_paid_session_1234567890")
      .set("Cookie", authCookies(ownerLogin))
      .expect(200);
    expect(ownerRes.body).toMatchObject({
      paid: true,
      status: "paid",
      total: 20,
    });

    const otherLogin = await login("other@example.com");
    await request(app)
      .get("/api/checkout/session/cs_paid_session_1234567890")
      .set("Cookie", authCookies(otherLogin))
      .expect(404);

    await request(app)
      .get("/api/checkout/session/not-a-session")
      .set("Cookie", authCookies(ownerLogin))
      .expect(400);
  });
});

describe("Customer account data", () => {
  test("cart supports replace, merge (clamped to stock), read, and clear", async () => {
    await createUser({ email: "cart@example.com" });
    const productA = await Product.create({
      name: "Cart A",
      price: 10,
      stock: 5,
    });
    const productB = await Product.create({
      name: "Cart B",
      price: 15,
      stock: 2,
    });
    const loginRes = await login("cart@example.com");
    const cookies = authCookies(loginRes);

    const empty = await request(app)
      .get("/api/cart")
      .set("Cookie", cookies)
      .expect(200);
    expect(empty.body.items).toEqual([]);

    await request(app)
      .put("/api/cart")
      .set("Cookie", cookies)
      .send({ items: [{ id: productA._id.toString(), quantity: 4 }] })
      .expect(200);

    const merged = await request(app)
      .post("/api/cart/merge")
      .set("Cookie", cookies)
      .send({
        items: [
          { id: productA._id.toString(), quantity: 3 },
          { id: productB._id.toString(), quantity: 5 },
        ],
      })
      .expect(200);

    const quantities = Object.fromEntries(
      merged.body.items.map((item) => [item.name, item.quantity]),
    );
    expect(quantities).toEqual({ "Cart A": 5, "Cart B": 2 });

    const fetched = await request(app)
      .get("/api/cart")
      .set("Cookie", cookies)
      .expect(200);
    expect(fetched.body.items).toHaveLength(2);

    const cleared = await request(app)
      .delete("/api/cart")
      .set("Cookie", cookies)
      .expect(200);
    expect(cleared.body.items).toEqual([]);

    await request(app)
      .put("/api/cart")
      .set("Cookie", cookies)
      .send({ items: [{ id: "not-an-id", quantity: 1 }] })
      .expect(400);
  });

  test("rejects suspicious input in nested request fields", async () => {
    await createUser({ email: "safe@example.com" });
    const loginRes = await login("safe@example.com");

    const res = await request(app)
      .post("/api/addresses")
      .set("Cookie", authCookies(loginRes))
      .send({
        fullName: "Jane Doe",
        mobile: "01000000000",
        street: "<script>alert(1)</script>",
        cityArea: "Maadi",
        governorate: "Cairo",
      })
      .expect(400);

    expect(res.body.message).toBe("Invalid input detected");
  });

  test("addresses can be created, listed, updated, and default reassigned on delete", async () => {
    await createUser({ email: "address@example.com" });
    const loginRes = await login("address@example.com");
    const cookies = authCookies(loginRes);

    const addressPayload = {
      fullName: "Jane Doe",
      mobile: "01000000000",
      street: "1 Main St",
      cityArea: "Maadi",
      governorate: "Cairo",
      addressType: "home",
    };

    const first = await request(app)
      .post("/api/addresses")
      .set("Cookie", cookies)
      .send(addressPayload)
      .expect(201);
    expect(first.body.isDefault).toBe(true);

    const second = await request(app)
      .post("/api/addresses")
      .set("Cookie", cookies)
      .send({ ...addressPayload, street: "2 Second St" })
      .expect(201);
    expect(second.body.isDefault).toBe(false);

    const updated = await request(app)
      .put(`/api/addresses/${second.body._id}`)
      .set("Cookie", cookies)
      .send({ ...addressPayload, street: "2 Updated St" })
      .expect(200);
    expect(updated.body.street).toBe("2 Updated St");

    await request(app)
      .delete(`/api/addresses/${first.body._id}`)
      .set("Cookie", cookies)
      .expect(200);

    const list = await request(app)
      .get("/api/addresses")
      .set("Cookie", cookies)
      .expect(200);
    expect(list.body).toHaveLength(1);
    expect(list.body[0]._id).toBe(second.body._id);
    expect(list.body[0].isDefault).toBe(true);
  });
});

describe("Admin settings and health", () => {
  test("admin can read and update store settings; non-admins are rejected", async () => {
    await createUser({
      email: "admin@example.com",
      isAdmin: true,
    });
    await createUser({ email: "shopper@example.com" });

    const adminLogin = await login("admin@example.com");
    const adminCookies = authCookies(adminLogin);
    const shopperLogin = await login("shopper@example.com");

    await request(app)
      .get("/api/admin/settings")
      .set("Cookie", authCookies(shopperLogin))
      .expect(403);

    const initial = await request(app)
      .get("/api/admin/settings")
      .set("Cookie", adminCookies)
      .expect(200);
    expect(initial.body.settings).toMatchObject({
      storeName: "Ecom Store",
      lowStockThreshold: 10,
      notifications: {
        emailOnNewOrder: true,
        emailOnOrderShipped: true,
        lowStockAlerts: true,
      },
    });
    expect(initial.body.pricing).toHaveProperty("taxRate");
    expect(initial.body.pricing.locations.length).toBeGreaterThan(0);

    const updated = await request(app)
      .put("/api/admin/settings")
      .set("Cookie", adminCookies)
      .send({
        storeName: "Modern Store",
        lowStockThreshold: 4,
        notifications: { emailOnNewOrder: false },
      })
      .expect(200);
    expect(updated.body.settings).toMatchObject({
      storeName: "Modern Store",
      lowStockThreshold: 4,
      notifications: {
        emailOnNewOrder: false,
        emailOnOrderShipped: true,
        lowStockAlerts: true,
      },
    });

    const persisted = await StoreSettings.findOne({ key: "store" }).lean();
    expect(persisted.lowStockThreshold).toBe(4);
    expect(persisted.notifications.emailOnNewOrder).toBe(false);

    await request(app)
      .put("/api/admin/settings")
      .set("Cookie", adminCookies)
      .send({})
      .expect(400);
  });

  test("GET /health treats unconfigured Redis as healthy", async () => {
    const res = await request(app).get("/health");
    expect([200, 503]).toContain(res.status);
    expect(res.body.checks.redis).toMatchObject({
      healthy: true,
      message: "Not configured (optional)",
    });
    expect(res.body.checks.mongodb.healthy).toBe(true);
  });
});

describe("Password changes revoke existing sessions", () => {
  test("PUT /api/auth/password updates the hash, rotates sessions, and invalidates old tokens", async () => {
    const user = await createUser({ email: "change@example.com" });
    const firstLogin = await login("change@example.com");
    await login("change@example.com");
    const oldRefresh = findCookie(firstLogin, "refreshToken");
    const oldAccess = findCookie(firstLogin, "accessToken");
    expect(await AuthSession.countDocuments({ user: user._id })).toBe(2);

    const changeRes = await request(app)
      .put("/api/auth/password")
      .set("Cookie", authCookies(firstLogin))
      .send({
        currentPassword: "password123",
        newPassword: "newpassword456",
      })
      .expect(200);

    expect(changeRes.body.message).toBe("Password updated successfully");
    expect(await AuthSession.countDocuments({ user: user._id })).toBe(1);

    await request(app)
      .post("/api/auth/refresh")
      .set("Cookie", oldRefresh)
      .expect(401);
    await request(app).get("/api/auth/me").set("Cookie", oldAccess).expect(401);
    await request(app)
      .get("/api/auth/me")
      .set("Cookie", findCookie(changeRes, "accessToken"))
      .expect(200);
    await login("change@example.com", "password123").then((res) =>
      expect(res.status).toBe(401),
    );
    await login("change@example.com", "newpassword456").then((res) =>
      expect(res.status).toBe(200),
    );
  });

  test("POST /api/auth/reset-password revokes sessions and consumes the reset token", async () => {
    const user = await createUser({ email: "reset@example.com" });
    const oldLogin = await login("reset@example.com");
    const oldRefresh = findCookie(oldLogin, "refreshToken");

    const rawToken = "a".repeat(64);
    const hashed = crypto.createHash("sha256").update(rawToken).digest("hex");
    await User.findByIdAndUpdate(user._id, {
      passwordResetToken: hashed,
      passwordResetExpires: new Date(Date.now() + 60_000),
    });

    const resetRes = await request(app)
      .post("/api/auth/reset-password")
      .send({ token: rawToken, password: "resetpass789" })
      .expect(200);
    expect(resetRes.body.message).toBe("Password reset successfully");
    expect(await AuthSession.countDocuments({ user: user._id })).toBe(1);

    await request(app)
      .post("/api/auth/refresh")
      .set("Cookie", oldRefresh)
      .expect(401);
    await request(app)
      .post("/api/auth/reset-password")
      .send({ token: rawToken, password: "anotherpass123" })
      .expect(400);
    await login("reset@example.com", "password123").then((res) =>
      expect(res.status).toBe(401),
    );
    const newLogin = await login("reset@example.com", "resetpass789");
    expect(newLogin.status).toBe(200);
  });
});
