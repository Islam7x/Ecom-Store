// server/__tests__/setup.js
const fs = require("fs");
const os = require("os");
const path = require("path");
const mongoose = require("mongoose");
const { MongoMemoryReplSet } = require("mongodb-memory-server");

const MONGO_VERSION = process.env.MONGOMS_VERSION || "7.0.24";
const binaryName = process.platform === "win32" ? "mongod.exe" : "mongod";

// Reuse an existing cached binary when available (e.g. local dev or CI cache)
// instead of re-downloading a full MongoDB archive for every Jest worker.
const findSystemBinary = () => {
  if (process.env.MONGOMS_SYSTEM_BINARY) {
    return process.env.MONGOMS_SYSTEM_BINARY;
  }
  const cacheDirs = [
    path.resolve(__dirname, "../node_modules/.cache/mongodb-memory-server"),
    path.join(os.homedir(), ".cache", "mongodb-binaries"),
  ];
  const hasBinaryName = (name) =>
    name === binaryName || name.startsWith(`mongod-`) || name === "mongod";

  for (const dir of cacheDirs) {
    if (!fs.existsSync(dir)) continue;
    const entries = fs.readdirSync(dir);
    const match = entries.find(
      (name) =>
        hasBinaryName(name) &&
        (name.includes(MONGO_VERSION) || !name.match(/\d+\.\d+\.\d+/)) &&
        !name.endsWith(".md5") &&
        !name.endsWith(".lock") &&
        !name.endsWith(".downloading"),
    );
    if (match) return path.join(dir, match);
  }
  return undefined;
};

let replSet;

// Start in-memory replica set so MongoDB transactions work in tests
const connect = async () => {
  const systemBinary = findSystemBinary();
  replSet = await MongoMemoryReplSet.create({
    binary: {
      version: MONGO_VERSION,
      ...(systemBinary ? { systemBinary } : {}),
    },
    replSet: { count: 1, storageEngine: "wiredTiger" },
    instanceOpts: [{ launchTimeout: 60000 }],
  });

  const uri = replSet.getUri();
  await mongoose.connect(uri);
};

const close = async () => {
  await mongoose.disconnect();
  if (replSet) {
    await replSet.stop();
  }
};

const clear = async () => {
  const collections = mongoose.connection.collections;
  for (const key in collections) {
    await collections[key].deleteMany({});
  }
};

module.exports = { connect, close, clear };
