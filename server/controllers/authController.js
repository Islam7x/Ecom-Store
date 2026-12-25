// server/controllers/authController.js
const User = require("../models/User");
const AuthSession = require("../models/AuthSession");
const { getSupabaseUser } = require("../lib/supabaseAuth");
const logger = require("../lib/logger");
const {
  REFRESH_COOKIE,
  REFRESH_TTL_SECONDS,
  signAccessToken,
  signRefreshToken,
  hashToken,
  setAuthCookies,
  clearAuthCookies,
  verifyRefreshToken,
} = require("../lib/authTokens");
const createSessionTokens = async (user) => {
  const session = new AuthSession({
    user: user._id,
    expiresAt: new Date(Date.now() + REFRESH_TTL_SECONDS * 1000),
  });
  const accessToken = signAccessToken(user);
  const refreshToken = signRefreshToken(user, session._id);
  session.refreshTokenHash = hashToken(refreshToken);
  await session.save();

  return { accessToken, refreshToken };
};

const toPublicUser = (user) => ({
  _id: user._id,
  email: user.email,
  name: user.name,
  picture: user.picture || "",
  isAdmin: Boolean(user.isAdmin),
  hasPassword: user.authProviders?.includes("email") || false,
  emailVerified: Boolean(user.emailVerifiedAt),
});

const sendTokenResponse = async (res, user, extra = {}) => {
  const tokens = await createSessionTokens(user);
  setAuthCookies(res, tokens.accessToken, tokens.refreshToken);
  return res.json({
    ...extra,
    ...toPublicUser(user),
  });
};

exports.exchangeSupabaseSession = async (req, res) => {
  const identity = await getSupabaseUser(req.body.accessToken);
  const { email, id: supabaseUid } = identity;
  const selectFields =
    "+tokenVersion +password +passwordResetToken +passwordResetExpires";

  let user = await User.findOne({ supabaseUid }).select(selectFields);
  if (!user) {
    user = await User.findOne({ email }).select(selectFields);
  }

  if (user?.isActive === false) {
    return res.status(403).json({ message: "Account is disabled" });
  }
  if (user?.supabaseUid && user.supabaseUid !== supabaseUid) {
    return res
      .status(409)
      .json({ message: "Unable to link this sign-in to the existing account" });
  }

  if (user) {
    const emailOwner = await User.findOne({
      email,
      _id: { $ne: user._id },
    })
      .select("_id")
      .lean();
    if (emailOwner) {
      return res.status(409).json({
        message: "Unable to link this sign-in to the existing account",
      });
    }

    user.supabaseUid = supabaseUid;
    user.email = email;
    user.emailVerifiedAt = identity.emailVerifiedAt;
    user.authProviders = identity.providers;
    user.name = user.name || identity.name || email.split("@")[0];
    user.picture = user.picture || identity.picture;
    user.password = undefined;
    user.passwordResetToken = undefined;
    user.passwordResetExpires = undefined;
  } else {
    user = new User({
      supabaseUid,
      email,
      emailVerifiedAt: identity.emailVerifiedAt,
      authProviders: identity.providers,
      name: identity.name || email.split("@")[0],
      picture: identity.picture,
    });
  }

  if (req.body.invalidateExistingSessions) {
    user.tokenVersion = (user.tokenVersion || 0) + 1;
    await AuthSession.deleteMany({ user: user._id });
  }

  try {
    await user.save();
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        message: "Unable to link this sign-in to the existing account",
      });
    }
    throw error;
  }

  return sendTokenResponse(res, user);
};

// ──────────────────────────────────────────────
// POST /api/auth/refresh
// ──────────────────────────────────────────────
exports.refresh = async (req, res) => {
  const refreshToken = req.cookies[REFRESH_COOKIE];
  if (!refreshToken) {
    return res.status(401).json({ message: "Refresh token not found" });
  }

  let decoded;
  try {
    decoded = verifyRefreshToken(refreshToken);
  } catch {
    return res
      .status(401)
      .json({ message: "Refresh token expired or invalid" });
  }

  const user = await User.findById(decoded.id).select("+tokenVersion");
  if (
    !user ||
    user.isActive === false ||
    !user.emailVerifiedAt ||
    decoded.tv !== (user.tokenVersion || 0)
  ) {
    return res.status(401).json({ message: "Session is no longer valid" });
  }

  const accessToken = signAccessToken(user);
  const nextRefreshToken = signRefreshToken(user, decoded.sid);
  const session = await AuthSession.findOneAndUpdate(
    {
      _id: decoded.sid,
      user: user._id,
      refreshTokenHash: hashToken(refreshToken),
      expiresAt: { $gt: new Date() },
    },
    {
      $set: {
        refreshTokenHash: hashToken(nextRefreshToken),
        expiresAt: new Date(Date.now() + REFRESH_TTL_SECONDS * 1000),
      },
    },
  );

  if (!session) {
    // A valid session id paired with a non-matching token hash means the
    // refresh token was replayed after rotation. Revoke the whole session.
    const existing = await AuthSession.findOne({
      _id: decoded.sid,
      user: user._id,
    })
      .select("_id")
      .lean();
    if (existing) {
      await AuthSession.deleteOne({ _id: decoded.sid, user: user._id });
      logger.warn("Refresh token reuse detected; session revoked", {
        userId: user._id.toString(),
        sessionId: decoded.sid,
      });
    }
    return res
      .status(401)
      .json({ message: "Refresh token has already been used" });
  }

  setAuthCookies(res, accessToken, nextRefreshToken);
  return res.json({ message: "Session refreshed" });
};

// ──────────────────────────────────────────────
// DELETE /api/auth/refresh
// ──────────────────────────────────────────────
exports.logout = async (req, res) => {
  const refreshToken = req.cookies[REFRESH_COOKIE];
  if (refreshToken) {
    try {
      const decoded = verifyRefreshToken(refreshToken);
      await AuthSession.deleteOne({
        _id: decoded.sid,
        user: decoded.id,
        refreshTokenHash: hashToken(refreshToken),
      });
    } catch {
      // A missing, expired, or already-rotated token still gets cleared below.
    }
  }

  clearAuthCookies(res);
  res.json({ message: "Logged out successfully" });
};

// ──────────────────────────────────────────────
// GET /api/auth/me
// ──────────────────────────────────────────────
exports.getMe = async (req, res) => {
  const user = await User.findById(req.user._id);
  if (!user) {
    return res.status(401).json({ message: "User not found" });
  }
  res.json(toPublicUser(user));
};

// ──────────────────────────────────────────────
// PUT /api/auth/profile
// ──────────────────────────────────────────────
exports.updateProfile = async (req, res) => {
  const { name, picture } = req.body;

  const user = await User.findById(req.user._id);
  if (!user) {
    return res.status(404).json({ message: "User not found" });
  }

  if (name) user.name = name;
  if (picture) user.picture = picture;

  await user.save();
  res.json(toPublicUser(user));
};
