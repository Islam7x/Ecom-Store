// server/routes/checkout.js
const express = require("express");
const { rateLimit } = require("express-rate-limit");
const Joi = require("joi");
const validate = require("../middleware/validate");
const asyncHandler = require("../middleware/asyncHandler");
const { protect } = require("../middleware/auth");
const ctrl = require("../controllers/checkoutController");

const router = express.Router();

const quoteLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: process.env.NODE_ENV === "test" ? 5000 : 120,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: "Too many quote requests. Please try again later." },
});

const checkoutSchema = Joi.object({
  items: Joi.array()
    .items(
      Joi.object({
        id: Joi.string().hex().length(24).required(),
        quantity: Joi.number().integer().min(1).max(100).required(),
      }),
    )
    .min(1)
    .max(50)
    .required(),
  couponCode: Joi.string().trim().min(3).max(40).optional(),
  location: Joi.object({
    id: Joi.string().required(),
    name: Joi.string().required(),
    governorate: Joi.string().required(),
  }).optional(),
  address: Joi.object({
    fullName: Joi.string().required(),
    mobile: Joi.string().required(),
    street: Joi.string().required(),
    building: Joi.string().allow("").optional(),
    cityArea: Joi.string().required(),
    district: Joi.string().allow("").optional(),
    governorate: Joi.string().required(),
    landmark: Joi.string().allow("").optional(),
    addressType: Joi.string().valid("home", "office").optional(),
  }).optional(),
});

router.post(
  "/quote",
  quoteLimiter,
  validate(checkoutSchema),
  asyncHandler(ctrl.quoteCheckout),
);

router.post(
  "/session",
  protect,
  validate(checkoutSchema),
  asyncHandler(ctrl.createCheckoutSession),
);

router.get(
  "/session/:sessionId",
  protect,
  asyncHandler(ctrl.getCheckoutSessionStatus),
);

module.exports = router;
