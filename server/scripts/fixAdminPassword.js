// server/scripts/fixAdminPassword.js
/**
 * Reset an admin's password without double-hashing.
 *
 * Usage:
 *   ADMIN_EMAIL=admin@example.com ADMIN_PASSWORD=NewStrongPass123 \
 *     node server/scripts/fixAdminPassword.js
 *
 * Or:
 *   node server/scripts/fixAdminPassword.js --email admin@example.com --password NewStrongPass123
 */

const path = require("path");
require("dotenv").config({
  path: path.resolve(__dirname, "../.env"),
  quiet: true,
});

const mongoose = require("mongoose");
const User = require("../models/User");
const AuthSession = require("../models/AuthSession");

const parseArgs = (argv) => {
  const args = {};
  for (let i = 0; i < argv.length; i += 1) {
    const token = argv[i];
    if (token.startsWith("--")) {
      const key = token.slice(2);
      const next = argv[i + 1];
      if (next && !next.startsWith("--")) {
        args[key] = next;
        i += 1;
      } else {
        args[key] = true;
      }
    }
  }
  return args;
};

const args = parseArgs(process.argv.slice(2));
const email = String(args.email || process.env.ADMIN_EMAIL || "")
  .trim()
  .toLowerCase();
const password = String(args.password || process.env.ADMIN_PASSWORD || "");
const MONGO_URI = process.env.MONGO_URI;

const PASSWORD_PATTERN = /^(?=.*[A-Za-z])(?=.*\d).{8,}$/;

async function fixAdminPassword() {
  if (!MONGO_URI) {
    throw new Error("MONGO_URI is required");
  }
  if (!email) {
    throw new Error("Provide the admin email via --email or ADMIN_EMAIL");
  }
  if (!PASSWORD_PATTERN.test(password)) {
    throw new Error(
      "Provide a password (8+ chars, at least one letter and one number) via --password or ADMIN_PASSWORD",
    );
  }

  await mongoose.connect(MONGO_URI);

  try {
    const user = await User.findOne({ email }).select("+tokenVersion");
    if (!user) {
      console.log("Admin user not found");
      return;
    }

    user.password = password; // pre-save hook hashes exactly once
    user.tokenVersion = (user.tokenVersion || 0) + 1;
    await user.save();

    // Invalidate every existing refresh session for this account.
    await AuthSession.deleteMany({ user: user._id });

    console.log(
      `Password updated for ${user.email}; existing sessions were revoked.`,
    );
  } finally {
    await mongoose.disconnect();
  }
}

fixAdminPassword().catch((error) => {
  console.error("Error updating admin password:", error.message);
  process.exit(1);
});
