process.env.JWT_SECRET = "testsecretkey";
process.env.MONGO_URI = "mongodb://localhost:27017/test";
process.env.STRIPE_SECRET_KEY = "sk_test_key";

jest.mock("../lib/supabaseAuth", () => ({
  getSupabaseUser: jest.fn(),
}));

const request = require("supertest");
const app = require("../index");
const db = require("./setup");
const User = require("../models/User");
const AuthSession = require("../models/AuthSession");
const { getSupabaseUser } = require("../lib/supabaseAuth");

beforeAll(async () => await db.connect());
afterEach(async () => {
  await db.clear();
  getSupabaseUser.mockReset();
});
afterAll(async () => await db.close());

const verifiedIdentity = (email, overrides = {}) => ({
  id: `supabase-${email}`,
  email,
  emailVerifiedAt: new Date(),
  providers: ["email"],
  name: "John Doe",
  picture: "",
  ...overrides,
});

const exchangeSession = (email, options = {}) => {
  getSupabaseUser.mockResolvedValueOnce(verifiedIdentity(email));
  return request(app)
    .post("/api/auth/session")
    .send({ accessToken: "test-supabase-access-token", ...options });
};

const findCookie = (response, name) =>
  response.headers["set-cookie"]
    .find((cookie) => cookie.startsWith(`${name}=`))
    .split(";")[0];

describe("Supabase-backed auth sessions", () => {
  test("exchanges a confirmed Supabase identity for HttpOnly app cookies", async () => {
    const response = await exchangeSession("john@example.com").expect(200);

    expect(response.body).toMatchObject({
      email: "john@example.com",
      name: "John Doe",
      emailVerified: true,
      hasPassword: true,
    });
    expect(response.body).not.toHaveProperty("password");
    expect(
      response.headers["set-cookie"].some(
        (cookie) =>
          cookie.startsWith("accessToken=") && /httponly/i.test(cookie),
      ),
    ).toBe(true);
    expect(
      response.headers["set-cookie"].some((cookie) =>
        cookie.startsWith("refreshToken="),
      ),
    ).toBe(true);

    const user = await User.findOne({ email: "john@example.com" }).lean();
    expect(user.supabaseUid).toBe("supabase-john@example.com");
    expect(user.emailVerifiedAt).toBeInstanceOf(Date);
  });

  test("does not issue cookies or create a profile for an unverified identity", async () => {
    const error = Object.assign(new Error("Please verify your email"), {
      status: 403,
      code: "email_not_confirmed",
    });
    getSupabaseUser.mockRejectedValueOnce(error);

    await request(app)
      .post("/api/auth/session")
      .send({ accessToken: "test-supabase-access-token" })
      .expect(403);

    expect(await User.countDocuments()).toBe(0);
  });

  test("links a verified Supabase identity to an existing Mongo profile", async () => {
    const legacyUser = await User.create({
      name: "Legacy Customer",
      email: "legacy@example.com",
      password: "legacy-password1",
      isAdmin: true,
    });

    const response = await exchangeSession("legacy@example.com").expect(200);
    expect(response.body._id).toBe(legacyUser._id.toString());
    expect(response.body.isAdmin).toBe(true);

    const linkedUser = await User.findById(legacyUser._id)
      .select("+password")
      .lean();
    expect(linkedUser.supabaseUid).toBe("supabase-legacy@example.com");
    expect(linkedUser.password).toBeUndefined();
    expect(await User.countDocuments()).toBe(1);
  });

  test("rejects linking one Supabase identity to a profile already mapped elsewhere", async () => {
    await User.create({
      name: "Existing Customer",
      email: "same@example.com",
      supabaseUid: "another-supabase-user",
      emailVerifiedAt: new Date(),
    });

    getSupabaseUser.mockResolvedValueOnce(
      verifiedIdentity("same@example.com", { id: "new-supabase-user" }),
    );
    await request(app)
      .post("/api/auth/session")
      .send({ accessToken: "test-supabase-access-token" })
      .expect(409);
    expect(await User.countDocuments()).toBe(1);
  });

  test("rotates refresh tokens and rejects replay", async () => {
    const login = await exchangeSession("refresh@example.com").expect(200);
    const originalRefresh = findCookie(login, "refreshToken");

    const refreshed = await request(app)
      .post("/api/auth/refresh")
      .set("Cookie", originalRefresh)
      .expect(200);
    const rotatedRefresh = findCookie(refreshed, "refreshToken");
    expect(rotatedRefresh).not.toBe(originalRefresh);

    await request(app)
      .post("/api/auth/refresh")
      .set("Cookie", originalRefresh)
      .expect(401);

    await request(app)
      .get("/api/auth/me")
      .set("Cookie", findCookie(refreshed, "accessToken"))
      .expect(200);
  });

  test("revokes existing app sessions after a Supabase password change", async () => {
    const user = await User.create({
      name: "Password Customer",
      email: "password@example.com",
      supabaseUid: "supabase-password@example.com",
      emailVerifiedAt: new Date(),
      authProviders: ["email"],
    });
    const oldSession = await exchangeSession("password@example.com").expect(
      200,
    );
    await exchangeSession("password@example.com").expect(200);

    const newSession = await exchangeSession("password@example.com", {
      invalidateExistingSessions: true,
    }).expect(200);

    expect(await AuthSession.countDocuments({ user: user._id })).toBe(1);
    await request(app)
      .post("/api/auth/refresh")
      .set("Cookie", findCookie(oldSession, "refreshToken"))
      .expect(401);
    await request(app)
      .get("/api/auth/me")
      .set("Cookie", findCookie(oldSession, "accessToken"))
      .expect(401);
    await request(app)
      .get("/api/auth/me")
      .set("Cookie", findCookie(newSession, "accessToken"))
      .expect(200);
  });

  test("rejects old custom credential endpoints so they cannot bypass confirmation", async () => {
    await request(app)
      .post("/api/auth/register")
      .send({
        name: "Unverified",
        email: "unverified@example.com",
        password: "password123",
      })
      .expect(404);
    await request(app)
      .post("/api/auth/login")
      .send({ email: "unverified@example.com", password: "password123" })
      .expect(404);
  });

  test("logout revokes the refresh session and clears cookies", async () => {
    const login = await exchangeSession("logout@example.com").expect(200);
    const refreshCookie = findCookie(login, "refreshToken");

    const response = await request(app)
      .delete("/api/auth/refresh")
      .set("Cookie", refreshCookie)
      .expect(200);
    expect(
      response.headers["set-cookie"].some((cookie) =>
        cookie.startsWith("accessToken=;"),
      ),
    ).toBe(true);
    await request(app)
      .post("/api/auth/refresh")
      .set("Cookie", refreshCookie)
      .expect(401);
  });
});
