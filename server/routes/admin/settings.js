const express = require("express");
const Joi = require("joi");
const validate = require("../../middleware/validate");
const asyncHandler = require("../../middleware/asyncHandler");
const { protect } = require("../../middleware/auth");
const requireAdmin = require("../../middleware/admin");
const ctrl = require("../../controllers/admin/settingController");

const router = express.Router();

const settingsSchema = Joi.object({
  storeName: Joi.string().trim().min(1).max(120).optional(),
  storeEmail: Joi.string().trim().email().allow("").max(200).optional(),
  phone: Joi.string().trim().allow("").max(60).optional(),
  address: Joi.string().trim().allow("").max(300).optional(),
  lowStockThreshold: Joi.number().integer().min(0).max(1000).optional(),
  notifications: Joi.object({
    emailOnNewOrder: Joi.boolean().optional(),
    emailOnOrderShipped: Joi.boolean().optional(),
    lowStockAlerts: Joi.boolean().optional(),
  }).optional(),
})
  .min(1)
  .messages({
    "object.min": "Provide at least one setting to update",
  });

router.use(protect, requireAdmin);

router.get("/", asyncHandler(ctrl.getSettings));
router.put("/", validate(settingsSchema), asyncHandler(ctrl.updateSettings));

module.exports = router;
