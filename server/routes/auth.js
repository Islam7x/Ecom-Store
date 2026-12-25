// server/routes/auth.js
const express = require("express");
const { rateLimit } = require("express-rate-limit");
const Joi = require("joi");
const validate = require("../middleware/validate");
const { protect } = require("../middleware/auth");
const ctrl = require("../controllers/authController");

const router = express.Router();

// ── Validation schemas ───────────────────────

const supabaseSessionSchema = Joi.object({
  accessToken: Joi.string().min(20).max(8192).required(),
  invalidateExistingSessions: Joi.boolean().default(false),
});

const profileSchema = Joi.object({
  name: Joi.string().trim().min(2).max(50).optional(),
  picture: Joi.string()
    .uri({ scheme: ["https", "http"] })
    .allow("")
    .optional(),
});

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: process.env.NODE_ENV === "test" ? 500 : 10,
  standardHeaders: true,
  legacyHeaders: false,
  skipSuccessfulRequests: true,
  message: { message: "Too many sign-in attempts. Please try again later." },
});

// Refresh runs automatically from the client, so it gets a separate, more
// generous budget instead of sharing the strict credential-guessing limiter.
const refreshLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: process.env.NODE_ENV === "test" ? 5000 : 120,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    message: "Too many session refresh requests. Please try again later.",
  },
});

// ── Routes ───────────────────────────────────

router.post(
  "/session",
  authLimiter,
  validate(supabaseSessionSchema),
  ctrl.exchangeSupabaseSession,
);
router.post("/refresh", refreshLimiter, ctrl.refresh);
router.delete("/refresh", ctrl.logout);
router.get("/me", protect, ctrl.getMe);
router.put("/profile", protect, validate(profileSchema), ctrl.updateProfile);

module.exports = router;
