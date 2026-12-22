import { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { API } from "../lib/api";
import { setCurrentUser } from "../lib/user";
import { useNotification } from "../hooks/useNotification";

const ResetPassword = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const notify = useNotification();
  const token = searchParams.get("token") || "";

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (password !== confirmPassword) {
      notify.warning("Passwords do not match.");
      return;
    }
    setSubmitting(true);
    try {
      const { data } = await API.post("/auth/reset-password", {
        token,
        password,
      });
      if (data && typeof data === "object") {
        const { message: _message, ...user } = data;
        setCurrentUser(user);
      }
      notify.success("Password reset successfully. You are now signed in.");
      navigate("/", { replace: true });
    } catch (err) {
      notify.error(err.message || "Could not reset your password");
    } finally {
      setSubmitting(false);
    }
  };

  if (!token) {
    return (
      <div className="flex min-h-[70vh] w-full items-center justify-center px-4 py-12">
        <div className="w-full max-w-md rounded-2xl border border-[#e5e1e9] bg-white p-8 text-center shadow-xl">
          <h2 className="mb-3 text-2xl font-bold text-[#1a146b]">
            Invalid reset link
          </h2>
          <p className="mb-6 text-sm text-[#777682]">
            This password reset link is missing its token. Request a new link to
            continue.
          </p>
          <Link
            to="/forgot-password"
            className="font-semibold text-[#1a146b] hover:text-[#006b5f]"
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
            className="font-semibold text-[#1a146b] hover:text-[#006b5f]"
          >
            Back to sign in
          </Link>
        </p>
      </form>
    </div>
  );
};

export default ResetPassword;
