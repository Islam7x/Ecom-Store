const configuredBaseUrl =
  import.meta.env.VITE_API_URL || "http://localhost:5000";

// localhost and 127.0.0.1 are different sites. A session cookie set by one
// is dropped by the browser when the page is opened on the other, so sign-in
// looks successful and then the navbar falls back to "Sign In".
const alignApiHostWithPage = (baseUrl) => {
  if (typeof window === "undefined") return baseUrl;
  try {
    const apiUrl = new URL(baseUrl, window.location.origin);
    const pageHost = window.location.hostname;
    const loopback = pageHost === "localhost" || pageHost === "127.0.0.1";
    const apiLoopback =
      apiUrl.hostname === "localhost" || apiUrl.hostname === "127.0.0.1";
    if (loopback && apiLoopback && apiUrl.hostname !== pageHost) {
      apiUrl.hostname = pageHost;
      return apiUrl.origin;
    }
  } catch {
    // Keep the configured URL when it cannot be parsed.
  }
  return baseUrl;
};

const BASE_URL = alignApiHostWithPage(configuredBaseUrl);
let refreshInFlight = null;
let authEpoch = 0;

// Bump when the user signs in or out so an older 401 cannot wipe a newer session.
export const touchAuthEpoch = () => {
  authEpoch += 1;
};

const endpointsWithoutRefreshRetry = new Set([
  "/api/auth/login",
  "/api/auth/register",
  "/api/auth/google",
  "/api/auth/refresh",
  "/api/auth/forgot-password",
  "/api/auth/reset-password",
]);

const refreshSession = async () => {
  if (!refreshInFlight) {
    refreshInFlight = fetch(`${BASE_URL}/api/auth/refresh`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: "{}",
      credentials: "include",
    })
      .then((response) => response.ok)
      .catch(() => false)
      .finally(() => {
        refreshInFlight = null;
      });
  }
  return refreshInFlight;
};

const clearStoredUser = () => {
  authEpoch += 1;
  try {
    if (localStorage.getItem("userInfo")) {
      localStorage.removeItem("userInfo");
      window.dispatchEvent(new Event("auth:changed"));
    }
  } catch {
    // Storage may be unavailable in restricted browser contexts.
  }
};

const parseErrorMessage = async (response) => {
  try {
    const data = await response.json();
    if (data?.message) return data.message;
    if (Array.isArray(data?.errors)) {
      return data.errors.map((e) => e.message || e).join("; ");
    }
  } catch {
    // response body wasn't JSON
  }
  return `Request failed (${response.status})`;
};

const request = async (
  method,
  endpoint,
  { body, params, headers, skipAuthRefresh = false } = {},
) => {
  const epochAtStart = authEpoch;
  const fullEndpoint = endpoint.startsWith("/api")
    ? endpoint
    : `/api${endpoint}`;
  let url = `${BASE_URL}${fullEndpoint}`;

  if (params) {
    const urlObj = new URL(url);
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== "") {
        urlObj.searchParams.append(key, value);
      }
    });
    url = urlObj.toString();
  }

  const response = await fetch(url, {
    method,
    headers: {
      "Content-Type": "application/json",
      ...headers,
    },
    body: body !== undefined ? JSON.stringify(body) : undefined,
    credentials: "include",
  });

  if (
    response.status === 401 &&
    !skipAuthRefresh &&
    !endpointsWithoutRefreshRetry.has(fullEndpoint)
  ) {
    if (await refreshSession()) {
      return request(method, endpoint, {
        body,
        params,
        headers,
        skipAuthRefresh: true,
      });
    }
    if (epochAtStart === authEpoch) clearStoredUser();
  }

  if (!response.ok) {
    const message = await parseErrorMessage(response);
    const error = new Error(message);
    error.status = response.status;
    throw error;
  }

  const text = await response.text();
  const data = text ? JSON.parse(text) : null;
  return { data, response };
};

export const API = {
  get: (endpoint, options = {}) => request("GET", endpoint, options),
  post: (endpoint, data = {}, options = {}) =>
    request("POST", endpoint, { ...options, body: data }),
  put: (endpoint, data = {}, options = {}) =>
    request("PUT", endpoint, { ...options, body: data }),
  delete: (endpoint, options = {}) => request("DELETE", endpoint, options),
};

export const BASE_API_URL = BASE_URL;
