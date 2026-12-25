const path = require("path");
require("dotenv").config({
  path: path.resolve(__dirname, "../.env"),
  quiet: true,
});

const mongoose = require("mongoose");
const User = require("../models/User");

const MONGO_URI = process.env.MONGO_URI;
const apply = process.argv.includes("--apply");
const filter = {
  $or: [
    { password: { $exists: true, $ne: null } },
    { passwordResetToken: { $exists: true } },
    { passwordResetExpires: { $exists: true } },
  ],
};

async function clearLegacyAuthCredentials() {
  if (!MONGO_URI) {
    throw new Error("MONGO_URI is required");
  }

  await mongoose.connect(MONGO_URI);
  try {
    const matchedCount = await User.collection.countDocuments(filter);
    if (!apply) {
      console.log(
        `Dry run: ${matchedCount} user records contain legacy auth credentials. No changes were made.`,
      );
      console.log(
        "Back up MongoDB, confirm your Supabase migration plan, then rerun with --apply.",
      );
      return;
    }

    const result = await User.collection.updateMany(filter, {
      $unset: {
        password: "",
        passwordResetToken: "",
        passwordResetExpires: "",
      },
    });
    console.log(
      `Cleared legacy credentials from ${result.modifiedCount} user records.`,
    );
  } finally {
    await mongoose.disconnect();
  }
}

clearLegacyAuthCredentials().catch((error) => {
  console.error("Error clearing legacy auth credentials:", error.message);
  process.exitCode = 1;
});
