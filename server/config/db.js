const mongoose = require("mongoose");
const Product = require("../models/Product");
const defaultProducts = require("../data/products");

let memoryReplSet;

const seedFallbackProducts = async () => {
  try {
    const count = await Product.countDocuments();
    if (count > 0) return;

    const seed = defaultProducts.slice(0, 30).map((product) => ({
      ...product,
      isActive: true,
    }));
    await Product.insertMany(seed);
    console.log(
      `🌱 Seeded ${seed.length} fallback products into the local database.`,
    );
  } catch (error) {
    console.warn("Fallback product seed skipped:", error.message);
  }
};

const connectWithMemoryFallback = async () => {
  // Loaded lazily so production installs (--omit=dev) never require a devDependency.
  const { MongoMemoryReplSet } = require("mongodb-memory-server");

  if (!memoryReplSet) {
    memoryReplSet = await MongoMemoryReplSet.create({
      replSet: { count: 1, storageEngine: "wiredTiger" },
      instanceOpts: [{ launchTimeout: 60000 }],
    });
  }

  const conn = await mongoose.connect(memoryReplSet.getUri());
  await seedFallbackProducts();
  console.log(
    `🍃 MongoDB connected using in-memory fallback: ${conn.connection.host}`,
  );
  return conn;
};

const connectDB = async () => {
  const uri = process.env.MONGO_URI;

  try {
    if (uri) {
      try {
        const conn = await mongoose.connect(uri);
        await seedFallbackProducts();
        console.log(`🍃 MongoDB connected: ${conn.connection.host}`);
        return conn;
      } catch (err) {
        if (process.env.NODE_ENV === "production") {
          throw err;
        }
        if (process.env.ALLOW_MEMORY_DB_FALLBACK === "false") {
          throw err;
        }

        console.warn(
          "MongoDB connection failed, using a temporary in-memory database for development. Data will not persist.",
        );
      }
    } else if (process.env.NODE_ENV === "production") {
      throw new Error("MONGO_URI environment variable is not set.");
    }

    return connectWithMemoryFallback();
  } catch (err) {
    console.error("❌ MongoDB connection error:", err.message);
    if (process.env.NODE_ENV === "production") {
      process.exit(1);
    }
    throw err;
  }
};

const disconnectDB = async () => {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
  if (memoryReplSet) {
    await memoryReplSet.stop();
    memoryReplSet = undefined;
  }
};

mongoose.connection.on("error", (err) => {
  console.error("MongoDB runtime error:", err);
});

module.exports = connectDB;
module.exports.connectDB = connectDB;
module.exports.disconnectDB = disconnectDB;
