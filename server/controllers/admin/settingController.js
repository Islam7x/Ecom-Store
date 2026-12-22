const StoreSettings = require("../../models/Setting");
const { DELIVERY_LOCATIONS } = require("../../data/locations");
const { getTaxRate } = require("../../lib/money");

const DEFAULTS = {
  storeName: "Ecom Store",
  storeEmail: "",
  phone: "",
  address: "",
  lowStockThreshold: 10,
  notifications: {
    emailOnNewOrder: true,
    emailOnOrderShipped: true,
    lowStockAlerts: true,
  },
};

const getOrCreateSettings = async () => {
  const existing = await StoreSettings.findOne({ key: "store" }).lean();
  if (existing) return existing;
  const created = await StoreSettings.create({ key: "store", ...DEFAULTS });
  return created.toObject();
};

const toNumericEnv = (value, fallback) => {
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
};

const buildPricingInfo = () => {
  const taxRate = getTaxRate();
  const reservationMinutes = toNumericEnv(
    process.env.CHECKOUT_RESERVATION_MINUTES,
    30,
  );
  return {
    taxRate,
    taxRatePercent: Math.round(taxRate * 10000) / 100,
    currency: "usd",
    reservationMinutes,
    locations: DELIVERY_LOCATIONS.map((location) => ({
      id: location.id,
      name: location.name,
      shippingCost: location.shippingCost,
      freeShippingMin: location.freeShippingMin,
      deliveryDays: location.deliveryDays,
    })),
  };
};

exports.getSettings = async (_req, res) => {
  const settings = await getOrCreateSettings();
  res.json({
    settings: {
      storeName: settings.storeName,
      storeEmail: settings.storeEmail,
      phone: settings.phone,
      address: settings.address,
      lowStockThreshold: settings.lowStockThreshold,
      notifications: settings.notifications,
    },
    pricing: buildPricingInfo(),
  });
};

exports.updateSettings = async (req, res) => {
  const updates = { ...req.body };
  delete updates.key;
  delete updates._id;
  delete updates.createdAt;
  delete updates.updatedAt;

  let settings = await StoreSettings.findOne({ key: "store" });
  if (!settings) {
    settings = new StoreSettings({ key: "store", ...DEFAULTS });
  }

  if (updates.notifications) {
    updates.notifications = {
      ...DEFAULTS.notifications,
      ...(settings.notifications || {}),
      ...updates.notifications,
    };
  }

  Object.assign(settings, updates);
  await settings.save();

  res.json({
    message: "Settings saved successfully",
    settings: {
      storeName: settings.storeName,
      storeEmail: settings.storeEmail,
      phone: settings.phone,
      address: settings.address,
      lowStockThreshold: settings.lowStockThreshold,
      notifications: settings.notifications,
    },
    pricing: buildPricingInfo(),
  });
};
