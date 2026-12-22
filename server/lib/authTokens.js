const crypto = require("crypto");
const jwt = require("jsonwebtoken");

const JWT_SECRET = process.env.JWT_SECRET;
if (!JWT_SECRET) {
  console.error("FATAL: JWT_SECRET environment variable is not set.");
  process.exit(1);
}

const ACCESS_COOKIE = "accessToken";
const REFRESH_COOKIE = "refreshToken";
const LEGACY_ACCESS_COOKIE = "token";
const ACCESS_TTL_SECONDS = 15 * 60;
const REFRESH_TTL_SECONDS = 7 * 24 * 60 * 60;
const JWT_ISSUER = "ecom-store-api";
const ACCESS_AUDIENCE = "ecom-store";
const REFRESH_AUDIENCE = "ecom-store-refresh";

const cookieDefaults = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: process.env.NODE_ENV === "production" ? "none" : "lax",
};

const signAccessToken = (user) =>
  jwt.sign(
    { id: user._id, tv: user.tokenVersion || 0, tokenUse: "access" },
    JWT_SECRET,
    {
      algorithm: "HS256",
      audience: ACCESS_AUDIENCE,
      expiresIn: ACCESS_TTL_SECONDS,
      issuer: JWT_ISSUER,
      jwtid: crypto.randomBytes(16).toString("hex"),
    },
  );

const signRefreshToken = (user, sessionId) =>
  jwt.sign(
    {
      id: user._id,
      tv: user.tokenVersion || 0,
      sid: sessionId,
      tokenUse: "refresh",
    },
    JWT_SECRET,
    {
      algorithm: "HS256",
      audience: REFRESH_AUDIENCE,
      expiresIn: REFRESH_TTL_SECONDS,
      issuer: JWT_ISSUER,
      jwtid: crypto.randomBytes(16).toString("hex"),
    },
  );

const hashToken = (token) =>
  crypto.createHash("sha256").update(token).digest("hex");

const setAuthCookies = (res, accessToken, refreshToken) => {
  res.cookie(ACCESS_COOKIE, accessToken, {
    ...cookieDefaults,
    path: "/",
    maxAge: ACCESS_TTL_SECONDS * 1000,
  });
  res.cookie(REFRESH_COOKIE, refreshToken, {
    ...cookieDefaults,
    path: "/api/auth/refresh",
    maxAge: REFRESH_TTL_SECONDS * 1000,
  });
  res.clearCookie(LEGACY_ACCESS_COOKIE, {
    ...cookieDefaults,
    path: "/",
  });
};

const clearAuthCookies = (res) => {
  res.clearCookie(ACCESS_COOKIE, { ...cookieDefaults, path: "/" });
  res.clearCookie(REFRESH_COOKIE, {
    ...cookieDefaults,
    path: "/api/auth/refresh",
  });
  res.clearCookie(LEGACY_ACCESS_COOKIE, {
    ...cookieDefaults,
    path: "/",
  });
};

const verifyAccessToken = (token) => {
  const payload = jwt.verify(token, JWT_SECRET, {
    algorithms: ["HS256"],
    audience: ACCESS_AUDIENCE,
    issuer: JWT_ISSUER,
  });
  if (payload.tokenUse !== "access") {
    throw new jwt.JsonWebTokenError("Wrong token type");
  }
  return payload;
};

const verifyRefreshToken = (token) => {
  const payload = jwt.verify(token, JWT_SECRET, {
    algorithms: ["HS256"],
    audience: REFRESH_AUDIENCE,
    issuer: JWT_ISSUER,
  });
  if (payload.tokenUse !== "refresh" || !payload.sid) {
    throw new jwt.JsonWebTokenError("Wrong token type");
  }
  return payload;
};

module.exports = {
  ACCESS_COOKIE,
  REFRESH_COOKIE,
  ACCESS_TTL_SECONDS,
  REFRESH_TTL_SECONDS,
  signAccessToken,
  signRefreshToken,
  hashToken,
  setAuthCookies,
  clearAuthCookies,
  verifyAccessToken,
  verifyRefreshToken,
};
