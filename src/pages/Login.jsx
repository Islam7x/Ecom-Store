import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  AUTH_RETURN_TO_KEY,
  exchangeSupabaseSession,
  getAuthCallbackUrl,
  safeReturnTo,
} from "../lib/auth";
import { getSupabaseClient, isSupabaseConfigured } from "../lib/supabase";
import { useNotification } from "../hooks/useNotification";
import { useAuth } from "../context/AuthContext";

const Login = ({ heading }) => {
  const location = useLocation();
  const navigate = useNavigate();
  const notify = useNotification();
  const { user: currentUser, status: authStatus } = useAuth();
  const isSignup = location.pathname === "/signup";
  const redirectTo = location.state?.from || "/";

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [signupPending, setSignupPending] = useState(false);
  const [pendingEmail, setPendingEmail] = useState("");
  const [resending, setResending] = useState(false);

  useEffect(() => {
    if (authStatus === "ready" && currentUser) {
      navigate(redirectTo, { replace: true });
    }
  }, [authStatus, currentUser, navigate, redirectTo]);

  const handleGoogle = async () => {
    try {
      window.sessionStorage.setItem(
        AUTH_RETURN_TO_KEY,
        safeReturnTo(redirectTo),
      );
      const { error } = await getSupabaseClient().auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: getAuthCallbackUrl(),
          queryParams: { prompt: "select_account" },
        },
      });
      if (error) throw error;
    } catch (err) {
      notify.error(err.message || "Google sign-in failed");
    }
  };

  const handleResendConfirmation = async () => {
    const targetEmail = (pendingEmail || email).trim();
    if (!targetEmail) {
      notify.warning("Enter your email address first.");
      return;
    }

    setResending(true);
    try {
      const { error } = await getSupabaseClient().auth.resend({
        type: "signup",
        email: targetEmail,
        options: { emailRedirectTo: getAuthCallbackUrl() },
      });
      if (error) throw error;
      notify.success(
        "If the account needs verification, a new link is on its way.",
      );
    } catch (err) {
      notify.error(err.message || "Could not resend the verification email.");
    } finally {
      setResending(false);
    }
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setSubmitting(true);
    try {
      const client = getSupabaseClient();
      const normalizedEmail = email.trim().toLowerCase();
      if (isSignup) {
        window.sessionStorage.setItem(
          AUTH_RETURN_TO_KEY,
          safeReturnTo(redirectTo),
        );
        const { data, error } = await client.auth.signUp({
          email: normalizedEmail,
          password,
          options: {
            data: { name: name.trim() },
            emailRedirectTo: getAuthCallbackUrl(),
          },
        });
        if (error) throw error;

        setPendingEmail(normalizedEmail);
        setSignupPending(true);
        if (data.session) {
          await exchangeSupabaseSession(data.session);
          navigate(safeReturnTo(redirectTo), { replace: true });
        } else {
          notify.success(
            "Check your inbox to verify your email and finish signup.",
          );
        }
        return;
      }

      const { data, error } = await client.auth.signInWithPassword({
        email: normalizedEmail,
        password,
      });
      if (error) throw error;
      if (!data.session) {
        throw new Error(
          "No sign-in session was returned. Verify your email and try again.",
        );
      }
      await exchangeSupabaseSession(data.session);
      navigate(safeReturnTo(redirectTo), { replace: true });
    } catch (err) {
      const needsVerification =
        err.code === "email_not_confirmed" ||
        /email not confirmed|email.*confirm/i.test(err.message || "");
      if (needsVerification) {
        setPendingEmail(email.trim().toLowerCase());
        setSignupPending(true);
        notify.warning("Verify your email before signing in.");
      } else {
        notify.error(err.message || "Authentication failed");
      }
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
            {heading || (isSignup ? "Create an account" : "Welcome back")}
          </h2>
          <p className="text-sm text-[#777682]">
            {isSignup
              ? "Save addresses, track orders, and check out faster."
              : "Sign in to checkout, view orders, and manage your account."}
          </p>
        </div>

        {signupPending && (
          <div
            role="status"
            className="rounded-xl border border-blue-200 bg-blue-50 px-4 py-3 text-sm text-blue-900"
          >
            Check {pendingEmail || email} for a verification link. You must
            verify your email before you can sign in.
            <button
              type="button"
              onClick={handleResendConfirmation}
              disabled={resending}
              className="mt-2 block font-semibold underline disabled:opacity-60"
            >
              {resending ? "Sending..." : "Resend verification email"}
            </button>
          </div>
        )}

        {isSignup && (
          <input
            type="text"
            required
            minLength={2}
            placeholder="Full name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full rounded-xl border border-[#e5e1e9] bg-[#f6f2fa] px-4 py-3 outline-none focus:ring-2 focus:ring-[#1a146b]"
          />
        )}
        <input
          type="email"
          required
          placeholder="Email address"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="w-full rounded-xl border border-[#e5e1e9] bg-[#f6f2fa] px-4 py-3 outline-none focus:ring-2 focus:ring-[#1a146b]"
        />
        <input
          type="password"
          required
          minLength={isSignup ? 8 : 1}
          placeholder={isSignup ? "Password (8+ characters)" : "Password"}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className="w-full rounded-xl border border-[#e5e1e9] bg-[#f6f2fa] px-4 py-3 outline-none focus:ring-2 focus:ring-[#1a146b]"
        />
        {!isSignup && (
          <div className="-mt-2 text-right">
            <Link
              to="/forgot-password"
              className="text-sm font-semibold text-[#1a146b] hover:text-[#312e81]"
            >
              Forgot password?
            </Link>
          </div>
        )}
        <button
          type="submit"
          disabled={submitting}
          className="w-full rounded-xl py-3 font-semibold text-white disabled:opacity-70"
          style={{
            backgroundImage: "linear-gradient(90deg, #1a146b 0%, #312e81 100%)",
          }}
        >
          {submitting
            ? "Please wait..."
            : isSignup
              ? "Create account"
              : "Sign in"}
        </button>

        {isSupabaseConfigured && (
          <>
            <div className="relative py-2">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-[#e5e1e9]" />
              </div>
              <div className="relative flex justify-center text-sm">
                <span className="bg-white px-2 text-[#777682]">
                  Or continue with
                </span>
              </div>
            </div>
            <div className="flex justify-center">
              <button
                type="button"
                onClick={handleGoogle}
                className="rounded-xl border border-[#e5e1e9] px-5 py-3 text-sm font-semibold text-[#1b1b21] hover:bg-[#f6f2fa]"
              >
                Continue with Google
              </button>
            </div>
          </>
        )}

        <p className="text-center text-sm text-[#777682]">
          {isSignup ? "Already have an account?" : "Don't have an account?"}{" "}
          <Link
            to={isSignup ? "/login" : "/signup"}
            state={location.state}
            className="font-semibold text-[#1a146b] hover:text-[#312e81]"
          >
            {isSignup ? "Sign in" : "Sign up"}
          </Link>
        </p>
      </form>
    </div>
  );
};

export default Login;
