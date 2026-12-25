import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { exchangeSupabaseSession } from "../lib/auth";
import { getSupabaseClient } from "../lib/supabase";
import { useNotification } from "../hooks/useNotification";

const ResetPassword = () => {
  const navigate = useNavigate();
  const notify = useNotification();

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [recoveryReady, setRecoveryReady] = useState(false);
  const [checkingLink, setCheckingLink] = useState(true);
  const [recoveryError, setRecoveryError] = useState("");

  useEffect(() => {
    let active = true;
    const checkRecoverySession = async () => {
      try {
        const { data, error } = await getSupabaseClient().auth.getSession();
        if (error) throw error;
        if (active) setRecoveryReady(Boolean(data.session));
      } catch (error) {
        if (active) {
          setRecoveryReady(false);
          setRecoveryError(error.message || "Could not check the reset link.");
        }
      } finally {
        if (active) setCheckingLink(false);
      }
    };

    checkRecoverySession();
    return () => {
      active = false;
    };
  }, []);

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (password !== confirmPassword) {
      notify.warning("Passwords do not match.");
      return;
    }
    setSubmitting(true);
    try {
      const client = getSupabaseClient();
      const { data: beforeUpdate, error: sessionError } =
        await client.auth.getSession();
      if (sessionError) throw sessionError;
      if (!beforeUpdate.session) {
        throw new Error("This password reset link is invalid or expired.");
      }

      const { error } = await client.auth.updateUser({ password });
      if (error) throw error;
      const { data: afterUpdate, error: updatedSessionError } =
        await client.auth.getSession();
      if (updatedSessionError) throw updatedSessionError;
      await exchangeSupabaseSession(afterUpdate.session, {
        invalidateExistingSessions: true,
      });
      notify.success("Password reset successfully. You are now signed in.");
      navigate("/", { replace: true });
    } catch (err) {
      notify.error(err.message || "Could not reset your password");
    } finally {
      setSubmitting(false);
    }
  };

  if (checkingLink) {
    return (
      <div
        className="flex min-h-[70vh] w-full items-center justify-center px-4 py-12 text-[#474651]"
        role="status"
      >
        Checking password reset link...
      </div>
    );
  }

  if (!recoveryReady) {
    return (
      <div className="flex min-h-[70vh] w-full items-center justify-center px-4 py-12">
        <div className="w-full max-w-md rounded-2xl border border-[#e5e1e9] bg-white p-8 text-center shadow-xl">
          <h2 className="mb-3 text-2xl font-bold text-[#1a146b]">
            Invalid reset link
          </h2>
          <p className="mb-6 text-sm text-[#777682]">
            {recoveryError ||
              "This password reset link is invalid or expired. Request a new link to continue."}
          </p>
          <Link
            to="/forgot-password"
            className="font-semibold text-[#1a146b] hover:text-[#312e81]"
          >
            Request a new reset link
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-[70vh] w-full items-center justify-center px-4 py-12">
      <form
        onSubmit={handleSubmit}
        className="flex w-full max-w-md flex-col gap-5 rounded-2xl border border-[#e5e1e9] bg-white p-8 shadow-xl"
      >
        <div>
          <h2 className="text-3xl font-bold text-[#1a146b] mb-2">
            Choose a new password
          </h2>
          <p className="text-sm text-[#777682]">
            Your new password must be at least 8 characters and include a letter
            and a number.
          </p>
        </div>

        <label className="sr-only" htmlFor="new-password">
          New password
        </label>
        <input
          id="new-password"
          type="password"
          required
          minLength={8}
          autoComplete="new-password"
          placeholder="New password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className="w-full rounded-xl border border-[#e5e1e9] bg-[#f6f2fa] px-4 py-3 outline-none focus:ring-2 focus:ring-[#1a146b]"
        />

        <label className="sr-only" htmlFor="confirm-password">
          Confirm new password
        </label>
        <input
          id="confirm-password"
          type="password"
          required
          minLength={8}
          autoComplete="new-password"
          placeholder="Confirm new password"
          value={confirmPassword}
          onChange={(e) => setConfirmPassword(e.target.value)}
          className="w-full rounded-xl border border-[#e5e1e9] bg-[#f6f2fa] px-4 py-3 outline-none focus:ring-2 focus:ring-[#1a146b]"
        />

        <button
          type="submit"
          disabled={submitting}
          className="w-full rounded-xl py-3 font-semibold text-white disabled:opacity-70"
          style={{
            backgroundImage: "linear-gradient(90deg, #1a146b 0%, #312e81 100%)",
          }}
        >
          {submitting ? "Resetting..." : "Reset password"}
        </button>

        <p className="text-center text-sm text-[#777682]">
          <Link
            to="/login"
            className="font-semibold text-[#1a146b] hover:text-[#312e81]"
          >
            Back to sign in
          </Link>
        </p>
      </form>
    </div>
  );
};

export default ResetPassword;
