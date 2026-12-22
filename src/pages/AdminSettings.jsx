// src/pages/AdminSettings.jsx
import { useEffect, useState } from "react";
import { Save } from "lucide-react";
import AdminLayout from "../components/admin/AdminLayout";
import { API } from "../lib/api";
import { useNotification } from "../hooks/useNotification";
import { formatMoney } from "../lib/format";

const EMPTY_SETTINGS = {
  storeName: "",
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

export default function AdminSettings() {
  const { success: notifySuccess, error: notifyError } = useNotification();
  const [settings, setSettings] = useState(EMPTY_SETTINGS);
  const [pricing, setPricing] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let cancelled = false;
    API.get("/admin/settings")
      .then(({ data }) => {
        if (cancelled) return;
        setSettings({ ...EMPTY_SETTINGS, ...(data?.settings || {}) });
        setPricing(data?.pricing || null);
      })
      .catch((error) => {
        if (!cancelled) {
          notifyError(error.message || "Failed to load settings");
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [notifyError]);

  const handleChange = (event) => {
    const { name, value, type, checked } = event.target;
    if (name.includes(".")) {
      const [section, field] = name.split(".");
      setSettings((prev) => ({
        ...prev,
        [section]: {
          ...prev[section],
          [field]: type === "checkbox" ? checked : value,
        },
      }));
    } else {
      setSettings((prev) => ({
        ...prev,
        [name]: type === "checkbox" ? checked : value,
      }));
    }
  };

  const handleSave = async (event) => {
    event.preventDefault();
    setSaving(true);
    try {
      const { data } = await API.put("/admin/settings", {
        storeName: settings.storeName.trim(),
        storeEmail: settings.storeEmail.trim(),
        phone: settings.phone.trim(),
        address: settings.address.trim(),
        lowStockThreshold: Math.max(0, Number(settings.lowStockThreshold) || 0),
        notifications: settings.notifications,
      });
      setSettings({ ...EMPTY_SETTINGS, ...(data?.settings || {}) });
      if (data?.pricing) setPricing(data.pricing);
      notifySuccess("Settings saved successfully");
    } catch (error) {
      notifyError(error.message || "Failed to save settings");
    } finally {
      setSaving(false);
    }
  };

  return (
    <AdminLayout>
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900">Settings</h1>
        <p className="mt-1 text-gray-600">
          Store profile, inventory thresholds and notification preferences
        </p>
      </div>

      {loading ? (
        <div className="rounded-lg bg-white p-8 text-center text-gray-500 shadow">
          Loading settings...
        </div>
      ) : (
        <form onSubmit={handleSave}>
          {/* Store Information */}
          <div className="mb-6 rounded-lg bg-white p-6 shadow">
            <h2 className="mb-4 text-xl font-bold text-gray-900">
              Store Information
            </h2>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div>
                <label
                  htmlFor="storeName"
                  className="mb-1 block text-sm font-medium text-gray-700"
                >
                  Store Name
                </label>
                <input
                  id="storeName"
                  type="text"
                  name="storeName"
                  required
                  value={settings.storeName}
                  onChange={handleChange}
                  className="w-full rounded-lg border border-gray-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div>
                <label
                  htmlFor="storeEmail"
                  className="mb-1 block text-sm font-medium text-gray-700"
                >
                  Store Email
                </label>
                <input
                  id="storeEmail"
                  type="email"
                  name="storeEmail"
                  value={settings.storeEmail}
                  onChange={handleChange}
                  className="w-full rounded-lg border border-gray-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div>
                <label
                  htmlFor="phone"
                  className="mb-1 block text-sm font-medium text-gray-700"
                >
                  Phone Number
                </label>
                <input
                  id="phone"
                  type="tel"
                  name="phone"
                  value={settings.phone}
                  onChange={handleChange}
                  className="w-full rounded-lg border border-gray-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div>
                <label
                  htmlFor="address"
                  className="mb-1 block text-sm font-medium text-gray-700"
                >
                  Store Address
                </label>
                <input
                  id="address"
                  type="text"
                  name="address"
                  value={settings.address}
                  onChange={handleChange}
                  className="w-full rounded-lg border border-gray-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
            </div>
          </div>

          {/* Inventory */}
          <div className="mb-6 rounded-lg bg-white p-6 shadow">
            <h2 className="mb-1 text-xl font-bold text-gray-900">Inventory</h2>
            <p className="mb-4 text-sm text-gray-600">
              Products at or below this stock level are flagged as low stock.
            </p>
            <div className="max-w-xs">
              <label
                htmlFor="lowStockThreshold"
                className="mb-1 block text-sm font-medium text-gray-700"
              >
                Low Stock Threshold
              </label>
              <input
                id="lowStockThreshold"
                type="number"
                min="0"
                max="1000"
                name="lowStockThreshold"
                value={settings.lowStockThreshold}
                onChange={handleChange}
                className="w-full rounded-lg border border-gray-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>

          {/* Notifications */}
          <div className="mb-6 rounded-lg bg-white p-6 shadow">
            <h2 className="mb-4 text-xl font-bold text-gray-900">
              Notifications
            </h2>
            <div className="space-y-3">
              <label className="flex items-center gap-3">
                <input
                  type="checkbox"
                  name="notifications.emailOnNewOrder"
                  checked={settings.notifications.emailOnNewOrder}
                  onChange={handleChange}
                  className="h-4 w-4 rounded border-gray-300"
                />
                <span className="text-gray-900">
                  Email customers a confirmation when an order is paid
                </span>
              </label>
              <label className="flex items-center gap-3">
                <input
                  type="checkbox"
                  name="notifications.emailOnOrderShipped"
                  checked={settings.notifications.emailOnOrderShipped}
                  onChange={handleChange}
                  className="h-4 w-4 rounded border-gray-300"
                />
                <span className="text-gray-900">
                  Email customers when orders are shipped
                </span>
              </label>
              <label className="flex items-center gap-3">
                <input
                  type="checkbox"
                  name="notifications.lowStockAlerts"
                  checked={settings.notifications.lowStockAlerts}
                  onChange={handleChange}
                  className="h-4 w-4 rounded border-gray-300"
                />
                <span className="text-gray-900">
                  Highlight low stock items on the dashboard
                </span>
              </label>
            </div>
          </div>

          <div className="flex gap-3">
            <button
              type="submit"
              disabled={saving}
              className="flex items-center gap-2 rounded-lg bg-blue-600 px-6 py-2 text-white transition-colors hover:bg-blue-700 disabled:opacity-60"
            >
              <Save className="h-4 w-4" />
              {saving ? "Saving..." : "Save Settings"}
            </button>
          </div>
        </form>
      )}

      {/* Pricing configuration is environment-driven so the server remains the
          single source of truth for checkout totals. */}
      {pricing && (
        <div className="mt-8 rounded-lg bg-white p-6 shadow">
          <h2 className="mb-1 text-xl font-bold text-gray-900">
            Checkout Pricing
          </h2>
          <p className="mb-4 text-sm text-gray-600">
            Configured by the server environment and delivery data. These values
            are shown for reference and cannot be edited here.
          </p>
          <dl className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <dt className="text-sm text-gray-600">Tax rate</dt>
              <dd className="text-lg font-semibold text-gray-900">
                {pricing.taxRatePercent}%
              </dd>
            </div>
            <div>
              <dt className="text-sm text-gray-600">Reservation window</dt>
              <dd className="text-lg font-semibold text-gray-900">
                {pricing.reservationMinutes} minutes
              </dd>
            </div>
            <div>
              <dt className="text-sm text-gray-600">Currency</dt>
              <dd className="text-lg font-semibold uppercase text-gray-900">
                {pricing.currency}
              </dd>
            </div>
          </dl>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-gray-200 text-gray-600">
                  <th className="py-2 pr-4 font-medium">Delivery area</th>
                  <th className="py-2 pr-4 font-medium">Shipping</th>
                  <th className="py-2 pr-4 font-medium">Free from</th>
                  <th className="py-2 font-medium">Delivery time</th>
                </tr>
              </thead>
              <tbody>
                {pricing.locations.map((location) => (
                  <tr key={location.id} className="border-b border-gray-100">
                    <td className="py-2 pr-4 text-gray-900">{location.name}</td>
                    <td className="py-2 pr-4 text-gray-900">
                      {location.shippingCost === 0
                        ? "Free"
                        : formatMoney(location.shippingCost)}
                    </td>
                    <td className="py-2 pr-4 text-gray-900">
                      {formatMoney(location.freeShippingMin)}
                    </td>
                    <td className="py-2 text-gray-900">
                      {location.deliveryDays} business days
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </AdminLayout>
  );
}
