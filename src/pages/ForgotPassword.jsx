import { useState } from "react";
import { Link } from "react-router-dom";
import { API } from "../lib/api";
import { useNotification } from "../hooks/useNotification";

const ForgotPassword = () => {
  const notify = useNotification();
  const [email, setEmail] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [sentMessage, setSentMessage] = useState("");

  const handleSubmit = async (event) => {
    event.preventDefault();
    setSubmitting(true);
    try {
      const { data } = await API.post("/auth/forgot-password", { email });
      setSentMessage(
        data?.message ||
          "If that email is registered, a reset link has been sent.",
      );
      notify.success("Check your inbox for password reset instructions.");
    } catch (err) {
      notify.error(err.message || "Could not request a password reset");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-[70vh] w-full items-center justify-center px-4 py-12">
      <form
        onSubmit={handleSubmit}
        className="flex w-full max-w-md flex-col gap-5 rounded-2xl border border-[#e5e1e9] bg-white p-8 shadow-xl"
      >
        <div>
          <h2 className="text-3xl font-bold text-[#1a146b] mb-2">
            Forgot your password?
          </h2>
          <p className="text-sm text-[#777682]">
            Enter the email associated with your account and we will send you a
            secure link to reset your password.
          </p>
        </div>

        {sentMessage && (
          <div
            role="status"
            className="rounded-xl border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-800"
          >
            {sentMessage}
          </div>
        )}

        <label className="sr-only" htmlFor="forgot-email">
          Email address
        </label>
        <input
          id="forgot-email"
          type="email"
          required
          autoComplete="email"
          placeholder="Email address"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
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
          {submitting ? "Sending..." : "Send reset link"}
        </button>

        <p className="text-center text-sm text-[#777682]">
          Remembered it?{" "}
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

export default ForgotPassword;
