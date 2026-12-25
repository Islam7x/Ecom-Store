import { API } from "./api";
import { setCurrentUser } from "./user";

export const AUTH_RETURN_TO_KEY = "auth:returnTo";

export const getAuthCallbackUrl = () =>
  `${window.location.origin}/auth/callback`;

export const safeReturnTo = (candidate) =>
  typeof candidate === "string" &&
  candidate.startsWith("/") &&
  !candidate.startsWith("//")
    ? candidate
    : "/";

export const exchangeSupabaseSession = async (
  session,
  { invalidateExistingSessions = false } = {},
) => {
  if (!session?.access_token) {
    throw new Error("Supabase did not provide a valid sign-in session.");
  }

  const { data } = await API.post("/auth/session", {
    accessToken: session.access_token,
    invalidateExistingSessions,
  });
  setCurrentUser(data);
  return data;
};
