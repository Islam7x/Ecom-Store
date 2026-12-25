// server/scripts/createAdminUser.js
/**
 * Create (or promote) an admin user.
 *
 * Usage:
 *   ADMIN_EMAIL=admin@example.com \
 *     node server/scripts/createAdminUser.js
 *
 * Or pass flags:
 *   node server/scripts/createAdminUser.js --email admin@example.com --name "Store Admin"
 *
 * Create and confirm the same email identity in Supabase Auth to sign in.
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
const name = String(args.name || process.env.ADMIN_NAME || "Admin").trim();
const forcePromote = Boolean(args["promote"] || args.force);
const MONGO_URI = process.env.MONGO_URI;

async function createAdminUser() {
  if (!MONGO_URI) {
    throw new Error("MONGO_URI is required");
  }
  if (!email || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
    throw new Error("Provide a valid admin email via --email or ADMIN_EMAIL");
  }
  await mongoose.connect(MONGO_URI);

  try {
    const existing = await User.findOne({ email }).select("+tokenVersion");
    if (existing) {
      if (forcePromote) {
        existing.isAdmin = true;
        existing.isActive = true;
        existing.tokenVersion = (existing.tokenVersion || 0) + 1;
        await existing.save();
        await AuthSession.deleteMany({ user: existing._id });
        console.log(`Promoted existing user ${email} to admin.`);
      } else {
        console.log(`A user with email "${email}" already exists.`);
        console.log("Re-run with --promote to make them an admin.");
      }
      return;
    }

    const adminUser = await User.create({
      name,
      email,
      isAdmin: true,
    });

    console.log("Admin user created successfully.");
    console.log(`Email:    ${adminUser.email}`);
    console.log(`Name:     ${adminUser.name}`);
    console.log(`Is Admin: ${adminUser.isAdmin}`);
  } finally {
    await mongoose.disconnect();
  }
}

createAdminUser().catch((error) => {
  console.error("Error creating admin user:", error.message);
  process.exit(1);
});
