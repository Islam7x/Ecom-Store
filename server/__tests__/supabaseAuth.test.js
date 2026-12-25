const originalEnv = {
  SUPABASE_URL: process.env.SUPABASE_URL,
  SUPABASE_ANON_KEY: process.env.SUPABASE_ANON_KEY,
};
const originalFetch = global.fetch;

process.env.SUPABASE_URL = "https://example.supabase.co";
process.env.SUPABASE_ANON_KEY = "test-public-key";
const { getSupabaseUser } = require("../lib/supabaseAuth");

beforeEach(() => {
  process.env.SUPABASE_URL = "https://example.supabase.co";
  process.env.SUPABASE_ANON_KEY = "test-public-key";
});

afterEach(() => {
  jest.restoreAllMocks();
  global.fetch = originalFetch;
  if (originalEnv.SUPABASE_URL === undefined) {
    delete process.env.SUPABASE_URL;
  } else {
    process.env.SUPABASE_URL = originalEnv.SUPABASE_URL;
  }
  if (originalEnv.SUPABASE_ANON_KEY === undefined) {
    delete process.env.SUPABASE_ANON_KEY;
  } else {
    process.env.SUPABASE_ANON_KEY = originalEnv.SUPABASE_ANON_KEY;
  }
});

describe("Supabase identity verification", () => {
  test("fetches the user from Supabase and returns confirmed identity data", async () => {
    const confirmedAt = "2026-01-01T10:00:00.000Z";
    global.fetch = jest.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({
        id: "supabase-user-id",
        email: "Alice@Example.com",
        email_confirmed_at: confirmedAt,
        user_metadata: {
          full_name: "Alice",
          avatar_url: "https://img.example/a.png",
        },
        app_metadata: { providers: ["email", "google"] },
      }),
    });

    await expect(
      getSupabaseUser("supabase-access-token"),
    ).resolves.toMatchObject({
      id: "supabase-user-id",
      email: "alice@example.com",
      emailVerifiedAt: new Date(confirmedAt),
      name: "Alice",
      picture: "https://img.example/a.png",
      providers: ["email", "google"],
    });
    expect(global.fetch).toHaveBeenCalledWith(
      "https://example.supabase.co/auth/v1/user",
      expect.objectContaining({
        headers: {
          apikey: "test-public-key",
          Authorization: "Bearer supabase-access-token",
        },
      }),
    );
  });

  test("rejects identities whose email has not been confirmed", async () => {
    global.fetch = jest.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({
        id: "unverified-user",
        email: "unverified@example.com",
      }),
    });

    await expect(
      getSupabaseUser("supabase-access-token"),
    ).rejects.toMatchObject({
      status: 403,
      code: "email_not_confirmed",
    });
  });

  test("fails closed when Supabase configuration is missing", async () => {
    delete process.env.SUPABASE_ANON_KEY;
    await expect(
      getSupabaseUser("supabase-access-token"),
    ).rejects.toMatchObject({
      status: 503,
    });
    expect(global.fetch).toBe(originalFetch);
  });

  test("reports Supabase network failures as service unavailable", async () => {
    global.fetch = jest
      .fn()
      .mockRejectedValue(new Error("network unavailable"));

    await expect(
      getSupabaseUser("supabase-access-token"),
    ).rejects.toMatchObject({
      status: 503,
    });
  });
});
