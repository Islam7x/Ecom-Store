import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  AUTH_RETURN_TO_KEY,
  exchangeSupabaseSession,
  safeReturnTo,
} from "../lib/auth";
import { getSupabaseClient } from "../lib/supabase";

const AuthCallback = () => {
  const navigate = useNavigate();
  const [errorMessage, setErrorMessage] = useState("");

  useEffect(() => {
    let active = true;

    const completeSignIn = async () => {
      try {
        const client = getSupabaseClient();
        const { data, error } = await client.auth.getSession();
        if (error) throw error;
        if (!data.session) {
          throw new Error(
            "This confirmation link is invalid or expired. Sign in to request a new one.",
          );
        }

        await exchangeSupabaseSession(data.session);
        const destination = safeReturnTo(
          window.sessionStorage.getItem(AUTH_RETURN_TO_KEY),
        );
        window.sessionStorage.removeItem(AUTH_RETURN_TO_KEY);
        if (active) navigate(destination, { replace: true });
      } catch (error) {
        if (active) {
          setErrorMessage(
            error.message || "Could not complete email verification.",
          );
        }
      }
    };

    completeSignIn();
    return () => {
      active = false;
    };
  }, [navigate]);

  return (
    <div className="flex min-h-[70vh] w-full items-center justify-center px-4 py-12">
      <div
        className="w-full max-w-md rounded-2xl border border-[#e5e1e9] bg-white p-8 text-center shadow-xl"
        role={errorMessage ? "alert" : "status"}
      >
        <h1 className="mb-3 text-2xl font-bold text-[#1a146b]">
          {errorMessage
            ? "Verification link unavailable"
            : "Verifying your email"}
        </h1>
        <p className="text-sm text-[#474651]">
          {errorMessage || "Please wait while we finish signing you in."}
        </p>
        {errorMessage && (
          <Link
            to="/login"
            className="mt-6 inline-block font-semibold text-[#1a146b] hover:text-[#312e81]"
          >
            Back to sign in
          </Link>
        )}
      </div>
    </div>
  );
};

export default AuthCallback;
