import { API, touchAuthEpoch } from "./api";

/**
 * Get the current authenticated user from localStorage
 * Returns null if no user is logged in
 */
export function getCurrentUser() {
  try {
    const userInfo = localStorage.getItem("userInfo");
    return userInfo ? JSON.parse(userInfo) : null;
  } catch {
    return null;
  }
}

/**
 * Check if user is authenticated
 */
export function isAuthenticated() {
  return getCurrentUser() !== null;
}

/**
 * Persist user info after a successful auth response
 */
export function setCurrentUser(user) {
  touchAuthEpoch();
  localStorage.setItem("userInfo", JSON.stringify(user));
  window.dispatchEvent(new Event("auth:changed"));
}

/**
 * Confirm the cookie session and refresh the stored profile.
 * A valid cookie restores the navbar even if localStorage was cleared.
 */
export async function restoreSession() {
  try {
    const { data } = await API.get("/auth/me");
    if (!data?._id) return null;
    const current = getCurrentUser() || {};
    setCurrentUser({ ...current, ...data });
    return getCurrentUser();
  } catch (error) {
    if (error.status === 401) return null;
    throw error;
  }
}

/**
 * Clear user data (logout)
 */
export async function clearUser() {
  touchAuthEpoch();
  try {
    await API.delete("/auth/refresh");
  } catch {
    // Cookie may already be gone; still clear local session.
  }
  localStorage.removeItem("userInfo");
  window.dispatchEvent(new Event("auth:changed"));
}
