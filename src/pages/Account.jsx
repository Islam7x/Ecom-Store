import { useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import {
  Headphones,
  Heart,
  HelpCircle,
  KeyRound,
  MapPin,
  Package,
  Settings,
  ShoppingCart,
  Truck,
  UserRound,
} from "lucide-react";
import AddressFormModal from "../components/AddressFormModal";
import { useDeliveryLocation } from "../context/LocationContext";
import { useAuth } from "../context/AuthContext";
import { API } from "../lib/api";
import { exchangeSupabaseSession } from "../lib/auth";
import { useNotification } from "../hooks/useNotification";
import { getSupabaseClient } from "../lib/supabase";
import { clearUser, setCurrentUser } from "../lib/user";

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

const fieldClass =
  "w-full rounded-xl border border-[#e5e1e9] bg-white px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-[#1a146b]";

const Account = () => {
  const navigate = useNavigate();
  const notify = useNotification();
  const { user, status, error: authError, refreshAuth } = useAuth();
  const {
    addresses,
    selectedAddressId,
    removeAddress,
    setDefaultAddress,
    selectAddress,
  } = useDeliveryLocation();
  const [nameOverride, setNameOverride] = useState(null);
  const name = nameOverride ?? user?.name ?? "";
  const [savingProfile, setSavingProfile] = useState(false);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [savingPassword, setSavingPassword] = useState(false);
  const [addressFormOpen, setAddressFormOpen] = useState(false);

  if (status === "checking") {
    return (
      <div
        className="flex min-h-[50vh] items-center justify-center text-[#474651]"
        role="status"
      >
        Restoring your account...
      </div>
    );
  }

  if (status === "error") {
    return (
      <div className="flex min-h-[50vh] flex-col items-center justify-center gap-4 text-[#474651]">
        <p role="alert">
          {authError?.message || "Could not verify your account session."}
        </p>
        <button
          type="button"
          onClick={refreshAuth}
          className="rounded-lg bg-[#1a146b] px-4 py-2 text-sm font-semibold text-white"
        >
          Try again
        </button>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" state={{ from: "/account" }} replace />;
  }

  const handleLogout = async () => {
    await clearUser();
    navigate("/");
  };

  const handleProfileSave = async (event) => {
    event.preventDefault();
    const trimmed = name.trim();
    if (trimmed.length < 2) {
      notify.warning("Name must be at least 2 characters.");
      return;
    }
    setSavingProfile(true);
    try {
      const { data } = await API.put("/auth/profile", { name: trimmed });
      setCurrentUser({ ...user, ...data });
      setNameOverride(null);
      notify.success("Profile updated.");
    } catch (error) {
      notify.error(error.message || "Could not update profile");
    } finally {
      setSavingProfile(false);
    }
  };

  const handlePasswordChange = async (event) => {
    event.preventDefault();
    if (newPassword !== confirmPassword) {
      notify.warning("New passwords do not match.");
      return;
    }
    setSavingPassword(true);
    try {
      const client = getSupabaseClient();
      const { data: signInData, error: signInError } =
        await client.auth.signInWithPassword({
          email: user.email,
          password: currentPassword,
        });
      if (signInError) throw signInError;
      if (!signInData.session) {
        throw new Error("Could not verify the current password.");
      }

      const { error: updateError } = await client.auth.updateUser({
        password: newPassword,
      });
      if (updateError) throw updateError;

      const { data: updatedSession, error: sessionError } =
        await client.auth.getSession();
      if (sessionError) throw sessionError;
      await exchangeSupabaseSession(updatedSession.session, {
        invalidateExistingSessions: true,
      });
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
              Account settings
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

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <section className="rounded-2xl border border-[#e5e1e9] bg-[#fcfaff] p-6">
            <div className="mb-5 flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#e2dfff] text-[#1a146b]">
                <UserRound className="h-5 w-5" />
              </span>
              <div>
                <h2 className="text-lg font-bold text-[#111827]">Profile</h2>
                <p className="text-sm text-[#474651]">
                  The name shown on orders and in the top bar.
                </p>
              </div>
            </div>
            <form onSubmit={handleProfileSave} className="space-y-4">
              <label className="block">
                <span className="mb-1.5 block text-sm font-semibold text-[#1b1b21]">
                  Full name
                </span>
                <input
                  type="text"
                  required
                  minLength={2}
                  maxLength={50}
                  autoComplete="name"
                  value={name}
                  onChange={(event) => setNameOverride(event.target.value)}
                  className={fieldClass}
                />
              </label>
              <label className="block">
                <span className="mb-1.5 block text-sm font-semibold text-[#1b1b21]">
                  Email
                </span>
                <input
                  type="email"
                  value={user.email || ""}
                  readOnly
                  className="w-full cursor-not-allowed rounded-xl border border-[#e5e1e9] bg-[#f6f2fa] px-4 py-3 text-sm text-[#474651] outline-none"
                />
              </label>
              <button
                type="submit"
                disabled={savingProfile}
                className="rounded-xl bg-[#1a146b] px-6 py-3 text-sm font-bold text-white transition hover:bg-[#312e81] disabled:opacity-60"
              >
                {savingProfile ? "Saving..." : "Save profile"}
              </button>
            </form>
          </section>

          <section className="rounded-2xl border border-[#e5e1e9] bg-[#fcfaff] p-6">
            <div className="mb-5 flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#e2dfff] text-[#1a146b]">
                <KeyRound className="h-5 w-5" />
              </span>
              <div>
                <h2 className="text-lg font-bold text-[#111827]">Password</h2>
                <p className="text-sm text-[#474651]">
                  Use at least 8 characters with a letter and a number.
                </p>
              </div>
            </div>
            {user.hasPassword === false ? (
              <p className="text-sm text-[#474651]">
                This account signs in with Google, so there is no password to
                change.
              </p>
            ) : (
              <form onSubmit={handlePasswordChange} className="space-y-4">
                <input
                  type="password"
                  required
                  autoComplete="current-password"
                  placeholder="Current password"
                  value={currentPassword}
                  onChange={(event) => setCurrentPassword(event.target.value)}
                  className={fieldClass}
                />
                <input
                  type="password"
                  required
                  minLength={8}
                  autoComplete="new-password"
                  placeholder="New password"
                  value={newPassword}
                  onChange={(event) => setNewPassword(event.target.value)}
                  className={fieldClass}
                />
                <input
                  type="password"
                  required
                  minLength={8}
                  autoComplete="new-password"
                  placeholder="Confirm new password"
                  value={confirmPassword}
                  onChange={(event) => setConfirmPassword(event.target.value)}
                  className={fieldClass}
                />
                <button
                  type="submit"
                  disabled={savingPassword}
                  className="rounded-xl bg-[#1a146b] px-6 py-3 text-sm font-bold text-white transition hover:bg-[#312e81] disabled:opacity-60"
                >
                  {savingPassword ? "Updating..." : "Update password"}
                </button>
              </form>
            )}
          </section>
        </div>

        <section className="mt-6 rounded-2xl border border-[#e5e1e9] bg-[#fcfaff] p-6">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#e2dfff] text-[#1a146b]">
                <MapPin className="h-5 w-5" />
              </span>
              <div>
                <h2 className="text-lg font-bold text-[#111827]">Addresses</h2>
                <p className="text-sm text-[#474651]">
                  Saved delivery addresses used at checkout.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setAddressFormOpen(true)}
              className="rounded-lg bg-[#1a146b] px-4 py-2 text-sm font-semibold text-white hover:bg-[#312e81]"
            >
              Add address
            </button>
          </div>

          {addresses.length === 0 ? (
            <p className="text-sm text-[#474651]">
              No saved addresses yet. Add one to check out faster.
            </p>
          ) : (
            <ul className="grid grid-cols-1 gap-3 md:grid-cols-2">
              {addresses.map((address) => {
                const selected = address.id === selectedAddressId;
                return (
                  <li
                    key={address.id}
                    className={`rounded-xl border bg-white p-4 ${
                      selected ? "border-[#1a146b]" : "border-[#e5e1e9]"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-bold text-[#111827]">
                          {address.fullName}
                          {address.isDefault && (
                            <span className="ml-2 rounded-full bg-[#e2dfff] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-[#1a146b]">
                              Default
                            </span>
                          )}
                        </p>
                        <p className="mt-1 text-xs leading-5 text-[#474651]">
                          {address.street}
                          {address.building ? `, ${address.building}` : ""}
                          <br />
                          {address.cityArea}, {address.governorate}
                          <br />
                          {address.mobile}
                        </p>
                      </div>
                    </div>
                    <div className="mt-3 flex flex-wrap gap-2">
                      {!address.isDefault && (
                        <button
                          type="button"
                          onClick={() => setDefaultAddress(address.id)}
                          className="rounded-lg border border-[#1a146b]/30 px-3 py-1.5 text-xs font-semibold text-[#1a146b] hover:bg-[#f6f2fa]"
                        >
                          Make default
                        </button>
                      )}
                      {!selected && (
                        <button
                          type="button"
                          onClick={() => selectAddress(address.id)}
                          className="rounded-lg border border-[#e5e1e9] px-3 py-1.5 text-xs font-semibold text-[#474651] hover:bg-[#f6f2fa]"
                        >
                          Deliver here
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => removeAddress(address.id)}
                        className="rounded-lg px-3 py-1.5 text-xs font-semibold text-[#ba1a1a] hover:bg-[#ffdad6]/40"
                      >
                        Remove
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {cards.map(({ title, description, icon, to }) => (
            <Link
              key={title}
              to={to}
              className="group flex min-h-24 items-center gap-4 rounded border border-[#d5d9d9] bg-white px-5 py-4 text-left transition hover:border-[#8a9696] hover:bg-[#f7fafa] hover:shadow-sm"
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
      </section>
      <AddressFormModal
        open={addressFormOpen}
        onClose={() => setAddressFormOpen(false)}
      />
    </main>
  );
};

export default Account;
