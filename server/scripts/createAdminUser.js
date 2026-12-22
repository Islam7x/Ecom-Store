// server/scripts/createAdminUser.js
/**
 * Create (or promote) an admin user.
 *
 * Usage:
 *   ADMIN_EMAIL=admin@example.com ADMIN_PASSWORD=StrongPass123 \
 *     node server/scripts/createAdminUser.js
 *
 * Or pass flags:
 *   node server/scripts/createAdminUser.js --email admin@example.com --password StrongPass123 --name "Store Admin"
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
const name = String(args.name || process.env.ADMIN_NAME || "Admin").trim();
const forcePromote = Boolean(args["promote"] || args.force);
const MONGO_URI = process.env.MONGO_URI;

const PASSWORD_PATTERN = /^(?=.*[A-Za-z])(?=.*\d).{8,}$/;

async function createAdminUser() {
  if (!MONGO_URI) {
    throw new Error("MONGO_URI is required");
  }
  if (!email || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
    throw new Error("Provide a valid admin email via --email or ADMIN_EMAIL");
  }
  if (!PASSWORD_PATTERN.test(password)) {
    throw new Error(
      "Provide a password (8+ chars, at least one letter and one number) via --password or ADMIN_PASSWORD",
    );
  }

  await mongoose.connect(MONGO_URI);

  try {
    const existing = await User.findOne({ email }).select(
      "+password +tokenVersion",
    );
    if (existing) {
      if (forcePromote) {
        existing.isAdmin = true;
        existing.isActive = true;
        const passwordChanged = Boolean(
          args.password || process.env.ADMIN_PASSWORD,
        );
        // Only update the password when one was explicitly supplied.
        if (passwordChanged) {
          existing.password = password; // pre-save hook hashes it
          existing.tokenVersion = (existing.tokenVersion || 0) + 1;
        }
        await existing.save();
        if (passwordChanged) {
          await AuthSession.deleteMany({ user: existing._id });
        }
        console.log(`Promoted existing user ${email} to admin.`);
      } else {
        console.log(`A user with email "${email}" already exists.`);
        console.log(
          "Re-run with --promote to make them an admin (and optionally reset their password).",
        );
      }
      return;
    }

    const adminUser = await User.create({
      name,
      email,
      password, // hashed once by the User pre-save hook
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
