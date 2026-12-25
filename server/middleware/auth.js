const User = require("../models/User");
const { ACCESS_COOKIE, verifyAccessToken } = require("../lib/authTokens");

const protect = async (req, res, next) => {
  const token = req.cookies[ACCESS_COOKIE];
  if (!token) {
    return res.status(401).json({ message: "Not authorized, please login" });
  }

  let decoded;
  try {
    decoded = verifyAccessToken(token);
  } catch {
    return res.status(401).json({ message: "Token expired or invalid" });
  }

  const user = await User.findById(decoded.id).select(
    "-password +tokenVersion",
  );
  if (!user) {
    return res.status(401).json({ message: "User not found" });
  }
  if (user.isActive === false) {
    return res.status(401).json({ message: "Account is disabled" });
  }
  if (!user.emailVerifiedAt) {
    return res.status(401).json({ message: "Email verification is required" });
  }
  if (decoded.tv !== (user.tokenVersion || 0)) {
    return res.status(401).json({ message: "Session is no longer valid" });
  }

  req.user = user;
  return next();
};

module.exports = { protect };
