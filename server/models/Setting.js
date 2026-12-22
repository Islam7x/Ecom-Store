const mongoose = require("mongoose");

const StoreSettingsSchema = new mongoose.Schema(
  {
    key: {
      type: String,
      required: true,
      unique: true,
      default: "store",
    },
    storeName: {
      type: String,
      trim: true,
      maxlength: 120,
      default: "Ecom Store",
    },
    storeEmail: {
      type: String,
      trim: true,
      lowercase: true,
      maxlength: 200,
      default: "",
    },
    phone: { type: String, trim: true, maxlength: 60, default: "" },
    address: { type: String, trim: true, maxlength: 300, default: "" },
    lowStockThreshold: { type: Number, min: 0, max: 1000, default: 10 },
    notifications: {
      emailOnNewOrder: { type: Boolean, default: true },
      emailOnOrderShipped: { type: Boolean, default: true },
      lowStockAlerts: { type: Boolean, default: true },
    },
  },
  { timestamps: true },
);

module.exports = mongoose.model("StoreSettings", StoreSettingsSchema);
