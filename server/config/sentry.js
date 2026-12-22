/**
 * Sentry Configuration
 * Error tracking and monitoring service
 *
 * Sentry captures unhandled exceptions, errors, and performance issues
 * in production and sends them to sentry.io for analysis.
 */

const Sentry = require("@sentry/node");

const isEnabled = () => Boolean(process.env.SENTRY_DSN);

/**
 * Initialize Sentry error tracking.
 * Must be called before routes are registered so auto-instrumentation works.
 */
const initSentry = () => {
  if (!isEnabled()) {
    if (process.env.NODE_ENV !== "test") {
      console.log("⚠️  Sentry not configured (SENTRY_DSN not set)");
    }
    return;
  }

  Sentry.init({
    dsn: process.env.SENTRY_DSN,
    environment: process.env.NODE_ENV || "development",
    // Performance monitoring: sample 10% of transactions in production
    tracesSampleRate: process.env.NODE_ENV === "production" ? 0.1 : 1.0,
    // Release tracking (optional, for better grouping)
    release: process.env.APP_VERSION || "1.0.0",
    // Environment-specific options
    ...(process.env.NODE_ENV === "production" && {
      // In production, don't send personally identifiable info
      ignoreErrors: ["health", "metrics"],
      maxBreadcrumbs: 50,
    }),
  });

  if (process.env.NODE_ENV !== "test") {
    console.log("✅ Sentry initialized");
  }
};

/**
 * Register the Sentry Express error handler.
 * Must be installed after all routes and before the application error handler.
 */
const setupSentryErrorHandler = (app) => {
  if (!isEnabled()) return;
  Sentry.setupExpressErrorHandler(app);
};

/**
 * Capture an exception with context
 */
const captureException = (error, context = {}) => {
  if (!isEnabled()) return;

  Sentry.captureException(error, {
    contexts: {
      custom: context,
    },
  });
};

/**
 * Capture a message
 */
const captureMessage = (message, level = "info", context = {}) => {
  if (!isEnabled()) return;

  Sentry.captureMessage(message, {
    level,
    contexts: {
      custom: context,
    },
  });
};

/**
 * Set user context for error tracking
 */
const setUserContext = (userId, email = null) => {
  if (!isEnabled()) return;

  Sentry.setUser({
    id: userId,
    email: email,
  });
};

/**
 * Clear user context
 */
const clearUserContext = () => {
  if (!isEnabled()) return;

  Sentry.setUser(null);
};

/**
 * Add breadcrumb for debugging
 */
const addBreadcrumb = (message, category = "info", data = {}) => {
  if (!isEnabled()) return;

  Sentry.addBreadcrumb({
    message,
    category,
    data,
    level: "info",
  });
};

/**
 * Flush pending events to Sentry.
 * Call before server shutdown.
 */
const flush = async (timeout = 2000) => {
  if (!isEnabled()) return;

  return Sentry.flush(timeout);
};

module.exports = {
  initSentry,
  setupSentryErrorHandler,
  captureException,
  captureMessage,
  setUserContext,
  clearUserContext,
  addBreadcrumb,
  flush,
  Sentry,
};
