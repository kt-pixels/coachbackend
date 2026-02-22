import express from "express";
import {
  createAlarm,
  getAlarms,
  getAlarm,
  updateAlarm,
  toggleAlarm,
  deleteAlarm,
} from "../controllers/alarmController.js";

import { protect } from "../middleware/authMiddleware.js";

const router = express.Router();

/**
 * All alarm routes are protected
 */
router.use(protect);

/**
 * @route   POST /api/alarms
 * @desc    Create new alarm
 * @access  Private
 */
router.post("/", createAlarm);

/**
 * @route   GET /api/alarms
 * @desc    Get all alarms for user
 * @access  Private
 */
router.get("/", getAlarms);

/**
 * @route   GET /api/alarms/:id
 * @desc    Get single alarm
 * @access  Private
 */
router.get("/:id", getAlarm);

/**
 * @route   PUT /api/alarms/:id
 * @desc    Update alarm
 * @access  Private
 */
router.put("/:id", updateAlarm);

/**
 * @route   PATCH /api/alarms/:id/toggle
 * @desc    Toggle enable/disable alarm
 * @access  Private
 */
router.patch("/:id/toggle", toggleAlarm);

/**
 * @route   DELETE /api/alarms/:id
 * @desc    Delete alarm
 * @access  Private
 */
router.delete("/:id", deleteAlarm);

export default router;
