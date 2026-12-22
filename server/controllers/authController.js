// server/controllers/authController.js
const crypto = require("crypto");
const bcrypt = require("bcryptjs");
const User = require("../models/User");
const AuthSession = require("../models/AuthSession");
const { verifyGoogleIdToken } = require("../lib/googleIdToken");
const { sendMail } = require("../lib/mailer");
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
const DUMMY_PASSWORD_HASH =
  "$2b$12$5qcCk.GQcswpErP2.kHIQum6AyVxXuXoSyjOsJGO6B.dIAWI0FqnO";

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
  hasPassword: Boolean(user.password),
});

const sendTokenResponse = async (res, user, extra = {}) => {
  const tokens = await createSessionTokens(user);
  setAuthCookies(res, tokens.accessToken, tokens.refreshToken);
  return res.json({
    ...extra,
    ...toPublicUser(user),
  });
};

// ──────────────────────────────────────────────
// POST /api/auth/register
// ──────────────────────────────────────────────
exports.register = async (req, res) => {
  const { name, password } = req.body;
  const email = req.body.email.toLowerCase();

  const existing = await User.findOne({ email });
  if (existing) {
    return res.status(409).json({ message: "Email is already registered" });
  }

  const user = await User.create({ name, email, password });
  await sendTokenResponse(res, user);
};

// ──────────────────────────────────────────────
// POST /api/auth/login
// ──────────────────────────────────────────────
exports.login = async (req, res) => {
  const { password } = req.body;
  const email = req.body.email.toLowerCase();

  const user = await User.findOne({ email }).select("+password +tokenVersion");
  const hash = user?.password || DUMMY_PASSWORD_HASH;
  const isMatch = await bcrypt.compare(password, hash).catch(() => false);

  if (!user || !user.password || !isMatch || user.isActive === false) {
    return res.status(401).json({ message: "Invalid email or password" });
  }

  await sendTokenResponse(res, user);
};

// ──────────────────────────────────────────────
// POST /api/auth/google
// ──────────────────────────────────────────────
exports.googleAuth = async (req, res) => {
  const { googleId, email, name, picture } = await verifyGoogleIdToken(
    req.body.credential,
  );

  let user = await User.findOne({ googleId }).select("+tokenVersion");
  if (user?.isActive === false) {
    return res.status(401).json({ message: "Account is disabled" });
  }
  if (!user) {
    // Check if a user with that email already exists (registered via email)
    user = await User.findOne({ email }).select("+tokenVersion +password");
    if (user) {
      if (user.isActive === false) {
        return res.status(401).json({ message: "Account is disabled" });
      }
      user.googleId = googleId;
      user.picture = picture || user.picture;
      user.name = name || user.name;
      await user.save();
    } else {
      user = await User.create({ googleId, email, name, picture });
    }
  } else {
    user.name = name || user.name;
    user.picture = picture || user.picture;
    await user.save();
  }

  await sendTokenResponse(res, user);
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
  const user = await User.findById(req.user._id).select("+password");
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

  const user = await User.findById(req.user._id).select("+password");
  if (!user) {
    return res.status(404).json({ message: "User not found" });
  }

  if (name) user.name = name;
  if (picture) user.picture = picture;

  await user.save();
  res.json(toPublicUser(user));
};

// ──────────────────────────────────────────────
// PUT /api/auth/password
// ──────────────────────────────────────────────
exports.changePassword = async (req, res) => {
  const { currentPassword, newPassword } = req.body;

  const user = await User.findById(req.user._id).select(
    "+password +tokenVersion",
  );
  if (!user) {
    return res.status(404).json({ message: "User not found" });
  }

  // Google-only users don't have a password
  if (!user.password) {
    return res
      .status(400)
      .json({ message: "Account uses Google login — no password to change" });
  }

  const isMatch = await bcrypt.compare(currentPassword, user.password);
  if (!isMatch) {
    return res.status(401).json({ message: "Current password is incorrect" });
  }

  user.password = newPassword; // pre-save hook will hash it
  user.tokenVersion = (user.tokenVersion || 0) + 1;
  await user.save();
  // Changing the password revokes every other active session.
  await AuthSession.deleteMany({ user: user._id });
  await sendTokenResponse(res, user, {
    message: "Password updated successfully",
  });
};

exports.forgotPassword = async (req, res) => {
  const email = req.body.email.toLowerCase();
  const user = await User.findOne({ email, isActive: { $ne: false } }).select(
    "+passwordResetToken +passwordResetExpires",
  );

  if (user) {
    const rawToken = crypto.randomBytes(32).toString("hex");
    user.passwordResetToken = crypto
      .createHash("sha256")
      .update(rawToken)
      .digest("hex");
    user.passwordResetExpires = new Date(Date.now() + 60 * 60 * 1000);
    await user.save();

    const clientUrl = (
      process.env.CLIENT_URL || "http://localhost:5173"
    ).replace(/\/$/, "");
    const resetUrl = `${clientUrl}/reset-password?token=${rawToken}`;

    let delivery;
    try {
      delivery = await sendMail({
        to: user.email,
        subject: "Reset your password",
        text: `Reset your password using this link (valid for 1 hour): ${resetUrl}`,
        html: `<p>Reset your password using this link (valid for 1 hour):</p><p><a href="${resetUrl}">${resetUrl}</a></p>`,
      });
    } catch (error) {
      logger.error("Password reset email failed", {
        userId: user._id.toString(),
        error: error.message,
      });
    }

    if (!delivery || delivery.skipped) {
      user.passwordResetToken = undefined;
      user.passwordResetExpires = undefined;
      await user.save();
      logger.warn("Password reset email was not delivered", {
        userId: user._id.toString(),
      });
    }
  }

  res.json({
    message:
      "If that email is registered and email delivery is available, a reset link will be sent.",
  });
};

exports.resetPassword = async (req, res) => {
  const hashed = crypto
    .createHash("sha256")
    .update(req.body.token)
    .digest("hex");

  const user = await User.findOne({
    passwordResetToken: hashed,
    passwordResetExpires: { $gt: new Date() },
    isActive: { $ne: false },
  }).select(
    "+password +tokenVersion +passwordResetToken +passwordResetExpires",
  );

  if (!user) {
    return res
      .status(400)
      .json({ message: "Reset link is invalid or expired" });
  }

  user.password = req.body.password;
  user.passwordResetToken = undefined;
  user.passwordResetExpires = undefined;
  user.tokenVersion = (user.tokenVersion || 0) + 1;
  await user.save();
  // A password reset invalidates all existing refresh sessions.
  await AuthSession.deleteMany({ user: user._id });

  await sendTokenResponse(res, user, {
    message: "Password reset successfully",
  });
};
