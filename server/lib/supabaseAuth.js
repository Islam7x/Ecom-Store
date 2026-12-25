const getSupabaseConfig = () => {
  const rawUrl = process.env.SUPABASE_URL;
  const anonKey = process.env.SUPABASE_ANON_KEY;
  if (!rawUrl || !anonKey) {
    const error = new Error("Supabase authentication is not configured");
    error.status = 503;
    throw error;
  }

  let url;
  try {
    url = new URL(rawUrl);
  } catch {
    const error = new Error("Supabase authentication is not configured");
    error.status = 503;
    throw error;
  }

  const localHost = ["localhost", "127.0.0.1"].includes(url.hostname);
  if (url.protocol !== "https:" && !(url.protocol === "http:" && localHost)) {
    const error = new Error("Supabase authentication is not configured");
    error.status = 503;
    throw error;
  }

  return { url: url.origin, anonKey };
};

const getSupabaseUser = async (accessToken) => {
  const { url, anonKey } = getSupabaseConfig();
  let response;
  try {
    response = await fetch(`${url}/auth/v1/user`, {
      headers: {
        apikey: anonKey,
        Authorization: `Bearer ${accessToken}`,
      },
      signal: AbortSignal.timeout(5000),
    });
  } catch {
    const error = new Error("Could not verify the sign-in right now");
    error.status = 503;
    throw error;
  }

  if (response.status === 401 || response.status === 403) {
    const error = new Error("Supabase session is invalid or expired");
    error.status = 401;
    throw error;
  }
  if (!response.ok) {
    const error = new Error("Could not verify the sign-in right now");
    error.status = 503;
    throw error;
  }

  let user;
  try {
    user = await response.json();
  } catch {
    const error = new Error("Supabase returned an invalid user response");
    error.status = 503;
    throw error;
  }

  if (!user?.id || typeof user.email !== "string") {
    const error = new Error("Supabase session does not include an email");
    error.status = 401;
    throw error;
  }

  const verifiedAt = user.email_confirmed_at || user.confirmed_at;
  if (!verifiedAt) {
    const error = new Error("Please verify your email before signing in");
    error.status = 403;
    error.code = "email_not_confirmed";
    throw error;
  }

  const providers = new Set([
    ...(Array.isArray(user.app_metadata?.providers)
      ? user.app_metadata.providers
      : []),
    ...(Array.isArray(user.identities)
      ? user.identities.map((identity) => identity.provider)
      : []),
  ]);
  if (providers.has("email")) providers.add("email");

  return {
    id: user.id,
    email: user.email.toLowerCase(),
    emailVerifiedAt: new Date(verifiedAt),
    name:
      typeof user.user_metadata?.full_name === "string"
        ? user.user_metadata.full_name
        : typeof user.user_metadata?.name === "string"
          ? user.user_metadata.name
          : "",
    picture:
      typeof user.user_metadata?.avatar_url === "string"
        ? user.user_metadata.avatar_url
        : typeof user.user_metadata?.picture === "string"
          ? user.user_metadata.picture
          : "",
    providers: [...providers].filter(
      (provider) => provider === "email" || provider === "google",
    ),
  };
};

module.exports = { getSupabaseUser };
