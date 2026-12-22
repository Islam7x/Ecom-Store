import { useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import {
  Headphones,
  Heart,
  HelpCircle,
  KeyRound,
  Package,
  Settings,
  ShoppingCart,
  Truck,
} from "lucide-react";
import { API } from "../lib/api";
import { useNotification } from "../hooks/useNotification";
import { clearUser, getCurrentUser, setCurrentUser } from "../lib/user";

const accountCards = [
  {
    title: "Your Orders",
    description: "Track deliveries and review past purchases",
    icon: <Package className="h-7 w-7" strokeWidth={2.2} />,
    to: "/orders",
  },
  {
    title: "Shopping Cart",
    description: "Review items and continue to checkout",
    icon: <ShoppingCart className="h-7 w-7" strokeWidth={2.2} />,
    to: "/cart",
  },
  {
    title: "Wishlist",
    description: "Items you saved for later",
    icon: <Heart className="h-7 w-7" strokeWidth={2.2} />,
    to: "/wishlist",
  },
  {
    title: "Shipping",
    description: "Delivery times and free-shipping thresholds",
    icon: <Truck className="h-7 w-7" strokeWidth={2.2} />,
    to: "/help/shipping",
  },
  {
    title: "Returns",
    description: "How to send an item back",
    icon: <HelpCircle className="h-7 w-7" strokeWidth={2.2} />,
    to: "/help/returns",
  },
  {
    title: "Contact support",
    description: "Get help with an order or account issue",
    icon: <Headphones className="h-7 w-7" strokeWidth={2.2} />,
    to: "/help/contact",
  },
];

const Account = () => {
  const navigate = useNavigate();
  const notify = useNotification();
  const user = getCurrentUser();
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [savingPassword, setSavingPassword] = useState(false);

  if (!user) {
    return <Navigate to="/login" state={{ from: "/account" }} replace />;
  }

  const handleLogout = async () => {
    await clearUser();
    navigate("/");
  };

  const handlePasswordChange = async (event) => {
    event.preventDefault();
    if (newPassword !== confirmPassword) {
      notify.warning("New passwords do not match.");
      return;
    }
    setSavingPassword(true);
    try {
      const { data } = await API.put("/auth/password", {
        currentPassword,
        newPassword,
      });
      const { message: _message, ...updatedUser } = data || {};
      if (updatedUser?._id) setCurrentUser(updatedUser);
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      notify.success("Password updated successfully.");
    } catch (error) {
      notify.error(error.message || "Could not update password");
    } finally {
      setSavingPassword(false);
    }
  };

  const cards = user.isAdmin
    ? [
        ...accountCards,
        {
          title: "Admin Panel",
          description: "Manage products, orders, customers and settings",
          icon: <Settings className="h-7 w-7" strokeWidth={2.2} />,
          to: "/admin",
        },
      ]
    : accountCards;

  return (
    <main className="bg-white py-10 sm:py-12">
      <section className="mx-auto w-full max-w-5xl px-4 sm:px-6">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold leading-tight text-[#111827]">
              Your Account
            </h1>
            <p className="mt-1 text-sm text-[#474651]">
              Signed in as {user.name || user.email}
            </p>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            className="rounded-lg border border-[#ba1a1a]/30 px-4 py-2 text-sm font-semibold text-[#ba1a1a] hover:bg-[#ffdad6]/40"
          >
            Sign out
          </button>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {cards.map(({ title, description, icon, to }) => (
            <Link
              key={title}
              to={to}
              className="group flex min-h-24 items-center gap-4 rounded border border-[#d5d9d9] bg-white px-5 py-4 text-left transition hover:bg-[#f7fafa] hover:border-[#8a9696] hover:shadow-sm"
            >
              <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-[#e2dfff] text-[#1a146b]">
                {icon}
              </span>
              <span className="min-w-0">
                <span className="block text-sm font-bold leading-5 text-[#111827]">
                  {title}
                </span>
                <span className="mt-1 block text-xs leading-4 text-[#374151]">
                  {description}
                </span>
              </span>
            </Link>
          ))}
        </div>

        <section className="mt-12 max-w-xl rounded-2xl border border-[#e5e1e9] bg-[#fcfaff] p-6">
          <div className="mb-5 flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#e2dfff] text-[#1a146b]">
              <KeyRound className="h-5 w-5" />
            </span>
            <div>
              <h2 className="text-lg font-bold text-[#111827]">
                Change password
              </h2>
              <p className="text-sm text-[#474651]">
                Use at least 8 characters with a letter and a number.
              </p>
            </div>
          </div>
          <form onSubmit={handlePasswordChange} className="space-y-4">
            <input
              type="password"
              required
              autoComplete="current-password"
              placeholder="Current password"
              value={currentPassword}
              onChange={(event) => setCurrentPassword(event.target.value)}
              className="w-full rounded-xl border border-[#e5e1e9] bg-white px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-[#1a146b]"
            />
            <input
              type="password"
              required
              minLength={8}
              autoComplete="new-password"
              placeholder="New password"
              value={newPassword}
              onChange={(event) => setNewPassword(event.target.value)}
              className="w-full rounded-xl border border-[#e5e1e9] bg-white px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-[#1a146b]"
            />
            <input
              type="password"
              required
              minLength={8}
              autoComplete="new-password"
              placeholder="Confirm new password"
              value={confirmPassword}
              onChange={(event) => setConfirmPassword(event.target.value)}
              className="w-full rounded-xl border border-[#e5e1e9] bg-white px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-[#1a146b]"
            />
            <button
              type="submit"
              disabled={savingPassword}
              className="rounded-xl bg-[#1a146b] px-6 py-3 text-sm font-bold text-white transition hover:bg-[#312e81] disabled:opacity-60"
            >
              {savingPassword ? "Updating..." : "Update password"}
            </button>
          </form>
        </section>
      </section>
    </main>
  );
};

export default Account;
